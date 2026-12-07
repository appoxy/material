/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'

globalThis.customElements ??= {
  registry: new Map(),
  define(name, ctor) {
    this.registry.set(name, ctor)
  },
  get(name) {
    return this.registry.get(name)
  },
}

const { Progress } = await import('../indicators/progress.js')
const { Loading } = await import('../indicators/loading.js')

const rootDir = path.resolve(import.meta.dirname, '..')

function walkJs(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (
      entry.name.startsWith('.') ||
      entry.name === 'node_modules' ||
      entry.name === 'demo' ||
      entry.name === 'tests'
    ) {
      continue
    }
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walkJs(full, out)
    } else if (entry.name.endsWith('.js')) {
      out.push(full)
    }
  }
  return out
}

describe('ESM network & runtime performance guards', () => {
  it('does not statically import heavy optional picker or search modules in text-field or app-bar', () => {
    const textFieldSrc = fs.readFileSync(path.join(rootDir, 'text/text-field.js'), 'utf8')
    assert.doesNotMatch(textFieldSrc, /^import\s+['"]\.\.\/pickers\/datetime-picker-dialog\.js['"]/m)
    assert.doesNotMatch(textFieldSrc, /^import\s+['"]\.\.\/buttons\/icon-button\.js['"]/m)

    const appBarSrc = fs.readFileSync(path.join(rootDir, 'app/bar.js'), 'utf8')
    assert.doesNotMatch(appBarSrc, /^import\s+['"]\.\.\/search\/search\.js['"]/m)
    assert.doesNotMatch(appBarSrc, /^import\s+['"]\.\.\/icon\/icon\.js['"]/m)
  })

  it('does not import lit/decorators.js, lit/directives/when.js, or leave broken sourceMappingURL comments', () => {
    for (const file of walkJs(rootDir)) {
      const src = fs.readFileSync(file, 'utf8')
      const rel = path.relative(rootDir, file)
      assert.doesNotMatch(src, /from\s+['"]lit\/decorators\.js['"]/, `${rel} should not import lit/decorators.js`)
      assert.doesNotMatch(
        src,
        /from\s+['"]lit\/directives\/when\.js['"]/,
        `${rel} should not import lit/directives/when.js`,
      )
      assert.doesNotMatch(src, /\/\/#\s*sourceMappingURL=/, `${rel} should not contain broken sourceMappingURL`)
    }
  })

  it('pauses wavy md-progress rAF loop when contentvisibilityautostatechange reports skipped', () => {
    const prevRaf = globalThis.requestAnimationFrame
    const prevCancel = globalThis.cancelAnimationFrame
    let nextId = 1
    let cancelled = 0
    globalThis.requestAnimationFrame = () => nextId++
    globalThis.cancelAnimationFrame = () => {
      cancelled++
    }

    try {
      const el = new Progress()
      el.type = 'circular'
      el.shape = 'wavy'
      el.indeterminate = true

      el._updateWavyAnimationState()
      assert.equal(el._wavyAnimationActive, true)

      el._onContentVisibilityChange({ skipped: true })
      assert.equal(el._isOffscreen, true)
      assert.equal(el._wavyAnimationActive, false)
      assert.ok(cancelled >= 1)

      el._onContentVisibilityChange({ skipped: false })
      assert.equal(el._isOffscreen, false)
      assert.equal(el._wavyAnimationActive, true)

      el._stopWavyAnimation()
    } finally {
      globalThis.requestAnimationFrame = prevRaf
      globalThis.cancelAnimationFrame = prevCancel
    }
  })

  it('pauses md-loading rAF loop when contentvisibilityautostatechange reports skipped', () => {
    const prevRaf = globalThis.requestAnimationFrame
    const prevCancel = globalThis.cancelAnimationFrame
    let nextId = 1
    let cancelled = 0
    globalThis.requestAnimationFrame = () => nextId++
    globalThis.cancelAnimationFrame = () => {
      cancelled++
    }

    try {
      const el = new Loading()
      el.ctx = {}
      el.renderRoot = {
        querySelector(sel) {
          return sel === '#canvas' ? {} : null
        },
      }

      el.startAnimation()
      assert.ok(el.rafId > 0)

      el._onContentVisibilityChange({ skipped: true })
      assert.equal(el._isOffscreen, true)
      assert.equal(el.rafId, 0)
      assert.ok(cancelled >= 1)

      // Calling startAnimation while offscreen stays paused
      el.startAnimation()
      assert.equal(el.rafId, 0)

      el._onContentVisibilityChange({ skipped: false })
      assert.equal(el._isOffscreen, false)
      assert.ok(el.rafId > 0)

      el.stopAnimation()
    } finally {
      globalThis.requestAnimationFrame = prevRaf
      globalThis.cancelAnimationFrame = prevCancel
    }
  })

  it('adds zero extra static or dynamic imports to indicators/loading.js and indicators/progress.js', () => {
    const loadingSrc = fs.readFileSync(path.join(rootDir, 'indicators/loading.js'), 'utf8')
    const loadingImports = [...loadingSrc.matchAll(/^\s*import\s+.*$/gm)].map((m) => m[0].trim())
    assert.deepEqual(loadingImports, [
      "import { html, css, LitElement } from 'lit'",
      "import { requestUpdateOnAriaChange } from '../internal/aria/delegate.js'",
    ])
    assert.doesNotMatch(loadingSrc, /\bimport\s*\(/)

    const progressSrc = fs.readFileSync(path.join(rootDir, 'indicators/progress.js'), 'utf8')
    const progressImports = [...progressSrc.matchAll(/^\s*import\s+.*$/gm)].map((m) => m[0].trim())
    assert.deepEqual(progressImports, [
      "import { css, html, LitElement, nothing, svg } from 'lit'",
      "import { classMap } from 'lit/directives/class-map.js'",
      "import { styleMap } from 'lit/directives/style-map.js'",
      "import { requestUpdateOnAriaChange } from '../internal/aria/delegate.js'",
    ])
    assert.doesNotMatch(progressSrc, /\bimport\s*\(/)
  })

  it('multiplexes five visible md-loading elements onto one requestAnimationFrame callback per frame', () => {
    const prevRaf = globalThis.requestAnimationFrame
    const prevCancel = globalThis.cancelAnimationFrame
    let nextId = 1
    let pendingCb = null
    let rafScheduleCount = 0
    let cancelCount = 0

    globalThis.requestAnimationFrame = (cb) => {
      rafScheduleCount++
      pendingCb = cb
      return nextId++
    }
    globalThis.cancelAnimationFrame = () => {
      cancelCount++
      pendingCb = null
    }

    const makeMockCtx = () => ({
      clearRect() {},
      save() {},
      beginPath() {},
      arc() {},
      fill() {},
      restore() {},
      translate() {},
      rotate() {},
      moveTo() {},
      lineTo() {},
      closePath() {},
    })

    try {
      const loaders = Array.from({ length: 5 }, () => {
        const el = new Loading()
        el.ctx = makeMockCtx()
        el.renderRoot = {
          querySelector(sel) {
            return sel === '#canvas' ? {} : null
          },
        }
        return el
      })

      for (const el of loaders) {
        el.startAnimation()
      }

      assert.equal(rafScheduleCount, 1, 'expected 5 loaders to share 1 initial requestAnimationFrame call')
      const sharedId = loaders[0].rafId
      assert.ok(sharedId > 0)
      for (const el of loaders) {
        assert.equal(el.rafId, sharedId)
      }

      // Tick frame 1 -> all 5 advance on 1 callback and schedule 1 next frame
      const cb1 = pendingCb
      pendingCb = null
      cb1(16)
      assert.equal(rafScheduleCount, 2, 'expected only 1 requestAnimationFrame scheduled for next frame')
      for (const el of loaders) {
        assert.equal(el.frameCount, 1)
        assert.ok(el.rafId > 0)
      }

      // Stopping one loader resets its rafId to 0 without cancelling the shared loop
      loaders[2].stopAnimation()
      assert.equal(loaders[2].rafId, 0)
      assert.equal(cancelCount, 0)

      const cb2 = pendingCb
      pendingCb = null
      cb2(32)
      assert.equal(loaders[2].frameCount, 1)
      assert.equal(loaders[0].frameCount, 2)
      assert.equal(loaders[4].frameCount, 2)

      // Stopping all remaining loaders cancels the shared loop
      for (const el of loaders) {
        el.stopAnimation()
        assert.equal(el.rafId, 0)
      }
      assert.equal(cancelCount, 1)
      assert.equal(pendingCb, null)
    } finally {
      globalThis.requestAnimationFrame = prevRaf
      globalThis.cancelAnimationFrame = prevCancel
    }
  })

  it('multiplexes active circular wavy md-progress instances onto one requestAnimationFrame loop', () => {
    const prevRaf = globalThis.requestAnimationFrame
    const prevCancel = globalThis.cancelAnimationFrame
    let nextId = 1
    let pendingCb = null
    let rafScheduleCount = 0
    let cancelCount = 0

    globalThis.requestAnimationFrame = (cb) => {
      rafScheduleCount++
      pendingCb = cb
      return nextId++
    }
    globalThis.cancelAnimationFrame = () => {
      cancelCount++
      pendingCb = null
    }

    try {
      const items = Array.from({ length: 3 }, (_, idx) => {
        const el = new Progress()
        el.type = 'circular'
        el.shape = 'wavy'
        el.indeterminate = idx % 2 === 0
        el.value = 0.65
        const attrs = new Map()
        el._attrs = attrs
        el.renderRoot = {
          querySelector(sel) {
            if (sel === '.active-track.wavy-circle' || sel === '.circular .track') {
              return {
                setAttribute(k, v) {
                  attrs.set(`${sel}:${k}`, v)
                },
              }
            }
            return null
          },
        }
        return el
      })

      for (const el of items) {
        el._updateWavyAnimationState()
        assert.equal(el._wavyAnimationActive, true)
      }

      assert.equal(rafScheduleCount, 1, 'expected wavy Progress instances to share 1 rAF loop')
      const cb1 = pendingCb
      pendingCb = null
      cb1(16)
      const cb2 = pendingCb
      pendingCb = null
      cb2(32)

      assert.equal(rafScheduleCount, 3)
      for (const el of items) {
        assert.ok((el._attrs.get('.active-track.wavy-circle:d') ?? '').startsWith('M '))
      }

      items[0]._stopWavyAnimation()
      assert.equal(items[0]._wavyAnimationActive, false)
      assert.equal(cancelCount, 0)

      items[1]._stopWavyAnimation()
      items[2]._stopWavyAnimation()
      assert.equal(cancelCount, 1)
    } finally {
      globalThis.requestAnimationFrame = prevRaf
      globalThis.cancelAnimationFrame = prevCancel
    }
  })

  it('uses lazy 0px IntersectionObservers, gates Progress visibility observer on circular wavy, and gates ResizeObserver on implicit Loading size and circular Progress', () => {
    const prevDoc = globalThis.document
    const prevIO = globalThis.IntersectionObserver
    const prevRO = globalThis.ResizeObserver

    const ioInstances = []
    const roInstances = []
    const docListeners = new Map()

    globalThis.document = {
      visibilityState: 'visible',
      addEventListener(type, fn) {
        const set = docListeners.get(type) ?? new Set()
        set.add(fn)
        docListeners.set(type, set)
      },
      removeEventListener(type, fn) {
        docListeners.get(type)?.delete(fn)
      },
    }

    globalThis.IntersectionObserver = class MockIO {
      constructor(cb, options) {
        this.cb = cb
        this.options = options
        this.trackVisibility = Boolean(options?.trackVisibility)
        this.targets = new Set()
        ioInstances.push(this)
      }
      observe(target) {
        this.targets.add(target)
      }
      unobserve(target) {
        this.targets.delete(target)
      }
      disconnect() {
        this.targets.clear()
      }
    }

    globalThis.ResizeObserver = class MockRO {
      constructor(cb) {
        this.cb = cb
        this.targets = new Set()
        roInstances.push(this)
      }
      observe(target) {
        this.targets.add(target)
      }
      unobserve(target) {
        this.targets.delete(target)
      }
      disconnect() {
        this.targets.clear()
      }
    }

    try {
      // 1) Connect 5 <md-loading> elements: 4 default size + 1 explicit size="64"
      const loaders = Array.from({ length: 5 }, (_, i) => {
        const el = new Loading()
        el.scheduleUpdate = () => {}
        if (i === 4) el.size = 64
        el.connectedCallback()
        return el
      })

      assert.equal(ioInstances.length, 1, 'expected 1 shared IntersectionObserver for Loading')
      assert.equal(ioInstances[0].options.rootMargin, '0px')
      assert.equal(ioInstances[0].options.trackVisibility, true)
      assert.equal(ioInstances[0].options.delay, 100)
      assert.equal(ioInstances[0].targets.size, 5)

      assert.equal(roInstances.length, 1, 'expected 1 shared ResizeObserver for Loading')
      assert.equal(roInstances[0].targets.size, 4, 'explicit size="64" Loading must attach 0 ResizeObserver targets')
      assert.equal(roInstances[0].targets.has(loaders[4]), false)

      // Dynamic size toggle updates ResizeObserver membership immediately
      loaders[0].size = 64
      assert.equal(roInstances[0].targets.size, 3)
      loaders[4].size = null
      assert.equal(roInstances[0].targets.size, 4)

      // 2) CSS-only Progress variants (linear flat, linear wavy, circular flat) create 0 visibility observers
      const linearFlat = new Progress()
      linearFlat.scheduleUpdate = () => {}
      linearFlat.type = 'linear'
      linearFlat.shape = 'flat'
      linearFlat.connectedCallback()

      const linearWavy = new Progress()
      linearWavy.scheduleUpdate = () => {}
      linearWavy.type = 'linear'
      linearWavy.shape = 'wavy'
      linearWavy.connectedCallback()

      const circularFlat = new Progress()
      circularFlat.scheduleUpdate = () => {}
      circularFlat.type = 'circular'
      circularFlat.shape = 'flat'
      circularFlat.connectedCallback()

      assert.equal(ioInstances.length, 1, 'CSS-only Progress variants must create 0 IntersectionObservers')
      assert.equal(roInstances.length, 2, 'circular Progress creates 1 shared ResizeObserver')
      assert.equal(roInstances[1].targets.size, 1)
      assert.equal(roInstances[1].targets.has(circularFlat), true)

      // 3) Circular wavy Progress creates 1 shared 0px IntersectionObserver
      const wavy1 = new Progress()
      wavy1.scheduleUpdate = () => {}
      wavy1.type = 'circular'
      wavy1.shape = 'wavy'
      wavy1.indeterminate = true
      wavy1.connectedCallback()

      const wavy2 = new Progress()
      wavy2.scheduleUpdate = () => {}
      wavy2.type = 'circular'
      wavy2.shape = 'wavy'
      wavy2.value = 0.7
      wavy2.connectedCallback()

      assert.equal(ioInstances.length, 2, 'expected 2 total indicator IntersectionObservers across Loading + Progress')
      assert.equal(ioInstances[1].options.rootMargin, '0px')
      assert.equal(ioInstances[1].options.trackVisibility, true)
      assert.equal(ioInstances[1].options.delay, 100)
      assert.equal(ioInstances[1].targets.size, 2)
      assert.equal(roInstances[1].targets.size, 3)

      // Variant changes detach from observers cleanly
      wavy1.shape = 'flat'
      wavy1.updated(new Map([['shape', 'wavy']]))
      assert.equal(ioInstances[1].targets.size, 1)
      assert.equal(ioInstances[1].targets.has(wavy1), false)

      wavy2.type = 'linear'
      wavy2.updated(new Map([['type', 'circular']]))
      assert.equal(ioInstances[1].targets.size, 0)
      assert.equal(roInstances[1].targets.has(wavy2), false)

      assert.ok(
        (docListeners.get('visibilitychange')?.size ?? 0) <= 2,
        'at most 1 visibilitychange listener per module',
      )

      for (const el of [...loaders, linearFlat, linearWavy, circularFlat, wavy1, wavy2]) {
        el.disconnectedCallback()
      }
      assert.equal(ioInstances[0].targets.size, 0)
      assert.equal(roInstances[0].targets.size, 0)
      assert.equal(roInstances[1].targets.size, 0)
    } finally {
      globalThis.document = prevDoc
      globalThis.IntersectionObserver = prevIO
      globalThis.ResizeObserver = prevRO
    }
  })

  it('pauses within 1 frame for hidden tabs and visibility:hidden containers and wakes via IOv2 isVisible or 250ms fallback timer', async () => {
    const prevWin = globalThis.window
    const prevDoc = globalThis.document
    const prevIO = globalThis.IntersectionObserver
    const prevRaf = globalThis.requestAnimationFrame
    const prevCancel = globalThis.cancelAnimationFrame

    let nextId = 1
    let pendingLoadingCb = null
    let pendingProgressCb = null
    const rafMap = new Map()
    const docListeners = new Set()

    globalThis.window = {
      innerWidth: 1280,
      innerHeight: 800,
      devicePixelRatio: 1,
      getComputedStyle(node) {
        return node?._style ?? { visibility: 'visible', display: 'inline-flex', opacity: '1', width: '48px' }
      },
      matchMedia() {
        return { matches: false }
      },
    }

    globalThis.document = {
      visibilityState: 'visible',
      addEventListener(type, fn) {
        if (type === 'visibilitychange') docListeners.add(fn)
      },
      removeEventListener(type, fn) {
        if (type === 'visibilitychange') docListeners.delete(fn)
      },
    }

    globalThis.requestAnimationFrame = (cb) => {
      const id = nextId++
      rafMap.set(id, cb)
      return id
    }
    globalThis.cancelAnimationFrame = (id) => {
      rafMap.delete(id)
    }

    const flushFrame = (ts) => {
      const cbs = [...rafMap.values()]
      rafMap.clear()
      for (const cb of cbs) cb(ts)
    }

    const makeMockCtx = () => ({
      clearRect() {},
      save() {},
      beginPath() {},
      arc() {},
      fill() {},
      restore() {},
      translate() {},
      rotate() {},
      moveTo() {},
      lineTo() {},
      closePath() {},
    })

    try {
      // Case A: IOv2 trackVisibility supported -> wakes via entry.isVisible without polling timer
      let ioV2Instance = null
      globalThis.IntersectionObserver = class MockIOv2 {
        constructor(cb, options) {
          this.cb = cb
          this.trackVisibility = Boolean(options?.trackVisibility)
          ioV2Instance = this
        }
        observe() {}
        unobserve() {}
      }

      let hostVisible = true
      const loader = new Loading()
      loader.scheduleUpdate = () => {}
      loader.ctx = makeMockCtx()
      loader.renderRoot = {
        querySelector(sel) {
          return sel === '#canvas' ? {} : null
        },
      }
      loader.checkVisibility = (opts) => {
        assert.equal(opts.visibilityProperty, true)
        assert.equal(opts.opacityProperty, true)
        return hostVisible
      }

      // Detached host skips DOM/document checks even when hidden
      hostVisible = false
      globalThis.document.visibilityState = 'hidden'
      loader.startAnimation()
      assert.ok(loader.rafId > 0, 'detached element in Node must skip DOM/document visibility checks')
      loader.stopAnimation()

      // Connected host respects CSS and tab visibility
      hostVisible = true
      globalThis.document.visibilityState = 'visible'
      loader.connectedCallback()
      loader.startAnimation()
      assert.ok(loader.rafId > 0)
      assert.equal(rafMap.size, 1)

      // Container becomes visibility: hidden -> cancels active loop within 1 frame
      hostVisible = false
      flushFrame(16)
      assert.equal(loader.rafId, 0)
      assert.equal(rafMap.size, 0, 'expected 0 scheduled rAF callbacks within 1 frame of hiding container')

      // Container becomes visible -> IOv2 entry.isVisible wakes loader immediately
      hostVisible = true
      ioV2Instance.cb([{ target: loader, isIntersecting: true, isVisible: true }])
      assert.ok(loader.rafId > 0)
      assert.equal(rafMap.size, 1)

      // Hidden tab pauses immediately on visibilitychange and resumes when visible
      globalThis.document.visibilityState = 'hidden'
      for (const fn of docListeners) fn()
      assert.equal(loader.rafId, 0)
      assert.equal(rafMap.size, 0)

      globalThis.document.visibilityState = 'visible'
      for (const fn of docListeners) fn()
      assert.ok(loader.rafId > 0)
      assert.equal(rafMap.size, 1)

      loader.disconnectedCallback()
      assert.equal(rafMap.size, 0)

      // Case B: Browser without IOv2 trackVisibility -> shared 250ms fallback timer wakes CSS-hidden Progress
      globalThis.IntersectionObserver = class MockIOv1 {
        constructor(cb) {
          this.cb = cb
        }
        observe() {}
        unobserve() {}
      }

      const wavy = new Progress()
      wavy.scheduleUpdate = () => {}
      wavy.type = 'circular'
      wavy.shape = 'wavy'
      wavy.indeterminate = true
      wavy._style = { visibility: 'hidden', display: 'inline-flex', opacity: '0', width: '48px' }
      wavy.renderRoot = {
        querySelector(sel) {
          if (sel === '.active-track.wavy-circle' || sel === '.circular .track') {
            return { setAttribute() {} }
          }
          return null
        },
      }
      wavy.connectedCallback()
      wavy._updateWavyAnimationState()
      assert.equal(wavy._wavyAnimationActive, false)
      assert.equal(rafMap.size, 0)

      // Reveal CSS -> 250ms fallback timer wakes wavy Progress
      wavy._style = { visibility: 'visible', display: 'inline-flex', opacity: '1', width: '48px' }
      await new Promise((resolve) => setTimeout(resolve, 310))
      assert.equal(wavy._wavyAnimationActive, true)
      assert.equal(rafMap.size, 1)

      wavy.disconnectedCallback()
      assert.equal(rafMap.size, 0)
    } finally {
      globalThis.window = prevWin
      globalThis.document = prevDoc
      globalThis.IntersectionObserver = prevIO
      globalThis.requestAnimationFrame = prevRaf
      globalThis.cancelAnimationFrame = prevCancel
      void pendingLoadingCb
      void pendingProgressCb
    }
  })
})
