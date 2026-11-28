<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { mountPhaserScene } from '../study/quiz/phaser/host.js'
import { createFxOverlayScene } from '../study/quiz/phaser/fx-stage.js'

const host = ref(null)
let handle = null

onMounted(() => {
  handle = mountPhaserScene({ container: host.value, createScene: createFxOverlayScene })
})

onBeforeUnmount(() => {
  if (handle) handle.destroy()
  handle = null
})

// The play screen calls this through `createFxApi`.
function send(method, ...args) {
  if (handle) handle.send(method, ...args)
}

defineExpose({ send })
</script>

<template>
  <div ref="host" class="quiz-fx-overlay" aria-hidden="true"></div>
</template>

<style scoped>
.quiz-fx-overlay {
  position: fixed;
  inset: 0;
  z-index: 40;
  pointer-events: none;
}
</style>
