import { describe, expect, it } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { CONCRETE_MODES } from '../modes.js'
import { createRound } from '../engine.js'
import { GAME_COMPONENTS } from '../../../views/games/index.js'
import { canUsePhaser, loadPhaser } from './loader.js'
import { NOOP_FX, createFxApi, interpretEnvelope } from './fx-api.js'
import { createFxOverlayScene } from './fx-stage.js'
import { createBossScene } from './scenes/BossScene.js'
import { createFallingScene, laneX, laneY } from './scenes/FallingScene.js'
import { createWhackScene } from './scenes/WhackScene.js'
import { createSnakeScene } from './scenes/SnakeScene.js'
import { createSushiScene } from './scenes/SushiScene.js'
import { createHangmanScene } from './scenes/HangmanScene.js'
import { createMahjongScene } from './scenes/MahjongScene.js'

const WORDS = [
  { japanese: 'たべます', kanji: '食べます', chinese: '吃' },
  { japanese: 'のみます', kanji: '飲みます', chinese: '喝' },
  { japanese: 'かいます', kanji: '買います', chinese: '買' },
  { japanese: 'いきます', kanji: '行きます', chinese: '去' },
  { japanese: 'かお', kanji: '顔', chinese: '臉' },
  { japanese: 'おかね', kanji: 'お金', chinese: '錢' },
  { japanese: 'あした', kanji: '明日', chinese: '明天' },
  { japanese: 'かきます', kanji: '書きます', chinese: '寫' },
  { japanese: 'ききます', kanji: '聞きます', chinese: '聽' },
  { japanese: 'よみます', kanji: '読みます', chinese: '讀' },
]
const LIB = {
  getVols: (lesson) => (lesson === 1 ? WORDS : []),
  entry: ({ lesson, index }) => (lesson === 1 ? WORDS[index] ?? null : null),
}
const REFS = WORDS.map((_v, index) => ({ lesson: 1, index }))

describe('Phaser loader and scenes', () => {
  it('stays inert outside a browser', async () => {
    expect(canUsePhaser()).toBe(false)
    expect(await loadPhaser()).toBeNull()
  })

  it('exports all scene factories cleanly', () => {
    for (const factory of [
      createFxOverlayScene,
      createBossScene,
      createFallingScene,
      createWhackScene,
      createSnakeScene,
      createSushiScene,
      createHangmanScene,
      createMahjongScene,
    ]) {
      expect(typeof factory).toBe('function')
    }
  })

  it('keeps falling lane coordinates inside [0, 1]', () => {
    for (let lane = -2; lane <= 7; lane += 1) {
      const x = laneX(lane)
      expect(x).toBeGreaterThan(0)
      expect(x).toBeLessThan(1)
    }
    for (const y of [-10, 0, 50, 100, 120]) {
      const ny = laneY(y)
      expect(ny).toBeGreaterThan(0)
      expect(ny).toBeLessThan(1)
    }
  })

  it('interprets dispatch envelopes for FX calls', () => {
    expect(interpretEnvelope(null).kind).toBe('none')
    expect(interpretEnvelope({ ok: true, result: { event: { life: -1, score: 0 } } }).kind).toBe('bad')
    expect(
      interpretEnvelope({ ok: true, result: { event: { life: 0, score: 15 }, round: { streak: 4 } } }),
    ).toEqual({ kind: 'good', score: 15, combo: 4 })
    expect(NOOP_FX).toBeTruthy()
    const calls = []
    const api = createFxApi((...args) => calls.push(args))
    api.celebrate()
    expect(calls).toEqual([['celebrate']])
  })

  it('SSR-renders every one of the 24 game components without touching browser globals', async () => {
    for (const mode of CONCRETE_MODES) {
      const round = createRound(mode, REFS, LIB, REFS, () => 0.3, 0)
      const app = createSSRApp(GAME_COMPONENTS[mode], { round })
      app.provide('store', { send: () => ({ ok: true, result: {} }), deps: {} })
      const html = await renderToString(app)
      expect(html, mode).toContain('class="board')
    }
  })
})
