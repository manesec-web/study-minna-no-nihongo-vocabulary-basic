<script setup>
import { computed, inject } from 'vue'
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
    <div class="hangman-pad">
      <button
        v-for="(ch, at) in state.pad"
        :key="`${state.index}-${at}-${ch}`"
        class="wordle-key"
        :class="{
          'wordle-key--used': state.guessed.includes(ch),
          'wordle-key--wrong': state.wrongAt === ch,
          'wordle-key--hint': effect?.kind === 'letter' && effect.letter === ch,
        }"
        type="button"
        :disabled="state.phase !== 'play' || state.guessed.includes(ch)"
        @click="guess(ch, $event)"
      >
        {{ ch }}
      </button>
    </div>
  </div>
</template>
