// The global effects layer. One transparent full-viewport Phaser canvas sits
// above the quiz play screen; any game view asks for a burst, a floating
// score, a lightning arc between two cards, a miss spark, a hint beacon, or a
// round-clear confetti fountain, in viewport coordinates.
import { createStageScene } from './base.js'

const TONES = {
  accent: 'accent',
  gold: 'gameGold',
  success: 'gameSuccess',
  danger: 'error',
  fire: 'gameFire',
  ink: 'ink',
}

export function createFxOverlayScene(Phaser) {
  const Stage = createStageScene(Phaser)
  return class FxScene extends Stage {
    constructor() {
      super('fx')
    }

    create() {
      this.ensureFxTextures()
      super.create()
    }

    tone(name) {
      return this.c(TONES[name] ?? 'accent')
    }

    burstAt(x, y, opts = {}) {
      const color = this.tone(opts.tone ?? 'accent')
      const spread = opts.spread ?? 120
      this.pop(x, y, color, { count: opts.count ?? 16, spread })
      this.pop(x, y, this.tone('gold'), { count: Math.ceil((opts.count ?? 16) / 2), spread: spread * 0.7, texture: 'fx-orb', scale: 0.7 })
      this.ring(x, y, color, Math.max(1, spread / 55))
    }

    floatTextAt(x, y, text, opts = {}) {
      const key = TONES[opts.tone ?? 'gold'] ?? 'gameGold'
      this.floatText(x, y, text, key, Math.round(22 * (opts.scale ?? 1)))
    }

    arcBetween(x1, y1, x2, y2, opts = {}) {
      const color = this.tone(opts.tone ?? 'accent')
      const dx = x2 - x1
      const dy = y2 - y1
      const length = Math.hypot(dx, dy) || 1
      const nx = -dy / length
      const ny = dx / length
      const points = [{ x: x1, y: y1 }]
      const segments = 7
      for (let i = 1; i < segments; i += 1) {
        const t = i / segments
        const offset = (Math.random() - 0.5) * Math.min(38, length * 0.25)
        points.push({ x: x1 + dx * t + nx * offset, y: y1 + dy * t + ny * offset })
      }
      points.push({ x: x2, y: y2 })
      const g = this.add.graphics()
      g.lineStyle(8, color, 0.28)
      g.strokePoints(points)
      g.lineStyle(3, color, 1)
      g.strokePoints(points)
      g.lineStyle(1.5, 0xffffff, 0.9)
      g.strokePoints(points)
      this.tweens.add({
        targets: g,
        alpha: 0,
        duration: this.ms(340),
        ease: 'Cubic.easeIn',
        onComplete: () => g.destroy(),
      })
      this.pop(x1, y1, color, { count: 8, spread: 80 })
      this.pop(x2, y2, color, { count: 8, spread: 80 })
    }

    missAt(x, y) {
      this.pop(x, y, this.tone('danger'), { count: 10, spread: 90, gravity: 320, texture: 'fx-orb' })
      this.ring(x, y, this.tone('danger'), 1.1, 320)
    }

    hintAt(x, y) {
      const color = this.tone('gold')
      for (let i = 0; i < 3; i += 1) {
        this.time.delayedCall(this.ms(i * 220), () => this.ring(x, y, color, 2.8, 700))
      }
      this.pop(x, y, color, { count: 8, spread: 70, texture: 'fx-orb', gravity: 0 })
    }

    celebrate() {
      const colors = [this.tone('accent'), this.tone('gold'), this.tone('success'), this.c('highlight'), this.tone('fire')]
      const count = this.reduced ? 10 : 46
      const sides = [
        { x: this.W * 0.1, min: -82, max: -48 },
        { x: this.W * 0.9, min: -132, max: -98 },
      ]
      for (const side of sides) {
        const emitter = this.add.particles(side.x, this.H * 0.96, 'fx-confetti', {
          speed: { min: 320, max: 700 },
          angle: { min: side.min, max: side.max },
          lifespan: { min: 1300, max: 2000 },
          gravityY: 720,
          scale: { start: 1.1, end: 0.8 },
          rotate: { start: 0, end: 540 },
          alpha: { start: 1, end: 0.2 },
          tint: colors,
          emitting: false,
        })
        emitter.explode(count)
        this.time.delayedCall(2300, () => emitter.destroy())
      }
      if (this.reduced) return
      for (let i = 0; i < 4; i += 1) {
        this.time.delayedCall(180 * i + 80, () => {
          const x = this.W * (0.2 + Math.random() * 0.6)
          const y = this.H * (0.2 + Math.random() * 0.3)
          this.burstAt(x, y, { tone: ['gold', 'accent', 'success', 'fire'][i % 4], count: 20, spread: 150 })
        })
      }
    }
  }
}
