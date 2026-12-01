<!-- eslint-disable no-console -->
<script setup lang='ts'>
import { useThreeJs } from '@oiij/three-js'
import { useTween } from '@oiij/three-js/plugins'
import { useAmbientLight, useAxesHelper, useDirectionalLight, useGridHelper } from '@oiij/three-js/utils'

import { NCheckbox, NFlex } from 'naive-ui'
import { BoxGeometry, Mesh, MeshPhongMaterial, SphereGeometry, TetrahedronGeometry } from 'three'
import { ref, useTemplateRef } from 'vue'

const enableTween = ref(true)
const { ambientLight, show: showAmbientLight } = useAmbientLight({
  intensity: 1,
})
const { directionalLight, show: showDirectionalLight, directionalLightHelper } = useDirectionalLight({
  position: [5, 5, 5],
  intensity: 1,
})
const { gridHelper } = useGridHelper()
const { axesHelper, show: showAxesHelper } = useAxesHelper()
const { lookAtObject, update } = useTween()
const { scene, camera, controls, onBeforeLoop, onDoubleClicked, onIntersectObject } = useThreeJs(useTemplateRef('dom-ref'), {
  cameraOptions: {
    position: [-3, 2, 2],
  },
  lights: [ambientLight, directionalLight],
  helpers: [axesHelper, directionalLightHelper, gridHelper],
})

onBeforeLoop(() => {
  if (enableTween.value)
    update()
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
      if (target && controls.value)
        lookAtObject(camera, controls.value, target, 4)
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
      <NCheckbox v-model:checked="enableTween">
        启用Tween
      </NCheckbox>
    </NFlex>
    <div ref="dom-ref" style="width: 100%; height: 400px;" />
  </NFlex>
</template>

<style scoped>

</style>
