<script setup>
import { computed, inject, onBeforeUnmount, onMounted, ref } from 'vue'
import { faceLabel } from '../../study/quiz/faces.js'
import { createVisibilityInterval } from '../../study/quiz/visibility-interval.js'
import { attachHorizontalInput } from '../../study/quiz/horizontal-input.js'
import PhaserStage from '../../components/PhaserStage.vue'
import { createMinerScene } from '../../study/quiz/phaser/scenes/MinerScene.js'
import { prefersReducedMotion } from '../../study/quiz/phaser/loader.js'
import { useQuizFx } from '../../ui/quiz-fx.js'

const store = inject('store')
const fx = useQuizFx()
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)
const boardEl = ref(null)

const reduced = prefersReducedMotion()
const TICK_MS = reduced ? 240 : 130

const snapshot = computed(() => ({
  angle: state.value.angle,
  lastCast: state.value.lastCast,
}))

function nuggetStyle(choice) {
  return {
    left: `${(choice.x ?? 0.5) * 100}%`,
    top: `${(choice.y ?? 0.6) * 100}%`,
  }
}

function move(value) {
  store.send('quiz.act', { type: 'move', value })
}

function cast(index, event) {
  const params = Number.isInteger(index) ? { type: 'cast', index } : { type: 'cast' }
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
    onAction: () => cast(),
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
    <div class="game-meter">
      <span>黃金礦工</span>
      <span class="combo-chip">💰 ${{ state.gold }}</span>
    </div>
    <p class="prompt prompt--card">
      <span class="prompt-face">{{ faceLabel(state.question.promptFace) }}</span>
      <span class="prompt-text">{{ state.question.prompt }}</span>
    </p>
    <div class="miner-stage">
      <PhaserStage fill :factory="createMinerScene" :state="snapshot" />
      <div class="miner-vein">
        <button
          v-for="(choice, at) in state.question.choices"
          :key="at"
          class="miner-nugget"
          :class="{
            'miner-nugget--gem': choice.ore === 'gem',
            'miner-nugget--aimed': state.aimedIndex === at && state.phase === 'play',
            'miner-nugget--hint': effect?.kind === 'index' && effect.index === at,
            'miner-nugget--mined': state.phase === 'correct' && state.minedIndex === at,
            'miner-nugget--wrong': (state.wrongIndices ?? []).includes(at),
          }"
          :style="nuggetStyle(choice)"
          type="button"
          :disabled="state.phase !== 'play' || (state.wrongIndices ?? []).includes(at)"
          @click="cast(at, $event)"
        >
          <span class="miner-ore" aria-hidden="true">{{ choice.ore === 'gem' ? '💎' : '🪙' }}</span>
          <span class="miner-nugget-text">{{ choice.text }}</span>
          <span v-if="state.phase === 'correct' && state.minedIndex === at" class="miner-mark" aria-hidden="true">✓</span>
          <span v-else-if="(state.wrongIndices ?? []).includes(at)" class="miner-mark miner-mark--wrong" aria-hidden="true">✗</span>
        </button>
      </div>
    </div>
    <div class="arcade-controls">
      <button class="button ghost arcade-btn" type="button" aria-label="鉤索左擺" @click="move('left')">◀</button>
      <button class="button primary arcade-btn arcade-btn--fire" type="button" @click="cast(undefined, $event)">⛏️ 放鉤！</button>
      <button class="button ghost arcade-btn" type="button" aria-label="鉤索右擺" @click="move('right')">▶</button>
    </div>
  </div>
</template>
