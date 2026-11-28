<script setup>
import { computed, inject } from 'vue'
import { faceLabel } from '../../study/quiz/faces.js'
import PhaserStage from '../../components/PhaserStage.vue'
import { createBossScene } from '../../study/quiz/phaser/scenes/BossScene.js'
import { useQuizFx } from '../../ui/quiz-fx.js'

const store = inject('store')
const fx = useQuizFx()
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)

// The Phaser stage gets only what it draws: boss health, mood, and streak.
const snapshot = computed(() => ({
  hp: state.value.hp,
  maxHp: state.value.maxHp,
  phase: state.value.phase,
  modifier: state.value.modifier,
  streak: props.round.streak,
  wrongCount: state.value.wrongCount ?? 0,
}))

function choose(index, event) {
  const el = event?.currentTarget
  const res = store.send('quiz.choose', { index })
  fx.react(el, res)
}
</script>

<template>
  <div class="board">
    <PhaserStage :factory="createBossScene" :state="snapshot" :height="190" />
    <div class="hp-row">
      <div class="hp-track">
        <div class="hp-ghost" :style="{ width: `${(state.hp / state.maxHp) * 100}%` }"></div>
        <div class="hp-fill" :style="{ width: `${(state.hp / state.maxHp) * 100}%` }"></div>
      </div>
      <span class="hp-text">{{ state.hp }}/{{ state.maxHp }}</span>
    </div>
    <span v-if="state.modifier === 'short'" class="modifier">短時</span>
    <p class="prompt prompt--card">
      <span class="prompt-face">{{ faceLabel(state.question.promptFace) }}</span>
      <span class="prompt-text">{{ state.question.prompt }}</span>
    </p>
    <div class="choice-grid">
      <button
        v-for="(choice, at) in state.question.choices"
        :key="at"
        class="choice choice--with-mark"
        :class="{
          'choice--hint': effect?.kind === 'choice' && effect.index === at,
          'choice--picked-correct': state.phase === 'correct' && state.chosenIndex === at,
          'choice--picked-wrong': (state.wrongIndices ?? []).includes(at),
        }"
        type="button"
        :data-correct="choice.correct"
        :disabled="state.phase !== 'ask' || (state.wrongIndices ?? []).includes(at)"
        @click="choose(at, $event)"
      >
        <span class="choice-badge" aria-hidden="true">{{ String.fromCharCode(65 + at) }}</span>
        <span class="choice-text">{{ choice.text }}</span>
        <span v-if="state.phase === 'correct' && state.chosenIndex === at" class="choice-mark" aria-hidden="true">✓</span>
        <span v-else-if="(state.wrongIndices ?? []).includes(at)" class="choice-mark choice-mark--wrong" aria-hidden="true">✗</span>
      </button>
    </div>
  </div>
</template>
