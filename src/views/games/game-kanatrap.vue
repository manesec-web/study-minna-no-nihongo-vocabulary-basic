<script setup>
import { computed, inject } from 'vue'
import { useQuizFx } from '../../ui/quiz-fx.js'

const store = inject('store')
const fx = useQuizFx()
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)

function choose(index, event) {
  const el = event?.currentTarget
  const res = store.send('quiz.choose', { index })
  fx.react(el, res)
}
</script>

<template>
  <div class="board">
    <p class="quiz-mode-hint">第 {{ state.index + 1 }} / {{ state.total }} 題：選出正確讀音</p>
    <div class="pips" aria-hidden="true">
      <span
        v-for="n in state.total"
        :key="n"
        class="pip"
        :class="{
          'pip--done': n - 1 < state.index,
          'pip--current': n - 1 === state.index,
        }"
      ></span>
    </div>
    <p class="prompt prompt--card">
      <span class="furigana-prompt">{{ state.prompt }}</span>
    </p>
    <div class="choice-grid">
      <button
        v-for="(option, at) in state.options"
        :key="at"
        class="choice choice--with-mark"
        :class="{
          'choice--hint': effect?.kind === 'choice' && effect.index === at,
          'choice--picked-correct': state.phase === 'correct' && state.chosenIndex === at,
          'choice--picked-wrong': (state.wrongIndices ?? []).includes(at),
        }"
        type="button"
        :disabled="state.phase !== 'ask' || (state.wrongIndices ?? []).includes(at)"
        @click="choose(at, $event)"
      >
        <span class="choice-badge" aria-hidden="true">{{ String.fromCharCode(65 + at) }}</span>
        <span class="choice-text">{{ option }}</span>
        <span v-if="state.phase === 'correct' && state.chosenIndex === at" class="choice-mark" aria-hidden="true">✓</span>
        <span v-else-if="(state.wrongIndices ?? []).includes(at)" class="choice-mark choice-mark--wrong" aria-hidden="true">✗</span>
      </button>
    </div>
  </div>
</template>
