<script setup>
import { computed, inject } from 'vue'
import KanaPad from '../../components/KanaPad.vue'
import { useQuizFx } from '../../ui/quiz-fx.js'

const store = inject('store')
const fx = useQuizFx()
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)

const extraChars = computed(() => {
  const rows = state.value.layout?.cells ?? []
  const chars = []
  for (const row of rows) {
    for (const cell of row) {
      if (cell.char) chars.push(cell.char)
    }
  }
  return chars
})

function hintedCell(row, col) {
  const e = effect.value
  return e?.kind === 'cells' && Array.isArray(e.cells) &&
    e.cells.some((cell) => cell.row === row && cell.col === col)
}

function tap(row, col) {
  store.send('quiz.act', { type: 'tap', value: { row, col } })
}

function input(ch) {
  store.send('quiz.act', { type: 'input', value: ch })
}

function backspace() {
  store.send('quiz.act', { type: 'backspace' })
}

function check(event) {
  const el = event?.currentTarget
  const res = store.send('quiz.act', { type: 'check' })
  fx.react(el, res)
}

function hintText() {
  const sel = state.value.selected
  if (!sel || !state.value.layout) return '點擊格子查看中文提示'
  const cell = state.value.layout.cells[sel.row][sel.col]
  if (!cell || !cell.words.length) return '點擊格子查看中文提示'
  return cell.words.map((w) => state.value.layout.words[w].zh).join(' / ')
}
</script>

<template>
  <div class="board" v-if="state.layout">
    <p v-if="state.boardTotal > 1" class="reaction-progress">第 {{ state.boardIndex + 1 }} / {{ state.boardTotal }} 輪</p>
    <p class="crossword-hint crossword-hint--card">{{ hintText() }}</p>
    <div
      class="crossword-grid"
      :style="{ gridTemplateColumns: `repeat(${state.layout.cells[0].length}, 1fr)` }"
    >
      <template v-for="(row, r) in state.layout.cells" :key="r">
        <button
          v-for="(cell, c) in row"
          :key="c"
          class="crossword-cell"
          :class="{
            'crossword-cell--empty': !cell.char,
            'crossword-cell--selected': state.selected && state.selected.row === r && state.selected.col === c,
            'crossword-cell--correct': cell.correct,
            'crossword-cell--hint': hintedCell(r, c),
          }"
          type="button"
          :disabled="!cell.char"
          @click="tap(r, c)"
        >
          {{ cell.filled ?? '' }}
        </button>
      </template>
    </div>
    <div class="wordle-toolbar">
      <button class="button ghost" type="button" @click="backspace">退格</button>
      <button class="button primary" type="button" @click="check($event)">檢查完成</button>
    </div>
    <KanaPad :disabled="state.phase !== 'play'" :extra-chars="extraChars" @input="input" />
  </div>
</template>
