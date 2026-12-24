// glass-face — the frosted face of glass, vendored from bilalgursen/liquid-glass
// (glass-surface.tsx, v4.0.3, 38ed8b9), minus its React parts: what is left is the
// arithmetic of a frosted surface's tone, shadow, bezel and pull.
//
// 实现已搬到 `../glass-layer/glass-surface.ts`（`GlassSurface` / `faceOf` / `FROSTED` 等），
// 这里只做转发，免得两套常量各走各的。tab-bar 的乳白透镜按 `frosted` 取面。
//
// MIT — their notice follows.
//
//   MIT License
//   Copyright (c) 2026 Glass HQ
//   Copyright (c) 2026 unzoid
//   Copyright (c) 2026 ktiays (UiUi)
//   Copyright (c) 2025-2026 ktiays (IPR)
//   Copyright (c) 2024-Present ktiays (Respring)
//
//   Permission is hereby granted, free of charge, to any person obtaining a copy of this software
//   and associated documentation files (the "Software"), to deal in the Software without
//   restriction, including without limitation the rights to use, copy, modify, merge, publish,
//   distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
//   Software is furnished to do so, subject to the following conditions:
//
//   The above copyright notice and this permission notice shall be included in all copies or
//   substantial portions of the Software.
//
//   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED,
//   INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR
//   PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE
//   FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
//   OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
//   DEALINGS IN THE SOFTWARE.

export type { GlassFaceKind } from '../glass-layer/glass-surface'
export { CLEAR, faceOf, FROSTED, HYBRID } from '../glass-layer/glass-surface'
