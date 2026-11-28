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
    <p class="quiz-mode-hint">4 組配對中有 1 組配錯，點出那一組。</p>
    <div class="oddone-grid oddone-grid--list">
      <button
        v-for="(group, at) in state.groups"
        :key="at"
        class="oddone-group"
        :class="{
          'oddone-group--hint': effect?.kind === 'index' && effect.index === at,
          'oddone-group--picked-wrong': (state.wrongIndices ?? []).includes(at),
        }"
        type="button"
        :disabled="state.phase !== 'ask' || (state.wrongIndices ?? []).includes(at)"
        @click="tap(at, $event)"
      >
        <em class="oddone-num" aria-hidden="true">{{ String(at + 1).padStart(2, '0') }}</em>
        <strong>{{ group.japanese }}</strong>
        <span>{{ group.chinese }}</span>
        <span v-if="(state.wrongIndices ?? []).includes(at)" class="choice-mark choice-mark--wrong" aria-hidden="true">✗</span>
      </button>
    </div>
  </div>
</template>
