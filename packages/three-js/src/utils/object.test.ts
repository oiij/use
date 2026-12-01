import { BoxGeometry, Group, Mesh, MeshBasicMaterial } from 'three'
import { describe, expect, it } from 'vitest'
import { isMesh } from './object'

describe('isMesh', () => {
  it('识别网格对象', () => {
    expect(isMesh(new Mesh(new BoxGeometry(), new MeshBasicMaterial()))).toBe(true)
  })

  it('非网格对象返回 false', () => {
    expect(isMesh(new Group())).toBe(false)
  })

  it('空值返回 false', () => {
    expect(isMesh(undefined)).toBe(false)
  })
})
