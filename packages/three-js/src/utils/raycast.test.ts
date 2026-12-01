import type { WebGLRenderer } from 'three'
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, PerspectiveCamera } from 'three'
import { describe, expect, it } from 'vitest'
import { intersectObjects } from './raycast'

function createRenderer(): WebGLRenderer {
  const domElement = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
  }
  return { domElement } as unknown as WebGLRenderer
}

function createCamera(): PerspectiveCamera {
  const camera = new PerspectiveCamera(50, 1, 0.1, 100)
  camera.position.set(0, 0, 5)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  return camera
}

function createMesh(): Mesh {
  const mesh = new Mesh(new BoxGeometry(2, 2, 2), new MeshBasicMaterial())
  mesh.updateMatrixWorld()
  return mesh
}

describe('intersectObjects', () => {
  it('鼠标位于物体上时命中', () => {
    const mesh = createMesh()
    const event = { clientX: 55, clientY: 40 } as MouseEvent
    const hits = intersectObjects(createRenderer(), createCamera(), mesh, event)
    expect(hits.length).toBeGreaterThan(0)
    expect(hits.every(hit => hit.object === mesh)).toBe(true)
  })

  it('鼠标位于角落时不命中', () => {
    const mesh = createMesh()
    const event = { clientX: 0, clientY: 0 } as MouseEvent
    expect(intersectObjects(createRenderer(), createCamera(), mesh, event)).toHaveLength(0)
  })

  it('默认递归检测子对象', () => {
    const mesh = createMesh()
    const group = new Group()
    group.add(mesh)
    group.updateMatrixWorld(true)

    const event = { clientX: 55, clientY: 40 } as MouseEvent
    const hits = intersectObjects(createRenderer(), createCamera(), group, event)
    expect(hits.length).toBeGreaterThan(0)
    expect(hits.every(hit => hit.object === mesh)).toBe(true)
  })

  it('关闭递归时不检测子对象', () => {
    const group = new Group()
    group.add(createMesh())
    group.updateMatrixWorld(true)

    const event = { clientX: 55, clientY: 40 } as MouseEvent
    expect(intersectObjects(createRenderer(), createCamera(), group, event, false)).toHaveLength(0)
  })
})
