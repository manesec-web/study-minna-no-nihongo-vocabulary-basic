<script setup>
import { computed, inject, ref } from 'vue'
import { Grip, X } from 'lucide-vue-next'
import SiteHead from '../components/SiteHead.vue'
import ThemeToggle from '../components/ThemeToggle.vue'
import BuildFooter from '../components/BuildFooter.vue'
import AboutSheet from '../components/AboutSheet.vue'
import WordWhiteboard from '../components/WordWhiteboard.vue'
import { isInIframe } from '../ui/iframe.js'
import { HOLIDAY_STEP_DELAY_MS, HOLIDAY_STROKE_DURATION_MS } from '../study/holiday-drawings.js'
import { resolveActiveHoliday } from '../study/holidays.js'

const store = inject('store')
const session = store.session
const sheetOpen = ref(false)
const inIframe = isInIframe()

const activeHoliday = computed(() => resolveActiveHoliday(session.holidayPreview))

function enter(mode) {
  store.send('nav.go', { screen: 'picker', mode })
}

function openQuiz() {
  store.send('nav.go', { screen: 'quiz' })
}

function replayHoliday() {
  store.send('holiday.replay')
}
</script>

<template>
  <section class="home" :class="{ 'home--holiday': activeHoliday }">
    <a
      class="icon-button home-portal"
      href="/"
      aria-label="返回應用首頁"
      title="返回應用首頁"
    >
      <X v-if="inIframe" :size="22" aria-hidden="true" />
      <Grip v-else :size="22" aria-hidden="true" />
    </a>

    <div class="home-head">
      <SiteHead>
        <template #aside>
          <span class="home-theme">
            <ThemeToggle />
          </span>
        </template>
      </SiteHead>
    </div>

    <div
      v-if="activeHoliday"
      class="home-holiday"
      @click="replayHoliday"
    >
      <WordWhiteboard
        :steps="activeHoliday.steps"
        :active="true"
        :replay-count="session.holidayPlayCount"
        :label="activeHoliday.name"
        :step-delay-ms="HOLIDAY_STEP_DELAY_MS"
        :stroke-duration-ms="HOLIDAY_STROKE_DURATION_MS"
        transparent
        :show-replay="false"
      />
    </div>

    <div class="home-actions">
      <div class="home-notice" role="note">
        <p class="home-notice-title">當前是beta版本：</p>
        <ol class="home-notice-list">
          <li>語音包正在處理</li>
          <li>游戲模式可能會有bug</li>
        </ol>
      </div>
      <button class="button primary home-button" type="button" @click="enter('words')">單詞</button>
      <button class="button primary home-button" type="button" @click="enter('card')">練習</button>
      <button class="button primary home-button" type="button" @click="openQuiz">測驗</button>
    </div>

    <BuildFooter feedback @open="sheetOpen = true" />
    <AboutSheet :open="sheetOpen" @close="sheetOpen = false" />
  </section>
</template>

<style scoped>
.home {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: calc(100dvh - 64px);
  padding-bottom: max(8px, env(safe-area-inset-bottom));
  gap: 32px;
}

.home--holiday {
  gap: 16px;
}

.home-portal {
  position: absolute;
  top: 0;
  right: 0;
  text-decoration: none;
}

.home-head {
  margin-top: max(48px, 8vh);
}

.home--holiday .home-head {
  margin-top: max(28px, 4vh);
}

.home-holiday {
  width: min(100%, 300px);
  margin: 0 auto;
  cursor: pointer;
}

.home-actions {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.home-notice {
  padding: 12px 16px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--surface);
  font-size: 0.85rem;
  line-height: 1.55;
}

.home-notice-title {
  margin: 0 0 4px;
  font-weight: 600;
  color: var(--note);
}

.home-notice-list {
  margin: 0;
  padding-left: 1.35em;
  display: flex;
  flex-direction: column;
  gap: 2px;
  color: var(--ink-soft);
}

/* The theme switch rides on the head's subtitle line, a short gap after the
   習 of 單詞練習: it takes the right track of SiteHead's subtitle grid, so
   it starts where that word ends and the label stays centred. The grid
   centres its items vertically on the line. */
.home-theme {
  display: inline-flex;
  grid-column: 3;
  justify-self: start;
  margin-left: 8px;
}

.home-button {
  min-height: 60px;
  font-size: 18px;
  letter-spacing: 0.08em;
}

@media (max-width: 550px) {
  .home {
    min-height: calc(100dvh - 20px);
  }
}
</style>
