<!-- eslint-disable no-console -->
<script setup lang='ts'>
import { useThreeJs } from '@oiij/three-js'
import { RendererOptions, useOutlinePass, usePostprocessing, useSelectiveBloomPass, useSmaaEffectPass } from '@oiij/three-js/plugins'
import { useAmbientLight, useAxesHelper, useDirectionalLight, useGridHelper } from '@oiij/three-js/utils'

import { NCheckbox, NFlex } from 'naive-ui'
import { BoxGeometry, Mesh, MeshPhongMaterial, SphereGeometry, TetrahedronGeometry } from 'three'
import { ref, useTemplateRef } from 'vue'

const enablePostprocessing = ref(true)
const { ambientLight, show: showAmbientLight } = useAmbientLight({
  intensity: 1,
})
const { directionalLight, show: showDirectionalLight, directionalLightHelper } = useDirectionalLight({
  position: [5, 5, 5],
  intensity: 1,
})
const { gridHelper } = useGridHelper()
const { axesHelper, show: showAxesHelper } = useAxesHelper()

const { renderer, scene, camera, onLoop, onResized, onDoubleClicked, onRightClicked, onIntersectObject } = useThreeJs(useTemplateRef('dom-ref'), {
  rendererOptions: {
    ...RendererOptions,
  },
  cameraOptions: {
    position: [-3, 2, 2],
  },
  lights: [ambientLight, directionalLight],
  helpers: [axesHelper, gridHelper, directionalLightHelper],
  // 由组合器接管渲染
  disableRender: true,
})

const { smaaEffectPass } = useSmaaEffectPass(camera)
const { outlinePass, selection } = useOutlinePass(scene, camera)
const { selectiveBloomEffectPass, selection: bloomSelection } = useSelectiveBloomPass(scene, camera)

const { composer, resize } = usePostprocessing(renderer.value!, scene, camera, {
  passes: [smaaEffectPass, outlinePass, selectiveBloomEffectPass],
})

onLoop(() => {
  if (enablePostprocessing.value)
    composer.render()
  else
    renderer.value?.render(scene, camera)
})

onResized(({ width, height }) => {
  resize({ width, height })
})

function createObj() {
  const cube = new Mesh(new BoxGeometry(1, 1, 1), new MeshPhongMaterial({ color: '#FFFFFF' }))
  cube.castShadow = true
  cube.position.set(-2, 0, 0)
  const ball = new Mesh(new SphereGeometry(1), new MeshPhongMaterial({ color: '#334155' }))
  ball.position.set(0, 0, 0)
  ball.castShadow = true
  const triangle = new Mesh(new TetrahedronGeometry(1), new MeshPhongMaterial({ color: '#6d28d9' }))
  triangle.position.set(2, 0, 0)
  triangle.castShadow = true
  scene.add(cube, ball, triangle)

  onDoubleClicked((event) => {
    onIntersectObject([cube, ball, triangle], event, (objects) => {
      const target = objects[0]
      if (!target)
        return
      selection.set([target])
      bloomSelection.set([])
    })
  })
  onRightClicked((event) => {
    onIntersectObject([cube, ball, triangle], event, (objects) => {
      const target = objects[0]
      if (!target)
        return
      selection.set([])
      bloomSelection.set([target])
    })
  })
}
createObj()
</script>

<template>
  <NFlex vertical>
    <NFlex>
      <NCheckbox v-model:checked="showAmbientLight">
        启用AmbientLight
      </NCheckbox>
      <NCheckbox v-model:checked="showDirectionalLight">
        启用DirectionalLight
      </NCheckbox>
      <NCheckbox v-model:checked="showAxesHelper">
        启用AxesHelper
      </NCheckbox>
      <NCheckbox v-model:checked="enablePostprocessing">
        enablePostprocessing
      </NCheckbox>
    </NFlex>
    <div ref="dom-ref" style="width: 100%; height: 400px;" />
  </NFlex>
</template>

<style scoped>

</style>
