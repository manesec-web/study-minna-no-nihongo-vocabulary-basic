// 單字貪食蛇 stage: a neon arcade board drawn exactly behind the DOM
// `.snake-grid` (13 × 17 cells). The kana cells, their glyphs and the d-pad stay
// DOM. Phaser draws the grid backdrop, the shimmering warp edges (the snake
// wraps through walls), the gliding serpent, the pulsing food beacon and the
// bursts. PAD / GAP must match the CSS of `.snake-stage`.
import { createStageScene } from '../base.js'
import { mixColor } from '../palette.js'

export const SNAKE_COLS = 13
export const SNAKE_ROWS = 17
export const SNAKE_PAD = 5
export const SNAKE_GAP = 2

export function createSnakeScene(Phaser) {
  const Stage = createStageScene(Phaser)
  return class SnakeScene extends Stage {
    constructor() {
      super('snake')
      this.prev = null
      this.fromPts = []
      this.toPts = []
      this.t = 1
      this.tickMs = 400
      this.dir = 'right'
      this.snakeLen = 0
    }

    create() {
      this.ensureFxTextures()
      super.create()
    }

    cellSize() {
      return (this.W - 2 * SNAKE_PAD - (SNAKE_COLS - 1) * SNAKE_GAP) / SNAKE_COLS
    }

    pos(index) {
      const cell = this.cellSize()
      const col = index % SNAKE_COLS
      const row = Math.floor(index / SNAKE_COLS)
      return {
        x: SNAKE_PAD + col * (cell + SNAKE_GAP) + cell / 2,
        y: SNAKE_PAD + row * (cell + SNAKE_GAP) + cell / 2,
      }
    }

    buildStatic(w, h) {
      if (this.layer) this.layer.destroy(true)
      this.layer = this.add.container(0, 0)
      const cell = this.cellSize()
      this.cell = cell
      const bg = this.add.graphics()
      this.vgrad(bg, 0, 0, w, h, this.c('gameStageDeep'), this.c('gameStageMid'))
      bg.lineStyle(1, this.c('accent'), 0.09)
      for (let col = 0; col <= SNAKE_COLS; col += 1) {
        const x = SNAKE_PAD + col * (cell + SNAKE_GAP) - SNAKE_GAP / 2
        bg.lineBetween(x, SNAKE_PAD, x, h - SNAKE_PAD)
      }
      for (let row = 0; row <= SNAKE_ROWS; row += 1) {
        const y = SNAKE_PAD + row * (cell + SNAKE_GAP) - SNAKE_GAP / 2
        bg.lineBetween(SNAKE_PAD, y, w - SNAKE_PAD, y)
      }
      this.layer.add(bg)

      this.portal = this.add.graphics()
      this.portal.fillStyle(this.c('gameGold'), 0.55)
      this.portal.fillRect(0, 0, w, SNAKE_PAD)
      this.portal.fillRect(0, h - SNAKE_PAD, w, SNAKE_PAD)
      this.portal.fillRect(0, 0, SNAKE_PAD, h)
      this.portal.fillRect(w - SNAKE_PAD, 0, SNAKE_PAD, h)
      this.layer.add(this.portal)
      if (!this.reduced) {
        this.tweens.add({ targets: this.portal, alpha: { from: 0.35, to: 1 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
      }

      this.food = this.add.container(-100, -100)
      const halo = this.add.image(0, 0, 'fx-ring').setTint(this.c('gameGold')).setScale(cell / 40)
      const star = this.add.image(0, 0, 'fx-star').setTint(this.c('gameGold')).setScale(cell / 22)
      this.food.add([halo, star])
      this.food.setVisible(false)
      this.layer.add(this.food)
      if (!this.reduced) {
        this.tweens.add({ targets: halo, scale: (cell / 40) * 1.5, alpha: 0.3, duration: 700, yoyo: true, repeat: -1 })
        this.tweens.add({ targets: star, angle: 360, duration: 3200, repeat: -1 })
      }

      this.hintRing = this.add.image(-100, -100, 'fx-ring').setTint(this.c('highlight')).setScale(cell / 26)
      this.hintRing.setVisible(false)
      this.layer.add(this.hintRing)
      if (!this.reduced) {
        this.tweens.add({ targets: this.hintRing, scale: (cell / 26) * 1.35, duration: 520, yoyo: true, repeat: -1 })
      }

      this.flashG = this.add.graphics()
      this.flashG.fillStyle(this.c('accent'), 0.35)
      this.flashG.fillRect(0, 0, w, h)
      this.flashG.setAlpha(0)
      this.layer.add(this.flashG)

      this.body = this.add.graphics()
      this.layer.add(this.body)
      this.toPts = []
      this.fromPts = []
      this.t = 1
    }

    // Distance between two cells on the wrapping board, in cells.
    torus(a, b) {
      const dc = Math.abs((a % SNAKE_COLS) - (b % SNAKE_COLS))
      const dr = Math.abs(Math.floor(a / SNAKE_COLS) - Math.floor(b / SNAKE_COLS))
      return Math.max(Math.min(dc, SNAKE_COLS - dc), Math.min(dr, SNAKE_ROWS - dr))
    }

    sync(s) {
      const p = this.prev
      this.prev = { head: s.snake[0], foodAt: s.foodAt, cells: s.cells, position: s.position, len: s.snake.length }
      if (!this.body) return
      this.tickMs = s.tickMs || 400
      this.dir = s.dir || 'right'

      const head = s.snake[0]
      let snap = !p
      if (p && head !== p.head) {
        const jump = this.torus(head, p.head) > 1
        if (jump) {
          snap = true
          const at = this.pos(p.head)
          this.pop(at.x, at.y, this.c('error'), { count: 16, spread: 130, texture: 'fx-orb' })
          this.ring(at.x, at.y, this.c('error'), 2.4)
          this.shake(180, 0.008)
        } else {
          const before = p.cells[head]
          const at = this.pos(head)
          if (before === 2 && head === p.foodAt) {
            const done = s.position !== p.position
            this.pop(at.x, at.y, this.c('gameGold'), { count: done ? 26 : 12, spread: done ? 150 : 90 })
            this.ring(at.x, at.y, this.c('gameGold'), done ? 3 : 1.8)
            this.floatText(at.x, at.y - this.cell, done ? '+10' : '+5', 'gameGold', 18)
          } else if (before >= 1) {
            this.pop(at.x, at.y, this.c('error'), { count: 10, spread: 90, texture: 'fx-orb' })
            this.floatText(at.x, at.y - this.cell, '-1', 'error', 16)
          }
        }
      }
      if (p && s.position !== p.position) {
        this.flashG.setAlpha(1)
        this.tweens.add({ targets: this.flashG, alpha: 0, duration: this.ms(500) })
      }
      if (p && s.position === p.position) {
        for (let i = 0; i < s.cells.length; i += 1) {
          if (p.cells[i] === 0 && s.cells[i] === 1) {
            const at = this.pos(i)
            this.ring(at.x, at.y, this.c('highlight'), 1.6, 500)
            break
          }
        }
      }

      const next = s.snake.map((index) => this.pos(index))
      this.fromPts = snap || this.toPts.length === 0 ? next : this.currentPts()
      this.toPts = next
      this.t = snap ? 1 : 0
      this.snakeLen = next.length

      if (s.foodAt == null) this.food.setVisible(false)
      else {
        const at = this.pos(s.foodAt)
        this.food.setPosition(at.x, at.y).setVisible(true)
      }
      if (s.hintAt == null) this.hintRing.setVisible(false)
      else {
        const at = this.pos(s.hintAt)
        this.hintRing.setPosition(at.x, at.y).setVisible(true)
      }
    }

    currentPts() {
      return this.toPts.map((to, i) => {
        const from = this.fromPts[i] ?? this.fromPts[this.fromPts.length - 1] ?? to
        const t = Math.min(1, this.t)
        return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t }
      })
    }

    update(_time, delta) {
      if (!this.body || this.toPts.length === 0) return
      if (this.t < 1) this.t = Math.min(1, this.t + delta / this.tickMs)
      const pts = this.toPts.map((to, i) => {
        const from = this.fromPts[i] ?? this.fromPts[this.fromPts.length - 1] ?? to
        // A segment that wrapped through a wall (or was reset) snaps.
        if (Math.hypot(to.x - from.x, to.y - from.y) > this.cell * 2.6) return to
        const t = this.t
        return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t }
      })
      this.drawSnake(pts, _time)
    }

    drawSnake(pts, time) {
      const g = this.body
      g.clear()
      const cell = this.cell
      const accent = this.c('accent')
      const tail = this.shade('accent', -0.4)
      const n = pts.length
      for (let i = n - 1; i >= 0; i -= 1) {
        const color = mixColor(accent, tail, n > 1 ? i / (n - 1) : 0)
        const r = i === 0 ? cell * 0.54 : cell * (0.4 - 0.08 * (i / n))
        if (i < n - 1) {
          const next = pts[i + 1]
          if (Math.hypot(next.x - pts[i].x, next.y - pts[i].y) < cell * 1.6) {
            g.lineStyle(r * 2, color, 1)
            g.lineBetween(pts[i].x, pts[i].y, next.x, next.y)
          }
        }
        g.fillStyle(color, 1)
        g.fillCircle(pts[i].x, pts[i].y, r)
        if (i > 0) {
          g.fillStyle(0xffffff, 0.16)
          g.fillCircle(pts[i].x - r * 0.25, pts[i].y - r * 0.3, r * 0.45)
        }
      }
      const head = pts[0]
      const vec = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[this.dir] ?? [1, 0]
      const perp = [-vec[1], vec[0]]
      const flick = Math.sin(time / 90) > 0.2
      if (flick) {
        g.lineStyle(2, this.c('error'), 1)
        const tx = head.x + vec[0] * cell * 0.62
        const ty = head.y + vec[1] * cell * 0.62
        g.lineBetween(head.x + vec[0] * cell * 0.5, head.y + vec[1] * cell * 0.5, tx + vec[0] * cell * 0.3, ty + vec[1] * cell * 0.3)
        g.lineBetween(tx + vec[0] * cell * 0.3, ty + vec[1] * cell * 0.3, tx + vec[0] * cell * 0.5 + perp[0] * cell * 0.15, ty + vec[1] * cell * 0.5 + perp[1] * cell * 0.15)
        g.lineBetween(tx + vec[0] * cell * 0.3, ty + vec[1] * cell * 0.3, tx + vec[0] * cell * 0.5 - perp[0] * cell * 0.15, ty + vec[1] * cell * 0.5 - perp[1] * cell * 0.15)
      }
      for (const side of [-1, 1]) {
        const ex = head.x + vec[0] * cell * 0.16 + perp[0] * cell * 0.24 * side
        const ey = head.y + vec[1] * cell * 0.16 + perp[1] * cell * 0.24 * side
        g.fillStyle(0xffffff, 1)
        g.fillCircle(ex, ey, cell * 0.16)
        g.fillStyle(this.c('ink'), 1)
        g.fillCircle(ex + vec[0] * cell * 0.05, ey + vec[1] * cell * 0.05, cell * 0.08)
      }
    }
  }
}
