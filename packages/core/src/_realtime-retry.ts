/** 重试延迟随机抖动上限（毫秒），避免多标签同时重连 */
export const RETRY_JITTER = 300

/**
 * 计算下一次重试的等待时间
 * 指数退避时按 2 的幂次增长并受上限约束，最后叠加随机抖动避免多端同时重连
 * @param retryCount 已重试次数，从 0 开始
 * @param delay 初始重试延迟（毫秒）
 * @param maxDelay 延迟上限（毫秒）
 * @param backoff 是否启用指数退避
 * @param jitter 随机抖动上限（毫秒），默认为 0
 * @param random 随机数生成函数，默认为 Math.random，便于测试注入
 * @returns 本次重试的等待时间（毫秒）
 * @example
 * computeRetryDelay(0, 1000, 30000, true) // 1000（+ 抖动）
 * computeRetryDelay(3, 1000, 30000, true) // 8000（+ 抖动）
 * computeRetryDelay(0, 1000, 30000, false) // 1000（+ 抖动）
 */
export function computeRetryDelay(
  retryCount: number,
  delay: number,
  maxDelay: number,
  backoff: boolean,
  jitter = 0,
  random: () => number = Math.random,
) {
  const base = backoff ? Math.min(delay * 2 ** retryCount, maxDelay) : delay
  return base + random() * jitter
}
