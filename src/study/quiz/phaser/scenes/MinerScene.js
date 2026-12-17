// 黃金礦工 stage: underground gold mine shaft with timber headframe, brass
// winch, swinging grappling claw, aim sightline, and reel-in / miss / empty FX.
import { createStageScene } from '../base.js'
import { MINER_PIVOT, minerSlotAt } from '../../games/game-miner.js'

export { MINER_PIVOT, minerSlotAt }

export function createMinerScene(Phaser) {
  const Stage = createStageScene(Phaser)
  return class MinerScene extends Stage {
    constructor() {
      super('miner')
      this.targetAngle = -54
      this.displayAngle = -54
      this.lastCastSeq = 0
      this.castState = null
    }

    create() {
      this.ensureFxTextures()
      super.create()
    }

    buildStatic(w, h) {
      if (this.layer) this.layer.destroy(true)
      this.layer = this.add.container(0, 0)

      const horizonY = h * 0.21
      const bg = this.add.graphics()

      // Surface sky above mine shaft
      this.vgrad(bg, 0, 0, w, horizonY, this.c('gameStageDeep'), this.c('gameStageMid'), 10)

      // Layered underground mine shaft
      this.vgrad(bg, 0, horizonY, w, h - horizonY, this.c('gameBurrowRim'), this.c('gameBurrow'), 14)
      this.vgrad(
        bg,
        0,
        h * 0.56,
        w,
        h * 0.44,
        this.c('gameBurrow'),
        this.shade('gameBurrow', -0.45),
        14,
      )

      // Timber side pillars + horizontal shaft beams
      bg.fillStyle(this.c('gameWoodDark'), 1)
      bg.fillRect(0, horizonY, 12, h - horizonY)
      bg.fillRect(w - 12, horizonY, 12, h - horizonY)
      bg.fillStyle(this.c('gameWood'), 1)
      bg.fillRect(0, horizonY - 4, w, 8)
      bg.fillStyle(this.c('gameBurrowRim'), 0.45)
      bg.fillRect(12, h * 0.46, w - 24, 2)
      bg.fillRect(12, h * 0.72, w - 24, 2)

      // Deterministic underground pebbles and mineral sparkles
      const specks = [
        [0.12, 0.36, 3],
        [0.26, 0.64, 4],
        [0.39, 0.42, 3],
        [0.61, 0.44, 4],
        [0.74, 0.66, 3],
        [0.88, 0.38, 3],
        [0.2, 0.88, 4],
        [0.48, 0.86, 3],
        [0.81, 0.88, 4],
      ]
      for (let i = 0; i < specks.length; i += 1) {
        const [sx, sy, sr] = specks[i]
        bg.fillStyle(i % 2 === 0 ? this.c('gameGold') : this.shade('gameBurrow', -0.55), i % 2 === 0 ? 0.32 : 0.45)
        bg.fillCircle(w * sx, h * sy, sr)
      }

      // Miner & brass winch assembly at pivot
      const px = w * MINER_PIVOT.x
      const py = h * MINER_PIVOT.y
      // Wooden A-frame
      bg.fillStyle(this.c('gameWoodDark'), 1)
      bg.fillRect(px - 28, py - 24, 6, 26)
      bg.fillRect(px + 22, py - 24, 6, 26)
      bg.fillRect(px - 32, py - 26, 64, 6)
      // Miner torso + hard hat + headlamp
      bg.fillStyle(this.c('accent'), 1)
      bg.fillRoundedRect(px - 12, py - 32, 24, 18, 5)
      bg.fillStyle(this.c('gameGold'), 1)
      bg.fillCircle(px, py - 38, 10)
      bg.fillRect(px - 12, py - 38, 24, 4)
      bg.fillStyle(this.c('highlight'), 1)
      bg.fillCircle(px + 7, py - 41, 3.5)
      bg.fillStyle(this.c('gameFire'), 0.25)
      bg.fillCircle(px + 7, py - 41, 7)
      // Winch spool
      bg.fillStyle(this.c('surfaceStrong'), 1)
      bg.fillCircle(px, py - 2, 10)
      bg.fillStyle(this.c('gameGold'), 1)
      bg.fillCircle(px, py - 2, 6)
      this.layer.add(bg)

      this.rope = this.add.graphics().setDepth(6)
      this.layer.add(this.rope)
      this.drawClaw(this.displayAngle, 0)
    }

    drawClaw(angleDeg, progress, kind = null) {
      if (!this.rope) return
      this.rope.clear()
      const px = this.W * MINER_PIVOT.x
      const py = this.H * MINER_PIVOT.y
      const rad = (angleDeg * Math.PI) / 180
      const dirX = Math.sin(rad)
      const dirY = Math.cos(rad)

      let tipDist = 26
      if (this.castState) {
        tipDist = 26 + (this.castState.dist - 26) * progress
      } else {
        // Subtle dashed aim sightline while pendulum swings
        const guideEnd = Math.min(this.W, this.H) * 0.56
        this.rope.lineStyle(2, this.c('gameGold'), 0.28)
        for (let d = 34; d < guideEnd; d += 18) {
          const d2 = Math.min(guideEnd, d + 8)
          this.rope.lineBetween(px + dirX * d, py + dirY * d, px + dirX * d2, py + dirY * d2)
        }
      }

      const tx = px + dirX * tipDist
      const ty = py + dirY * tipDist

      // Tension cable
      this.rope.lineStyle(3, this.c('surfaceStrong'), 0.95)
      this.rope.lineBetween(px, py, tx, ty)

      // Grappling claw prongs
      const perpX = Math.cos(rad)
      const perpY = -Math.sin(rad)
      const spread = kind === 'hit' && this.castState?.reeling ? 6 : 11
      const jawLen = 13

      this.rope.fillStyle(this.c('gameGold'), 1)
      this.rope.fillCircle(tx, ty, 5)
      this.rope.lineStyle(3, this.c('gameGold'), 1)
      this.rope.lineBetween(tx, ty, tx - perpX * spread + dirX * 6, ty - perpY * spread + dirY * 6)
      this.rope.lineBetween(
        tx - perpX * spread + dirX * 6,
        ty - perpY * spread + dirY * 6,
        tx - perpX * (spread - 4) + dirX * jawLen,
        ty - perpY * (spread - 4) + dirY * jawLen,
      )
      this.rope.lineBetween(tx, ty, tx + perpX * spread + dirX * 6, ty + perpY * spread + dirY * 6)
      this.rope.lineBetween(
        tx + perpX * spread + dirX * 6,
        ty + perpY * spread + dirY * 6,
        tx + perpX * (spread - 4) + dirX * jawLen,
        ty + perpY * (spread - 4) + dirY * jawLen,
      )

      // Gold nugget carried inside closed claw on successful reel-in
      if (kind === 'hit' && this.castState?.reeling) {
        const nx = tx + dirX * 11
        const ny = ty + dirY * 11
        this.rope.fillStyle(this.c('gameGold'), 1)
        this.rope.fillCircle(nx, ny, 9)
        this.rope.lineStyle(2, this.c('highlight'), 0.9)
        this.rope.strokeCircle(nx, ny, 9)
      }
    }

    sync(s) {
      if (!this.layer) return
      const nextAngle = s.angle ?? 0
      this.targetAngle = nextAngle
      if (this.reduced && !this.castState) {
        this.displayAngle = nextAngle
      }

      if (s.lastCast && s.lastCast.seq > this.lastCastSeq) {
        this.lastCastSeq = s.lastCast.seq
        const cast = s.lastCast
        const px = this.W * MINER_PIVOT.x
        const py = this.H * MINER_PIVOT.y
        const angle = cast.angle ?? nextAngle
        const rad = (angle * Math.PI) / 180
        const defaultDist = Math.min(this.W, this.H) * 0.62
        let tx = px + Math.sin(rad) * defaultDist
        let ty = py + Math.cos(rad) * defaultDist
        let dist = defaultDist

        if (cast.x != null && cast.y != null) {
          tx = this.W * cast.x
          ty = this.H * cast.y
          dist = Math.hypot(tx - px, ty - py)
        }

        this.tweens.killTweensOf(this)
        this.displayAngle = angle
        this.castState = {
          angle,
          dist,
          kind: cast.kind,
          progress: 0,
          reeling: false,
        }

        const outMs = this.ms(180)
        const backMs = this.ms(cast.kind === 'hit' ? 260 : 200)

        this.tweens.add({
          targets: this.castState,
          progress: 1,
          duration: outMs,
          ease: 'Cubic.easeOut',
          onComplete: () => {
            if (!this.castState) return
            this.castState.reeling = true
            if (cast.kind === 'hit') {
              this.pop(tx, ty, this.c('gameGold'), { count: 24, spread: 160 })
              this.ring(tx, ty, this.c('gameGold'), 2.4, 420)
              this.floatText(tx, ty - 22, `+$${cast.reward ?? 100}`, 'gameGold', 20)
            } else if (cast.kind === 'miss') {
              this.pop(tx, ty, this.c('error'), { count: 14, spread: 120, texture: 'fx-orb' })
              this.ring(tx, ty, this.c('error'), 2.0, 360)
              this.shake(150, 0.007)
            } else {
              this.pop(tx, ty, this.c('gameBurrowRim'), { count: 10, spread: 80, texture: 'fx-orb' })
            }

            this.tweens.add({
              targets: this.castState,
              progress: 0,
              duration: backMs,
              ease: 'Cubic.easeInOut',
              onComplete: () => {
                this.castState = null
              },
            })
          },
        })
      }
    }

    update(_time, delta) {
      if (!this.rope) return
      if (this.castState) {
        this.drawClaw(this.castState.angle, this.castState.progress, this.castState.kind)
        return
      }
      if (!this.reduced) {
        const t = Math.min(1, delta / 95)
        this.displayAngle += (this.targetAngle - this.displayAngle) * t
      } else {
        this.displayAngle = this.targetAngle
      }
      this.drawClaw(this.displayAngle, 0)
    }
  }
}
