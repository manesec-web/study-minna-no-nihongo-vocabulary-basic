// 夾娃娃機 stage: UFO Catcher glass cabinet with marquee lights, gantry rail,
// vertical spotlight cone, 3-prong mechanical claw gliding across 5 slots, and
// grab/hoist or slip FX.
import { createStageScene } from '../base.js'

export const CLAW_SLOT_X = [0.12, 0.31, 0.5, 0.69, 0.88]

export function clawSlotX(slot) {
  return CLAW_SLOT_X[Math.max(0, Math.min(4, slot ?? 2))]
}

export function createClawScene(Phaser) {
  const Stage = createStageScene(Phaser)
  return class ClawScene extends Stage {
    constructor() {
      super('claw')
      this.slot = 0
      this.lastGrabSeq = 0
    }

    create() {
      this.ensureFxTextures()
      super.create()
    }

    buildStatic(w, h) {
      if (this.layer) this.layer.destroy(true)
      this.layer = this.add.container(0, 0)

      const bg = this.add.graphics()
      this.vgrad(bg, 0, 0, w, h, this.c('gameStageDeep'), this.c('gameStageMid'), 16)
      // Arcade cabinet frame + marquee bulbs
      bg.fillStyle(this.c('accent'), 0.25)
      bg.fillRect(0, 0, w, h * 0.14)
      for (let i = 0; i < 9; i += 1) {
        bg.fillStyle(this.c('gameGold'), i % 2 ? 0.9 : 0.55)
        bg.fillCircle(w * (0.08 + i * 0.105), h * 0.07, 4)
      }
      // Gantry rail
      bg.fillStyle(this.c('surfaceStrong'), 1)
      bg.fillRect(w * 0.04, h * 0.16, w * 0.92, 6)
      // Prize floor
      bg.fillStyle(this.c('surfaceStrong'), 0.85)
      bg.fillRect(0, h * 0.84, w, h * 0.16)
      this.layer.add(bg)

      // Spotlight cone following claw
      this.spot = this.add.graphics().setDepth(2)
      this.spot.fillStyle(this.c('highlight'), 0.1)
      this.spot.fillTriangle(0, h * 0.18, -w * 0.1, h * 0.85, w * 0.1, h * 0.85)
      this.layer.add(this.spot)

      // Mechanical 3-prong claw
      this.clawTopY = h * 0.19
      this.claw = this.add.container(w * clawSlotX(this.slot), this.clawTopY).setDepth(6)
      const cg = this.add.graphics()
      cg.lineStyle(3, this.c('muted'), 1)
      cg.lineBetween(0, 0, 0, 22)
      cg.fillStyle(this.c('gameGold'), 1)
      cg.fillRoundedRect(-10, 20, 20, 10, 4)
      cg.lineStyle(3, this.c('surfaceStrong'), 1)
      cg.lineBetween(-8, 30, -16, 46)
      cg.lineBetween(-16, 46, -8, 56)
      cg.lineBetween(8, 30, 16, 46)
      cg.lineBetween(16, 46, 8, 56)
      this.claw.add(cg)
      this.layer.add(this.claw)

      const startX = w * clawSlotX(this.slot)
      this.spot.setX(startX)
    }

    sync(s) {
      if (!this.layer || !this.claw) return
      const slot = s.clawSlot ?? 0
      const tx = this.W * clawSlotX(slot)
      if (slot !== this.slot) {
        this.slot = slot
        this.tweens.add({
          targets: [this.claw, this.spot],
          x: tx,
          duration: this.ms(140),
          ease: 'Cubic.easeOut',
        })
      }

      if (s.lastGrab && s.lastGrab.seq > this.lastGrabSeq) {
        this.lastGrabSeq = s.lastGrab.seq
        const gx = this.W * clawSlotX(s.lastGrab.index)
        const gy = this.H * 0.72
        this.tweens.add({
          targets: this.claw,
          y: this.H * 0.56,
          duration: this.ms(190),
          yoyo: true,
          ease: 'Cubic.easeInOut',
        })
        if (s.lastGrab.kind === 'hit') {
          this.pop(gx, gy, this.c('gameGold'), { count: 24, spread: 160 })
          this.ring(gx, gy, this.c('gameGold'), 2.4, 440)
          this.floatText(gx, gy - 28, '+10', 'gameGold', 22)
        } else {
          this.pop(gx, gy, this.c('error'), { count: 14, spread: 120, texture: 'fx-orb' })
          this.ring(gx, gy, this.c('error'), 2.0, 360)
          this.shake(150, 0.007)
        }
      }
    }
  }
}
