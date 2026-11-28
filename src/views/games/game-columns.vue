<script setup>
import { computed, inject, ref } from 'vue'
import { faceOf } from '../../study/quiz/faces.js'
import { useQuizFx } from '../../ui/quiz-fx.js'

const store = inject('store')
const fx = useQuizFx()
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)

const gridEl = ref(null)

function faceText(card) {
  const word = props.round.faces?.[card?.word]
  return word && card ? faceOf(word, card.face) : ''
}

function tap(index, event) {
  const el = event?.currentTarget
  const leftBefore = state.value.leftSelected
  const res = store.send('quiz.tap', { index })
  const out = fx.react(el, res)
  if (out.kind === 'good' && leftBefore >= 0 && gridEl.value) {
    const leftCards = gridEl.value.querySelectorAll('.column-list:first-child .column-card')
    fx.arcEls(leftCards[leftBefore], el, { tone: 'success' })
  }
}
</script>

<template>
  <div ref="gridEl" class="board columns">
    <div class="column-list">
      <button
        v-for="(card, at) in state.left"
        :key="`left-${at}`"
        class="column-card"
        :class="{ 'column-card--selected': state.leftSelected === at, 'column-card--matched': card.matched, 'column-card--flash': card.flash, 'column-card--hint': effect?.kind === 'pair' && effect.a === at }"
        type="button"
        :disabled="card.matched"
        @click="tap(at, $event)"
      >
        {{ faceText(card) }}
      </button>
    </div>
    <div class="column-list">
      <button
        v-for="(card, at) in state.right"
        :key="`right-${at}`"
        class="column-card"
        :class="{ 'column-card--matched': card.matched, 'column-card--flash': card.flash, 'column-card--hint': effect?.kind === 'pair' && effect.b === at }"
        type="button"
        :disabled="card.matched"
        @click="tap(state.left.length + at, $event)"
      >
        {{ faceText(card) }}
      </button>
    </div>
  </div>
</template>
