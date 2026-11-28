// 五十音劊子手 stage: a night shrine with a vermilion torii, a swaying paper
// lantern and a little samurai drawn one stroke per wrong guess (six parts).
// Snapshot: { wrong, maxWrong, correct, done, cleared }.
import { createStageScene } from '../base.js'

export function createHangmanScene(Phaser) {
  const Stage = createStageScene(Phaser)
  return class HangmanScene extends Stage {
    constructor() {
      super('hangman')
      this.prev = null
      this.parts = []
    }

    create() {
      this.ensureFxTextures()
      super.create()
    }

    buildStatic(w, h) {
      if (this.layer) this.layer.destroy(true)
      this.layer = this.add.container(0, 0)
      const bg = this.add.graphics()
      this.vgrad(bg, 0, 0, w, h, this.c('gameStageDeep'), this.c('gameStageMid'))
      bg.fillStyle(this.c('gameGold'), 0.18)
      bg.fillCircle(w * 0.84, h * 0.2, h * 0.17)
      bg.fillStyle(this.c('gameGold'), 0.85)
      bg.fillCircle(w * 0.84, h * 0.2, h * 0.1)
      for (let i = 0; i < 22; i += 1) {
        bg.fillStyle(0xffffff, 0.3 + Math.random() * 0.5)
        bg.fillCircle(Math.random() * w, Math.random() * h * 0.55, 0.8 + Math.random())
      }
      // Ground and torii.
      const groundY = h * 0.9
      bg.fillStyle(this.shade('gameStageDeep', -0.4), 1)
      bg.fillRect(0, groundY, w, h - groundY)
      const red = this.shade('error', -0.1)
      const tw = Math.min(w * 0.72, 260)
      const tx = w / 2
      bg.fillStyle(red, 1)
      bg.fillRect(tx - tw / 2 + 12, h * 0.2, 12, groundY - h * 0.2)
      bg.fillRect(tx + tw / 2 - 24, h * 0.2, 12, groundY - h * 0.2)
      bg.fillRoundedRect(tx - tw / 2 - 8, h * 0.14, tw + 16, 12, 4)
      bg.fillRect(tx - tw / 2 + 4, h * 0.26, tw - 8, 8)
      bg.fillStyle(this.shade('gameStageDeep', -0.5), 1)
      bg.fillRect(tx - tw / 2 - 8, h * 0.12, tw + 16, 4)
      this.layer.add(bg)

      // Lantern.
      this.lantern = this.add.container(w * 0.14, 0)
      const rope = this.add.graphics()
      rope.lineStyle(2, this.c('gameWoodDark'), 1)
      rope.lineBetween(0, 0, 0, h * 0.2)
      const lg = this.add.graphics()
      this.lanternGlow = this.add.graphics()
      this.lanternGlow.fillStyle(this.c('gameGold'), 0.28)
      this.lanternGlow.fillCircle(0, h * 0.3, h * 0.2)
      lg.fillStyle(this.c('gameGold'), 1)
      lg.fillEllipse(0, h * 0.3, 30, 40)
      lg.lineStyle(2, this.c('gameFire'), 1)
      lg.strokeEllipse(0, h * 0.3, 30, 40)
      lg.lineBetween(-12, h * 0.3 - 8, 12, h * 0.3 - 8)
      lg.lineBetween(-14, h * 0.3, 14, h * 0.3)
      lg.lineBetween(-12, h * 0.3 + 8, 12, h * 0.3 + 8)
      this.lantern.add([rope, this.lanternGlow, lg])
      this.lantern.setPosition(w * 0.14, 0)
      this.layer.add(this.lantern)
      this.lanternGlow.setAlpha(0.6)
      if (!this.reduced) {
        this.tweens.add({ targets: this.lantern, angle: { from: -4, to: 4 }, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
      }

      // Samurai, one Graphics per body part, origin at the feet.
      this.hero = this.add.container(w / 2, groundY)
      const u = Math.min(h / 190, 1.3)
      this.hero.setScale(u)
      this.heroScale = u
      const skin = this.c('gameMoleBelly')
      const make = (draw) => {
        const g = this.add.graphics()
        draw(g)
        g.setVisible(false)
        this.hero.add(g)
        return g
      }
      this.parts = [
        make((g) => {
          g.fillStyle(skin, 1)
          g.fillCircle(0, -112, 17)
          g.fillStyle(this.c('ink'), 1)
          g.fillRect(-17, -126, 34, 8)
          g.fillCircle(0, -132, 7)
          g.fillCircle(-6, -110, 2.4)
          g.fillCircle(6, -110, 2.4)
          g.lineStyle(2, this.c('ink'), 1)
          g.lineBetween(-5, -102, 5, -102)
        }),
        make((g) => {
          g.fillStyle(this.c('accent'), 1)
          g.fillRoundedRect(-14, -95, 28, 48, 8)
          g.fillStyle(this.c('gameGold'), 1)
          g.fillRect(-14, -62, 28, 5)
        }),
        make((g) => {
          g.lineStyle(7, skin, 1)
          g.lineBetween(-14, -88, -32, -62)
        }),
        make((g) => {
          g.lineStyle(7, skin, 1)
          g.lineBetween(14, -88, 32, -62)
          g.lineStyle(4, this.c('muted'), 1)
          g.lineBetween(32, -62, 46, -100)
        }),
        make((g) => {
          g.lineStyle(8, this.shade('accent', -0.3), 1)
          g.lineBetween(-7, -48, -13, -4)
          g.lineStyle(9, this.c('ink'), 1)
          g.lineBetween(-13, -3, -22, -3)
        }),
        make((g) => {
          g.lineStyle(8, this.shade('accent', -0.3), 1)
          g.lineBetween(7, -48, 13, -4)
          g.lineStyle(9, this.c('ink'), 1)
          g.lineBetween(13, -3, 22, -3)
        }),
      ]
      this.layer.add(this.hero)

      this.vignette = this.add.graphics()
      this.vignette.fillStyle(this.c('error'), 0.38)
      this.vignette.fillRect(0, 0, w, h)
      this.vignette.setAlpha(0)
      this.layer.add(this.vignette)
      this.shown = 0
      this.finished = false
    }

    showParts(n, animate) {
      for (let i = 0; i < this.parts.length; i += 1) {
        const part = this.parts[i]
        if (i < n) {
          const isNew = !part.visible
          part.setVisible(true)
          if (isNew && animate) {
            part.setAlpha(0).setScale(0.3)
            this.tweens.add({ targets: part, alpha: 1, scale: 1, duration: this.ms(280), ease: 'Back.easeOut' })
          }
        } else {
          part.setVisible(false)
        }
      }
    }

    sync(s) {
      const p = this.prev
      this.prev = { wrong: s.wrong, correct: s.correct, done: s.done }
      if (!this.hero) return
      const wrong = Math.min(s.wrong, this.parts.length)
      this.showParts(wrong, Boolean(p))
      if (!p) return
      if (s.wrong > p.wrong) {
        this.pop(this.hero.x, this.hero.y - 70 * this.heroScale, this.c('error'), { count: 12, spread: 110, texture: 'fx-orb' })
        this.vignette.setAlpha(1)
        this.tweens.add({ targets: this.vignette, alpha: 0, duration: this.ms(380) })
        this.shake(150, 0.007)
      }
      if (s.correct > p.correct) {
        this.lanternGlow.setAlpha(1)
        this.tweens.add({ targets: this.lanternGlow, alpha: 0.6, duration: this.ms(500) })
        this.pop(this.lantern.x, this.H * 0.3, this.c('gameGold'), { count: 10, spread: 80 })
        this.pop(this.hero.x, this.hero.y - 80 * this.heroScale, this.c('gameGold'), { count: 8, spread: 70, texture: 'fx-orb' })
      }
      if (s.done && !p.done && !this.finished) {
        this.finished = true
        if (s.cleared) this.win()
        else this.lose()
      }
    }

    win() {
      this.tweens.add({ targets: this.hero, y: this.hero.y - 26, duration: this.ms(220), yoyo: true, repeat: 2, ease: 'Sine.easeOut' })
      for (let i = 0; i < 4; i += 1) {
        this.time.delayedCall(this.ms(i * 150), () => {
          const x = this.W * (0.25 + Math.random() * 0.5)
          const y = this.H * (0.2 + Math.random() * 0.3)
          this.pop(x, y, i % 2 ? this.c('gameGold') : this.c('accent'), { count: 18, spread: 140 })
          this.ring(x, y, this.c('gameGold'), 2.2, 520)
        })
      }
      this.floatText(this.W / 2, this.H * 0.2, '正解！', 'gameGold', 28)
    }

    lose() {
      this.tweens.add({ targets: this.hero, angle: 90, y: this.hero.y + 8, alpha: 0.35, duration: this.ms(520), ease: 'Cubic.easeIn' })
      this.pop(this.hero.x, this.hero.y - 30, this.c('error'), { count: 22, spread: 150, texture: 'fx-orb' })
      this.floatText(this.W / 2, this.H * 0.2, '殘念…', 'error', 26)
    }
  }
}
