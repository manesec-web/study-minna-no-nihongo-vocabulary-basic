// 太空射擊 stage: deep-space starfield, player starfighter gliding across 5
// lanes at the bottom, descending alien saucer formations aligned with DOM
// word plates, upward plasma laser beams, and shield/explosion FX.
import { createStageScene } from '../base.js'

export const SHOOTER_LANE_X = [0.14, 0.32, 0.5, 0.68, 0.86]
export const SHOOTER_WAVE_TOP = 0.1
export const SHOOTER_WAVE_SPAN = 0.62

export function shooterLaneX(lane) {
  return SHOOTER_LANE_X[Math.max(0, Math.min(4, lane ?? 2))]
}

export function shooterWaveY(y) {
  return SHOOTER_WAVE_TOP + (SHOOTER_WAVE_SPAN * Math.max(0, Math.min(100, y ?? 0))) / 100
}

export function createShooterScene(Phaser) {
  const Stage = createStageScene(Phaser)
  return class ShooterScene extends Stage {
    constructor() {
      super('shooter')
      this.saucers = new Map()
      this.lastShotSeq = 0
      this.lastImpactSeq = 0
      this.shipLane = 2
    }

    create() {
      this.ensureFxTextures()
      this.ensureTexture('shoot-stars', 128, 128, (g) => {
        for (let i = 0; i < 32; i += 1) {
          g.fillStyle(0xffffff, 0.25 + Math.random() * 0.75)
          g.fillCircle(Math.random() * 128, Math.random() * 128, 0.6 + Math.random() * 1.3)
        }
      })
      this.ensureTexture('shoot-ufo', 68, 42, (g) => {
        g.fillStyle(this.c('accent'), 0.22)
        g.fillEllipse(34, 24, 66, 26)
        g.fillStyle(this.c('surfaceStrong'), 1)
        g.fillEllipse(34, 24, 58, 20)
        g.lineStyle(2, this.c('highlight'), 0.9)
        g.strokeEllipse(34, 24, 58, 20)
        g.fillStyle(this.c('highlight'), 0.85)
        g.fillEllipse(34, 15, 28, 16)
        g.fillStyle(0xffffff, 0.45)
        g.fillEllipse(29, 12, 10, 5)
        for (const lx of [16, 28, 40, 52]) {
          g.fillStyle(this.c('gameGold'), 1)
          g.fillCircle(lx, 24, 2.6)
        }
      })
      super.create()
    }

    clearSaucers() {
      for (const entry of this.saucers.values()) {
        if (entry.tween) entry.tween.stop()
        if (entry.sprite) {
          this.tweens.killTweensOf(entry.sprite)
          entry.sprite.destroy()
        }
      }
      this.saucers.clear()
    }

    buildStatic(w, h) {
      this.clearSaucers()
      if (this.layer) this.layer.destroy(true)
      if (this.thruster) this.thruster.destroy()
      this.layer = this.add.container(0, 0)

      const bg = this.add.graphics()
      this.vgrad(bg, 0, 0, w, h, this.c('gameStageDeep'), this.c('gameStageMid'))
      bg.fillStyle(this.c('accent'), 0.08)
      bg.fillCircle(w * 0.22, h * 0.28, h * 0.3)
      bg.fillStyle(this.c('highlight'), 0.06)
      bg.fillCircle(w * 0.8, h * 0.2, h * 0.24)
      // Faint lane laser guides
      bg.lineStyle(1, this.c('accent'), 0.14)
      for (let i = 0; i < 5; i += 1) {
        const lx = w * shooterLaneX(i)
        bg.lineBetween(lx, 0, lx, h * 0.88)
      }
      this.layer.add(bg)

      this.stars = this.add.tileSprite(0, 0, w, h, 'shoot-stars').setOrigin(0, 0).setAlpha(0.9)
      this.layer.add(this.stars)

      // Defense shield line near bottom
      this.shieldY = h * 0.82
      const shield = this.add.graphics()
      shield.lineStyle(2, this.c('highlight'), 0.4)
      shield.lineBetween(w * 0.04, this.shieldY, w * 0.96, this.shieldY)
      this.layer.add(shield)

      // Player Starfighter
      this.shipY = h * 0.89
      this.ship = this.add.container(w * shooterLaneX(this.shipLane), this.shipY).setDepth(8)
      const sg = this.add.graphics()
      const s = Math.max(0.7, Math.min(1.1, h / 260))
      sg.fillStyle(this.c('gameFire'), 0.85)
      sg.fillTriangle(-5 * s, 14 * s, 5 * s, 14 * s, 0, 24 * s)
      sg.fillStyle(this.c('accent'), 1)
      sg.fillTriangle(-20 * s, 14 * s, 20 * s, 14 * s, 0, -18 * s)
      sg.fillStyle(this.c('surfaceStrong'), 1)
      sg.fillTriangle(-10 * s, 10 * s, 10 * s, 10 * s, 0, -22 * s)
      sg.fillStyle(this.c('highlight'), 1)
      sg.fillEllipse(0, -4 * s, 8 * s, 14 * s)
      sg.fillStyle(this.c('gameGold'), 1)
      sg.fillRect(-16 * s, 2 * s, 4 * s, 10 * s)
      sg.fillRect(12 * s, 2 * s, 4 * s, 10 * s)
      this.ship.add(sg)
      this.layer.add(this.ship)

      if (!this.reduced) {
        this.thruster = this.add.particles(0, 0, 'fx-orb', {
          lifespan: 300,
          speedY: { min: 30, max: 70 },
          scale: { start: 0.7, end: 0 },
          alpha: { start: 0.8, end: 0 },
          tint: [this.c('gameFire'), this.c('gameGold')],
          frequency: 45,
          follow: this.ship,
          followOffset: { x: 0, y: 18 * s },
        })
        this.thruster.setDepth(7)
      }

      this.ufoScale = Math.max(0.58, Math.min(1.0, (w * 0.14) / 68))
    }

    update(_time, delta) {
      if (this.stars && !this.reduced) this.stars.tilePositionY -= delta * 0.028
    }

    sync(s) {
      if (!this.layer) return
      const lane = s.playerLane ?? 2
      if (lane !== this.shipLane && this.ship) {
        this.shipLane = lane
        this.tweens.killTweensOf(this.ship)
        this.tweens.add({
          targets: this.ship,
          x: this.W * shooterLaneX(lane),
          duration: this.ms(110),
          ease: 'Cubic.easeOut',
        })
      }

      if (s.lastShot && s.lastShot.seq > this.lastShotSeq) {
        this.lastShotSeq = s.lastShot.seq
        this.fireLaser(s.lastShot)
      }
      if (s.lastImpact && s.lastImpact.seq > this.lastImpactSeq) {
        this.lastImpactSeq = s.lastImpact.seq
        for (const item of s.lastImpact.items ?? []) {
          const ix = this.W * shooterLaneX(item.lane)
          this.pop(ix, this.shieldY, this.c('gameFire'), { count: 16, spread: 140 })
          this.ring(ix, this.shieldY, this.c('error'), 2.4, 420)
        }
        this.shake(180, 0.009)
      }

      const list = s.active ? (s.enemies ?? []) : []
      const activeIds = new Set(list.map((e) => e.id))
      for (const [id, entry] of this.saucers.entries()) {
        if (!activeIds.has(id)) {
          if (entry.tween) entry.tween.stop()
          if (entry.sprite) {
            this.tweens.killTweensOf(entry.sprite)
            entry.sprite.destroy()
          }
          this.saucers.delete(id)
        }
      }

      const ty = this.H * shooterWaveY(s.waveY)
      for (const e of list) {
        const tx = this.W * shooterLaneX(e.lane)
        let entry = this.saucers.get(e.id)
        if (!entry) {
          const sprite = this.add
            .image(tx, ty, 'shoot-ufo')
            .setDepth(5)
            .setScale(this.ufoScale)
            .setAlpha(0)
          this.layer.add(sprite)
          this.tweens.add({ targets: sprite, alpha: 1, duration: this.ms(180) })
          entry = { sprite, tween: null }
          this.saucers.set(e.id, entry)
        } else {
          if (entry.tween) entry.tween.stop()
          entry.tween = this.tweens.add({
            targets: entry.sprite,
            x: tx,
            y: ty,
            duration: this.reduced ? 1 : s.tickMs,
            ease: 'Linear',
          })
        }
        if ((s.waveY ?? 0) > 65) entry.sprite.setTint(this.c('error'))
        else entry.sprite.clearTint()
      }
    }

    fireLaser(shot) {
      const sx = this.W * shooterLaneX(shot.lane)
      const sy = this.shipY - 18
      const ey = shot.kind === 'blank' ? this.H * 0.04 : this.H * shooterWaveY(shot.y)
      const color = shot.kind === 'miss' ? this.c('error') : this.c('highlight')
      const g = this.add.graphics().setDepth(9)
      g.lineStyle(8, color, 0.35)
      g.lineBetween(sx, sy, sx, ey)
      g.lineStyle(3, 0xffffff, 1)
      g.lineBetween(sx, sy, sx, ey)
      this.tweens.add({ targets: g, alpha: 0, duration: this.ms(220), onComplete: () => g.destroy() })
      if (this.ship) {
        this.tweens.add({ targets: this.ship, y: this.shipY + 4, duration: this.ms(65), yoyo: true })
      }
      if (shot.kind === 'hit') {
        this.pop(sx, ey, this.c('gameGold'), { count: 20, spread: 160 })
        this.pop(sx, ey, this.c('gameFire'), { count: 10, spread: 110, texture: 'fx-orb' })
        this.ring(sx, ey, this.c('gameGold'), 2.4, 420)
        this.floatText(sx, ey - 16, '+10', 'gameGold', 22)
        this.shake(100, 0.004)
      } else if (shot.kind === 'miss') {
        this.pop(sx, ey, this.c('error'), { count: 14, spread: 120, texture: 'fx-orb' })
        this.ring(sx, ey, this.c('error'), 2.0, 360)
        this.shake(140, 0.007)
      }
    }
  }
}
