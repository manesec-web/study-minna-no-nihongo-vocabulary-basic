<script setup>
import { computed, inject, onBeforeUnmount, onMounted, ref } from 'vue'
import { faceLabel } from '../../study/quiz/faces.js'
import { createVisibilityInterval } from '../../study/quiz/visibility-interval.js'
import { attachHorizontalInput } from '../../study/quiz/horizontal-input.js'
import PhaserStage from '../../components/PhaserStage.vue'
import { clawSlotX, createClawScene } from '../../study/quiz/phaser/scenes/ClawScene.js'
import { prefersReducedMotion } from '../../study/quiz/phaser/loader.js'
import { useQuizFx } from '../../ui/quiz-fx.js'

const store = inject('store')
const fx = useQuizFx()
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)
const boardEl = ref(null)

const reduced = prefersReducedMotion()
const TICK_MS = reduced ? 1050 : 620

const snapshot = computed(() => ({
  clawSlot: state.value.clawSlot,
  lastGrab: state.value.lastGrab,
}))

function slotStyle(index) {
  return {
    left: `${clawSlotX(index) * 100}%`,
  }
}

function move(value) {
  store.send('quiz.act', { type: 'move', value })
}

function grab(index, event) {
  const params = Number.isInteger(index) ? { type: 'grab', index } : { type: 'grab' }
  const res = store.send('quiz.act', params)
  fx.react(event?.currentTarget ?? boardEl.value, res)
}

let timer = null
let detachInput = () => {}
onMounted(() => {
  timer = createVisibilityInterval({
    interval: TICK_MS,
    callback: () => {
      if (state.value.phase === 'play') store.send('quiz.act', { type: 'tick' })
    },
  })
  detachInput = attachHorizontalInput(boardEl.value, {
    onLeft: () => move('left'),
    onRight: () => move('right'),
    onAction: () => grab(),
  })
})
onBeforeUnmount(() => {
  if (timer) timer.stop()
  timer = null
  detachInput()
})
</script>

<template>
  <div ref="boardEl" class="board">
    <p class="prompt prompt--card">
      <span class="prompt-face">{{ faceLabel(state.question.promptFace) }}</span>
      <span class="prompt-text">{{ state.question.prompt }}</span>
    </p>
    <div class="claw-stage">
      <PhaserStage fill :factory="createClawScene" :state="snapshot" />
      <div class="claw-capsules">
        <button
          v-for="(choice, at) in state.question.choices"
          :key="at"
          class="claw-capsule"
          :class="{
            'claw-capsule--aimed': state.clawSlot === at,
            'claw-capsule--hint': effect?.kind === 'index' && effect.index === at,
            'claw-capsule--grabbed': state.phase === 'correct' && state.grabbedIndex === at,
            'claw-capsule--wrong': (state.wrongIndices ?? []).includes(at),
          }"
          :style="slotStyle(at)"
          type="button"
          :disabled="state.phase !== 'play' || (state.wrongIndices ?? []).includes(at)"
          @click="grab(at, $event)"
        >
          {{ choice.text }}
        </button>
      </div>
    </div>
    <div class="arcade-controls">
      <button class="button ghost arcade-btn" type="button" aria-label="爪子左移" @click="move('left')">◀</button>
      <button class="button primary arcade-btn arcade-btn--fire" type="button" @click="grab(undefined, $event)">抓取！</button>
      <button class="button ghost arcade-btn" type="button" aria-label="爪子右移" @click="move('right')">▶</button>
    </div>
  </div>
</template>
