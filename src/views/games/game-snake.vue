<script setup>
import { computed, inject, onBeforeUnmount, onMounted, ref } from 'vue'
import { attachDirectionInput } from '../../study/quiz/direction-input.js'
import { COLS, ROWS } from '../../study/quiz/games/game-snake.js'
import { createRespawnTimers } from '../../study/quiz/respawn-timer.js'
import PhaserStage from '../../components/PhaserStage.vue'
import { createSnakeScene } from '../../study/quiz/phaser/scenes/SnakeScene.js'

const store = inject('store')
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)
const boardEl = ref(null)

// Presentation timing only: the tick cadence and the 1s wait before a wrong
// kana is re-placed. Both rules live in game-snake.js; this file only times
// the dispatches.
const TICK_MS = 400

function currentWord() {
  return state.value.queue[state.value.position]
}

// The kana eaten so far of the current word, then one underline per kana left.
const progress = computed(() => {
  const word = currentWord()
  const chars = Array.from(word?.inputKana ?? word?.kana ?? '')
  return chars.map((ch, at) => (at < state.value.targetIndex ? ch : '＿')).join('')
})

// What the stage draws: the serpent, the food beacon, the hint ring, and a
// compact map of which cells hold a kana (2 = a kana of the current word).
const snapshot = computed(() => ({
  snake: [...state.value.snake],
  dir: state.value.dir,
  foodAt: state.value.foodAt,
  hintAt: effect.value?.kind === 'index' ? effect.value.index : null,
  cells: state.value.grid.map((cell) => (cell ? (cell.target ? 2 : 1) : 0)),
  position: state.value.position,
  tickMs: TICK_MS,
}))

function dir(value) {
  store.send('quiz.act', { type: 'dir', value })
}

let timer = null
let detachInput = () => {}
let respawns = null
onMounted(() => {
  timer = setInterval(() => {
    if (state.value.phase !== 'play') return
    const result = store.send('quiz.act', { type: 'tick' })
    if (result?.ok && result.result?.event?.respawn) respawns.schedule()
  }, TICK_MS)
  detachInput = attachDirectionInput(boardEl.value, (value) => dir(value))
  respawns = createRespawnTimers({ send: (id, params) => store.send(id, params) })
})
onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
  timer = null
  detachInput()
  if (respawns) respawns.cancel()
  respawns = null
})
</script>

<template>
  <div ref="boardEl" class="board snake-board">
    <p class="prompt prompt--card">
      <span class="prompt-text">{{ currentWord().zh }}</span>
    </p>
    <p class="quiz-mode-hint snake-progress">依順序吃出讀音：{{ progress }}</p>
    <div class="snake-stage">
      <PhaserStage fill :factory="createSnakeScene" :state="snapshot" />
      <div
        class="snake-grid"
        :style="{ '--snake-cols': COLS, '--snake-rows': ROWS }"
      >
        <div
          v-for="(cell, at) in state.grid"
          :key="at"
          class="snake-cell"
          :class="{
            'snake-cell--empty': !cell,
            'snake-cell--kana': cell,
            'snake-cell--head': state.snake[0] === at,
            'snake-cell--body': state.snake.includes(at) && state.snake[0] !== at,
            'snake-cell--food': at === state.foodAt,
            'snake-cell--hint': effect?.kind === 'index' && effect.index === at,
          }"
        >
          {{ cell ? cell.char : '' }}
        </div>
      </div>
    </div>
    <div class="snake-pad">
      <span></span>
      <button class="button ghost" type="button" aria-label="上" @click="dir('up')">↑</button>
      <span></span>
      <button class="button ghost" type="button" aria-label="左" @click="dir('left')">←</button>
      <span></span>
      <button class="button ghost" type="button" aria-label="右" @click="dir('right')">→</button>
      <span></span>
      <button class="button ghost" type="button" aria-label="下" @click="dir('down')">↓</button>
      <span></span>
    </div>
  </div>
</template>
