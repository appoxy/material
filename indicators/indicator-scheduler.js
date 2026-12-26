// --- Shared Reduced Motion Query ---
const _reducedMotionMql =
  typeof window !== 'undefined' ? (window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null) : null

export function prefersReducedMotion() {
  if (_reducedMotionMql) {
    return _reducedMotionMql.matches
  }
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
}

// --- Shared rAF Ticker ---
const _activeTasks = new Map()
let _sharedRafId = 0

function _tick(ts) {
  _sharedRafId = 0
  const reduced = prefersReducedMotion()
  for (const [el, task] of _activeTasks) {
    if (!task.isActive(el)) {
      _activeTasks.delete(el)
      task.onEvict(el)
      continue
    }
    try {
      task.step(el, ts, reduced)
    } catch (err) {
      _activeTasks.delete(el)
      task.onEvict(el)
      console.error(err)
    }
  }
  if (_activeTasks.size > 0 && !_sharedRafId && typeof requestAnimationFrame !== 'undefined') {
    _sharedRafId = requestAnimationFrame(_tick)
    for (const [el, task] of _activeTasks) {
      task.setRafId(el, _sharedRafId)
    }
  }
}

export function isAnimationScheduled(el) {
  return _activeTasks.has(el)
}

export function scheduleAnimation(el, task) {
  if (_activeTasks.has(el) || typeof requestAnimationFrame === 'undefined') return 0
  _activeTasks.set(el, task)
  if (!_sharedRafId) {
    _sharedRafId = requestAnimationFrame(_tick)
  }
  task.setRafId(el, _sharedRafId)
  return _sharedRafId
}

export function unscheduleAnimation(el, task) {
  _activeTasks.delete(el)
  if (task) {
    task.onEvict(el)
  }
  if (_activeTasks.size === 0 && _sharedRafId) {
    if (typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(_sharedRafId)
    }
    _sharedRafId = 0
  }
}

// --- Shared Lazy v1 IntersectionObserver ---
const _observedVisibility = new Map()
let _sharedIo = null

function _handleIntersections(entries) {
  for (const entry of entries) {
    const target = entry.target
    const handler = target ? _observedVisibility.get(target) : undefined
    if (handler) {
      handler(target, entry.isIntersecting)
    }
  }
}

export function observeVisibility(el, onIntersection) {
  if (typeof IntersectionObserver === 'undefined' || _observedVisibility.has(el)) return
  if (!_sharedIo) {
    _sharedIo = new IntersectionObserver(_handleIntersections, { rootMargin: '50px' })
  }
  _observedVisibility.set(el, onIntersection)
  _sharedIo.observe(el)
}

export function unobserveVisibility(el) {
  if (!_observedVisibility.delete(el)) return
  _sharedIo?.unobserve(el)
  if (_observedVisibility.size === 0 && _sharedIo) {
    _sharedIo.disconnect()
    _sharedIo = null
  }
}

// --- Shared Lazy ResizeObserver ---
const _observedResize = new Map()
let _sharedRo = null

function _handleResizes(entries) {
  for (const entry of entries) {
    const target = entry.target
    const handler = target ? _observedResize.get(target) : undefined
    if (handler) {
      handler(target)
    }
  }
}

export function observeResize(el, onResize) {
  if (typeof ResizeObserver === 'undefined' || _observedResize.has(el)) return
  if (!_sharedRo) {
    _sharedRo = new ResizeObserver(_handleResizes)
  }
  _observedResize.set(el, onResize)
  _sharedRo.observe(el)
}

export function unobserveResize(el) {
  if (!_observedResize.delete(el)) return
  _sharedRo?.unobserve(el)
  if (_observedResize.size === 0 && _sharedRo) {
    _sharedRo.disconnect()
    _sharedRo = null
  }
}

// --- Shared Off-Screen & Content-Visibility Helpers ---
export function initOffscreenState(el, onStateChange) {
  el._listeningContentVisibility = false
  el._cvSkipped = false
  el._ioOffscreen = false
  el._isOffscreen = false
  el._onContentVisibilityChange = (e) => {
    el._cvSkipped = Boolean(e.skipped)
    el._isOffscreen = el._cvSkipped || el._ioOffscreen
    onStateChange(el)
  }
}

export function updateIntersectionState(el, isIntersecting, onStateChange) {
  el._ioOffscreen = !isIntersecting
  el._isOffscreen = el._cvSkipped || el._ioOffscreen
  onStateChange(el)
}

export function attachVisibilityTracking(el, onIntersection) {
  if (typeof document === 'undefined') return
  if ('oncontentvisibilityautostatechange' in el && !el._listeningContentVisibility) {
    el.addEventListener('contentvisibilityautostatechange', el._onContentVisibilityChange)
    el._listeningContentVisibility = true
  }
  observeVisibility(el, onIntersection)
}

export function detachVisibilityTracking(el) {
  if (el._listeningContentVisibility) {
    el.removeEventListener('contentvisibilityautostatechange', el._onContentVisibilityChange)
    el._listeningContentVisibility = false
  }
  unobserveVisibility(el)
  el._cvSkipped = false
  el._ioOffscreen = false
  el._isOffscreen = false
}
