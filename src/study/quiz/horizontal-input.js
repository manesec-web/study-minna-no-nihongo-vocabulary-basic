// Horizontal + action input helper for lane/claw arcade quiz games: physical
// arrow keys / A,D / Space / Enter plus horizontal touch swipe on the board.
// Presentation only — calls `onLeft`, `onRight`, `onAction` and never touches
// the session. Guarded for SSR safety.
export function attachHorizontalInput(el, { onLeft, onRight, onAction } = {}) {
  if (typeof window === 'undefined') return () => {}

  const onKeydown = (event) => {
    const key = event.key
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
      if (key === 'ArrowLeft') event.preventDefault()
      onLeft?.()
    } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
      if (key === 'ArrowRight') event.preventDefault()
      onRight?.()
    } else if (
      key === ' ' ||
      key === 'Enter' ||
      key === 'ArrowUp' ||
      key === 'ArrowDown' ||
      key === 'w' ||
      key === 'W' ||
      key === 's' ||
      key === 'S'
    ) {
      if (key === ' ' || key === 'ArrowUp' || key === 'ArrowDown') event.preventDefault()
      onAction?.()
    }
  }

  let startX = null
  let startY = null
  const onTouchStart = (event) => {
    const t = event.touches?.[0]
    if (!t) return
    startX = t.clientX
    startY = t.clientY
  }
  const onTouchEnd = (event) => {
    const t = event.changedTouches?.[0]
    if (!t || startX == null || startY == null) return
    const dx = t.clientX - startX
    const dy = t.clientY - startY
    startX = null
    startY = null
    if (Math.abs(dx) < 24 || Math.abs(dx) <= Math.abs(dy)) return
    if (dx > 0) onRight?.()
    else onLeft?.()
  }

  window.addEventListener('keydown', onKeydown)
  if (el) {
    el.addEventListener('touchstart', onTouchStart, { passive: true })
    el.addEventListener('touchend', onTouchEnd, { passive: true })
  }
  return () => {
    window.removeEventListener('keydown', onKeydown)
    if (el) {
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchend', onTouchEnd)
    }
  }
}
