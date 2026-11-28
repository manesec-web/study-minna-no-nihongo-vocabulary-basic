<script setup>
import { computed, inject } from 'vue'
import { useQuizFx } from '../../ui/quiz-fx.js'

const store = inject('store')
const fx = useQuizFx()
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)

function tap(index, event) {
  const el = event?.currentTarget
  const res = store.send('quiz.tap', { index })
  fx.react(el, res)
}
</script>

<template>
  <div class="board">
    <p class="quiz-mode-hint">第 {{ state.index + 1 }} / {{ state.total }} 題 ・ 6 張卡片中有 1 張的讀音被改了一個假名，點出它。</p>
    <div class="oddone-grid">
      <button
        v-for="(card, at) in state.cards"
        :key="at"
        class="oddone-group spottypo-card"
        :class="{
          'oddone-group--hint': effect?.kind === 'index' && effect.index === at,
          'oddone-group--picked-wrong': (state.wrongIndices ?? []).includes(at),
        }"
        type="button"
        :disabled="state.phase !== 'ask' || (state.wrongIndices ?? []).includes(at)"
        @click="tap(at, $event)"
      >
        <strong>{{ card.kanji }}</strong>
        <span class="spottypo-kana">{{ card.kana }}</span>
        <span>{{ card.zh }}</span>
        <span v-if="(state.wrongIndices ?? []).includes(at)" class="choice-mark choice-mark--wrong" aria-hidden="true">✗</span>
      </button>
    </div>
  </div>
</template>
