// 隕石防禦 stage: a starfield, a flaming rock that glides down its lane, a
// shield dome with a skyline and three turrets. The Japanese word plate and the
// Chinese cannon buttons stay DOM (crisp CJK text); the DOM plate and this rock
// share the same lane geometry, so they move together.
import { createStageScene } from '../base.js'

export const LANE_TOP = 0.12
export const LANE_SPAN = 0.66
export const LANE_X = [0.16, 0.33, 0.5, 0.67, 0.84]

export function laneX(lane) {
  return LANE_X[Math.max(0, Math.min(4, lane ?? 2))]
}

export function laneY(y) {
  return LANE_TOP + (LANE_SPAN * Math.max(0, Math.min(100, y ?? 0))) / 100
}

export function createFallingScene(Phaser) {
  const Stage = createStageScene(Phaser)
  return class FallingScene extends Stage {
    constructor() {
      super('falling')
      this.rocks = new Map()
      this.lastShotSeq = 0
      this.lastImpactSeq = 0
    }

    create() {
      this.ensureFxTextures()
      this.ensureTexture('fall-stars', 128, 128, (g) => {
        for (let i = 0; i < 28; i += 1) {
          g.fillStyle(0xffffff, 0.3 + Math.random() * 0.7)
          g.fillCircle(Math.random() * 128, Math.random() * 128, 0.6 + Math.random() * 1.2)
        }
      })
      this.ensureTexture('fall-rock', 72, 72, (g) => {
        g.fillStyle(this.c('gameFire'), 0.16)
        g.fillCircle(36, 36, 36)
        g.fillStyle(this.c('gameFire'), 0.3)
        g.fillCircle(36, 36, 30)
        const pts = [
          [36, 8], [54, 14], [64, 32], [58, 52], [40, 64], [20, 58], [8, 40], [14, 18],
        ].map(([x, y]) => new Phaser.Math.Vector2(x, y))
        g.fillStyle(this.shade('gameBurrow', 0.12), 1)
        g.fillPoints(pts, true)
        g.lineStyle(3, this.c('gameFire'), 1)
        g.strokePoints(pts, true)
        g.fillStyle(this.shade('gameBurrow', -0.3), 0.8)
        g.fillCircle(28, 30, 6)
        g.fillCircle(46, 44, 5)
        g.fillCircle(44, 24, 3)
        g.fillStyle(0xffffff, 0.22)
        g.fillCircle(24, 22, 5)
      })
      super.create()
    }

    clearRocks() {
      for (const entry of this.rocks.values()) {
        if (entry.moveTween) entry.moveTween.stop()
        if (entry.trail) entry.trail.destroy()
        if (entry.sprite) {
          this.tweens.killTweensOf(entry.sprite)
          entry.sprite.destroy()
        }
      }
      this.rocks.clear()
    }

    buildStatic(w, h) {
      this.clearRocks()
      if (this.layer) this.layer.destroy(true)
      this.layer = this.add.container(0, 0)
      const bg = this.add.graphics()
      this.vgrad(bg, 0, 0, w, h, this.c('gameStageDeep'), this.c('gameStageMid'))
      bg.fillStyle(this.c('accent'), 0.05)
      bg.fillCircle(w * 0.2, h * 0.32, h * 0.34)
      bg.fillStyle(this.c('gameFire'), 0.035)
      bg.fillCircle(w * 0.82, h * 0.22, h * 0.26)
      this.layer.add(bg)

      this.stars = this.add.tileSprite(0, 0, w, h, 'fall-stars').setOrigin(0, 0).setAlpha(0.85)
      this.layer.add(this.stars)

      const ground = h * (LANE_TOP + LANE_SPAN + 0.1)
      this.groundY = ground
      const city = this.add.graphics()
      let x = 0
      while (x < w) {
        const bw = 14 + Math.random() * 20
        const bh = h * (0.06 + Math.random() * 0.1)
        city.fillStyle(this.shade('gameStageDeep', -0.4), 1)
        city.fillRect(x, ground - bh, bw, h - ground + bh)
        for (let wy = ground - bh + 4; wy < ground - 3; wy += 7) {
          if (Math.random() < 0.45) {
            city.fillStyle(this.c('gameGold'), 0.55)
            city.fillRect(x + 3, wy, 3, 3)
          }
        }
        x += bw + 2
      }
      city.fillStyle(this.c('highlight'), 0.1)
      city.fillEllipse(w / 2, ground, w * 1.04, h * 0.5)
      city.lineStyle(2, this.c('highlight'), 0.6)
      city.strokeEllipse(w / 2, ground, w * 1.04, h * 0.5)
      this.layer.add(city)

      this.domeFlash = this.add.graphics()
      this.domeFlash.fillStyle(this.c('error'), 0.45)
      this.domeFlash.fillEllipse(w / 2, ground, w * 1.04, h * 0.5)
      this.domeFlash.setAlpha(0)
      this.layer.add(this.domeFlash)

      this.turrets = []
      for (let i = 0; i < 3; i += 1) {
        const tx = w * (1 / 6 + i / 3)
        const base = this.add.graphics()
        base.fillStyle(this.c('surfaceStrong'), 1)
        base.fillRoundedRect(-17, -4, 34, 14, 4)
        base.fillStyle(this.c('accent'), 1)
        base.fillCircle(0, -4, 9)
        const barrel = this.add.graphics()
        barrel.fillStyle(this.c('muted'), 1)
        barrel.fillRoundedRect(-4, -26, 8, 24, 3)
        barrel.fillStyle(this.c('highlight'), 1)
        barrel.fillCircle(0, -26, 4)
        const turret = this.add.container(tx, ground + 2, [barrel, base])
        this.layer.add(turret)
        this.turrets.push({ x: tx, y: ground - 28, c: turret, barrel })
      }

      this.rockScale = Math.max(0.45, Math.min(0.95, (h * 0.2) / 72))
    }

    update(_time, delta) {
      if (this.stars && !this.reduced) this.stars.tilePositionY -= delta * 0.012
    }

    px(s) {
      return { x: this.W * laneX(s.lane), y: this.H * laneY(s.y) }
    }

    sync(s) {
      if (!this.layer) return
      if (s.lastShot && s.lastShot.seq > this.lastShotSeq) {
        this.lastShotSeq = s.lastShot.seq
        if (s.lastShot.kind === 'hit') this.laser(s.lastShot.cannonIndex, this.px(s.lastShot))
        else this.sputter(s.lastShot.cannonIndex)
      }
      if (s.lastImpact && s.lastImpact.seq > this.lastImpactSeq) {
        this.lastImpactSeq = s.lastImpact.seq
        for (const item of s.lastImpact.items ?? []) this.impact(this.px(item))
      }

      const list = s.active ? (s.meteors ?? []) : []
      const activeIds = new Set(list.map((m) => m.id))

      for (const [id, entry] of this.rocks.entries()) {
        if (!activeIds.has(id)) {
          if (entry.moveTween) entry.moveTween.stop()
          if (entry.trail) entry.trail.destroy()
          if (entry.sprite) {
            this.tweens.killTweensOf(entry.sprite)
            entry.sprite.destroy()
          }
          this.rocks.delete(id)
        }
      }

      for (const m of list) {
        const target = this.px(m)
        let entry = this.rocks.get(m.id)
        if (!entry) {
          const sprite = this.add.image(target.x, target.y, 'fall-rock')
            .setDepth(5)
            .setScale(this.rockScale)
            .setAlpha(0)
          this.layer.add(sprite)
          this.tweens.add({ targets: sprite, alpha: 1, duration: this.ms(200) })
          if (!this.reduced) this.tweens.add({ targets: sprite, angle: 360, duration: 6000, repeat: -1 })
          let trail = null
          if (!this.reduced) {
            trail = this.add.particles(0, 0, 'fx-orb', {
              lifespan: 520,
              speed: { min: 8, max: 26 },
              angle: { min: -115, max: -65 },
              scale: { start: 0.9, end: 0 },
              alpha: { start: 0.8, end: 0 },
              tint: [this.c('gameFire'), this.c('gameGold')],
              frequency: 42,
              follow: sprite,
            })
            trail.setDepth(4)
          }
          entry = { sprite, trail, moveTween: null }
          this.rocks.set(m.id, entry)
        } else {
          if (entry.moveTween) entry.moveTween.stop()
          entry.moveTween = this.tweens.add({
            targets: entry.sprite,
            x: target.x,
            y: target.y,
            duration: this.reduced ? 1 : s.tickMs,
            ease: 'Linear',
          })
        }
        if (m.y > 65) entry.sprite.setTint(this.c('error'))
        else entry.sprite.clearTint()
      }
    }

    turretFor(index) {
      return this.turrets[Math.max(0, index ?? 0) % 3]
    }

    laser(index, to) {
      const turret = this.turretFor(index)
      const g = this.add.graphics()
      g.lineStyle(9, this.c('highlight'), 0.35)
      g.lineBetween(turret.x, turret.y, to.x, to.y)
      g.lineStyle(3, 0xffffff, 1)
      g.lineBetween(turret.x, turret.y, to.x, to.y)
      this.tweens.add({ targets: g, alpha: 0, duration: this.ms(260), onComplete: () => g.destroy() })
      this.tweens.add({ targets: turret.barrel, y: 6, duration: this.ms(70), yoyo: true })
      this.pop(to.x, to.y, this.c('gameFire'), { count: 22, spread: 170 })
      this.pop(to.x, to.y, this.c('gameGold'), { count: 10, spread: 100, texture: 'fx-orb' })
      this.ring(to.x, to.y, this.c('gameGold'), 2.6, 480)
      this.floatText(to.x, to.y - 18, '+10', 'gameGold', 22)
      this.shake(110, 0.005)
    }

    impact(at) {
      const x = at.x
      const y = this.groundY
      this.pop(x, y, this.c('gameFire'), { count: 18, spread: 150 })
      this.ring(x, y, this.c('error'), 3, 520)
      this.domeFlash.setAlpha(1)
      this.tweens.add({ targets: this.domeFlash, alpha: 0, duration: this.ms(420) })
      this.shake(200, 0.01)
    }

    sputter(index) {
      const turret = this.turretFor(index)
      this.pop(turret.x, turret.y, this.c('error'), { count: 9, spread: 90, texture: 'fx-orb' })
      this.tweens.add({ targets: turret.c, x: turret.x + 4, duration: this.ms(40), yoyo: true, repeat: 2 })
      this.shake(100, 0.004)
    }
  }
}
