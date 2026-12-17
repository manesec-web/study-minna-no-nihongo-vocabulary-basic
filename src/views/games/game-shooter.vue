<script setup>
import { computed, inject, onBeforeUnmount, onMounted, ref } from 'vue'
import { createVisibilityInterval } from '../../study/quiz/visibility-interval.js'
import { attachHorizontalInput } from '../../study/quiz/horizontal-input.js'
import PhaserStage from '../../components/PhaserStage.vue'
import {
  createShooterScene,
  shooterLaneX,
  shooterWaveY,
} from '../../study/quiz/phaser/scenes/ShooterScene.js'
import { prefersReducedMotion } from '../../study/quiz/phaser/loader.js'
import { useQuizFx } from '../../ui/quiz-fx.js'

const store = inject('store')
const fx = useQuizFx()
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)
const boardEl = ref(null)

const reduced = prefersReducedMotion()
const TICK_MS = reduced ? 1300 : 750

const targetZh = computed(() => props.round.faces?.[state.value.targetWord]?.zh ?? '')

const snapshot = computed(() => ({
  active: state.value.phase === 'play',
  playerLane: state.value.playerLane,
  waveY: state.value.waveY,
  enemies: (state.value.enemies ?? []).map((e) => ({ id: e.id, lane: e.lane })),
  lastShot: state.value.lastShot,
  lastImpact: state.value.lastImpact,
  tickMs: TICK_MS,
}))

function enemyStyle(enemy) {
  return {
    left: `${shooterLaneX(enemy.lane) * 100}%`,
    top: `${shooterWaveY(state.value.waveY) * 100}%`,
    transitionDuration: reduced ? '1ms' : `${TICK_MS}ms`,
  }
}

function move(value) {
  store.send('quiz.act', { type: 'move', value })
}

function shoot(event) {
  const res = store.send('quiz.act', { type: 'shoot' })
  fx.react(event?.currentTarget ?? boardEl.value, res)
}

function tapLane(lane) {
  store.send('quiz.act', { type: 'move', value: lane })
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
    onAction: () => shoot(),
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
      <span class="prompt-face">中文目標</span>
      <span class="prompt-text">{{ targetZh }}</span>
    </p>
    <div class="shooter-stage">
      <PhaserStage fill :factory="createShooterScene" :state="snapshot" />
      <div class="shooter-lanes">
        <button
          v-for="lane in 5"
          :key="lane"
          class="shooter-lane-hit"
          :class="{ 'shooter-lane-hit--active': state.playerLane === lane - 1 }"
          type="button"
          :aria-label="`第 ${lane} 航道`"
          @click="tapLane(lane - 1)"
        ></button>
      </div>
      <div
        v-for="enemy in state.enemies"
        :key="enemy.id"
        class="shooter-enemy"
        :class="{
          'shooter-enemy--danger': state.waveY > 65,
          'shooter-enemy--hint': effect?.kind === 'index' && effect.index === enemy.lane,
        }"
        :style="enemyStyle(enemy)"
      >
        {{ enemy.text }}
      </div>
    </div>
    <div class="arcade-controls">
      <button class="button ghost arcade-btn" type="button" aria-label="向左移動" @click="move('left')">◀</button>
      <button class="button primary arcade-btn arcade-btn--fire" type="button" @click="shoot($event)">發射雷射</button>
      <button class="button ghost arcade-btn" type="button" aria-label="向右移動" @click="move('right')">▶</button>
    </div>
  </div>
</template>
