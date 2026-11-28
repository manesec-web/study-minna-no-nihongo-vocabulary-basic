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
    <p class="prompt prompt--card">
      <span class="prompt-text">{{ state.prompt }}</span>
    </p>
    <p class="fillblank-word">
      <template v-for="(ch, at) in state.chars" :key="at">
        <span v-if="at === state.blankAt" class="fillblank-tile fillblank-tile--blank">＿</span>
        <span v-else class="fillblank-tile">{{ ch }}</span>
      </template>
    </p>
    <div class="fillblank-options">
      <button
        v-for="(option, at) in state.options"
        :key="at"
        class="choice"
        :class="{
          'choice--hint': effect?.kind === 'choice' && effect.index === at,
          'choice--picked-wrong': (state.wrongIndices ?? []).includes(at),
        }"
        type="button"
        :disabled="state.phase !== 'ask' || (state.wrongIndices ?? []).includes(at)"
        @click="choose(at, $event)"
      >
        <span>{{ option }}</span>
        <span v-if="(state.wrongIndices ?? []).includes(at)" class="choice-mark choice-mark--wrong" aria-hidden="true">✗</span>
      </button>
    </div>
  </div>
</template>
