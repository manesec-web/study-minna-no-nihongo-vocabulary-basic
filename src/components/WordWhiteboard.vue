<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RotateCw } from 'lucide-vue-next'
import { mountWhiteboard } from '../study/whiteboard.js'

const props = defineProps({
  steps: { type: Array, default: () => [] },
  active: { type: Boolean, default: false },
  replayCount: { type: Number, default: 0 },
  label: { type: String, default: '單詞手繪記憶圖' },
  transparent: { type: Boolean, default: false },
  showReplay: { type: Boolean, default: true },
  stepDelayMs: { type: Number, default: undefined },
  strokeDurationMs: { type: Number, default: undefined },
})

defineEmits(['replay'])

const svgEl = ref(null)
let controller = null

function rebuild() {
  controller?.destroy()
  controller = null
  if (!svgEl.value || !props.steps.length) return
  controller = mountWhiteboard(svgEl.value, props.steps, {
    stepDelayMs: props.stepDelayMs,
    strokeDurationMs: props.strokeDurationMs,
  })
  if (props.active) controller.play()
  else controller.renderStatic()
}

onMounted(() => {
  rebuild()
})

onBeforeUnmount(() => {
  controller?.destroy()
  controller = null
})

watch(
  () => props.steps,
  () => rebuild(),
)

watch(
  () => props.active,
  (isActive, wasActive) => {
    if (!controller) return
    if (isActive && !wasActive) controller.play()
    else if (!isActive && wasActive) controller.renderStatic()
  },
)

watch(
  () => props.replayCount,
  (count) => {
    if (count > 0 && props.active) controller?.play()
  },
)
</script>

<template>
  <div class="whiteboard-frame" :class="{ 'whiteboard-frame--transparent': transparent }">
    <svg
      ref="svgEl"
      class="whiteboard-svg"
      viewBox="0 0 400 300"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      :aria-label="label"
    ></svg>
    <button
      v-if="showReplay"
      class="whiteboard-replay"
      type="button"
      aria-label="重播手繪記憶圖"
      title="重播"
      @pointerdown.stop
      @click="$emit('replay')"
    >
      <RotateCw :size="16" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
.whiteboard-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  margin: 8px 0 6px;
  border-radius: 16px;
  overflow: hidden;
  background-color: var(--board-bg);
  background-image: radial-gradient(var(--board-dot) 1px, transparent 1px);
  background-size: 20px 20px;
  border: 1.5px solid var(--board-border);
  box-shadow: var(--board-shadow);
}

.whiteboard-frame--transparent {
  background: transparent;
  background-image: none;
  border: 0;
  box-shadow: none;
  border-radius: 0;
  margin: 0 auto;
}

.whiteboard-svg {
  width: 100%;
  height: 100%;
  display: block;
}

.whiteboard-replay {
  position: absolute;
  right: 10px;
  bottom: 10px;
  width: 34px;
  height: 34px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  border: 1px solid var(--board-btn-border);
  background: var(--board-btn-bg);
  color: var(--board-btn-ink);
  cursor: pointer;
  transition: background 140ms ease, transform 140ms ease;
}

@media (hover: hover) and (pointer: fine) {
  .whiteboard-replay:hover {
    background: var(--board-btn-hover);
  }
}

.whiteboard-replay:active {
  transform: scale(0.94);
}

.whiteboard-replay:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

:deep(.whiteboard-text) {
  font-family: 'Klee One', 'YuKyokasho', 'Hiragino Maru Gothic ProN', 'Noto Sans TC', 'Noto Sans JP', sans-serif;
  font-weight: 600;
  opacity: 0;
  transition: opacity 0.35s ease;
  user-select: none;
}

:deep(.whiteboard-text--visible) {
  opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
  .whiteboard-replay,
  :deep(.whiteboard-text) {
    transition: none;
  }

  .whiteboard-replay:active {
    transform: none;
  }
}
</style>
