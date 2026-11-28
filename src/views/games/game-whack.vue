<script setup>
import { computed, inject, onBeforeUnmount, onMounted, ref } from 'vue'
import { faceOf } from '../../study/quiz/faces.js'
import { createVisibilityInterval } from '../../study/quiz/visibility-interval.js'
import PhaserStage from '../../components/PhaserStage.vue'
import { createWhackScene } from '../../study/quiz/phaser/scenes/WhackScene.js'
import { useQuizFx } from '../../ui/quiz-fx.js'

const store = inject('store')
const fx = useQuizFx()
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)

// Tap outcomes the stage animates (a mallet on a hit, a puff on a wrong tap).
const hitN = ref(0)
const wrongN = ref(0)
const hitIndex = ref(null)
const wrongIndex = ref(null)

const snapshot = computed(() => ({
  visible: state.value.holes.map((hole) => Boolean(hole.visible)),
  hitN: hitN.value,
  wrongN: wrongN.value,
  hitIndex: hitIndex.value,
  wrongIndex: wrongIndex.value,
}))

function holeText(hole) {
  if (!hole.visible) return ''
  const word = props.round.faces?.[hole.word]
  return word ? faceOf(word, hole.face) : ''
}

function targetText() {
  const word = props.round.faces?.[state.value.targetWord]
  return word ? faceOf(word, state.value.face) : ''
}

function tap(index, event) {
  const el = event?.currentTarget
  const res = store.send('quiz.tap', { index })
  const message = res?.ok ? res.result?.event?.message : null
  if (message === '命中' || message === '完成') {
    hitIndex.value = index
    hitN.value += 1
    fx.floatEl(el, '+10', { tone: 'gold' })
  } else if (message === '打錯') {
    wrongIndex.value = index
    wrongN.value += 1
  }
}

let timer = null
onMounted(() => {
  timer = createVisibilityInterval({
    interval: 1000,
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
    <p class="whack-target"><span class="whack-target-label">目標</span>{{ targetText() }}</p>
    <p class="reaction-progress">進度 {{ state.step }}/{{ state.total }} ・ 剩餘 {{ state.remaining }} 秒</p>
    <div class="whack-stage">
      <PhaserStage fill :factory="createWhackScene" :state="snapshot" />
      <div class="whack-grid">
        <button
          v-for="(hole, at) in state.holes"
          :key="at"
          class="whack-hole"
          :class="{
            'whack-hole--visible': hole.visible,
            'whack-hole--hint': effect?.kind === 'index' && effect.index === at,
            'whack-hole--wrong': state.wrongIndex === at,
          }"
          type="button"
          @click="tap(at, $event)"
        >
          <span v-if="hole.visible" class="whack-sign">{{ holeText(hole) }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
