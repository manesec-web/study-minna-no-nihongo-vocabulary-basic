// 接蘋果 stage: sunny orchard sky, leafy apple tree canopy, grassy ground,
// cute basket-holding character gliding across 5 lanes, and glossy falling
// apples aligned with DOM hiragana badges.
import { createStageScene } from '../base.js'

export const CATCHER_LANE_X = [0.14, 0.32, 0.5, 0.68, 0.86]
export const CATCHER_TOP = 0.12
export const CATCHER_SPAN = 0.68

export function catcherLaneX(lane) {
  return CATCHER_LANE_X[Math.max(0, Math.min(4, lane ?? 2))]
}

export function catcherAppleY(y) {
  return CATCHER_TOP + (CATCHER_SPAN * Math.max(0, Math.min(100, y ?? 0))) / 100
}

export function createCatcherScene(Phaser) {
  const Stage = createStageScene(Phaser)
  return class CatcherScene extends Stage {
    constructor() {
      super('catcher')
      this.apples = new Map()
      this.heroLane = 2
      this.lastCatchSeq = 0
    }

    create() {
      this.ensureFxTextures()
      this.ensureTexture('catch-apple', 56, 56, (g) => {
        g.fillStyle(this.c('gameWoodDark'), 1)
        g.fillRoundedRect(26, 4, 4, 12, 2)
        g.fillStyle(this.c('gameMeadow'), 1)
        g.fillEllipse(35, 9, 14, 8)
        g.fillStyle(this.c('error'), 1)
        g.fillCircle(28, 32, 20)
        g.fillStyle(this.c('gameFire'), 0.45)
        g.fillCircle(24, 34, 15)
        g.fillStyle(0xffffff, 0.35)
        g.fillEllipse(20, 23, 8, 5)
      })
      super.create()
    }

    clearApples() {
      for (const entry of this.apples.values()) {
        if (entry.tween) entry.tween.stop()
        if (entry.sprite) {
          this.tweens.killTweensOf(entry.sprite)
          entry.sprite.destroy()
        }
      }
      this.apples.clear()
    }

    buildStatic(w, h) {
      this.clearApples()
      if (this.layer) this.layer.destroy(true)
      this.layer = this.add.container(0, 0)

      const bg = this.add.graphics()
      this.vgrad(bg, 0, 0, w, h * 0.84, this.c('gameStageBg'), this.c('surface'), 16)
      // Tree trunks on sides
      bg.fillStyle(this.c('gameWoodDark'), 0.85)
      bg.fillRect(0, 0, w * 0.05, h * 0.84)
      bg.fillRect(w * 0.95, 0, w * 0.05, h * 0.84)
      // Leafy orchard canopy at top
      const canopyColors = [this.c('gameMeadowDeep'), this.c('gameMeadow')]
      for (let i = 0; i < 9; i += 1) {
        bg.fillStyle(canopyColors[i % 2], 0.95)
        bg.fillCircle((w * (i + 0.5)) / 9, h * 0.04, w * 0.11)
      }
      // Grassy ground
      const groundY = h * 0.84
      bg.fillStyle(this.c('gameMeadow'), 1)
      bg.fillRect(0, groundY, w, h - groundY)
      bg.fillStyle(this.c('gameMeadowDeep'), 1)
      bg.fillRect(0, groundY + 8, w, h - groundY - 8)
      this.layer.add(bg)

      // Basket-holding character
      this.heroY = h * 0.86
      this.hero = this.add.container(w * catcherLaneX(this.heroLane), this.heroY).setDepth(7)
      const s = Math.max(0.72, Math.min(1.12, h / 250))
      const hg = this.add.graphics()
      // Head & face
      hg.fillStyle(this.c('gameMoleBelly'), 1)
      hg.fillCircle(0, -24 * s, 12 * s)
      hg.fillStyle(this.c('accent'), 1)
      hg.fillEllipse(0, -33 * s, 26 * s, 10 * s)
      hg.fillStyle(this.c('ink'), 1)
      hg.fillCircle(-4 * s, -24 * s, 2 * s)
      hg.fillCircle(4 * s, -24 * s, 2 * s)
      // Body
      hg.fillStyle(this.c('accent'), 1)
      hg.fillRoundedRect(-10 * s, -12 * s, 20 * s, 16 * s, 5 * s)
      // Woven wood basket held above arms
      hg.fillStyle(this.c('gameWood'), 1)
      hg.fillRoundedRect(-22 * s, -8 * s, 44 * s, 18 * s, 5 * s)
      hg.lineStyle(2, this.c('gameWoodDark'), 1)
      hg.strokeRoundedRect(-22 * s, -8 * s, 44 * s, 18 * s, 5 * s)
      hg.lineBetween(-18 * s, -2 * s, 18 * s, -2 * s)
      hg.lineBetween(-18 * s, 4 * s, 18 * s, 4 * s)
      this.hero.add(hg)
      this.layer.add(this.hero)

      this.appleScale = Math.max(0.65, Math.min(1.0, (w * 0.13) / 56))
    }

    sync(s) {
      if (!this.layer) return
      const lane = s.playerLane ?? 2
      if (lane !== this.heroLane && this.hero) {
        this.heroLane = lane
        this.tweens.killTweensOf(this.hero)
        this.tweens.add({
          targets: this.hero,
          x: this.W * catcherLaneX(lane),
          duration: this.ms(110),
          ease: 'Cubic.easeOut',
        })
      }

      if (s.lastCatch && s.lastCatch.seq > this.lastCatchSeq) {
        this.lastCatchSeq = s.lastCatch.seq
        const cx = this.W * catcherLaneX(s.lastCatch.lane)
        const cy = this.heroY - 10
        if (s.lastCatch.kind === 'good') {
          this.pop(cx, cy, this.c('gameGold'), { count: s.lastCatch.wordClear ? 24 : 14, spread: 140 })
          this.ring(cx, cy, this.c('gameSuccess'), 2.1, 380)
          this.floatText(cx, cy - 22, s.lastCatch.wordClear ? 'CLEAR!' : '+5', 'gameGold', 20)
        } else {
          this.pop(cx, cy, this.c('error'), { count: 14, spread: 120, texture: 'fx-orb' })
          this.ring(cx, cy, this.c('error'), 2.0, 380)
          this.shake(140, 0.007)
        }
      }

      const list = s.active ? (s.apples ?? []) : []
      const activeIds = new Set(list.map((a) => a.id))
      for (const [id, entry] of this.apples.entries()) {
        if (!activeIds.has(id)) {
          if (entry.tween) entry.tween.stop()
          if (entry.sprite) {
            this.tweens.killTweensOf(entry.sprite)
            entry.sprite.destroy()
          }
          this.apples.delete(id)
        }
      }

      for (const a of list) {
        const tx = this.W * catcherLaneX(a.lane)
        const ty = this.H * catcherAppleY(a.y)
        let entry = this.apples.get(a.id)
        if (!entry) {
          const sprite = this.add
            .image(tx, ty, 'catch-apple')
            .setDepth(5)
            .setScale(this.appleScale)
            .setAlpha(0)
          this.layer.add(sprite)
          this.tweens.add({ targets: sprite, alpha: 1, duration: this.ms(160) })
          entry = { sprite, tween: null }
          this.apples.set(a.id, entry)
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
      }
    }
  }
}
