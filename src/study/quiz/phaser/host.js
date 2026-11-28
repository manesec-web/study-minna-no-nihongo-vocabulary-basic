// Mounts one Phaser game inside a DOM container and gives the Vue side a tiny
// handle: `send(method, ...args)` calls a scene method (queued until the scene
// has finished `create()`), `destroy()` tears the game and its canvas down.
// The canvas renderer is used on purpose: the quiz switches between 24 modes,
// and one WebGL context per mount would exhaust the browser's context budget.
import { loadPhaser } from './loader.js'

export function mountPhaserScene({ container, createScene, transparent = true }) {
  let game = null
  let scene = null
  let destroyed = false
  let observer = null
  const queue = []

  function flush() {
    while (queue.length > 0 && scene) {
      const [method, args] = queue.shift()
      if (typeof scene[method] === 'function') scene[method](...args)
    }
  }

  function send(method, ...args) {
    if (destroyed) return
    if (scene && scene.isReady) {
      if (typeof scene[method] === 'function') scene[method](...args)
    } else {
      queue.push([method, args])
    }
  }

  const ready = loadPhaser()
    .then((Phaser) => {
      if (!Phaser || destroyed || !container) return null
      const SceneClass = createScene(Phaser)
      scene = new SceneClass()
      scene.onReady = flush
      const rect = container.getBoundingClientRect()
      game = new Phaser.Game({
        type: Phaser.CANVAS,
        parent: container,
        width: Math.max(1, Math.round(rect.width)),
        height: Math.max(1, Math.round(rect.height)),
        transparent,
        scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.NO_CENTER },
        render: { antialias: true, transparent },
        audio: { noAudio: true },
        banner: false,
        disableContextMenu: true,
        input: { mouse: false, touch: false, keyboard: false, gamepad: false },
        fps: { target: 60 },
        scene,
      })
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(() => {
          if (!game || destroyed) return
          game.scale.updateBounds()
          game.scale.refresh()
        })
        observer.observe(container)
      }
      return game
    })
    .catch((error) => {
      console.error('phaser stage failed to start', error)
      return null
    })

  return {
    send,
    ready,
    destroy() {
      destroyed = true
      queue.length = 0
      if (observer) observer.disconnect()
      observer = null
      if (game) game.destroy(true)
      game = null
      scene = null
    },
  }
}
