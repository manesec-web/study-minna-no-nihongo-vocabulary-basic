<script setup>
import { computed, inject } from 'vue'
import { faceLabel, faceOf } from '../../study/quiz/faces.js'
import { useQuizFx } from '../../ui/quiz-fx.js'

const store = inject('store')
const fx = useQuizFx()
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)

const hitPercent = computed(() => (state.value.total ? Math.round((state.value.hit / state.value.total) * 100) : 0))

function faceText(card) {
  const word = props.round.faces?.[card?.word]
  return word && card ? faceOf(word, card.face) : ''
}

function tap(index, event) {
  const el = event?.currentTarget
  const res = store.send('quiz.tap', { index })
  fx.react(el, res)
}
</script>

<template>
  <div class="board board--reaction">
    <p class="prompt prompt--card" :data-face="state.target.face">
      <span class="prompt-face">{{ faceLabel(state.target.face) }}</span>
      <span class="prompt-text">{{ faceOf(props.round.faces[state.target.word], state.target.face) }}</span>
    </p>
    <div class="meter" role="progressbar" :aria-valuenow="hitPercent" aria-valuemin="0" aria-valuemax="100">
      <div class="meter-fill" :style="{ width: `${hitPercent}%` }"></div>
    </div>
    <p class="reaction-progress">已命中 {{ state.hit }}/{{ state.total }}</p>
    <div class="reaction-grid">
      <button
        v-for="(card, at) in state.cards"
        :key="at"
        class="reaction-card"
        :class="{ 'reaction-card--flash': state.flash === at, 'reaction-card--hint': effect?.kind === 'index' && effect.index === at }"
        type="button"
        :data-word="card.word"
        :data-face="card.face"
        :data-correct="card.word === state.target.word"
        @click="tap(at, $event)"
      >
        {{ faceText(card) }}
      </button>
    </div>
  </div>
</template>
