// Boss 戰 stage: a vermilion Daruma-oni boss in a blue rune arena. The HP bar,
// the question and the choices stay DOM; this scene only reacts to the view's
// snapshot { hp, maxHp, phase, streak, modifier }.
import { createStageScene } from '../base.js'

export function createBossScene(Phaser) {
  const Stage = createStageScene(Phaser)
  return class BossScene extends Stage {
    constructor() {
      super('boss')
      this.prev = null
    }

    create() {
      this.ensureFxTextures()
      super.create()
    }

    buildStatic(w, h) {
      if (this.layer) this.layer.destroy(true)
      if (this.runes) this.runes.destroy()
      this.layer = this.add.container(0, 0)

      const bg = this.add.graphics()
      this.vgrad(bg, 0, 0, w, h, this.c('gameStageDeep'), this.c('gameStageMid'))
      const floorY = h * 0.86
      bg.lineStyle(2, this.c('accent'), 0.5)
      bg.strokeEllipse(w / 2, floorY, w * 0.66, h * 0.2)
      bg.lineStyle(1, this.c('accent'), 0.3)
      bg.strokeEllipse(w / 2, floorY, w * 0.44, h * 0.13)
      for (let i = 0; i < 14; i += 1) {
        const a = (i / 14) * Math.PI * 2
        bg.fillStyle(this.c('accent'), 0.55)
        bg.fillCircle(w / 2 + Math.cos(a) * w * 0.33, floorY + Math.sin(a) * h * 0.1, 2)
      }
      this.layer.add(bg)

      const scale = Math.min((h * 0.64) / 150, (w * 0.5) / 150)
      this.bossScale = scale
      this.boss = this.add.container(w / 2, h * 0.5)
      this.boss.setScale(scale)
      this.bodyC = this.add.container(0, 0)
      this.boss.add(this.bodyC)
      this.layer.add(this.boss)
      this.buildBoss()

      this.vignette = this.add.graphics()
      this.vignette.fillStyle(this.c('error'), 0.38)
      this.vignette.fillRect(0, 0, w, h)
      this.vignette.setAlpha(0)
      this.layer.add(this.vignette)

      if (!this.reduced) {
        this.runes = this.add.particles(0, 0, 'fx-orb', {
          x: { min: 0, max: w },
          y: h,
          lifespan: 3600,
          speedY: { min: -42, max: -18 },
          scale: { start: 0.5, end: 0 },
          alpha: { start: 0.55, end: 0 },
          tint: this.c('accent'),
          frequency: 260,
          quantity: 1,
        })
        this.tweens.add({
          targets: this.bodyC,
          y: -6,
          duration: 1400,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        })
      }
    }

    buildBoss() {
      const c = this.bodyC
      this.aura = this.add.graphics()
      c.add(this.aura)
      this.drawAura(false)

      const red = this.c('error')
      const g = this.add.graphics()
      // Shield shards orbit the body.
      this.orbit = this.add.container(0, 0)
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2
        const shard = this.add.graphics()
        shard.fillStyle(this.c('highlight'), 0.9)
        shard.fillTriangle(0, -11, 7, 0, 0, 11)
        shard.fillTriangle(0, -11, -7, 0, 0, 11)
        shard.setPosition(Math.cos(a) * 88, Math.sin(a) * 56)
        this.orbit.add(shard)
      }
      c.add(this.orbit)
      if (!this.reduced) {
        this.tweens.add({ targets: this.orbit, angle: 360, duration: 7000, repeat: -1 })
      }

      // Horns, body, belly plate.
      g.fillStyle(this.c('gameGold'), 1)
      g.fillTriangle(-44, -52, -58, -102, -18, -64)
      g.fillTriangle(44, -52, 58, -102, 18, -64)
      g.fillStyle(red, 1)
      g.fillEllipse(0, 0, 134, 144)
      g.fillStyle(this.shade('error', -0.3), 0.55)
      g.fillEllipse(0, 34, 118, 78)
      g.fillStyle(this.c('gameMoleBelly'), 1)
      g.fillEllipse(0, -16, 96, 66)
      g.lineStyle(7, this.c('ink'), 1)
      g.lineBetween(-38, -46, -12, -34)
      g.lineBetween(38, -46, 12, -34)
      // Fangs and mouth.
      g.lineStyle(4, this.c('ink'), 1)
      g.beginPath()
      g.arc(0, 4, 20, 0.15 * Math.PI, 0.85 * Math.PI, false)
      g.strokePath()
      g.fillStyle(0xffffff, 1)
      g.fillTriangle(-12, 18, -6, 18, -9, 28)
      g.fillTriangle(12, 18, 6, 18, 9, 28)
      c.add(g)

      this.eyes = this.add.graphics()
      for (const x of [-22, 22]) {
        this.eyes.fillStyle(0xffffff, 1)
        this.eyes.fillEllipse(x, -22, 22, 26)
        this.eyes.fillStyle(this.c('ink'), 1)
        this.eyes.fillCircle(x + (x < 0 ? 2 : -2), -20, 6)
      }
      c.add(this.eyes)
      this.hurtEyes = this.add.graphics()
      this.hurtEyes.lineStyle(5, this.c('ink'), 1)
      for (const x of [-22, 22]) {
        this.hurtEyes.lineBetween(x - 8, -30, x + 8, -14)
        this.hurtEyes.lineBetween(x + 8, -30, x - 8, -14)
      }
      this.hurtEyes.setVisible(false)
      c.add(this.hurtEyes)

      const emblem = this.text(0, 40, '學', 28, 'gameGold', { stroke: this.css('error'), strokeThickness: 3 })
      emblem.setOrigin(0.5)
      c.add(emblem)

      this.flash = this.add.graphics()
      this.flash.fillStyle(0xffffff, 1)
      this.flash.fillEllipse(0, 0, 140, 150)
      this.flash.setAlpha(0)
      c.add(this.flash)
    }

    drawAura(rage) {
      this.aura.clear()
      const color = rage ? this.c('gameFire') : this.c('accent')
      this.aura.fillStyle(color, rage ? 0.26 : 0.16)
      this.aura.fillCircle(0, 0, 96)
      this.aura.fillStyle(color, rage ? 0.18 : 0.1)
      this.aura.fillCircle(0, 0, 118)
      this.rage = rage
    }

    sync(s) {
      const p = this.prev
      this.prev = { hp: s.hp, phase: s.phase, wrongCount: s.wrongCount ?? 0 }
      if (!this.boss) return
      if (Boolean(s.modifier === 'short') !== Boolean(this.rage)) this.drawAura(s.modifier === 'short')
      if (!p) return
      if (s.hp < p.hp) this.onHit(p.hp - s.hp, s.streak >= 3, s.hp)
      else if ((s.wrongCount ?? 0) > (p.wrongCount ?? 0) || (s.phase === 'wrong' && p.phase !== 'wrong')) this.onCounter()
    }

    slash(flip) {
      const bx = this.boss.x
      const by = this.boss.y
      const r = 70 * this.bossScale
      const x1 = bx + (flip ? r : -r)
      const x2 = bx + (flip ? -r : r)
      const y1 = by - r
      const y2 = by + r
      const g = this.add.graphics()
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: this.ms(150),
        onUpdate: (tween) => {
          const t = tween.getValue()
          g.clear()
          g.lineStyle(11, this.c('gameGold'), 0.9)
          g.lineBetween(x1, y1, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)
          g.lineStyle(4, 0xffffff, 1)
          g.lineBetween(x1, y1, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)
        },
        onComplete: () =>
          this.tweens.add({ targets: g, alpha: 0, duration: this.ms(170), onComplete: () => g.destroy() }),
      })
    }

    onHit(delta, crit, hpNow) {
      this.slash(false)
      if (crit) this.time.delayedCall(this.ms(90), () => this.slash(true))
      this.time.delayedCall(this.ms(120), () => {
        if (!this.boss || !this.boss.scene) return
        this.flash.setAlpha(0.85)
        this.tweens.add({ targets: this.flash, alpha: 0, duration: this.ms(260) })
        this.hurtEyes.setVisible(true)
        this.eyes.setVisible(false)
        this.time.delayedCall(this.ms(320), () => {
          if (!this.eyes || !this.eyes.scene) return
          this.hurtEyes.setVisible(false)
          this.eyes.setVisible(true)
        })
        this.tweens.add({ targets: this.boss, x: this.boss.x + 12, duration: this.ms(60), yoyo: true, repeat: 1 })
        this.pop(this.boss.x, this.boss.y, this.c('gameGold'), { count: crit ? 28 : 16, spread: 150 })
        this.ring(this.boss.x, this.boss.y, this.c('highlight'), 2.4)
        if (crit) this.ring(this.boss.x, this.boss.y, this.c('gameGold'), 3.4, 520)
        this.floatText(this.boss.x, this.boss.y - 60 * this.bossScale, crit ? 'CRIT ×2!' : `-${delta}`, crit ? 'gameGold' : 'highlight', crit ? 28 : 24)
        this.shake(crit ? 220 : 150, crit ? 0.012 : 0.007)
        if (hpNow <= 0) this.defeat()
      })
    }

    defeat() {
      for (let i = 0; i < 6; i += 1) {
        this.time.delayedCall(this.ms(i * 110), () => {
          if (!this.boss || !this.boss.scene) return
          const x = this.boss.x + (Math.random() - 0.5) * 90 * this.bossScale
          const y = this.boss.y + (Math.random() - 0.5) * 90 * this.bossScale
          this.pop(x, y, i % 2 ? this.c('gameFire') : this.c('gameGold'), { count: 18, spread: 160 })
          this.ring(x, y, this.c('gameFire'), 2.6, 520)
        })
      }
      this.tweens.add({ targets: this.boss, alpha: 0, scale: this.bossScale * 1.35, duration: this.ms(900), delay: this.ms(300) })
      this.floatText(this.W / 2, this.H * 0.2, 'K.O.!', 'gameGold', 34)
    }

    onCounter() {
      const y = this.boss.y
      this.tweens.add({ targets: this.boss, scale: this.bossScale * 1.16, y: y + 10, duration: this.ms(110), yoyo: true })
      this.vignette.setAlpha(1)
      this.tweens.add({ targets: this.vignette, alpha: 0, duration: this.ms(420) })
      this.pop(this.boss.x, this.boss.y + 20, this.c('error'), { count: 12, spread: 120, texture: 'fx-orb' })
      this.shake(170, 0.01)
    }
  }
}
