// 極速跑酷 stage: perspective 3-lane glowing track with scrolling dashed
// lane stripes, bobbing hero runner strafing across lanes 0..2, approaching
// gate barrier frame, boost shatter on correct lane, and crash spark on miss.
import { createStageScene } from '../base.js'

export const RUNNER_LANE_X = [0.22, 0.5, 0.78]
export const RUNNER_TOP_X = [0.36, 0.5, 0.64]
export const RUNNER_GATE_TOP = 0.14
export const RUNNER_GATE_SPAN = 0.62

export function runnerLaneX(lane, y = 100) {
  const idx = Math.max(0, Math.min(2, lane ?? 1))
  const t = Math.max(0, Math.min(100, y ?? 100)) / 100
  return RUNNER_TOP_X[idx] + (RUNNER_LANE_X[idx] - RUNNER_TOP_X[idx]) * t
}

export function runnerGateY(y) {
  return RUNNER_GATE_TOP + (RUNNER_GATE_SPAN * Math.max(0, Math.min(100, y ?? 0))) / 100
}

export function createRunnerScene(Phaser) {
  const Stage = createStageScene(Phaser)
  return class RunnerScene extends Stage {
    constructor() {
      super('runner')
      this.runnerLane = 1
      this.lastGateSeq = 0
      this.scroll = 0
    }

    create() {
      this.ensureFxTextures()
      super.create()
    }

    buildStatic(w, h) {
      if (this.layer) this.layer.destroy(true)
      this.layer = this.add.container(0, 0)

      const bg = this.add.graphics()
      this.vgrad(bg, 0, 0, w, h * 0.25, this.c('gameStageDeep'), this.c('gameStageMid'), 12)
      // Perspective road trapezoid
      const horizonY = h * 0.12
      bg.fillStyle(this.shade('gameStageMid', -0.25), 1)
      bg.fillTriangle(w * 0.28, horizonY, w * 0.72, horizonY, w * 0.98, h)
      bg.fillTriangle(w * 0.28, horizonY, w * 0.98, h, w * 0.02, h)
      // Road outer neon edges
      bg.lineStyle(3, this.c('accent'), 0.7)
      bg.lineBetween(w * 0.28, horizonY, w * 0.02, h)
      bg.lineBetween(w * 0.72, horizonY, w * 0.98, h)
      this.layer.add(bg)

      this.roadLines = this.add.graphics()
      this.layer.add(this.roadLines)

      // Gate energy beam across current gate Y
      this.gateLine = this.add.graphics().setDepth(4)
      this.layer.add(this.gateLine)

      // Hero Runner sprite at bottom
      this.runnerY = h * 0.86
      this.runner = this.add.container(w * runnerLaneX(this.runnerLane, 92), this.runnerY).setDepth(8)
      const s = Math.max(0.7, Math.min(1.15, h / 240))
      const rg = this.add.graphics()
      rg.fillStyle(0x000000, 0.28)
      rg.fillEllipse(0, 18 * s, 30 * s, 10 * s)
      // Cape / scarf
      rg.fillStyle(this.c('gameFire'), 1)
      rg.fillTriangle(-6 * s, -12 * s, -22 * s, 2 * s, -4 * s, 4 * s)
      // Body
      rg.fillStyle(this.c('accent'), 1)
      rg.fillRoundedRect(-11 * s, -14 * s, 22 * s, 24 * s, 7 * s)
      // Visor head
      rg.fillStyle(this.c('surfaceStrong'), 1)
      rg.fillCircle(0, -22 * s, 11 * s)
      rg.fillStyle(this.c('highlight'), 1)
      rg.fillRoundedRect(-7 * s, -25 * s, 14 * s, 6 * s, 3 * s)
      // Legs
      rg.fillStyle(this.c('gameGold'), 1)
      rg.fillRoundedRect(-9 * s, 10 * s, 7 * s, 10 * s, 3 * s)
      rg.fillRoundedRect(2 * s, 10 * s, 7 * s, 10 * s, 3 * s)
      this.runner.add(rg)
      this.layer.add(this.runner)

      if (!this.reduced) {
        this.tweens.add({
          targets: this.runner,
          y: this.runnerY - 5,
          duration: 180,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        })
      }
    }

    update(_time, delta) {
      if (!this.roadLines || !this.W || !this.H) return
      if (!this.reduced) this.scroll = (this.scroll + delta * 0.0022) % 1
      const g = this.roadLines
      g.clear()
      const w = this.W
      const h = this.H
      const horizonY = h * 0.12
      g.lineStyle(2, this.c('highlight'), 0.45)
      for (let i = 0; i < 6; i += 1) {
        const t0 = ((i + this.scroll) / 6)
        const t1 = Math.min(1, t0 + 0.08)
        const y0 = horizonY + (h - horizonY) * (t0 * t0)
        const y1 = horizonY + (h - horizonY) * (t1 * t1)
        const xL0 = w * (0.43 - 0.12 * t0 * t0)
        const xL1 = w * (0.43 - 0.12 * t1 * t1)
        const xR0 = w * (0.57 + 0.12 * t0 * t0)
        const xR1 = w * (0.57 + 0.12 * t1 * t1)
        g.lineBetween(xL0, y0, xL1, y1)
        g.lineBetween(xR0, y0, xR1, y1)
      }
    }

    sync(s) {
      if (!this.layer) return
      const lane = s.playerLane ?? 1
      if (lane !== this.runnerLane && this.runner) {
        this.runnerLane = lane
        this.tweens.add({
          targets: this.runner,
          x: this.W * runnerLaneX(lane, 92),
          duration: this.ms(120),
          ease: 'Cubic.easeOut',
        })
      }

      if (this.gateLine) {
        this.gateLine.clear()
        if (s.active) {
          const gy = this.H * runnerGateY(s.gateY)
          const left = this.W * (runnerLaneX(0, s.gateY) - 0.11)
          const right = this.W * (runnerLaneX(2, s.gateY) + 0.11)
          this.gateLine.lineStyle(3, this.c('accent'), 0.5)
          this.gateLine.lineBetween(left, gy, right, gy)
        }
      }

      if (s.lastGate && s.lastGate.seq > this.lastGateSeq) {
        this.lastGateSeq = s.lastGate.seq
        const gx = this.W * runnerLaneX(s.lastGate.lane, 88)
        const gy = this.runnerY - 12
        if (s.lastGate.kind === 'hit') {
          this.pop(gx, gy, this.c('gameGold'), { count: 22, spread: 160 })
          this.ring(gx, gy, this.c('gameSuccess'), 2.5, 420)
          this.floatText(gx, gy - 20, '+10', 'gameGold', 22)
        } else {
          this.pop(gx, gy, this.c('error'), { count: 18, spread: 140, texture: 'fx-orb' })
          this.ring(gx, gy, this.c('error'), 2.3, 400)
          this.shake(170, 0.009)
        }
      }
    }
  }
}
