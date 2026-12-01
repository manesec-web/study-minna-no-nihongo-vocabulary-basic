<script setup>
import { computed, inject, onBeforeUnmount, ref, watch } from 'vue'
import { faceOf } from '../../study/quiz/faces.js'
import {
  CHECK_FLIP_DELAY_MS,
  CHECK_FX_DELAY_MS,
  CHECK_STAGGER_MS,
  DEAL_FLIGHT_MS,
  DEAL_STAGGER_MS,
  DEAL_TOTAL_MS,
  FLIP_DOWN_MS,
  FLIP_STAGGER_MS,
  MEMORY_HOLD_MS,
  measureDealOffsets,
} from '../../study/quiz/memory-deal.js'
import { prefersReducedMotion } from '../../study/quiz/phaser/loader.js'
import { useQuizFx } from '../../ui/quiz-fx.js'

const store = inject('store')
const fx = useQuizFx()
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const phase = computed(() => state.value?.phase)
const effect = computed(() => props.round.hintEffect)

const slotsEl = ref(null)
const pileEl = ref(null)
const pileStackEl = ref(null)

// How many cards have left the bottom pile during `deal`, plus each slot's
// measured pixel offset from the pile and the 3s hold countdown.
const dealtCount = ref(0)
const dealOffsets = ref([
  { dx: 0, dy: 140, scale: 0.88, rot: -4 },
  { dx: 0, dy: 140, scale: 0.88, rot: 0 },
  { dx: 0, dy: 140, scale: 0.88, rot: 4 },
])
const flippingDown = ref(false)
const checkRevealed = ref(false)
const secondsLeft = ref(3)

const slotCount = computed(() => state.value?.slots?.length ?? 3)
const placedCount = computed(
  () => state.value?.slots?.filter((slot) => slot.placed >= 0).length ?? 0,
)
const pileRemaining = computed(() => {
  if (phase.value === 'stack') return slotCount.value
  if (phase.value === 'deal') return Math.max(0, slotCount.value - dealtCount.value)
  return 0
})

let timers = []

function faceText(slot) {
  const word = props.round.faces?.[slot?.word]
  return word && slot ? faceOf(word, slot.face) : ''
}

function correctText(slot) {
  const word = props.round.faces?.[slot?.word]
  return word && slot ? faceOf(word, 'zh') : ''
}

function placedText(slot) {
  if (!slot || slot.placed < 0) return ''
  return state.value?.choices?.[slot.placed]?.text ?? ''
}

function wordVisible(at) {
  const p = phase.value
  if (p === 'countdown') return true
  if (p === 'deal') return dealtCount.value > at
  return false
}

function cardPresent(at) {
  const p = phase.value
  if (p === 'stack') return false
  if (p === 'deal') return dealtCount.value > at
  return true
}

function slotStyle(at) {
  const offset = dealOffsets.value[at] ?? { dx: 0, dy: 140, scale: 0.88, rot: 0 }
  return {
    '--deal-dx': `${offset.dx}px`,
    '--deal-dy': `${offset.dy}px`,
    '--deal-scale': `${offset.scale ?? 0.88}`,
    '--deal-rot': `${offset.rot ?? 0}deg`,
    '--flip-delay': `${at * FLIP_STAGGER_MS}ms`,
    '--check-delay': `${at * CHECK_STAGGER_MS}ms`,
  }
}

function tapPile() {
  const slotNodes = slotsEl.value?.querySelectorAll('.memory-slot')
  dealOffsets.value = measureDealOffsets(pileStackEl.value ?? pileEl.value, slotNodes, slotCount.value)
  store.send('quiz.tap', { index: 0 })
}

function choose(index) {
  store.send('quiz.choose', { index })
}

function clearTimers() {
  timers.forEach(clearTimeout)
  timers = []
}

watch(
  phase,
  (p) => {
    clearTimers()
    dealtCount.value = 0
    flippingDown.value = false
    checkRevealed.value = false
    secondsLeft.value = 3
    const reduced = prefersReducedMotion()
    const count = slotCount.value
    if (p === 'deal') {
      const stagger = reduced ? 30 : DEAL_STAGGER_MS
      const landDelay = reduced ? 20 : DEAL_FLIGHT_MS
      const total = reduced ? 140 : Math.max(DEAL_TOTAL_MS, (count - 1) * DEAL_STAGGER_MS + DEAL_FLIGHT_MS + 100)
      const dealSlot = (n) => {
        dealtCount.value = n
        timers.push(
          setTimeout(() => {
            const el = slotsEl.value?.querySelectorAll('.memory-slot')?.[n - 1]
            if (el) fx.burstEl(el, { count: 8, spread: 65, tone: 'accent' })
          }, landDelay),
        )
      }
      for (let n = 1; n <= count; n += 1) {
        if (n === 1) dealSlot(1)
        else timers.push(setTimeout(() => dealSlot(n), stagger * (n - 1)))
      }
      timers.push(setTimeout(() => store.send('quiz.next'), total))
    } else if (p === 'countdown') {
      // Rule-significant 3s: keep all three words readable, then flip every
      // card face-down before showing the six choices.
      const flipWait = reduced ? 40 : Math.max(FLIP_DOWN_MS, (count - 1) * FLIP_STAGGER_MS + 440)
      timers.push(setTimeout(() => (secondsLeft.value = 2), 1000))
      timers.push(setTimeout(() => (secondsLeft.value = 1), 2000))
      timers.push(
        setTimeout(() => {
          flippingDown.value = true
          timers.push(setTimeout(() => store.send('quiz.next'), flipWait))
        }, MEMORY_HOLD_MS),
      )
    } else if (p === 'check') {
      const slots = state.value?.slots ?? []
      const allCorrect = slots.every((slot) => slot.correct)
      const allPlaced = slots.every((slot) => slot.placed >= 0)
      const preDelay = reduced || !allPlaced ? 0 : CHECK_FLIP_DELAY_MS
      const fxDelay = reduced ? 0 : CHECK_FX_DELAY_MS
      timers.push(
        setTimeout(() => {
          checkRevealed.value = true
          timers.push(
            setTimeout(() => {
              const els = slotsEl.value?.querySelectorAll('.memory-slot') ?? []
              els.forEach((el, at) => {
                if (state.value?.slots?.[at]?.correct) fx.burstEl(el, { count: 10, spread: 90, tone: 'success' })
                else fx.missEl(el)
              })
              if (allCorrect) fx.floatEl(slotsEl.value, `${count} / ${count} !`, { tone: 'gold', scale: 1.3 })
            }, fxDelay),
          )
          timers.push(setTimeout(() => store.send('quiz.confirm'), allCorrect ? 1300 : 2000))
        }, preDelay),
      )
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => clearTimers())
</script>

<template>
  <div class="board board--memory">
    <p class="memory-status">
      <template v-if="phase === 'stack'">點一下牌堆，依序發牌到三個格子</template>
      <template v-else-if="phase === 'deal'">正在發牌…（{{ dealtCount }}/{{ slotCount }}）</template>
      <template v-else-if="phase === 'countdown'">
        <template v-if="flippingDown">蓋牌準備作答…</template>
        <template v-else>記住這三個單詞（{{ secondsLeft }} 秒後翻轉）</template>
      </template>
      <template v-else-if="phase === 'ask'">依序選出三個中文（{{ placedCount }}/{{ slotCount }}）</template>
      <template v-else-if="phase === 'check'">檢查答案</template>
    </p>

    <div ref="slotsEl" class="memory-slots">
      <div
        v-for="(slot, at) in state.slots"
        :key="at"
        class="memory-slot"
        :class="{
          'memory-slot--waiting': phase === 'stack' || (phase === 'deal' && dealtCount <= at),
          'memory-slot--deal': phase === 'deal' && dealtCount > at,
          'memory-slot--flip-down': phase === 'countdown' && flippingDown,
          'memory-slot--empty': (phase === 'ask' || (phase === 'check' && !checkRevealed)) && slot.placed < 0,
          'memory-slot--filled': (phase === 'ask' || phase === 'check') && slot.placed >= 0,
          'memory-slot--checked': phase === 'check' && checkRevealed,
          'memory-slot--correct': phase === 'check' && checkRevealed && slot.correct,
          'memory-slot--wrong': phase === 'check' && checkRevealed && !slot.correct,
        }"
        :style="slotStyle(at)"
      >
        <span class="memory-slot-base" aria-hidden="true">
          <span class="memory-slot-number">{{ at + 1 }}</span>
        </span>
        <span
          v-if="cardPresent(at)"
          class="memory-card"
          :class="{ 'memory-card--dealing': phase === 'deal' && dealtCount > at }"
        >
          <span
            class="memory-slot-inner"
            :class="{ 'memory-slot-inner--deal-flip': phase === 'deal' && dealtCount > at }"
          >
            <span class="memory-slot-face memory-slot-front">
              <span class="memory-slot-number" aria-hidden="true">{{ at + 1 }}</span>
              <template v-if="wordVisible(at)">{{ faceText(slot) }}</template>
              <template v-else-if="(phase === 'ask' || phase === 'check') && slot.placed >= 0">{{ placedText(slot) }}</template>
            </span>
            <span
              class="memory-slot-face memory-slot-back"
              :class="{ 'memory-slot-back--card': !(phase === 'check' && checkRevealed) }"
            >
              <span class="memory-slot-number" aria-hidden="true">{{ at + 1 }}</span>
              <template v-if="phase === 'check' && checkRevealed">
                <span class="memory-slot-verdict">{{ slot.correct ? '✓' : '✗' }}</span>
                <span v-if="!slot.correct" class="memory-slot-answer">{{ correctText(slot) }}</span>
              </template>
              <span v-else class="memory-card-emblem" aria-hidden="true">?</span>
            </span>
          </span>
        </span>
      </div>
    </div>

    <div v-if="phase === 'stack' || phase === 'deal' || phase === 'countdown'" class="memory-dock">
      <button
        v-if="phase === 'stack' || phase === 'deal'"
        ref="pileEl"
        class="memory-pile"
        :class="{ 'memory-pile--dealing': phase === 'deal' }"
        type="button"
        :disabled="phase === 'deal'"
        aria-label="翻開三張單詞"
        @click="tapPile"
      >
        <span ref="pileStackEl" class="memory-pile-stack" aria-hidden="true">
          <span
            v-for="n in slotCount"
            :key="n"
            class="memory-pile-card"
            :class="{ 'memory-pile-card--dealt': n > pileRemaining }"
          ></span>
        </span>
        <span class="memory-pile-hint">{{ phase === 'deal' ? '發牌中…' : '點一下發牌' }}</span>
      </button>

      <div
        v-else
        class="memory-countdown"
        role="timer"
        aria-label="記憶倒數"
      >
        <div class="memory-countdown-fill"></div>
      </div>
    </div>

    <div
      v-else-if="phase === 'ask' || phase === 'check'"
      class="choice-grid memory-options"
      :class="{ 'memory-options--locked': phase === 'check' }"
    >
      <button
        v-for="(choice, at) in state.choices"
        :key="at"
        class="choice"
        :class="{ 'memory-option--used': choice.used, 'choice--hint': effect?.kind === 'choice' && effect.index === at }"
        type="button"
        :disabled="choice.used || phase === 'check'"
        @click="choose(at)"
      >
        {{ choice.text }}
      </button>
    </div>
  </div>
</template>
