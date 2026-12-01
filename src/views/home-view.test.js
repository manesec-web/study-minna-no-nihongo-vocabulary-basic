import { describe, expect, it } from 'vitest'
import fs from 'node:fs'

function readView(name) {
  return fs.readFileSync(new URL(name, import.meta.url), 'utf8')
}

describe('home page', () => {
  it('renders a top-right Grip portal link to / and the transparent holiday whiteboard', () => {
    const source = readView('./HomeView.vue')
    expect(source).toMatch(/import\s*\{[^}]*\bGrip\b[^}]*\}\s*from\s*['"]lucide-vue-next['"]/)
    expect(source).toMatch(/<a\b[^>]*class="icon-button home-portal"[^>]*href="\/"/)
    expect(source).toMatch(/<a\b[^>]*aria-label="返回應用首頁"/)
    expect(source).toContain('<Grip :size="22"')
    expect(source).not.toMatch(/<a\b[^>]*home-portal[^>]*target="_blank"/)
    expect(source).not.toContain('Sparkles')
    expect(source).not.toContain('HolidayPreviewSheet')
    expect(source).toMatch(/<WordWhiteboard[\s\S]*?transparent[\s\S]*?:show-replay="false"/)
  })

  it('positions the portal link at the top-right corner of the home column', () => {
    const source = readView('./HomeView.vue')
    const css = source.split(/<style[^>]*>/)[1] ?? ''
    expect(css).toMatch(/\.home\s*\{[^}]*position:\s*relative/)
    expect(css).toMatch(/\.home-portal\s*\{[^}]*position:\s*absolute/)
    expect(css).toMatch(/\.home-portal\s*\{[^}]*top:\s*0/)
    expect(css).toMatch(/\.home-portal\s*\{[^}]*right:\s*0/)
    expect(css).toMatch(/\.home-portal\s*\{[^}]*text-decoration:\s*none/)
  })

  it('keeps the three primary home buttons in order', () => {
    const source = readView('./HomeView.vue')
    const buttons = [...source.matchAll(/class="button primary home-button"[^>]*>([^<]+)</g)].map((m) => m[1].trim())
    expect(buttons).toEqual(['單詞', '練習', '測驗'])
  })
})
