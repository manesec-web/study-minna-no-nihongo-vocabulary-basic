<script setup>
import { computed, inject, onBeforeUnmount, onMounted } from 'vue'
import KanaPad from '../../components/KanaPad.vue'
import { toHiragana } from '../../dict/ruby.js'
import { attachKeyboard } from '../../study/quiz/keyboard.js'
import { isPadChar } from '../../study/quiz/kana-pad.js'
import { useQuizFx } from '../../ui/quiz-fx.js'

const store = inject('store')
const fx = useQuizFx()
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)

const extraChars = computed(() => Array.from(state.value.target ?? ''))

const keyStates = computed(() => {
  const rank = { muted: 1, yellow: 2, green: 3 }
  const map = Object.create(null)
  for (const guess of state.value.guesses ?? []) {
    const chars = Array.from(guess.text)
    chars.forEach((ch, idx) => {
      const color = guess.colors[idx]
      if (!map[ch] || (rank[color] ?? 0) > (rank[map[ch]] ?? 0)) map[ch] = color
    })
  }
  return map
})

function input(ch) {
  store.send('quiz.act', { type: 'input', value: ch })
}

function backspace() {
  store.send('quiz.act', { type: 'backspace' })
}

function submit(event) {
  const el = event?.currentTarget
  const res = store.send('quiz.act', { type: 'submit' })
  fx.react(el, res)
}

let detach = () => {}
onMounted(() => {
  detach = attachKeyboard({
    onChar: (ch) => {
      const normalized = toHiragana(ch)
      if (isPadChar(normalized, extraChars.value)) input(normalized)
    },
    onBackspace: backspace,
    onSubmit: () => submit(null),
  })
})
onBeforeUnmount(() => detach())
</script>

<template>
  <div class="board">
    <p class="quiz-mode-hint">第 {{ state.index + 1 }} / {{ state.total }} 題 ・ 猜 {{ state.length }} 個假名，最多 {{ state.maxGuesses }} 次。</p>
    <p v-if="effect?.kind === 'letter'" class="quiz-hint-text">提示：第一個假名是「{{ effect.letter }}」</p>
    <div class="wordle-rows">
      <div v-for="(guess, g) in state.guesses" :key="g" class="wordle-row">
        <span
          v-for="(ch, i) in Array.from(guess.text)"
          :key="i"
          class="wordle-cell"
          :class="`wordle-cell--${guess.colors[i]}`"
        >{{ ch }}</span>
      </div>
      <div class="wordle-row">
        <span
          v-for="i in state.length"
          :key="`cur-${i}`"
          class="wordle-cell"
          :class="{
            'wordle-cell--filled': Boolean(Array.from(state.input)[i - 1]),
            'wordle-cell--active': i - 1 === Array.from(state.input).length,
          }"
        >{{ Array.from(state.input)[i - 1] ?? '' }}</span>
      </div>
    </div>
    <div class="wordle-toolbar">
      <button class="button ghost" type="button" :disabled="state.phase !== 'play'" @click="backspace">退格</button>
      <button class="button primary" type="button" :disabled="state.phase !== 'play'" @click="submit($event)">送出</button>
    </div>
    <KanaPad
      :disabled="state.phase !== 'play'"
      :extra-chars="extraChars"
      :key-states="keyStates"
      :hint-char="effect?.kind === 'letter' ? effect.letter : null"
      @input="input"
    />
  </div>
</template>
