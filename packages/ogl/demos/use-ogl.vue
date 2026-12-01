<script setup lang="ts">
import { useOGL } from '@oiij/ogl'
import { Geometry, Mesh, Program } from 'ogl'
import { useTemplateRef } from 'vue'

const { scene, onRendered, onLoop } = useOGL(useTemplateRef('dom-ref'))

onRendered(({ gl }) => {
  const geometry = new Geometry(gl, {
    position: { size: 2, data: new Float32Array([-1, -1, 3, -1, -1, 3]) },
    uv: { size: 2, data: new Float32Array([0, 0, 2, 0, 0, 2]) },
  })
  // 也可以直接使用 Triangle
  const program = new Program(gl, {
    vertex: /* glsl */ `
      attribute vec2 uv;
      attribute vec2 position;

      varying vec2 vUv;

      void main() {
        vUv = uv;
        gl_Position = vec4(position, 0, 1);
      }
    `,
    fragment: /* glsl */ `
      precision highp float;

      uniform float uTime;

      varying vec2 vUv;

      void main() {
        gl_FragColor.rgb = vec3(0.8, 0.7, 1.0) + 0.3 * cos(vUv.xyx + uTime);
        gl_FragColor.a = 1.0;
      }
    `,
    uniforms: {
      uTime: { value: 0 },
    },
  })

  const mesh = new Mesh(gl, { geometry, program })
  scene.addChild(mesh)

  onLoop(({ delta }) => {
    program.uniforms.uTime.value += delta
  })
})
</script>

<template>
  <div ref="dom-ref" style="width: 100%; height: 400px;" />
</template>
