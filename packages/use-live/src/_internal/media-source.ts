import type { LiveQuality, LiveSource } from '../types'

/** 采集参数预设：`maxBitrate` 仅用于文档与 P1 的 sender 调参，P0 靠分辨率与帧率控制上行 */
export type LiveCapturePreset = {
  width: number
  height: number
  frameRate: number
  maxBitrate: number
}

const PRESETS: Record<LiveQuality, LiveCapturePreset> = {
  low: { width: 640, height: 360, frameRate: 15, maxBitrate: 300_000 },
  medium: { width: 1280, height: 720, frameRate: 24, maxBitrate: 1_200_000 },
  high: { width: 1920, height: 1080, frameRate: 30, maxBitrate: 2_500_000 },
}

/**
 * 读取画质预设
 * @param quality 画质档位，默认为 'medium'
 * @returns 采集参数
 * @example
 * const preset = resolvePreset('low')
 */
export function resolvePreset(quality: LiveQuality = 'medium'): LiveCapturePreset {
  return PRESETS[quality] ?? PRESETS.medium
}

/**
 * 屏幕共享：系统选择器里可同时勾选音频
 * @param preset 采集参数
 * @returns 屏幕共享媒体流
 * @example
 * const stream = await captureScreen(resolvePreset('medium'))
 */
export async function captureScreen(preset: LiveCapturePreset): Promise<MediaStream> {
  return navigator.mediaDevices.getDisplayMedia({
    video: {
      width: { max: preset.width },
      height: { max: preset.height },
      frameRate: { max: preset.frameRate },
    },
    audio: true,
  })
}

/**
 * 摄像头采集，失败时逐级降级：先降分辨率，再退纯音频
 * @param preset 采集参数
 * @returns 摄像头（或纯音频）媒体流
 * @example
 * const stream = await captureCamera(resolvePreset('low'))
 */
export async function captureCamera(preset: LiveCapturePreset): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: {
        width: { max: preset.width },
        height: { max: preset.height },
        frameRate: { max: preset.frameRate },
      },
      audio: true,
    })
  }
  catch {
    return navigator.mediaDevices.getUserMedia({ audio: true })
  }
}

/**
 * 按来源采集画面
 * 环境不支持 `getDisplayMedia`（移动端、非安全上下文）时自动降级为摄像头
 * @param source 画面来源
 * @param preset 采集参数
 * @returns 采集结果与最终生效的来源
 * @example
 * const { stream, source } = await captureLiveStream('screen', resolvePreset())
 */
export async function captureLiveStream(
  source: LiveSource,
  preset: LiveCapturePreset,
): Promise<{ stream: MediaStream, source: LiveSource }> {
  if (!navigator.mediaDevices) {
    throw new Error('当前环境不支持媒体采集（需要 https 或 localhost）')
  }
  if (source === 'screen' && typeof navigator.mediaDevices.getDisplayMedia === 'function') {
    return { stream: await captureScreen(preset), source: 'screen' }
  }
  return { stream: await captureCamera(preset), source: 'camera' }
}

/**
 * 停止并释放一条媒体流
 * @param stream 待释放的媒体流
 * @example
 * stopStream(stream)
 */
export function stopStream(stream?: MediaStream): void {
  stream?.getTracks().forEach(track => track.stop())
}

/**
 * 监听「共享被系统结束」（用户点浏览器的停止共享）
 * @param stream 媒体流
 * @param handler 结束回调
 * @returns 取消监听的函数
 * @example
 * const off = watchStreamEnded(stream, () => stop())
 */
export function watchStreamEnded(stream: MediaStream, handler: () => void): () => void {
  const tracks = stream.getVideoTracks()
  for (const track of tracks) {
    track.addEventListener('ended', handler, { once: true })
  }
  return () => {
    for (const track of tracks) {
      track.removeEventListener('ended', handler)
    }
  }
}
