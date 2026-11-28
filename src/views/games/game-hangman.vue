<script setup>
import { computed, inject } from 'vue'
import KanaPad from '../../components/KanaPad.vue'
import PhaserStage from '../../components/PhaserStage.vue'
import { createHangmanScene } from '../../study/quiz/phaser/scenes/HangmanScene.js'
import { useQuizFx } from '../../ui/quiz-fx.js'

const store = inject('store')
const fx = useQuizFx()
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)

const snapshot = computed(() => ({
  wrong: state.value.wrong,
  maxWrong: state.value.maxWrong,
  correct: state.value.guessed.filter((ch) => state.value.target.includes(ch)).length,
  done: state.value.phase === 'done',
  cleared: props.round.cleared,
}))

function guess(ch, event) {
  const el = event?.currentTarget
  const res = store.send('quiz.act', { type: 'input', value: ch })
  fx.react(el, res)
}
</script>

<template>
  <div class="board">
    <PhaserStage :factory="createHangmanScene" :state="snapshot" :height="190" />
    <p class="prompt prompt--card">
      <span class="prompt-text">{{ state.clue }}</span>
    </p>
    <p class="fillblank-word hangman-word">
      <template v-for="(ch, at) in state.target" :key="at">
        <span class="hangman-slot" :class="{ 'hangman-slot--open': state.guessed.includes(ch) }">{{ state.guessed.includes(ch) ? ch : '＿' }}</span>
      </template>
    </p>
    <p class="reaction-progress">第 {{ state.index + 1 }} / {{ state.total }} 題 ・ 錯誤 {{ state.wrong }}/{{ state.maxWrong }}</p>
    <p v-if="effect?.kind === 'letter'" class="quiz-hint-text">提示：其中一個假名是「{{ effect.letter }}」</p>
    <KanaPad
      :disabled="state.phase !== 'play'"
      :extra-chars="state.target"
      :used-chars="state.guessed"
      :wrong-char="state.wrongAt"
      :hint-char="effect?.kind === 'letter' ? effect.letter : null"
      @input="guess"
    />
  </div>
</template>
