import { describe, expect, it } from 'vitest'
import fs from 'node:fs'

function readView(name) {
  return fs.readFileSync(new URL(name, import.meta.url), 'utf8')
}

describe('home page', () => {
  it('renders a top-right Grip portal link to / (or X inside an iframe) and the transparent holiday whiteboard', () => {
    const source = readView('./HomeView.vue')
    expect(source).toMatch(/import\s*\{[^}]*\bGrip\b[^}]*\bX\b[^}]*\}\s*from\s*['"]lucide-vue-next['"]/)
    expect(source).toMatch(/<a\b[^>]*class="icon-button home-portal"[^>]*href="\/"/)
    expect(source).toMatch(/<a\b[^>]*aria-label="返回應用首頁"/)
    expect(source).toContain('<X v-if="inIframe" :size="22" aria-hidden="true" />')
    expect(source).toContain('<Grip v-else :size="22" aria-hidden="true" />')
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

  it('shows the beta notice directly above the 單詞 button', () => {
    const source = readView('./HomeView.vue')
    const actionsMatch = source.match(/<div class="home-actions">([\s\S]*?)<\/div>\s*<BuildFooter/)
    expect(actionsMatch).not.toBeNull()
    const actionsBlock = actionsMatch[1]
    expect(actionsBlock).toMatch(
      /<div class="home-notice" role="note">[\s\S]*當前是beta版本：[\s\S]*<li>語音包正在處理<\/li>[\s\S]*<li>游戲模式可能會有bug<\/li>[\s\S]*<\/div>[\s\S]*<button[^>]*>單詞<\/button>/,
    )
  })
})
