<script setup>
import { computed, inject, onBeforeUnmount, onMounted } from 'vue'
import { faceOf } from '../../study/quiz/faces.js'
import { createVisibilityInterval } from '../../study/quiz/visibility-interval.js'
import PhaserStage from '../../components/PhaserStage.vue'
import { createFallingScene, laneX, laneY } from '../../study/quiz/phaser/scenes/FallingScene.js'
import { prefersReducedMotion } from '../../study/quiz/phaser/loader.js'
import { useQuizFx } from '../../ui/quiz-fx.js'

const store = inject('store')
const fx = useQuizFx()
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)

const reduced = prefersReducedMotion()
const TICK_MS = reduced ? 1400 : 700

const snapshot = computed(() => ({
  active: state.value.phase === 'play',
  meteors: (state.value.meteors ?? []).map((m) => ({ id: m.id, lane: m.lane, y: m.y })),
  lastShot: state.value.lastShot,
  lastImpact: state.value.lastImpact,
  tickMs: TICK_MS,
}))

function plateStyle(meteor) {
  return {
    left: `${laneX(meteor?.lane) * 100}%`,
    top: `${laneY(meteor?.y) * 100}%`,
    transitionDuration: reduced ? '1ms' : `${TICK_MS}ms`,
  }
}

function meteorText(meteor) {
  const word = props.round.faces?.[meteor?.word]
  return word && meteor ? faceOf(word, meteor.face) : ''
}

function shoot(index, event) {
  const el = event?.currentTarget
  const res = store.send('quiz.act', { type: 'shoot', index })
  fx.react(el, res)
}

let timer = null
onMounted(() => {
  timer = createVisibilityInterval({
    interval: TICK_MS,
    callback: () => {
      if (state.value.phase === 'play') store.send('quiz.act', { type: 'tick' })
    },
  })
})
onBeforeUnmount(() => {
  if (timer) timer.stop()
  timer = null
})
</script>

<template>
  <div class="board">
    <div class="falling-lane">
      <PhaserStage fill :factory="createFallingScene" :state="snapshot" />
      <div
        v-for="m in state.meteors"
        :key="m.id"
        class="falling-meteor"
        :class="{ 'falling-meteor--danger': m.y > 65 }"
        :style="plateStyle(m)"
      >
        {{ meteorText(m) }}
      </div>
    </div>
    <div class="falling-cannons">
      <button
        v-for="(cannon, at) in state.cannons"
        :key="at"
        class="falling-cannon"
        :class="{
          'falling-cannon--hint': effect?.kind === 'index' && effect.index === at,
          'falling-cannon--wrong': state.wrongIndex === at,
        }"
        type="button"
        @click="shoot(at, $event)"
      >
        {{ cannon.zh }}
      </button>
    </div>
  </div>
</template>
