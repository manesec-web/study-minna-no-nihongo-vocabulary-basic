<script setup>
import { computed, inject, onBeforeUnmount, onMounted, ref } from 'vue'
import { createVisibilityInterval } from '../../study/quiz/visibility-interval.js'
import { attachHorizontalInput } from '../../study/quiz/horizontal-input.js'
import PhaserStage from '../../components/PhaserStage.vue'
import {
  catcherAppleY,
  catcherLaneX,
  createCatcherScene,
} from '../../study/quiz/phaser/scenes/CatcherScene.js'
import { prefersReducedMotion } from '../../study/quiz/phaser/loader.js'

const store = inject('store')
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)
const boardEl = ref(null)

const reduced = prefersReducedMotion()
const TICK_MS = reduced ? 1050 : 520

const currentWord = computed(() => state.value.queue?.[state.value.position] ?? {})
const progress = computed(() => {
  const chars = Array.from(currentWord.value?.inputKana ?? currentWord.value?.kana ?? '')
  return chars.map((ch, at) => (at < (state.value.charIndex ?? 0) ? ch : '＿')).join(' ')
})

const snapshot = computed(() => ({
  active: state.value.phase === 'play',
  playerLane: state.value.playerLane,
  apples: (state.value.apples ?? []).map((a) => ({ id: a.id, lane: a.lane, y: a.y })),
  lastCatch: state.value.lastCatch,
  tickMs: TICK_MS,
}))

function appleStyle(apple) {
  return {
    left: `${catcherLaneX(apple.lane) * 100}%`,
    top: `${catcherAppleY(apple.y) * 100}%`,
    transitionDuration: reduced ? '1ms' : `${TICK_MS}ms`,
  }
}

function move(value) {
  store.send('quiz.act', { type: 'move', value })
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
      <span class="prompt-face">中文意思</span>
      <span class="prompt-text">{{ currentWord.zh }}</span>
    </p>
    <p class="quiz-mode-hint catcher-progress">
      接住讀音：{{ progress }}
      <span v-if="effect?.kind === 'kana'" class="catcher-hint-badge">下一個：{{ effect.char }}</span>
    </p>
    <div class="catcher-stage">
      <PhaserStage fill :factory="createCatcherScene" :state="snapshot" />
      <div class="catcher-lanes">
        <button
          v-for="lane in 5"
          :key="lane"
          class="catcher-lane-hit"
          :class="{ 'catcher-lane-hit--active': state.playerLane === lane - 1 }"
          type="button"
          :aria-label="`移至第 ${lane} 格`"
          @click="move(lane - 1)"
        ></button>
      </div>
      <div
        v-for="apple in state.apples"
        :key="apple.id"
        class="catcher-apple"
        :class="{
          'catcher-apple--hint': effect?.kind === 'kana' && apple.char === effect.char,
        }"
        :style="appleStyle(apple)"
      >
        {{ apple.char }}
      </div>
    </div>
    <div class="arcade-controls arcade-controls--two">
      <button class="button ghost arcade-btn" type="button" aria-label="向左移動" @click="move('left')">◀ 向左</button>
      <button class="button ghost arcade-btn" type="button" aria-label="向右移動" @click="move('right')">向右 ▶</button>
    </div>
  </div>
</template>
