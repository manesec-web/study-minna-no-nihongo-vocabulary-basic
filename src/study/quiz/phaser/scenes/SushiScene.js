// 迴轉壽司 stage: a wooden sushi bar with a scrolling conveyor belt, a ceramic
// plate with a nigiri that glides with the DOM word tag, steam, chopsticks on a
// hit, and a stack of eaten plates. The Kanji / Chinese tag, the kana pad and
// the buttons stay DOM. `x` runs 0 (right edge) to 20 (gone, left).
import { createStageScene } from '../base.js'

export const BELT_STEPS = 20

export function sushiLeftPct(x) {
  return 16 + (1 - Math.max(0, Math.min(BELT_STEPS, x ?? 0)) / BELT_STEPS) * 68
}

export function createSushiScene(Phaser) {
  const Stage = createStageScene(Phaser)
  return class SushiScene extends Stage {
    constructor() {
      super('sushi')
      this.prev = null
      this.speed = 0.05
    }

    create() {
      this.ensureFxTextures()
      this.ensureTexture('belt-slat', 32, 40, (g) => {
        g.fillStyle(this.c('gameBelt'), 1)
        g.fillRect(0, 0, 32, 40)
        g.fillStyle(this.shade('gameBelt', 0.14), 1)
        g.fillRect(0, 0, 30, 40)
        g.fillStyle(this.shade('gameBelt', -0.3), 1)
        g.fillRect(30, 0, 2, 40)
      })
      super.create()
    }

    buildStatic(w, h) {
      if (this.layer) this.layer.destroy(true)
      if (this.steam) this.steam.destroy()
      this.layer = this.add.container(0, 0)
      const bg = this.add.graphics()
      this.vgrad(bg, 0, 0, w, h * 0.3, this.c('gameWoodDark'), this.c('gameWood'), 10)
      bg.fillStyle(this.c('gameWood'), 1)
      bg.fillRect(0, h * 0.82, w, h * 0.18)
      bg.fillStyle(this.c('gameWoodDark'), 0.6)
      for (let x = 0; x < w; x += 46) bg.fillRect(x, h * 0.82, 2, h * 0.18)
      // Paper lanterns on the counter shelf.
      for (const lx of [0.12, 0.5, 0.88]) {
        bg.fillStyle(this.c('gameGold'), 0.85)
        bg.fillEllipse(w * lx, h * 0.09, 18, 22)
        bg.fillStyle(this.c('gameFire'), 0.5)
        bg.fillRect(w * lx - 9, h * 0.09 - 1, 18, 2)
      }
      this.layer.add(bg)

      const beltTop = h * 0.34
      const beltH = h * 0.44
      this.beltY = beltTop + beltH / 2
      this.belt = this.add.tileSprite(0, beltTop, w, beltH, 'belt-slat').setOrigin(0, 0)
      this.belt.tileScaleY = beltH / 40
      this.layer.add(this.belt)
      const rails = this.add.graphics()
      rails.fillStyle(this.c('surfaceStrong'), 1)
      rails.fillRect(0, beltTop - 4, w, 4)
      rails.fillRect(0, beltTop + beltH, w, 4)
      rails.fillStyle(this.c('muted'), 0.7)
      rails.fillRect(0, beltTop - 4, w, 1)
      rails.fillRect(0, beltTop + beltH, w, 1)
      this.layer.add(rails)

      this.stack = this.add.graphics()
      this.layer.add(this.stack)

      this.plate = this.add.container(w + 40, this.beltY)
      const pg = this.add.graphics()
      const pw = Math.min(70, w * 0.18)
      this.pw = pw
      pg.fillStyle(0x000000, 0.28)
      pg.fillEllipse(0, pw * 0.2, pw * 1.15, pw * 0.42)
      pg.fillStyle(this.c('surfaceStrong'), 1)
      pg.fillEllipse(0, 0, pw * 1.1, pw * 0.5)
      pg.lineStyle(3, this.c('gamePlateRim'), 1)
      pg.strokeEllipse(0, 0, pw * 1.1, pw * 0.5)
      pg.fillStyle(this.c('surface'), 1)
      pg.fillEllipse(0, 0, pw * 0.8, pw * 0.34)
      // Nigiri: rice, salmon, nori band.
      pg.fillStyle(this.c('gameMoleBelly'), 1)
      pg.fillEllipse(0, -2, pw * 0.5, pw * 0.2)
      pg.fillStyle(this.c('gameFire'), 1)
      pg.fillEllipse(0, -6, pw * 0.54, pw * 0.16)
      pg.fillStyle(0xffffff, 0.45)
      pg.fillEllipse(-pw * 0.08, -8, pw * 0.2, pw * 0.04)
      this.plate.add(pg)
      this.layer.add(this.plate)
      this.plate.setVisible(false)

      if (!this.reduced) {
        this.steam = this.add.particles(0, 0, 'fx-orb', {
          lifespan: 800,
          speedY: { min: -26, max: -12 },
          speedX: { min: -5, max: 5 },
          scale: { start: 0.5, end: 1.1 },
          alpha: { start: 0.35, end: 0 },
          frequency: 140,
          follow: this.plate,
          followOffset: { x: 0, y: -pw * 0.2 },
        })
        this.steam.emitting = false
      }

      this.railFlash = this.add.graphics()
      this.railFlash.fillStyle(this.c('error'), 0.5)
      this.railFlash.fillRect(0, beltTop - 4, 14, beltH + 8)
      this.railFlash.setAlpha(0)
      this.layer.add(this.railFlash)
      this.eaten = 0
    }

    update(_time, delta) {
      if (this.belt && !this.reduced) this.belt.tilePositionX += this.speed * delta
    }

    drawStack(count) {
      this.stack.clear()
      const n = Math.min(8, count)
      for (let i = 0; i < n; i += 1) {
        const y = this.H * 0.93 - i * 5
        this.stack.fillStyle(this.c('surfaceStrong'), 1)
        this.stack.fillEllipse(30, y, 40, 11)
        this.stack.lineStyle(2, this.c('gamePlateRim'), 1)
        this.stack.strokeEllipse(30, y, 40, 11)
      }
    }

    sync(s) {
      const p = this.prev
      this.prev = { key: s.key, hit: s.hit }
      if (!this.plate) return
      const tick = s.tickMs || 900
      this.speed = this.W / BELT_STEPS / tick
      this.drawStack(s.hit)
      if (!s.active) {
        this.plate.setVisible(false)
        if (this.steam) this.steam.emitting = false
        return
      }
      const target = (this.W * sushiLeftPct(s.x)) / 100
      const fresh = !p || p.key !== s.key
      if (p && s.hit > p.hit) this.eat()
      else if (p && p.key !== s.key && s.hit === p.hit) this.missed()
      this.tweens.killTweensOf(this.plate)
      this.plate.setVisible(true)
      if (fresh) this.plate.x = target
      this.tweens.add({ targets: this.plate, x: this.reduced ? target : target, duration: this.reduced ? 1 : tick, ease: 'Linear' })
      if (this.steam) this.steam.emitting = true
    }

    eat() {
      const x = this.plate.x
      const y = this.beltY
      const g = this.add.graphics()
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: this.ms(260),
        yoyo: true,
        onUpdate: (tween) => {
          const t = tween.getValue()
          g.clear()
          g.lineStyle(4, this.c('gameWoodDark'), 1)
          g.lineBetween(x + 34, y - 70 + t * 54, x + 4, y - 8)
          g.lineBetween(x + 44, y - 70 + t * 54, x + 10, y - 8)
        },
        onComplete: () => g.destroy(),
      })
      this.pop(x, y - 6, this.c('gameGold'), { count: 16, spread: 120 })
      this.ring(x, y, this.c('gameGold'), 2.2)
      this.floatText(x, y - 36, 'おいしい！', 'gameGold', 20)
    }

    missed() {
      this.pop(14, this.beltY, this.c('error'), { count: 9, spread: 80, texture: 'fx-orb' })
      this.railFlash.setAlpha(1)
      this.tweens.add({ targets: this.railFlash, alpha: 0, duration: this.ms(420) })
      this.floatText(46, this.beltY - 26, '💦', 'error', 22)
    }
  }
}
