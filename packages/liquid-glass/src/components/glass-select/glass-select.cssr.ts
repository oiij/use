import { useBem } from '@oiij/css-render'

const { c } = useBem({ blockPrefix: '.lg-' })

export const cName = 'lg-select'

/**
 * 选择器的字段标签、触发器与选项列表。
 * 玻璃由 GlassPopup 从触发器长出来，这里负责按钮外观、占位色与勾选态。
 */
export function glassSelectCssr() {
  return c([
    c('.lg-select', {
      display: 'flex',
      width: '256px',
      flexDirection: 'column',
      gap: '8px',
      fontSize: '15px',
      color: 'var(--lg-fg, #171717)',
    }),
    c('.lg-select__label', {
      fontSize: '14px',
      fontWeight: '500',
    }),
    c('.lg-select__anchor', {
      width: '100%',
    }),
    c('.lg-select__trigger', {
      display: 'flex',
      width: '100%',
      height: '48px',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '12px',
      padding: '0 16px 0 20px',
      border: '1px solid var(--lg-clear-border, rgb(0 0 0 / .1))',
      borderRadius: '9999px',
      backgroundColor: 'var(--lg-clear-bg, rgb(255 255 255 / .6))',
      color: 'inherit',
      fontSize: '15px',
      fontWeight: '500',
      lineHeight: '1',
      textAlign: 'left',
      cursor: 'pointer',
      userSelect: 'none',
      outline: 'none',
      WebkitTapHighlightColor: 'transparent',
    }),
    c('.lg-select__trigger:focus-visible', {
      outline: '2px solid var(--lg-focus, #3291ff)',
      outlineOffset: '2px',
    }),
    c('.lg-select__trigger:disabled', {
      cursor: 'not-allowed',
      opacity: '0.4',
    }),
    // 玻璃画出来之后按钮的外观褪去，只留下文字与玻璃
    c('[data-glass-host][data-glass-ready] .lg-select__trigger', {
      backgroundColor: 'transparent',
      borderColor: 'transparent',
    }),
    c('.lg-select__value', {
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    }),
    c('.lg-select__value--placeholder', {
      opacity: '0.5',
    }),
    c('.lg-select__chevron', {
      width: '16px',
      height: '16px',
      flexShrink: '0',
      opacity: '0.6',
    }),
    c('.lg-select__list', {
      display: 'flex',
      maxHeight: '288px',
      flexDirection: 'column',
      overflowY: 'auto',
      padding: '6px',
      outline: 'none',
    }),
    c('.lg-select__option', {
      justifyContent: 'space-between',
      gap: '16px',
    }),
    // 键盘高亮还在（指针没动过）的时候不认 `:hover`：否则打开时的第一条和鼠标停着的那条
    // 会同时亮。指针一动，列表就带上 `data-pointer`，高亮交给 hover，键盘再动又收回来。
    c('.lg-select__list:not([data-pointer]) .lg-select__option:hover', {
      backgroundColor: 'transparent',
    }),
    c('.lg-select__check', {
      width: '16px',
      height: '16px',
      flexShrink: '0',
    }),
    // 可搜索时列表顶部的输入框：与列表同宽，下面一条细分隔线，不抢玻璃的形。
    // 它的入场跟列表里的选项同一套排队（模板上给了 `data-glass-item` 与 `--glass-i`），
    // 否则玻璃还在长、选项还在一项项升起时，它会整块先跳出来。
    //
    // 它排在队列第 0 位，用默认的 `--glass-fade`（0.22）会在面板还没张开时就淡满，
    // 看着就是「啪」一下跳出来。这里单独给它一条更长的淡入带：`--glass-fade` 是逐元素
    // 取值（规则写的是 `var(--glass-fade)`），写在它身上只影响它自己，于是它跟着整段
    // 排队一起渐显，和选项同时收尾。
    c('.lg-select__search', {
      'padding': '8px 8px 6px',
      'borderBottom': '1px solid color-mix(in oklab, currentColor 12%, transparent)',
      '--glass-fade': '0.38',
    }),
    c('.lg-select__search-input', {
      width: '100%',
      padding: '7px 10px',
      fontSize: '14px',
      lineHeight: '20px',
      color: 'inherit',
      background: 'color-mix(in oklab, currentColor 7%, transparent)',
      border: 'none',
      borderRadius: '8px',
      outline: 'none',
      WebkitAppearance: 'none',
      appearance: 'none',
    }),
    c('.lg-select__search-input:focus-visible', {
      boxShadow: '0 0 0 2px var(--lg-focus, #3291ff)',
    }),
    c('.lg-select__search-input::placeholder', {
      color: 'color-mix(in oklab, currentColor 55%, transparent)',
    }),
    // 零命中：留一条与其他选项等高的空态，避免列表瞬间塌成一条线。
    c('.lg-select__empty', {
      padding: '10px 12px',
      fontSize: '14px',
      lineHeight: '20px',
      opacity: '0.6',
    }),
  ])
}
