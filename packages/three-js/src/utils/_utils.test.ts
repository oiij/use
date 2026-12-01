import { BoxGeometry, GridHelper, Group, Mesh, MeshBasicMaterial, Texture } from 'three'
import { describe, expect, it, vi } from 'vitest'
import { disposeObject3D } from './_utils'

describe('disposeObject3D', () => {
  it('默认仅移出子节点，不释放资源', () => {
    const geometry = new BoxGeometry()
    const material = new MeshBasicMaterial()
    const geometrySpy = vi.spyOn(geometry, 'dispose')
    const materialSpy = vi.spyOn(material, 'dispose')

    const root = new Group()
    root.add(new Mesh(geometry, material))
    disposeObject3D(root)

    expect(root.children).toHaveLength(0)
    expect(geometrySpy).not.toHaveBeenCalled()
    expect(materialSpy).not.toHaveBeenCalled()
  })

  it('开启资源释放时释放几何体、材质与纹理', () => {
    const texture = new Texture()
    const textureSpy = vi.spyOn(texture, 'dispose')
    const geometry = new BoxGeometry()
    const geometrySpy = vi.spyOn(geometry, 'dispose')
    const material = new MeshBasicMaterial({ map: texture })
    const materialSpy = vi.spyOn(material, 'dispose')

    const root = new Group()
    root.add(new Mesh(geometry, material))
    disposeObject3D(root, true)

    expect(root.children).toHaveLength(0)
    expect(geometrySpy).toHaveBeenCalledOnce()
    expect(materialSpy).toHaveBeenCalledOnce()
    expect(textureSpy).toHaveBeenCalledOnce()
  })

  it('优先调用自带 dispose 的辅助对象', () => {
    const helper = new GridHelper(10, 10)
    const helperSpy = vi.spyOn(helper, 'dispose')

    const root = new Group()
    root.add(helper)
    disposeObject3D(root, true)

    expect(helperSpy).toHaveBeenCalledOnce()
  })
})
