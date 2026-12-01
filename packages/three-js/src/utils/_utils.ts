import type { BufferGeometry, Material, Object3D, Texture } from 'three'
import { Object3D as Object3DImpl } from 'three'
import { onUnmounted, ref, watch } from 'vue'

const baseDispose = (Object3DImpl.prototype as unknown as { dispose?: () => void }).dispose

export function useDisposable(disposeFn: () => void): () => void {
  let disposed = false
  const dispose = () => {
    if (disposed)
      return
    disposed = true
    disposeFn()
  }
  onUnmounted(dispose)
  return dispose
}

export function useVisible(object: Object3D) {
  const show = ref(object.visible)
  watch(show, (value) => {
    object.visible = value
  })
  return { show }
}

type DisposableObject = Object3D & {
  dispose?: () => void
  geometry?: BufferGeometry
  material?: Material | Material[]
}

function disposeMaterial(material: Material) {
  for (const value of Object.values(material)) {
    if ((value as Texture | undefined)?.isTexture)
      (value as Texture).dispose()
  }
  material.dispose()
}

export function disposeObject3D(root: Object3D, disposeResources = false): void {
  if (disposeResources) {
    root.traverse((object) => {
      if (object === root)
        return
      const target = object as DisposableObject
      target.geometry?.dispose()
      if (Array.isArray(target.material))
        target.material.forEach(disposeMaterial)
      else if (target.material)
        disposeMaterial(target.material)
      if (typeof target.dispose === 'function' && target.dispose !== baseDispose)
        target.dispose()
    })
  }
  root.clear()
}
