import { useBem } from '@oiij/css-render'

/**
 * 包内共享的 CSS Render 实例
 *
 * `useBem()` 每次调用都会新建一个 `CssRender()` 并装上 BEM 插件。三个样式模块
 * 只需要 `c` 来拼规则树，挂载交给 `useStyle`，因此共用一份即可，免得每加一个
 * 样式模块就多一份实例和插件。
 */
export const { c } = useBem()
