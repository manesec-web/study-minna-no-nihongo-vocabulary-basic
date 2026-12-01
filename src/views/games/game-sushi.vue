<script setup>
import { computed, inject, onBeforeUnmount, onMounted } from 'vue'
import PhaserStage from '../../components/PhaserStage.vue'
import { createSushiScene, sushiLeftPct } from '../../study/quiz/phaser/scenes/SushiScene.js'
import { prefersReducedMotion } from '../../study/quiz/phaser/loader.js'
import { useQuizFx } from '../../ui/quiz-fx.js'

const store = inject('store')
const fx = useQuizFx()
const props = defineProps({ round: { type: Object, required: true } })
const state = computed(() => props.round.state)
const effect = computed(() => props.round.hintEffect)

const reduced = prefersReducedMotion()
const TICK_MS = reduced ? 1400 : 900

const snapshot = computed(() => ({
  x: state.value.x,
  key: state.value.position,
  hit: state.value.hit,
  active: state.value.phase === 'play',
  tickMs: TICK_MS,
}))

const plateStyle = computed(() => ({
  left: `${sushiLeftPct(state.value.x)}%`,
  transitionDuration: reduced ? '1ms' : `${TICK_MS}ms`,
}))

function plate() {
  const word = props.round.faces?.find((f) => f.ref === state.value.queue[state.value.position]?.ref)
  return word
}

function plateKanji() {
  return plate()?.kanji ?? ''
}

function plateZh() {
  return plate()?.zh ?? ''
}

function press(ch, event) {
  const el = event?.currentTarget
  const res = store.send('quiz.act', { type: 'input', value: ch })
  fx.react(el, res)
}

function backspace(event) {
  const el = event?.currentTarget
  const res = store.send('quiz.act', { type: 'backspace' })
  fx.react(el, res)
}

let timer = null
onMounted(() => {
  timer = setInterval(() => {
    if (state.value.phase === 'play') store.send('quiz.act', { type: 'tick' })
  }, TICK_MS)
})
onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
  timer = null
})
</script>

<template>
  <div class="board">
    <div class="sushi-lane">
      <PhaserStage fill :factory="createSushiScene" :state="snapshot" />
      <div :key="state.position" class="sushi-plate" :style="plateStyle">
        <strong>{{ plateKanji() }}</strong>
        <span>{{ plateZh() }}</span>
      </div>
    </div>
    <p v-if="effect?.kind === 'reading'" class="quiz-hint-text">提示：讀音是「{{ effect.reading }}」</p>
    <div class="sushi-input-row">
      <div class="sushi-typed">{{ state.typed }}</div>
      <button
        class="button ghost sushi-backspace"
        type="button"
        :disabled="state.phase !== 'play'"
        @click="backspace($event)"
      >
        退格
      </button>
    </div>
    <div class="sushi-pad">
      <button
        v-for="(ch, at) in state.pad"
        :key="at"
        class="sushi-key"
        type="button"
        @click="press(ch, $event)"
      >
        {{ ch }}
      </button>
    </div>
    <p class="reaction-progress">已吃完 {{ state.hit }}/{{ state.queue.length }}</p>
  </div>
</template>
