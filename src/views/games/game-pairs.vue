<script setup>
import { computed, inject, onBeforeUnmount, ref, watch } from 'vue'
import { faceOf } from '../../study/quiz/faces.js'
import { useQuizFx } from '../../ui/quiz-fx.js'

const store = inject('store')
const fx = useQuizFx()
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)

const gridEl = ref(null)
const dealStage = ref('up') // 'up' → 'down' → 'play'

function faceText(card) {
  const word = props.round.faces?.[card?.word]
  return word && card ? faceOf(word, card.face) : ''
}

// The opening peek is rule-significant: the 3s bar must finish before play.
// The flip-down wave is decorative, so taps stay ignored until it completes.
function tap(index, event) {
  if (state.value?.locked || dealStage.value !== 'play') return
  const el = event?.currentTarget
  const res = store.send('quiz.tap', { index })
  fx.react(el, res)
}

// Stagger the deal/reveal: a left-to-right, top-to-bottom wave up, then a
// reverse wave as the whole table flips back face-down.
function flipDelay(at) {
  const n = state.value?.cards?.length ?? 0
  if (dealStage.value === 'up') return `${at * 18}ms`
  if (dealStage.value === 'down') return `${(n - 1 - at) * 18}ms`
  return '0ms'
}

let downTimer = null
watch(
  () => state.value?.peek,
  (peek) => {
    if (downTimer) {
      clearTimeout(downTimer)
      downTimer = null
    }
    if (peek) {
      dealStage.value = 'up'
    } else {
      dealStage.value = 'down'
      downTimer = setTimeout(() => {
        dealStage.value = 'play'
      }, 760)
    }
  },
  { immediate: true },
)

// A matched pair gets a lightning arc between the two cards.
const seen = new Set()
watch(
  () => (state.value?.cards ?? []).map((card, at) => (card.matched ? at : -1)).filter((at) => at >= 0).join(','),
  (now) => {
    const current = now ? now.split(',').map(Number) : []
    if (current.length === 0) seen.clear()
    const fresh = current.filter((at) => !seen.has(at))
    current.forEach((at) => seen.add(at))
    if (fresh.length >= 2 && gridEl.value) {
      const els = gridEl.value.querySelectorAll('.pair-card')
      fx.arcEls(els[fresh[0]], els[fresh[1]], { tone: 'success' })
    }
  },
)

onBeforeUnmount(() => {
  if (downTimer) clearTimeout(downTimer)
})
</script>

<template>
  <div class="board board--pairs">
    <div v-if="state.peek" class="pairs-peek" role="timer" aria-label="翻牌預覽倒數">
      <div class="pairs-peek-fill"></div>
    </div>
    <div ref="gridEl" class="pairs-grid">
      <button
        v-for="(card, at) in state.cards"
        :key="at"
        class="pair-card"
        :class="{
          'pair-card--open': card.open || card.matched,
          'pair-card--matched': card.matched,
          'pair-card--flash': card.flash,
          'pair-card--hint': effect?.kind === 'pair' && (effect.a === at || effect.b === at),
          'pair-card--deal-up': state.peek && dealStage === 'up',
          'pair-card--deal-down': !state.peek && dealStage === 'down',
        }"
        :style="{ '--flip-delay': flipDelay(at) }"
        type="button"
        :disabled="card.matched || card.open || state.locked || dealStage !== 'play'"
        @click="tap(at, $event)"
      >
        <span class="pair-card-inner">
          <span class="pair-card-face pair-card-front">?</span>
          <span class="pair-card-face pair-card-back">{{ faceText(card) }}</span>
        </span>
      </button>
    </div>
  </div>
</template>
