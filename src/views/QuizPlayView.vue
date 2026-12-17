<script setup>
import { computed, inject, nextTick, onBeforeUnmount, provide, ref, watch } from 'vue'
import { ArrowLeft, BadgeQuestionMark } from 'lucide-vue-next'
import { MODE_LABELS } from '../study/quiz/modes.js'
import { playDrawCard } from '../study/quiz/draw-animation.js'
import { GAME_COMPONENTS } from './games/index.js'
import { HINT_DELAY_MS, STREAK_DECAY_MS, isRoundActionable } from '../study/quiz/hint.js'
import { roundProgress, roundsRemaining } from '../study/quiz/progress.js'
import QuizFxOverlay from '../components/QuizFxOverlay.vue'
import { createFxApi } from '../study/quiz/phaser/fx-api.js'
import { QUIZ_FX_KEY } from '../ui/quiz-fx.js'

const store = inject('store')
const session = store.session

const fxRef = ref(null)
const fx = createFxApi((method, ...args) => fxRef.value?.send(method, ...args))
provide(QUIZ_FX_KEY, fx)

const run = computed(() => session.quiz?.run ?? null)
const round = computed(() => run.value?.round ?? null)
const phase = computed(() => run.value?.phase ?? 'idle')
const state = computed(() => round.value?.state ?? null)
const gameComponent = computed(() => (round.value ? GAME_COMPONENTS[round.value.mode] ?? null : null))

const score = computed(() => run.value?.score ?? 0)
const livesText = computed(() => (run.value?.lives === null ? '∞' : String(run.value.lives)))
const roundsLeft = computed(() => roundsRemaining(run.value))
const progressPercent = computed(() => roundProgress(round.value))
const mistakes = computed(() => run.value?.mistakes ?? [])
const modeLabel = computed(() => (round.value ? MODE_LABELS[round.value.mode] ?? round.value.mode : ''))
const lastHistory = computed(() => {
  const history = run.value?.history ?? []
  return history[history.length - 1] ?? null
})
const headerTitle = computed(() => {
  if (phase.value === 'round' && modeLabel.value) {
    return `${modeLabel.value} ${progressPercent.value}%`
  }
  if (phase.value === 'draw') return '隨機模式'
  if (phase.value === 'over') return '測驗結算'
  const lastMode = lastHistory.value?.mode ?? run.value?.lastMode
  if (lastMode) return MODE_LABELS[lastMode] ?? lastMode
  return '測驗'
})

const hint = computed(() => round.value?.hint ?? null)

const scoreBump = ref(false)
const lifeFlash = ref(false)
let hudTimer = null

watch(score, (now, prev) => {
  if (now > prev) {
    scoreBump.value = false
    nextTick(() => {
      scoreBump.value = true
      clearTimeout(hudTimer)
      hudTimer = setTimeout(() => (scoreBump.value = false), 320)
    })
  }
})

watch(
  () => run.value?.lives,
  (now, prev) => {
    if (typeof now === 'number' && typeof prev === 'number' && now < prev) {
      lifeFlash.value = true
      setTimeout(() => (lifeFlash.value = false), 380)
    }
  },
)

watch(phase, (now) => {
  if ((now === 'done' && lastHistory.value?.cleared) || (now === 'over' && run.value?.reason === 'cleared')) {
    nextTick(() => fx.celebrate())
  }
})

async function doHint() {
  store.send('quiz.hint')
  await nextTick()
  const target = document.querySelector('.quiz-round [class*="--hint"], .quiz-round .crossword-cell--correct')
  if (target) fx.hintEl(target)
}

function back() {
  store.send('nav.go', { screen: 'home' })
}

// The 3×3 draw reveal is presentational. `draw` runs the full animation and
// only dispatches `quiz.tap` from the onComplete callback.
const boardEl = ref(null)
const drawBusy = ref(false)
let drawCancelled = false

function reducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function modeLabelFor(mode) {
  return MODE_LABELS[mode] ?? mode
}

async function draw(index, event) {
  if (drawBusy.value) return
  const cardEl = event?.currentTarget
  if (!cardEl || !boardEl.value) return
  const mode = run.value?.draw?.cards?.[index]
  if (!mode) return

  drawBusy.value = true
  drawCancelled = false
  try {
    await playDrawCard({
      board: boardEl.value,
      card: cardEl,
      container: document.body,
      modeLabel: modeLabelFor(mode),
      reducedMotion: reducedMotion(),
      shouldCancel: () => drawCancelled,
      onComplete: () => {
        if (typeof window !== 'undefined') {
          fx.burstPoint(window.innerWidth / 2, window.innerHeight / 2, { tone: 'gold', count: 24, spread: 160 })
        }
        store.send('quiz.tap', { index })
      },
    })
  } finally {
    drawBusy.value = false
  }
}

function confirm() {
  store.send('quiz.confirm')
}

function nextRound() {
  store.send('quiz.nextRound')
}

// The countdown is owned here as presentation: the view runs a timeout for the
// active clock and calls quiz.timeout.
let clockTimer = null
function clearClockTimer() {
  if (clockTimer) {
    clearTimeout(clockTimer)
    clockTimer = null
  }
}

watch(
  () => [run.value?.phase, round.value?.clock?.key, round.value?.clock?.active, round.value?.clock?.seconds],
  () => {
    clearClockTimer()
    const clock = round.value?.clock
    if (run.value?.phase === 'round' && clock?.active && clock.seconds > 0) {
      clockTimer = setTimeout(() => store.send('quiz.timeout'), clock.seconds * 1000)
    }
  },
  { immediate: true },
)

// A correct answer in the question modes pauses briefly, then advances.
let advanceTimer = null
function clearAdvanceTimer() {
  if (advanceTimer) {
    clearTimeout(advanceTimer)
    advanceTimer = null
  }
}

watch(
  () => [round.value?.mode, round.value?.state?.phase],
  () => {
    clearAdvanceTimer()
    const mode = round.value?.mode
    const current = round.value?.state?.phase
    if (current === 'correct') {
      const delay =
        mode === 'spell'
          ? 800
          : mode === 'claw' || mode === 'miner'
            ? 700
            : mode === 'swipe' || mode === 'choice' || mode === 'boss' || mode === 'nokanji' || mode === 'kanatrap'
                ? 500
                : 1000
      advanceTimer = setTimeout(() => store.send('quiz.next'), delay)
    } else if (current === 'wrong') {
      const delay = mode === 'swipe' ? 3000 : 1000
      advanceTimer = setTimeout(() => store.send('quiz.next'), delay)
    }
  },
)

// Pairs mismatches and connect matches lock the board; the view waits and then
// dispatches quiz.resolve.
let resolveTimer = null
function clearResolveTimer() {
  if (resolveTimer) {
    clearTimeout(resolveTimer)
    resolveTimer = null
  }
}

watch(
  () => [
    round.value?.mode,
    round.value?.state?.locked,
    round.value?.state?.peek,
    round.value?.state?.peekCount,
    round.value?.state?.path,
    round.value?.state?.phase,
  ],
  () => {
    clearResolveTimer()
    const current = round.value?.state
    if (!current) return
    if (round.value?.mode === 'pairs' && current.locked) {
      // The opening 3s all-face-up peek is rule-significant: hold it even under
      // reduced motion. A mismatch hold stays ~1s.
      resolveTimer = setTimeout(() => store.send('quiz.resolve'), current.peek ? 3000 : 1000)
    } else if (round.value?.mode === 'match3' && current.locked) {
      // Resolve the opening drop-in or a post-clear pop; reduced motion may
      // shorten the decorative part, gravity and the clear count are unchanged.
      const drop = current.phase === 'drop'
      const delay = drop ? (reducedMotion() ? 30 : 560) : (reducedMotion() ? 40 : 260)
      resolveTimer = setTimeout(() => store.send('quiz.resolve'), delay)
    } else if (round.value?.mode === 'connect' && current.locked && current.path) {
      resolveTimer = setTimeout(() => store.send('quiz.resolve'), 720)
    }
  },
  { immediate: true },
)

// The hint clock is shell-presentation like the countdown above: the view only
// accumulates continuous actionable time (see src/study/quiz/hint.js) and then
// dispatches quiz.hintReady. Muting while the player cannot act, and resetting
// on a new question/board, are both driven by `round.hint` from the store.
let hintTicker = null
let hintElapsedMs = 0
let hintKey = null

function clearHintTicker() {
  if (hintTicker) {
    clearInterval(hintTicker)
    hintTicker = null
  }
}

watch(
  () => [
    run.value?.phase,
    round.value?.hint?.key,
    round.value?.hint?.active,
    round.value?.hint?.available,
    round.value?.hint?.used,
  ],
  ([runPhase, key, active, available, used]) => {
    if (key !== hintKey) {
      hintKey = key
      hintElapsedMs = 0
      clearHintTicker()
    }
    const running = runPhase === 'round' && key != null && active && !available && !used
    if (!running) {
      clearHintTicker()
      return
    }
    if (!hintTicker) {
      hintTicker = setInterval(() => {
        hintElapsedMs += 200
        if (hintElapsedMs >= HINT_DELAY_MS) {
          clearHintTicker()
          store.send('quiz.hintReady')
        }
      }, 200)
    }
  },
  { immediate: true },
)

// 連擊 decays to 0 after STREAK_DECAY_MS of actionable inactivity (pausing
// during deals, peeks, reveals, and other held phases).
let streakTicker = null
let streakElapsedMs = 0
let lastStreakRound = null
let lastStreakValue = 0

function clearStreakTicker() {
  if (streakTicker) {
    clearInterval(streakTicker)
    streakTicker = null
  }
}

watch(
  () => [run.value?.phase, round.value, round.value?.streak ?? 0, isRoundActionable(round.value)],
  ([runPhase, currentRound, streakVal, actionable]) => {
    if (currentRound !== lastStreakRound || streakVal !== lastStreakValue) {
      lastStreakRound = currentRound
      lastStreakValue = streakVal
      streakElapsedMs = 0
      clearStreakTicker()
    }
    const running = runPhase === 'round' && Boolean(currentRound) && streakVal > 0 && actionable
    if (!running) {
      clearStreakTicker()
      return
    }
    if (!streakTicker) {
      streakTicker = setInterval(() => {
        streakElapsedMs += 100
        if (streakElapsedMs >= STREAK_DECAY_MS) {
          clearStreakTicker()
          streakElapsedMs = 0
          store.send('quiz.expireStreak')
        }
      }, 100)
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  drawCancelled = true
  clearTimeout(hudTimer)
  clearClockTimer()
  clearAdvanceTimer()
  clearResolveTimer()
  clearHintTicker()
  clearStreakTicker()
})
</script>

<template>
  <section class="quiz-play">
    <QuizFxOverlay ref="fxRef" />

    <header class="bar bar--sticky quiz-hudbar">
      <button class="icon-button" type="button" aria-label="返回" @click="back">
        <ArrowLeft :size="22" aria-hidden="true" />
      </button>
      <h1 class="bar-title">{{ headerTitle }}</h1>
      <button
        v-if="hint && hint.available && !hint.used && hint.active"
        class="icon-button quiz-hint-button"
        type="button"
        aria-label="提示"
        title="提示"
        @click="doHint"
      >
        <BadgeQuestionMark :size="22" aria-hidden="true" />
      </button>
      <span v-else class="bar-spacer" aria-hidden="true"></span>
    </header>

    <div
      v-if="phase === 'round' && round && !round.done && round.clock.active && round.clock.seconds > 0"
      class="quiz-clock"
      :key="round.clock.key"
      :style="{ '--quiz-clock-seconds': round.clock.seconds + 's' }"
      role="progressbar"
      aria-label="倒數計時"
    >
      <div class="quiz-clock-fill"></div>
    </div>

    <div v-if="phase === 'draw' && run.draw" class="quiz-draw">
      <p class="quiz-draw-hint">點擊一張卡片，抽出本回合模式</p>
      <div ref="boardEl" class="draw-board" :class="{ 'draw-board--busy': drawBusy }">
        <button
          v-for="(card, at) in run.draw.cards"
          :key="at"
          class="draw-card"
          type="button"
          :aria-label="`抽取模式卡片 ${at + 1}`"
          @click="draw(at, $event)"
        >
          <span class="draw-card-inner">
            <span class="draw-card-face draw-card-back" aria-hidden="true"></span>
            <span class="draw-card-face draw-card-front">
              <span class="draw-card-name">{{ modeLabelFor(card) }}</span>
            </span>
          </span>
        </button>
      </div>
    </div>

    <div v-else-if="phase === 'round' && round" class="quiz-round">
      <div class="quiz-round-head">
        <div class="quiz-hud">
          <span class="hud-item hud-pill hud-pill--rounds">剩{{ roundsLeft }}回合</span>
          <span class="hud-item hud-pill" :class="{ 'hud-pill--danger': lifeFlash }">生命 {{ livesText }}</span>
          <span class="hud-item hud-pill hud-pill--score" :class="{ 'hud-pill--bump': scoreBump }">{{ score }} 分</span>
        </div>
        <span
          v-if="round.streak > 0"
          class="quiz-streak"
          :class="{
            'quiz-streak--hot': round.streak >= 3 && round.streak < 5,
            'quiz-streak--fever': round.streak >= 5,
          }"
        >連擊 {{ round.streak }}</span>
      </div>

      <component :is="gameComponent" v-if="gameComponent" :round="round" />

      <div v-if="state.phase === 'reveal'" class="quiz-reveal">
        <p class="quiz-reveal-text">正確答案：{{ round.reveal?.text }}</p>
        <button class="button primary" type="button" @click="confirm">確定</button>
      </div>
    </div>

    <div v-else-if="phase === 'done' && lastHistory" class="quiz-done">
      <div class="quiz-result-card">
        <p class="quiz-done-emoji">{{ lastHistory.emoji }}</p>
        <p class="quiz-done-title">
          {{ lastHistory.cleared ? '本回合完成' : '本回合結束' }}
        </p>
        <p class="quiz-done-accuracy">正確率 {{ lastHistory.accuracy }}%</p>
        <p class="quiz-done-score">本回合得分 {{ lastHistory.score }}</p>
        <button class="button primary" type="button" @click="nextRound">下一回合</button>
      </div>
    </div>

    <div v-else-if="phase === 'over'" class="quiz-over">
      <div class="quiz-result-card">
        <p class="quiz-over-emoji">{{ run.resultEmoji }}</p>
        <h2 class="quiz-over-title">
          {{ run.reason === 'cleared' ? '恭喜，完成所有回合！' : '測驗結束' }}
        </h2>
        <p class="quiz-over-accuracy">正確率 {{ run.accuracy }}%</p>
        <p class="quiz-over-score">最終得分 {{ score }}</p>
        <p v-if="mistakes.length === 0" class="quiz-mistakes-empty">太棒了，本次沒有錯誤單詞！</p>
        <div v-else class="quiz-mistakes">
          <p class="quiz-mistakes-head">錯誤單詞（{{ mistakes.length }}）</p>
          <ul class="quiz-mistake-list">
            <li v-for="(item, idx) in mistakes" :key="`${item.ref.lesson}-${item.ref.index}-${idx}`" class="quiz-mistake-item">
              <div class="quiz-mistake-main">
                <span class="quiz-mistake-word">{{ item.jp }}</span>
                <span v-if="item.kana && item.kana !== item.jp" class="quiz-mistake-kana">{{ item.kana }}</span>
                <span v-if="item.zh" class="quiz-mistake-zh">{{ item.zh }}</span>
              </div>
              <div class="quiz-mistake-meta">
                <span class="quiz-mistake-lesson">第{{ item.ref.lesson }}課</span>
                <span v-if="item.count > 1" class="quiz-mistake-count">×{{ item.count }}</span>
              </div>
            </li>
          </ul>
        </div>
        <button class="button primary" type="button" @click="back">返回主頁</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.quiz-play {
  display: flex;
  flex-direction: column;
  min-height: 100%;
}

.quiz-hud {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}

.hud-item {
  font-size: 0.78rem;
  color: var(--ink-soft);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.hud-pill {
  padding: 4px 10px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface);
  font-weight: 600;
  transition: transform 180ms ease, border-color 180ms ease, color 180ms ease;
}

.hud-pill--rounds {
  color: var(--ink);
  background: var(--tint);
}

.hud-pill--score {
  color: var(--accent);
  border-color: var(--game-stage-border);
  background: var(--accent-tint);
}

.hud-pill--bump {
  transform: scale(1.12);
}

.hud-pill--danger {
  color: var(--error);
  border-color: var(--error);
  background: var(--game-danger-tint);
  transform: scale(1.06);
}

.quiz-clock {
  height: 9px;
  margin-top: 8px;
  border-radius: 999px;
  background: var(--track);
  overflow: hidden;
  box-shadow: inset 0 1px 2px var(--line);
}

.quiz-clock-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--progress-from), var(--progress-to));
  animation: quiz-clock-drain var(--quiz-clock-seconds) linear forwards;
}

@keyframes quiz-clock-drain {
  from {
    width: 100%;
  }
  to {
    width: 0%;
  }
}

.quiz-draw,
.quiz-round,
.quiz-done,
.quiz-over {
  flex: 1;
  padding: 16px 0 24px;
}

.quiz-draw-hint {
  margin: 0 0 14px;
  text-align: center;
  color: var(--ink-soft);
  font-size: 0.9rem;
}

.quiz-round-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 14px;
}

.quiz-streak {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--surface);
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--ink-soft);
}

.quiz-streak--hot {
  border-color: var(--game-gold);
  background: var(--game-gold-tint);
  color: var(--game-gold);
}

.quiz-streak--fever {
  border-color: var(--game-fire);
  background: var(--game-gold-tint);
  color: var(--game-fire);
  box-shadow: var(--game-shadow-glow);
}

.quiz-reveal {
  margin-top: 16px;
  padding: 14px 16px;
  border: 1px solid var(--error);
  border-radius: 16px;
  background: var(--game-danger-tint);
  display: flex;
  flex-direction: column;
  gap: 12px;
  align-items: center;
}

.quiz-reveal-text {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}

.quiz-done,
.quiz-over {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.quiz-result-card {
  width: 100%;
  padding: 28px 20px;
  border: 1px solid var(--game-stage-border);
  border-radius: 22px;
  background: linear-gradient(160deg, var(--surface), var(--game-stage-bg));
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  text-align: center;
}

.quiz-done-emoji,
.quiz-over-emoji {
  margin: 0;
  font-size: 3.6rem;
  line-height: 1;
}

.quiz-done-title,
.quiz-over-title {
  margin: 0;
  font-size: 1.3rem;
  font-weight: 700;
}

.quiz-done-accuracy,
.quiz-over-accuracy {
  margin: 0;
  padding: 4px 14px;
  border-radius: 999px;
  background: var(--accent-tint);
  color: var(--accent);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.quiz-done-score,
.quiz-over-score {
  margin: 0 0 4px;
  padding: 4px 14px;
  border-radius: 999px;
  background: var(--game-gold-tint);
  color: var(--game-gold);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.quiz-done .button,
.quiz-over .button {
  min-width: 190px;
  min-height: 50px;
}

.quiz-mistakes-empty {
  margin: 0;
  padding: 6px 14px;
  border-radius: 999px;
  background: var(--game-success-tint);
  color: var(--game-success);
  font-size: 0.88rem;
  font-weight: 600;
}

.quiz-mistakes {
  width: 100%;
  text-align: left;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: var(--surface);
}

.quiz-mistakes-head {
  margin: 0 0 10px;
  font-size: 0.86rem;
  font-weight: 700;
  color: var(--error);
}

.quiz-mistake-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.quiz-mistake-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--game-stage-bg);
}

.quiz-mistake-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.quiz-mistake-word {
  font-size: 0.98rem;
  font-weight: 700;
  color: var(--ink);
}

.quiz-mistake-kana {
  font-size: 0.8rem;
  color: var(--ink-soft);
}

.quiz-mistake-zh {
  font-size: 0.82rem;
  color: var(--ink-soft);
}

.quiz-mistake-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.quiz-mistake-lesson {
  font-size: 0.72rem;
  color: var(--muted);
  white-space: nowrap;
}

.quiz-mistake-count {
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--game-danger-tint);
  color: var(--error);
  font-size: 0.74rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
</style>
