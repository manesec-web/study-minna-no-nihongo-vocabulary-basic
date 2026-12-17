<script setup>
import { computed, inject, onBeforeUnmount, onMounted, ref } from 'vue'
import { faceLabel } from '../../study/quiz/faces.js'
import { createVisibilityInterval } from '../../study/quiz/visibility-interval.js'
import { attachHorizontalInput } from '../../study/quiz/horizontal-input.js'
import PhaserStage from '../../components/PhaserStage.vue'
import {
  createRunnerScene,
  runnerGateY,
  runnerLaneX,
} from '../../study/quiz/phaser/scenes/RunnerScene.js'
import { prefersReducedMotion } from '../../study/quiz/phaser/loader.js'
import { useQuizFx } from '../../ui/quiz-fx.js'

const store = inject('store')
const fx = useQuizFx()
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)
const boardEl = ref(null)

const reduced = prefersReducedMotion()
const TICK_MS = reduced ? 1200 : 650

const snapshot = computed(() => ({
  active: state.value.phase === 'play',
  playerLane: state.value.playerLane,
  gateY: state.value.gateY,
  lastGate: state.value.lastGate,
}))

function gateStyle(lane) {
  const y = state.value.gateY ?? 0
  const scale = 0.72 + (0.32 * Math.max(0, Math.min(100, y))) / 100
  return {
    left: `${runnerLaneX(lane, y) * 100}%`,
    top: `${runnerGateY(y) * 100}%`,
    transform: `translate(-50%, -50%) scale(${scale.toFixed(3)})`,
    transitionDuration: reduced ? '1ms' : `${TICK_MS}ms`,
  }
}

function move(value) {
  store.send('quiz.act', { type: 'move', value })
}

function dash(event) {
  const res = store.send('quiz.act', { type: 'dash' })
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
    onAction: () => dash(),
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
      <span class="prompt-face">{{ faceLabel(state.promptFace) }}</span>
      <span class="prompt-text">{{ state.promptText }}</span>
    </p>
    <div class="runner-stage">
      <PhaserStage fill :factory="createRunnerScene" :state="snapshot" />
      <div class="runner-lanes">
        <button
          v-for="lane in 3"
          :key="lane"
          class="runner-lane-hit"
          :class="{ 'runner-lane-hit--active': state.playerLane === lane - 1 }"
          type="button"
          :aria-label="`切換第 ${lane} 跑道`"
          @click="move(lane - 1)"
        ></button>
      </div>
      <div
        v-for="(gate, lane) in state.lanes"
        :key="lane"
        class="runner-gate"
        :class="{
          'runner-gate--selected': state.playerLane === lane,
          'runner-gate--obstacle': gate.obstacle,
          'runner-gate--hint': effect?.kind === 'index' && effect.index === lane,
        }"
        :style="gateStyle(lane)"
        @click="move(lane)"
      >
        {{ gate.text }}
      </div>
    </div>
    <div class="arcade-controls">
      <button class="button ghost arcade-btn" type="button" aria-label="向左切換跑道" @click="move('left')">◀ 左道</button>
      <button class="button primary arcade-btn arcade-btn--fire" type="button" @click="dash($event)">⚡ 衝刺</button>
      <button class="button ghost arcade-btn" type="button" aria-label="向右切換跑道" @click="move('right')">右道 ▶</button>
    </div>
  </div>
</template>
