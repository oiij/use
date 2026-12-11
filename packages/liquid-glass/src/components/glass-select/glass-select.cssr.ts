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
      color: '#171717',
    }),
    c('.dark .lg-select', {
      color: '#fff',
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
      border: '1px solid rgb(0 0 0 / 10%)',
      borderRadius: '9999px',
      backgroundColor: 'rgb(255 255 255 / 60%)',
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
      outline: '2px solid #3291ff',
      outlineOffset: '2px',
    }),
    c('.lg-select__trigger:disabled', {
      cursor: 'not-allowed',
      opacity: '0.4',
    }),
    c('.dark .lg-select__trigger', {
      borderColor: 'rgb(255 255 255 / 15%)',
      backgroundColor: 'rgb(255 255 255 / 10%)',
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
    c('.lg-select__check', {
      width: '16px',
      height: '16px',
      flexShrink: '0',
    }),
  ])
}
