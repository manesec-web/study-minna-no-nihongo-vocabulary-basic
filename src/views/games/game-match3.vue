<script setup>
import { computed, inject, ref, watch } from 'vue'
import { faceOf } from '../../study/quiz/faces.js'
import { cellFontClass } from '../../study/quiz/cell-font.js'
import { useQuizFx } from '../../ui/quiz-fx.js'

const store = inject('store')
const fx = useQuizFx()
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)

const gridEl = ref(null)

function faceText(cell) {
  const word = props.round.faces?.[cell?.word]
  return word && cell ? faceOf(word, cell.face) : ''
}

function tap(index) {
  if (state.value?.locked) return
  store.send('quiz.tap', { index })
}

// A cleared group shatters: a burst on every tile in it, and a combo callout.
watch(
  () => state.value?.phase,
  (phase) => {
    if (phase !== 'clear' || !gridEl.value) return
    const els = gridEl.value.querySelectorAll('.match3-cell')
    const pending = state.value.pending ?? []
    for (const at of pending) fx.burstEl(els[at], { count: 8, spread: 90, tone: pending.length >= 4 ? 'gold' : 'accent' })
    const last = els[pending[pending.length - 1]]
    fx.floatEl(last, state.value.combo > 1 ? `COMBO ×${state.value.combo}` : `+${pending.length}`, { tone: state.value.combo > 1 ? 'fire' : 'gold' })
  },
)
</script>

<template>
  <div class="board board--match3">
    <div class="game-meter">
      <span>已消除 {{ state.clearCount }} / {{ state.targetClears }} 組</span>
      <span v-if="state.combo > 1" class="combo-chip">COMBO ×{{ state.combo }}</span>
    </div>
    <p class="quiz-mode-hint">
      點相鄰的 3 張或以上同一單詞即可消除（日文、中文、假名都算同一詞）；消除 {{ state.targetClears }} 組完成本回合
    </p>
    <div ref="gridEl" class="match3-grid">
      <button
        v-for="(cell, at) in state.cells"
        :key="cell.key"
        class="match3-cell"
        :class="{
          'match3-cell--selected': cell.selected,
          'match3-cell--hint': effect?.kind === 'cells' && effect.cells.includes(at),
          'match3-cell--clearing': state.phase === 'clear' && state.pending.includes(at),
          'match3-cell--drop': cell.fresh,
          [cellFontClass(faceText(cell))]: true,
        }"
        :style="{ '--drop-delay': (at % 5) * 45 + 'ms' }"
        type="button"
        :disabled="cell.cleared"
        :data-word="cell.word"
        @click="tap(at)"
      >
        <span v-if="!cell.cleared">{{ faceText(cell) }}</span>
      </button>
    </div>
  </div>
</template>
