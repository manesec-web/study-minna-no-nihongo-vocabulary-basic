// 打地鼠 stage: a meadow lawn with nine dirt burrows laid out exactly behind
// the DOM `.whack-grid`. A cartoon mole pops up where the engine says a hole is
// visible, a toy mallet answers a correct tap. The word signs and the tap
// targets stay DOM. PAD / GAP must match the CSS of `.whack-stage`.
import { createStageScene } from '../base.js'

export const WHACK_PAD = 12
export const WHACK_GAP = 12

export function createWhackScene(Phaser) {
  const Stage = createStageScene(Phaser)
  return class WhackScene extends Stage {
    constructor() {
      super('whack')
      this.prev = null
      this.up = []
    }

    create() {
      this.ensureFxTextures()
      super.create()
    }

    buildStatic(w, h) {
      if (this.layer) this.layer.destroy(true)
      this.layer = this.add.container(0, 0)
      const bg = this.add.graphics()
      const light = this.c('gameMeadow')
      const dark = this.c('gameMeadowDeep')
      const stripes = 9
      for (let i = 0; i < stripes; i += 1) {
        bg.fillStyle(i % 2 ? dark : light, 1)
        bg.fillRect(0, (h / stripes) * i, w, h / stripes + 1)
      }
      for (let i = 0; i < 46; i += 1) {
        const x = Math.random() * w
        const y = Math.random() * h
        bg.fillStyle(this.shade('gameMeadow', 0.22), 0.7)
        bg.fillTriangle(x, y, x + 3, y, x + 1.5, y - 7)
      }
      for (let i = 0; i < 7; i += 1) {
        bg.fillStyle([this.c('gameGold'), this.c('surface'), this.c('error')][i % 3], 0.8)
        bg.fillCircle(Math.random() * w, Math.random() * h, 2.4)
      }
      this.layer.add(bg)

      const cw = (w - 2 * WHACK_PAD - 2 * WHACK_GAP) / 3
      const ch = (h - 2 * WHACK_PAD - 2 * WHACK_GAP) / 3
      this.cw = cw
      this.holes = []
      for (let i = 0; i < 9; i += 1) {
        const cx = WHACK_PAD + (i % 3) * (cw + WHACK_GAP) + cw / 2
        const cy = WHACK_PAD + Math.floor(i / 3) * (ch + WHACK_GAP) + ch / 2
        const baseY = cy + cw * 0.3
        const back = this.add.graphics()
        back.fillStyle(this.c('gameBurrowRim'), 1)
        back.fillEllipse(cx, baseY - cw * 0.02, cw * 0.88, cw * 0.4)
        back.fillStyle(this.c('gameBurrow'), 1)
        back.fillEllipse(cx, baseY, cw * 0.74, cw * 0.3)
        this.layer.add(back)
        const mole = this.makeMole(cw)
        mole.setPosition(cx, baseY)
        mole.setVisible(false)
        this.layer.add(mole)
        const front = this.add.graphics()
        front.fillStyle(this.c('gameBurrowRim'), 1)
        front.fillEllipse(cx, baseY + cw * 0.05, cw * 0.84, cw * 0.14)
        front.fillStyle(this.shade('gameMeadow', 0.2), 1)
        for (let k = -3; k <= 3; k += 1) {
          front.fillTriangle(cx + k * cw * 0.12, baseY + cw * 0.04, cx + k * cw * 0.12 + 4, baseY + cw * 0.04, cx + k * cw * 0.12 + 2, baseY - cw * 0.04)
        }
        this.layer.add(front)
        this.holes.push({ cx, cy, baseY, mole })
      }
      this.up = new Array(9).fill(false)
    }

    makeMole(cw) {
      const u = cw / 100
      const c = this.add.container(0, 0)
      const g = this.add.graphics()
      const fur = this.c('gameMole')
      g.fillStyle(this.shade('gameMole', -0.2), 1)
      g.fillCircle(-22 * u, -64 * u, 8 * u)
      g.fillCircle(22 * u, -64 * u, 8 * u)
      g.fillStyle(this.shade('error', 0.5), 1)
      g.fillCircle(-22 * u, -64 * u, 4.5 * u)
      g.fillCircle(22 * u, -64 * u, 4.5 * u)
      g.fillStyle(fur, 1)
      g.fillEllipse(0, -30 * u, 62 * u, 62 * u)
      g.fillCircle(0, -48 * u, 26 * u)
      g.fillStyle(this.c('gameMoleBelly'), 1)
      g.fillEllipse(0, -22 * u, 32 * u, 28 * u)
      g.fillStyle(this.c('ink'), 1)
      g.fillCircle(-10 * u, -50 * u, 3.4 * u)
      g.fillCircle(10 * u, -50 * u, 3.4 * u)
      g.fillStyle(0xffffff, 1)
      g.fillCircle(-9 * u, -51 * u, 1.2 * u)
      g.fillCircle(11 * u, -51 * u, 1.2 * u)
      g.fillStyle(this.c('error'), 0.35)
      g.fillCircle(-18 * u, -40 * u, 4.6 * u)
      g.fillCircle(18 * u, -40 * u, 4.6 * u)
      g.fillStyle(this.shade('error', 0.3), 1)
      g.fillEllipse(0, -41 * u, 12 * u, 8 * u)
      g.fillStyle(this.shade('gameMole', -0.2), 1)
      g.fillEllipse(-20 * u, -8 * u, 14 * u, 10 * u)
      g.fillEllipse(20 * u, -8 * u, 14 * u, 10 * u)
      c.add(g)
      return c
    }

    sync(s) {
      const p = this.prev
      this.prev = { hitN: s.hitN, wrongN: s.wrongN }
      if (!this.holes) return
      if (p && s.hitN > p.hitN && s.hitIndex != null) this.smash(s.hitIndex)
      if (p && s.wrongN > p.wrongN && s.wrongIndex != null) this.miss(s.wrongIndex)
      for (let i = 0; i < 9; i += 1) {
        const visible = Boolean(s.visible[i])
        if (visible && !this.up[i]) this.popUp(i)
        else if (!visible && this.up[i]) this.duck(i)
      }
    }

    popUp(i) {
      const hole = this.holes[i]
      this.up[i] = true
      this.tweens.killTweensOf(hole.mole)
      hole.mole.setVisible(true).setAlpha(1).setScale(1, 0.05)
      this.tweens.add({
        targets: hole.mole,
        scaleY: 1,
        duration: this.ms(190),
        ease: 'Back.easeOut',
      })
      this.pop(hole.cx, hole.baseY, this.c('gameBurrowRim'), { count: 6, spread: 50, texture: 'fx-orb', gravity: 120, scale: 0.6 })
    }

    duck(i) {
      const hole = this.holes[i]
      this.up[i] = false
      this.tweens.killTweensOf(hole.mole)
      this.tweens.add({
        targets: hole.mole,
        scaleY: 0.05,
        duration: this.ms(150),
        ease: 'Cubic.easeIn',
        onComplete: () => hole.mole.setVisible(false),
      })
    }

    smash(i) {
      const hole = this.holes[i]
      this.up[i] = false
      this.tweens.killTweensOf(hole.mole)
      hole.mole.setVisible(true).setAlpha(1)
      this.tweens.add({
        targets: hole.mole,
        scaleY: 0.45,
        duration: this.ms(90),
        yoyo: true,
        onComplete: () => this.tweens.add({ targets: hole.mole, scaleY: 0.05, duration: this.ms(140), onComplete: () => hole.mole.setVisible(false) }),
      })
      const mallet = this.add.container(hole.cx + this.cw * 0.28, hole.baseY - this.cw * 0.78)
      const mg = this.add.graphics()
      mg.fillStyle(this.c('gameWoodDark'), 1)
      mg.fillRoundedRect(-3, -2, 6, this.cw * 0.5, 2)
      mg.fillStyle(this.c('gameWood'), 1)
      mg.fillRoundedRect(-this.cw * 0.16, -this.cw * 0.14, this.cw * 0.32, this.cw * 0.2, 5)
      mg.lineStyle(2, this.c('gameWoodDark'), 1)
      mg.strokeRoundedRect(-this.cw * 0.16, -this.cw * 0.14, this.cw * 0.32, this.cw * 0.2, 5)
      mallet.add(mg)
      mallet.setAngle(-55)
      this.tweens.add({
        targets: mallet,
        angle: 20,
        x: hole.cx + this.cw * 0.06,
        y: hole.baseY - this.cw * 0.58,
        duration: this.ms(110),
        ease: 'Cubic.easeIn',
        onComplete: () => {
          this.tweens.add({ targets: mallet, alpha: 0, duration: this.ms(220), delay: this.ms(80), onComplete: () => mallet.destroy() })
        },
      })
      this.time.delayedCall(this.ms(110), () => {
        this.pop(hole.cx, hole.baseY - this.cw * 0.4, this.c('gameGold'), { count: 16, spread: 120 })
        this.ring(hole.cx, hole.baseY - this.cw * 0.3, this.c('gameGold'), 2.2)
        this.floatText(hole.cx, hole.baseY - this.cw * 0.7, '+10', 'gameGold', 22)
        this.dizzy(hole)
        this.shake(110, 0.005)
      })
    }

    dizzy(hole) {
      const orbit = this.add.container(hole.cx, hole.baseY - this.cw * 0.72)
      for (let k = 0; k < 3; k += 1) {
        const a = (k / 3) * Math.PI * 2
        const star = this.add.image(Math.cos(a) * this.cw * 0.2, Math.sin(a) * this.cw * 0.07, 'fx-star').setTint(this.c('gameGold')).setScale(0.6)
        orbit.add(star)
      }
      this.tweens.add({ targets: orbit, angle: 360, duration: this.ms(700), onComplete: () => orbit.destroy() })
      this.tweens.add({ targets: orbit, alpha: 0, duration: this.ms(300), delay: this.ms(400) })
    }

    miss(i) {
      const hole = this.holes[i]
      this.pop(hole.cx, hole.baseY - this.cw * 0.3, this.c('error'), { count: 10, spread: 90, texture: 'fx-orb' })
      this.floatText(hole.cx, hole.baseY - this.cw * 0.6, '-5s', 'error', 20)
      this.shake(120, 0.006)
    }
  }
}
