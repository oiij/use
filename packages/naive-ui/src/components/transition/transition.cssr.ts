import type { CNode } from '@oiij/css-render'
import { c, cB, nB } from '../_utils/cssr-bem'

type TransitionOptions = {
  enterDuration?: string
  leaveDuration?: string
  enterCubicBezier?: string
  leaveCubicBezier?: string
}

type TransitionFrame = {
  enterFrom: Record<string, string>
  leaveTo: Record<string, string>
}

const OFFSET = '16px'
const SCALE = 'scale(.92)'

const defaultOptions: Required<TransitionOptions> = {
  enterDuration: '.3s',
  leaveDuration: '.3s',
  enterCubicBezier: 'cubic-bezier(.4, 0, .2, 1)',
  leaveCubicBezier: 'cubic-bezier(.4, 0, .2, 1)',
}

const transitionFrames = {
  'fade': {
    enterFrom: { opacity: '0' },
    leaveTo: { opacity: '0' },
  },
  'fade-up': {
    enterFrom: { opacity: '0', transform: `translateY(${OFFSET})` },
    leaveTo: { opacity: '0', transform: `translateY(-${OFFSET})` },
  },
  'fade-down': {
    enterFrom: { opacity: '0', transform: `translateY(-${OFFSET})` },
    leaveTo: { opacity: '0', transform: `translateY(${OFFSET})` },
  },
  'fade-left': {
    enterFrom: { opacity: '0', transform: `translateX(${OFFSET})` },
    leaveTo: { opacity: '0', transform: `translateX(-${OFFSET})` },
  },
  'fade-right': {
    enterFrom: { opacity: '0', transform: `translateX(-${OFFSET})` },
    leaveTo: { opacity: '0', transform: `translateX(${OFFSET})` },
  },
  'zoom': {
    enterFrom: { opacity: '0', transform: SCALE },
    leaveTo: { opacity: '0', transform: SCALE },
  },
  'zoom-up': {
    enterFrom: { opacity: '0', transform: `translateY(${OFFSET}) ${SCALE}` },
    leaveTo: { opacity: '0', transform: `translateY(-${OFFSET}) ${SCALE}` },
  },
  'zoom-down': {
    enterFrom: { opacity: '0', transform: `translateY(-${OFFSET}) ${SCALE}` },
    leaveTo: { opacity: '0', transform: `translateY(${OFFSET}) ${SCALE}` },
  },
  'zoom-left': {
    enterFrom: { opacity: '0', transform: `translateX(${OFFSET}) ${SCALE}` },
    leaveTo: { opacity: '0', transform: `translateX(-${OFFSET}) ${SCALE}` },
  },
  'zoom-right': {
    enterFrom: { opacity: '0', transform: `translateX(-${OFFSET}) ${SCALE}` },
    leaveTo: { opacity: '0', transform: `translateX(${OFFSET}) ${SCALE}` },
  },
  'slide-up': {
    enterFrom: { transform: 'translateY(100%)' },
    leaveTo: { transform: 'translateY(-100%)' },
  },
  'slide-down': {
    enterFrom: { transform: 'translateY(-100%)' },
    leaveTo: { transform: 'translateY(100%)' },
  },
  'slide-left': {
    enterFrom: { transform: 'translateX(100%)' },
    leaveTo: { transform: 'translateX(-100%)' },
  },
  'slide-right': {
    enterFrom: { transform: 'translateX(-100%)' },
    leaveTo: { transform: 'translateX(100%)' },
  },
} satisfies Record<string, TransitionFrame>

/**
 * 内置过渡动画名
 */
export type TransitionName = keyof typeof transitionFrames

export const transitionNames = Object.keys(transitionFrames) as TransitionName[]

export const cName = nB('transition')

function createTransitionCssr(name: string, frame: TransitionFrame, options: TransitionOptions = {}): CNode[] {
  const { enterDuration, leaveDuration, enterCubicBezier, leaveCubicBezier } = { ...defaultOptions, ...options }
  const hasTransform = 'transform' in frame.enterFrom || 'transform' in frame.leaveTo
  const hasOpacity = 'opacity' in frame.enterFrom || 'opacity' in frame.leaveTo
  const properties = hasTransform && hasOpacity ? 'transform, opacity' : hasTransform ? 'transform' : 'opacity'
  return [
    cB(`${name}-enter-active`, {
      transition: `${properties} ${enterDuration} ${enterCubicBezier}!important`,
    }),
    cB(`${name}-leave-active`, {
      transition: `${properties} ${leaveDuration} ${leaveCubicBezier}!important`,
    }),
    cB(`${name}-enter-from`, frame.enterFrom),
    cB(`${name}-leave-to`, frame.leaveTo),
  ]
}

/**
 * 创建全部内置过渡动画的样式
 *
 * @returns 过渡动画样式节点
 *
 * @example
 * ```ts
 * useStyle(nB('transition'), transitionCssr())
 * ```
 */
export function transitionCssr(): CNode {
  return c(Object.entries(transitionFrames).map(([name, frame]) => createTransitionCssr(name, frame)))
}
