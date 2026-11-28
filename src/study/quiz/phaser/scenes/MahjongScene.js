// 單字麻將 stage: a lush jade Mahjong baize table behind the 3D tile pile and
// wooden rack. Reacts to triple clears with a golden shimmer wave and star
// bursts across the felt. All tiles and tray slots stay crisp DOM.
import { createStageScene } from '../base.js'

export function createMahjongScene(Phaser) {
  const Stage = createStageScene(Phaser)
  return class MahjongScene extends Stage {
    constructor() {
      super('mahjong')
      this.prevCleared = null
    }

    create() {
      this.ensureFxTextures()
      super.create()
    }

    buildStatic(w, h) {
      if (this.layer) this.layer.destroy(true)
      this.layer = this.add.container(0, 0)

      const bg = this.add.graphics()
      this.vgrad(bg, 0, 0, w, h, this.c('mahjongFelt'), this.c('mahjongFeltDeep'), 24)

      // Subtle woven baize diagonal texture.
      bg.lineStyle(1, 0xffffff, 0.04)
      for (let x = -h; x < w + h; x += 22) {
        bg.lineBetween(x, 0, x + h, h)
      }

      // Warm overhead spotlight in the centre of the table.
      bg.fillStyle(this.c('mahjongFace'), 0.06)
      bg.fillEllipse(w / 2, h * 0.42, w * 0.72, h * 0.56)
      bg.fillStyle(this.c('gameGold'), 0.04)
      bg.fillEllipse(w / 2, h * 0.42, w * 0.44, h * 0.34)

      // Inner gold trim frame & corner L-ornaments.
      const inset = 6
      bg.lineStyle(1.5, this.c('gameGold'), 0.32)
      bg.strokeRoundedRect(inset, inset, w - inset * 2, h - inset * 2, 12)
      const arm = 14
      const corners = [
        [inset + 4, inset + 4, 1, 1],
        [w - inset - 4, inset + 4, -1, 1],
        [inset + 4, h - inset - 4, 1, -1],
        [w - inset - 4, h - inset - 4, -1, -1],
      ]
      bg.lineStyle(2.5, this.c('gameGold'), 0.65)
      for (const [cx, cy, sx, sy] of corners) {
        bg.lineBetween(cx, cy, cx + arm * sx, cy)
        bg.lineBetween(cx, cy, cx, cy + arm * sy)
        bg.fillStyle(this.c('gameGold'), 0.75)
        bg.fillCircle(cx + 4 * sx, cy + 4 * sy, 2)
      }

      // Faint decorative centre medallion.
      bg.lineStyle(1, this.c('gameGold'), 0.14)
      bg.strokeCircle(w / 2, h * 0.42, Math.min(w, h) * 0.22)
      this.layer.add(bg)

      this.shimmer = this.add.graphics()
      this.shimmer.fillStyle(this.c('gameGold'), 0.22)
      this.shimmer.fillRect(0, 0, w, h)
      this.shimmer.setAlpha(0)
      this.layer.add(this.shimmer)
    }

    sync(s) {
      const prev = this.prevCleared
      this.prevCleared = s.clearedCount ?? 0
      if (prev == null || !this.shimmer) return
      if ((s.clearedCount ?? 0) > prev) {
        this.shimmer.setAlpha(1)
        this.tweens.add({ targets: this.shimmer, alpha: 0, duration: this.ms(460) })
        this.pop(this.W / 2, this.H * 0.78, this.c('gameGold'), { count: 16, spread: 150 })
        this.ring(this.W / 2, this.H * 0.78, this.c('gameGold'), 2.4, 480)
      }
    }
  }
}
