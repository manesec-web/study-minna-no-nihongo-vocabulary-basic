<script setup>
import { computed, ref } from 'vue'
import { buildGojuonGrid, layerForChar, modeButtons } from '../study/quiz/kana-pad.js'

const props = defineProps({
  disabled: { type: Boolean, default: false },
  extraChars: { type: Array, default: () => [] },
  keyStates: { type: Object, default: () => ({}) },
  usedChars: { type: Array, default: () => [] },
  wrongChar: { type: String, default: null },
  hintChar: { type: String, default: null },
})

const emit = defineEmits(['input'])

const script = ref('hira')
const layer = ref('plain')

const cells = computed(() =>
  buildGojuonGrid({
    script: script.value,
    layer: layer.value,
    extraChars: props.extraChars,
  }),
)
const modes = computed(() => modeButtons(script.value))
const usedSet = computed(() => new Set(props.usedChars ?? []))
const hintLayer = computed(() => (props.hintChar ? layerForChar(props.hintChar) : null))

function toggleScript() {
  script.value = script.value === 'kata' ? 'hira' : 'kata'
}

function selectLayer(id) {
  if (id === 'plain') {
    layer.value = 'plain'
    return
  }
  layer.value = layer.value === id ? 'plain' : id
}
</script>

<template>
  <div class="kana-pad-layout">
    <div class="wordle-pad kana-pad-grid">
      <template v-for="cell in cells" :key="cell.key">
        <span v-if="cell.kind === 'spacer'" class="kana-pad-spacer" aria-hidden="true"></span>
        <button
          v-else
          class="wordle-key"
          :class="[
            cell.isSymbol ? 'wordle-key--symbol' : '',
            keyStates[cell.value] ? `wordle-key--${keyStates[cell.value]}` : '',
            {
              'tile--used': usedSet.has(cell.value),
              'wordle-key--hint': hintChar === cell.value,
              'wordle-key--wrong': wrongChar === cell.value,
            },
          ]"
          type="button"
          :disabled="disabled || usedSet.has(cell.value)"
          @click="emit('input', cell.value, $event)"
        >
          {{ cell.label }}
        </button>
      </template>
    </div>
    <div class="kana-pad-modes" role="group" aria-label="鍵盤模式切換">
      <button
        class="kana-pad-mode"
        :class="{ 'kana-pad-mode--active': modes.scriptButton.active }"
        type="button"
        :aria-pressed="modes.scriptButton.active"
        @click="toggleScript"
      >
        <span class="kana-pad-mode-label">{{ modes.scriptButton.label }}</span>
        <span class="kana-pad-mode-sample">{{ modes.scriptButton.sample }}</span>
      </button>
      <span class="kana-pad-mode-divider" aria-hidden="true"></span>
      <button
        v-for="btn in modes.layerButtons"
        :key="btn.id"
        class="kana-pad-mode"
        :class="{
          'kana-pad-mode--active': layer === btn.id,
          'kana-pad-mode--hint': hintLayer === btn.id && layer !== btn.id,
        }"
        type="button"
        :aria-pressed="layer === btn.id"
        @click="selectLayer(btn.id)"
      >
        <span class="kana-pad-mode-label">{{ btn.label }}</span>
        <span class="kana-pad-mode-sample">{{ btn.sample }}</span>
      </button>
    </div>
  </div>
</template>
