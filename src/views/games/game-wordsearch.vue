<script setup>
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { arrowCell, lineCells } from '../../study/quiz/games/game-wordsearch.js'
import { useQuizFx } from '../../ui/quiz-fx.js'

const store = inject('store')
const fx = useQuizFx()
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)

const gridEl = ref(null)
const dragStart = ref(null)
const dragCells = ref([])
const foundCells = ref([])
const cursor = ref(0)

watch(
  () => state.value.boardIndex,
  () => {
    foundCells.value = []
    dragCells.value = []
    dragStart.value = null
  },
)

function tap(index) {
  const prevStart = state.value.selStart
  const prevFound = state.value.found.length
  const res = store.send('quiz.tap', { index })
  if (state.value.found.length > prevFound && prevStart != null) {
    const cells = lineCells(prevStart, index) ?? []
    foundCells.value = [...new Set([...foundCells.value, ...cells])]
    const buttons = gridEl.value?.querySelectorAll('.wordsearch-cell')
    if (buttons && cells.length) {
      const mid = buttons[cells[Math.floor(cells.length / 2)]]
      fx.react(mid, res)
    }
  }
}

function indexFromPoint(clientX, clientY) {
  const el = document.elementFromPoint(clientX, clientY)
  const cell = el?.closest?.('.wordsearch-cell')
  return cell ? Number(cell.dataset.index) : null
}

function onDocMove(event) {
  if (dragStart.value == null) return
  const index = indexFromPoint(event.clientX, event.clientY)
  if (index != null) {
    dragCells.value = lineCells(dragStart.value, index) ?? [dragStart.value]
  }
}

function onDocUp(event) {
  const index = indexFromPoint(event.clientX, event.clientY)
  if (dragStart.value != null && index != null) tap(index)
  dragStart.value = null
  dragCells.value = []
  document.removeEventListener('pointermove', onDocMove)
  document.removeEventListener('pointerup', onDocUp)
  document.removeEventListener('pointercancel', onDocUp)
}

function pointerDown(event, index) {
  event.preventDefault()
  dragStart.value = index
  dragCells.value = [index]
  tap(index)
  document.addEventListener('pointermove', onDocMove)
  document.addEventListener('pointerup', onDocUp)
  document.addEventListener('pointercancel', onDocUp)
}

function onKeydown(event) {
  if (event.key.startsWith('Arrow')) {
    event.preventDefault()
    cursor.value = arrowCell(cursor.value, event.key)
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    tap(cursor.value)
  }
}

function isPreview(at) {
  return dragCells.value.includes(at)
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.removeEventListener('pointermove', onDocMove)
  document.removeEventListener('pointerup', onDocUp)
  document.removeEventListener('pointercancel', onDocUp)
})
</script>

<template>
  <div class="board" v-if="state.layout">
    <p v-if="state.boardTotal > 1" class="reaction-progress">第 {{ state.boardIndex + 1 }} / {{ state.boardTotal }} 輪</p>
    <p class="quiz-mode-hint">在 7×7 盤上找出中文線索對應的假名（可直可橫）。可拖曳劃線、點起點再點終點，或方向鍵＋Enter。</p>
    <div class="wordsearch-clues">
      <span
        v-for="(word, at) in state.layout.words"
        :key="at"
        class="wordsearch-clue"
        :class="{ 'wordsearch-clue--found': state.found.includes(at) }"
        :data-kana="word.kana"
      >
        {{ word.zh }}
      </span>
    </div>
    <div ref="gridEl" class="wordsearch-grid">
      <button
        v-for="(ch, at) in state.layout.grid"
        :key="at"
        class="wordsearch-cell"
        :class="{
          'wordsearch-cell--start': state.selStart === at,
          'wordsearch-cell--preview': isPreview(at),
          'wordsearch-cell--found': foundCells.includes(at),
          'wordsearch-cell--hint': effect?.kind === 'cells' && effect.cells.includes(at),
        }"
        type="button"
        :data-index="at"
        @pointerdown="pointerDown($event, at)"
      >
        {{ ch }}
      </button>
    </div>
  </div>
</template>
