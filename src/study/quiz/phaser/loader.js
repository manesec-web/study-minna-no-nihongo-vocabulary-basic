// Lazy Phaser loader. Phaser touches `window` and `document` on import, so it
// is only ever imported dynamically, in the browser, after a game screen
// mounts. Node (SSR, vitest) gets `null` and never loads the bundle; Vite
// splits it into its own `phaser` chunk, so boot never downloads it.

let pending = null

export function canUsePhaser() {
  return typeof window !== 'undefined' && typeof document !== 'undefined'
}

export function loadPhaser() {
  if (!canUsePhaser()) return Promise.resolve(null)
  if (!pending) {
    pending = import('phaser')
      .then((mod) => mod.default ?? mod)
      .catch((error) => {
        pending = null
        throw error
      })
  }
  return pending
}

export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}
