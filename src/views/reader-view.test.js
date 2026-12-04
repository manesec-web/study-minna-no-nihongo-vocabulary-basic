import { describe, expect, it } from 'vitest'
import fs from 'node:fs'

function readFile(rel) {
  return fs.readFileSync(new URL(rel, import.meta.url), 'utf8')
}

describe('ReaderView and WordWhiteboard', () => {
  it('places WordWhiteboard at the top of the reader entry before .word-block', () => {
    const source = readFile('./ReaderView.vue')
    const boardPos = source.indexOf('<WordWhiteboard')
    const wordBlockPos = source.indexOf('<div class="word-block">')
    expect(boardPos).toBeGreaterThan(-1)
    expect(wordBlockPos).toBeGreaterThan(boardPos)
    expect(source).toContain("store.send('word.replayDrawing')")
  })

  it('renders an icon-only replay button in the bottom-right corner of WordWhiteboard', () => {
    const source = readFile('../components/WordWhiteboard.vue')
    expect(source).toContain('viewBox="0 0 400 300"')
    expect(source).toContain('class="whiteboard-replay"')
    expect(source).toContain('<RotateCw')
    const buttonMatch = source.match(/<button[\s\S]*?<\/button>/)?.[0] ?? ''
    expect(buttonMatch).toContain('aria-label="重播手繪記憶圖"')
    expect(buttonMatch.replace(/<[^>]+>/g, '').trim()).toBe('')
  })

  it('renders 不顯示動畫 switch in words mode settings', () => {
    const source = readFile('./SettingsView.vue')
    const wordsStart = source.indexOf('<template v-if="mode === \'words\'">')
    const cardStart = source.indexOf('<template v-if="mode === \'card\'">')
    const wordsSection = source.slice(wordsStart, cardStart)
    expect(wordsSection).toContain('不顯示動畫')
    expect(wordsSection).toContain('settings.hideAnimation')
    expect(wordsSection).toContain("toggle('hideAnimation')")
  })

  it('renders tappable audio buttons for word and sentences with playback states and toast', () => {
    const source = readFile('./ReaderView.vue')
    expect(source).toContain('class="word audio-tap"')
    expect(source).toContain('class="sentence-ja audio-tap"')
    expect(source).toContain("store.send('audio.play'")
    expect(source).toContain("store.send('audio.stop')")
    expect(source).toContain('.audio-tap--playing')
    expect(source).toContain('.audio-tap--downloading')
    expect(source).toContain('transform 140ms ease')
    expect(source).toMatch(/\.audio-tap:active\s*\{[^}]*transform:\s*scale\(0\.97\)/)
    expect(source).toContain('<div v-if="session.audio.hint" class="toast" role="status">')
  })
})
