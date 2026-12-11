import type { InjectionKey } from 'vue'

/** 浮层列表向条目提供的关闭方法；列表不负责关闭时为 `undefined`。 */
export const glassPopupListKey: InjectionKey<{ close?: () => void }> = Symbol('lg-popup-list')
