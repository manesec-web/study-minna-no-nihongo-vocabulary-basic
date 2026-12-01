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

function revealedCorrectCell(row, col) {
  const e = effect.value
  if (e?.kind !== 'correct-cells' || !Array.isArray(e.cells)) return false
  const cell = state.value.layout?.cells?.[row]?.[col]
  if (!cell || !cell.char || cell.filled !== cell.char) return false
  return e.cells.some((entry) => entry.row === row && entry.col === col)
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
  if (state.value.submitStatus === 'fail') fx.missEl(el)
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
            'crossword-cell--correct': revealedCorrectCell(r, c),
          }"
          type="button"
          :disabled="!cell.char"
          @click="tap(r, c)"
        >
          {{ cell.filled ?? '' }}
        </button>
      </template>
    </div>
    <p
      v-if="state.submitStatus"
      class="crossword-status"
      :class="`crossword-status--${state.submitStatus}`"
    >
      {{ state.submitStatus === 'success' ? '成功' : '失敗' }}
    </p>
    <p v-if="effect?.kind === 'correct-cells' && effect.cells.length === 0" class="quiz-hint-text">目前尚無符合的格子</p>
    <div class="wordle-toolbar">
      <button class="button ghost" type="button" @click="backspace">退格</button>
      <button class="button primary" type="button" @click="check($event)">提交</button>
    </div>
    <KanaPad :disabled="state.phase !== 'play'" :extra-chars="extraChars" @input="input" />
  </div>
</template>
