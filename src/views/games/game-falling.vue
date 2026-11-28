<script setup>
import { computed, inject, onBeforeUnmount, onMounted, ref } from 'vue'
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

// Which cannon the player last fired, so the stage can aim the laser.
const shotN = ref(0)
const shotIndex = ref(0)

const snapshot = computed(() => ({
  key: state.value.position,
  active: state.value.phase === 'play' && Boolean(state.value.meteor),
  lane: state.value.meteor?.lane ?? 2,
  y: state.value.meteor?.y ?? 0,
  hit: state.value.hit,
  shotN: shotN.value,
  shotIndex: shotIndex.value,
  tickMs: TICK_MS,
}))

const plateStyle = computed(() => ({
  left: `${laneX(state.value.meteor?.lane) * 100}%`,
  top: `${laneY(state.value.meteor?.y) * 100}%`,
  transitionDuration: reduced ? '1ms' : `${TICK_MS}ms`,
}))

function meteorText() {
  const word = props.round.faces?.[state.value.meteor?.word]
  return word && state.value.meteor ? faceOf(word, state.value.meteor.face) : ''
}

function shoot(index, event) {
  const el = event?.currentTarget
  shotIndex.value = index
  shotN.value += 1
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
        v-if="state.meteor"
        :key="state.position"
        class="falling-meteor"
        :style="plateStyle"
      >
        {{ meteorText() }}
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
