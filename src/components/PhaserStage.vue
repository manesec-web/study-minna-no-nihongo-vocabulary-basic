<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { mountPhaserScene } from '../study/quiz/phaser/host.js'

// A Phaser canvas that follows a plain snapshot from the game view. The view
// owns the rules and the DOM; the scene only draws. `fill` stretches the stage
// over its positioned parent (used to sit exactly behind a DOM grid).
const props = defineProps({
  factory: { type: Function, required: true },
  state: { type: Object, default: null },
  height: { type: Number, default: 0 },
  fill: { type: Boolean, default: false },
})

const host = ref(null)
let handle = null

onMounted(() => {
  handle = mountPhaserScene({ container: host.value, createScene: props.factory })
  if (props.state) handle.send('receive', props.state)
})

watch(
  () => props.state,
  (value) => {
    if (handle && value) handle.send('receive', value)
  },
)

onBeforeUnmount(() => {
  if (handle) handle.destroy()
  handle = null
})
</script>

<template>
  <div
    ref="host"
    class="phaser-stage"
    :class="{ 'phaser-stage--fill': fill }"
    :style="height && !fill ? { height: `${height}px` } : null"
    aria-hidden="true"
  ></div>
</template>
