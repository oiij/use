import type { TiptapMenuAction } from '../../composables/use-tiptap-menu'

/**
 * 内置菜单动作名称
 */
export type MenuCommand
  = | 'bold'
    | 'italic'
    | 'strike'
    | 'code'
    | 'image'
    | 'clear-marks'
    | 'clear-nodes'
    | 'paragraph'
    | 'h1'
    | 'h2'
    | 'h3'
    | 'h4'
    | 'h5'
    | 'h6'
    | 'bullet-list'
    | 'ordered-list'
    | 'code-block'
    | 'block-quote'
    | 'horizontal-rule'
    | 'hard-break'
    | 'undo'
    | 'redo'

/**
 * 内置菜单动作
 */
export type MenuItem = TiptapMenuAction<MenuCommand> & {
  /**
   * 图标的 SVG 内部标记
   */
  icon?: string
  /**
   * 无图标时展示的文字
   */
  text?: string
}

export const menuItems: readonly MenuItem[] = [
  {
    name: 'bold',
    label: '加粗',
    icon: `<path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/><path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/>`,
    isActive: e => e.isActive('bold'),
    isDisabled: e => !e.can().toggleBold(),
    run: (e) => { e.chain().focus().toggleBold().run() },
  },
  {
    name: 'italic',
    label: '斜体',
    icon: `<line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/>`,
    isActive: e => e.isActive('italic'),
    isDisabled: e => !e.can().toggleItalic(),
    run: (e) => { e.chain().focus().toggleItalic().run() },
  },
  {
    name: 'strike',
    label: '删除线',
    icon: `<path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><line x1="4" y1="12" x2="20" y2="12"/>`,
    isActive: e => e.isActive('strike'),
    isDisabled: e => !e.can().toggleStrike(),
    run: (e) => { e.chain().focus().toggleStrike().run() },
  },
  {
    name: 'code',
    label: '行内代码',
    icon: `<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>`,
    isActive: e => e.isActive('code'),
    isDisabled: e => !e.can().toggleCode(),
    run: (e) => { e.chain().focus().toggleCode().run() },
  },
  {
    name: 'image',
    label: '插入图片',
    icon: `<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>`,
    isDisabled: e => !e.isEditable,
  },
  {
    name: 'clear-marks',
    label: '清除格式',
    icon: `<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>`,
    isDisabled: e => !e.can().unsetAllMarks(),
    run: (e) => { e.chain().focus().unsetAllMarks().run() },
  },
  {
    name: 'clear-nodes',
    label: '清除节点',
    icon: `<path d="M12 2v20"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>`,
    isDisabled: e => !e.can().clearNodes(),
    run: (e) => { e.chain().focus().clearNodes().run() },
  },
  {
    name: 'paragraph',
    label: '段落',
    icon: `<path d="M13 4v16"/><path d="M17 4v16"/><path d="M19 4H9.5a4.5 4.5 0 0 0 0 9H13"/>`,
    isActive: e => e.isActive('paragraph'),
    run: (e) => { e.chain().focus().setParagraph().run() },
  },
  {
    name: 'h1',
    label: '标题 1',
    text: 'H1',
    isActive: e => e.isActive('heading', { level: 1 }),
    run: (e) => { e.chain().focus().toggleHeading({ level: 1 }).run() },
  },
  {
    name: 'h2',
    label: '标题 2',
    text: 'H2',
    isActive: e => e.isActive('heading', { level: 2 }),
    run: (e) => { e.chain().focus().toggleHeading({ level: 2 }).run() },
  },
  {
    name: 'h3',
    label: '标题 3',
    text: 'H3',
    isActive: e => e.isActive('heading', { level: 3 }),
    run: (e) => { e.chain().focus().toggleHeading({ level: 3 }).run() },
  },
  {
    name: 'h4',
    label: '标题 4',
    text: 'H4',
    isActive: e => e.isActive('heading', { level: 4 }),
    run: (e) => { e.chain().focus().toggleHeading({ level: 4 }).run() },
  },
  {
    name: 'h5',
    label: '标题 5',
    text: 'H5',
    isActive: e => e.isActive('heading', { level: 5 }),
    run: (e) => { e.chain().focus().toggleHeading({ level: 5 }).run() },
  },
  {
    name: 'h6',
    label: '标题 6',
    text: 'H6',
    isActive: e => e.isActive('heading', { level: 6 }),
    run: (e) => { e.chain().focus().toggleHeading({ level: 6 }).run() },
  },
  {
    name: 'bullet-list',
    label: '无序列表',
    icon: `<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><circle cx="3" cy="6" r="1" fill="currentColor"/><circle cx="3" cy="12" r="1" fill="currentColor"/><circle cx="3" cy="18" r="1" fill="currentColor"/>`,
    isActive: e => e.isActive('bulletList'),
    run: (e) => { e.chain().focus().toggleBulletList().run() },
  },
  {
    name: 'ordered-list',
    label: '有序列表',
    icon: `<line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>`,
    isActive: e => e.isActive('orderedList'),
    run: (e) => { e.chain().focus().toggleOrderedList().run() },
  },
  {
    name: 'code-block',
    label: '代码块',
    icon: `<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m10 10-2 2 2 2"/><path d="m14 14 2-2-2-2"/>`,
    isActive: e => e.isActive('codeBlock'),
    run: (e) => { e.chain().focus().toggleCodeBlock().run() },
  },
  {
    name: 'block-quote',
    label: '块引用',
    icon: `<path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V21"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3"/>`,
    isActive: e => e.isActive('blockquote'),
    run: (e) => { e.chain().focus().toggleBlockquote().run() },
  },
  {
    name: 'horizontal-rule',
    label: '水平线',
    icon: `<line x1="2" y1="12" x2="22" y2="12"/>`,
    run: (e) => { e.chain().focus().setHorizontalRule().run() },
  },
  {
    name: 'hard-break',
    label: '硬换行',
    icon: `<polyline points="7 8 3 12 7 16"/><line x1="21" y1="12" x2="11" y2="12"/><polyline points="7 8 3 12 7 16" transform="translate(14,0)"/>`,
    run: (e) => { e.chain().focus().setHardBreak().run() },
  },
  {
    name: 'undo',
    label: '撤销',
    icon: `<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>`,
    isDisabled: e => !e.can().undo(),
    run: (e) => { e.chain().focus().undo().run() },
  },
  {
    name: 'redo',
    label: '重做',
    icon: `<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/>`,
    isDisabled: e => !e.can().redo(),
    run: (e) => { e.chain().focus().redo().run() },
  },
]
