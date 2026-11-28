// Shared base for every Phaser stage scene. Subclasses draw their scenery in
// `buildStatic(w, h)` (called on create and on every resize) and react to the
// view's snapshot in `sync(state)`. Nothing here imports Phaser: the class is
// created from the dynamically loaded module, so Node never loads it.
import { mixColor, readGamePalette, shade } from './palette.js'
import { prefersReducedMotion } from './loader.js'

export const FONT_STACK = '"Hiragino Sans","Noto Sans TC","Noto Sans JP",sans-serif'

export function createStageScene(Phaser) {
  return class StageScene extends Phaser.Scene {
    constructor(key) {
      super({ key })
      this.isReady = false
      this.onReady = null
    }

    init() {
      this.palette = readGamePalette()
      this.reduced = prefersReducedMotion()
      this.W = 1
      this.H = 1
    }

    create() {
      this.relayout()
      this.scale.on('resize', this.relayout, this)
      this.events.once('shutdown', () => this.scale.off('resize', this.relayout, this))
      this.isReady = true
      if (this.onReady) this.onReady()
    }

    relayout() {
      const size = this.scale.gameSize
      const w = Math.max(1, Math.round(size.width))
      const h = Math.max(1, Math.round(size.height))
      if (w === this.W && h === this.H && this.laidOut) return
      this.W = w
      this.H = h
      this.laidOut = true
      if (this.buildStatic) this.buildStatic(w, h)
      if (this.lastState && this.sync) this.sync(this.lastState)
    }

    // Numeric colour for a palette key ('accent', 'gameGold', ...).
    c(key) {
      return this.palette[key]?.hex ?? 0xffffff
    }

    css(key) {
      return this.palette[key]?.css ?? 'transparent'
    }

    shade(key, amount) {
      return shade(this.c(key), amount)
    }

    // Vertical gradient rectangle made of bands (no Graphics gradient fill in
    // the canvas renderer).
    vgrad(g, x, y, w, h, top, bottom, steps = 28) {
      const band = h / steps
      for (let i = 0; i < steps; i += 1) {
        g.fillStyle(mixColor(top, bottom, i / (steps - 1)), 1)
        g.fillRect(x, y + i * band, w, band + 1)
      }
    }

    // Build a texture once per game from a Graphics draw callback.
    ensureTexture(key, width, height, draw) {
      if (this.textures.exists(key)) return
      const g = this.make.graphics({ x: 0, y: 0, add: false })
      draw(g)
      g.generateTexture(key, width, height)
      g.destroy()
    }

    // Duration helper: motion collapses under prefers-reduced-motion.
    ms(value) {
      return this.reduced ? Math.max(1, Math.round(value / 4)) : value
    }

    text(x, y, value, size, colorKey, extra = {}) {
      const t = this.add.text(x, y, String(value), {
        fontFamily: FONT_STACK,
        fontSize: `${size}px`,
        fontStyle: 'bold',
        color: this.css(colorKey),
        ...extra,
      })
      t.setResolution(2)
      return t
    }

    ring(x, y, color, scaleTo, duration = 420) {
      const ring = this.add.image(x, y, 'fx-ring').setTint(color).setScale(0.2).setAlpha(0.9)
      this.tweens.add({
        targets: ring,
        scale: scaleTo,
        alpha: 0,
        duration: this.ms(duration),
        ease: 'Cubic.easeOut',
        onComplete: () => ring.destroy(),
      })
      return ring
    }

    // Small particle pop used by every scene. The textures come from
    // `ensureFxTextures`.
    pop(x, y, color, { count = 12, spread = 110, texture = 'fx-star', gravity = 220, scale = 0.9 } = {}) {
      const n = this.reduced ? Math.ceil(count / 3) : count
      const emitter = this.add.particles(x, y, texture, {
        speed: { min: spread * 0.4, max: spread * 1.6 },
        angle: { min: 0, max: 360 },
        lifespan: { min: 360, max: 760 },
        scale: { start: scale, end: 0 },
        alpha: { start: 1, end: 0 },
        rotate: { start: 0, end: 360 },
        gravityY: gravity,
        tint: color,
        emitting: false,
      })
      emitter.explode(n)
      this.time.delayedCall(900, () => emitter.destroy())
      return emitter
    }

    floatText(x, y, value, colorKey = 'gameGold', size = 22) {
      const label = this.text(x, y, value, size, colorKey, {
        stroke: this.css('surface'),
        strokeThickness: 5,
      })
      label.setOrigin(0.5).setScale(0.4)
      this.tweens.add({
        targets: label,
        scale: 1,
        duration: this.ms(160),
        ease: 'Back.easeOut',
      })
      this.tweens.add({
        targets: label,
        y: y - 46,
        alpha: 0,
        delay: this.ms(240),
        duration: this.ms(620),
        ease: 'Cubic.easeIn',
        onComplete: () => label.destroy(),
      })
      return label
    }

    shake(duration = 140, intensity = 0.006) {
      if (this.reduced) return
      this.cameras.main.shake(duration, intensity)
    }

    // Entry point for the host's queued calls.
    receive(state) {
      this.lastState = state
      if (this.sync) this.sync(state)
    }

    ensureFxTextures() {
      this.ensureTexture('fx-orb', 16, 16, (g) => {
        g.fillStyle(0xffffff, 0.25)
        g.fillCircle(8, 8, 8)
        g.fillStyle(0xffffff, 0.6)
        g.fillCircle(8, 8, 5)
        g.fillStyle(0xffffff, 1)
        g.fillCircle(8, 8, 3)
      })
      this.ensureTexture('fx-star', 20, 20, (g) => {
        g.fillStyle(0xffffff, 1)
        g.beginPath()
        g.moveTo(10, 0)
        g.lineTo(13, 7)
        g.lineTo(20, 10)
        g.lineTo(13, 13)
        g.lineTo(10, 20)
        g.lineTo(7, 13)
        g.lineTo(0, 10)
        g.lineTo(7, 7)
        g.closePath()
        g.fillPath()
      })
      this.ensureTexture('fx-confetti', 10, 6, (g) => {
        g.fillStyle(0xffffff, 1)
        g.fillRect(0, 0, 10, 6)
      })
      this.ensureTexture('fx-ring', 64, 64, (g) => {
        g.lineStyle(3, 0xffffff, 1)
        g.strokeCircle(32, 32, 28)
      })
    }
  }
}
