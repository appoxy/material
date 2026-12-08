/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */
import assert from 'node:assert/strict'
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

const { Slider } = await import('../slider/slider.js')

describe('md-slider async ripple queries and hover state', () => {
  it('registers md-slider and declares reactive hover state properties', () => {
    assert.equal(globalThis.customElements.get('md-slider'), Slider)
    assert.deepEqual(Slider.properties.handleStartHover, { state: true })
    assert.deepEqual(Slider.properties.handleEndHover, { state: true })
  })

  it('resolves rippleStart and rippleEnd after updateComplete with null fallbacks', async () => {
    const slider = Object.create(Slider.prototype)

    // 1. Missing renderRoot resolves cleanly to null without throwing ReferenceError
    let resolveUpdate
    const updatePromise = new Promise((resolve) => {
      resolveUpdate = resolve
    })
    Object.defineProperty(slider, 'updateComplete', {
      value: updatePromise,
      configurable: true,
    })
    slider.renderRoot = undefined

    let startSettled = false
    let endSettled = false
    const startPending = slider.rippleStart.then((val) => {
      startSettled = true
      return val
    })
    const endPending = slider.rippleEnd.then((val) => {
      endSettled = true
      return val
    })
    await Promise.resolve()
    assert.equal(startSettled, false, 'rippleStart should wait for updateComplete before querying')
    assert.equal(endSettled, false, 'rippleEnd should wait for updateComplete before querying')

    resolveUpdate(true)
    assert.equal(await startPending, null)
    assert.equal(await endPending, null)

    // 2. Missing matching elements resolve to null
    slider.renderRoot = { querySelector: () => null }
    assert.equal(await slider.rippleStart, null)
    assert.equal(await slider.rippleEnd, null)

    // 3. Matching md-ripple.start and md-ripple.end elements resolve after updateComplete
    const startRipple = { id: 'start-ripple' }
    const endRipple = { id: 'end-ripple' }
    const queried = []
    slider.renderRoot = {
      querySelector(sel) {
        queried.push(sel)
        if (sel === 'md-ripple.start') return startRipple
        if (sel === 'md-ripple.end') return endRipple
        return null
      },
    }

    assert.equal(await slider.rippleStart, startRipple)
    assert.equal(await slider.rippleEnd, endRipple)
    assert.deepEqual(queried, ['md-ripple.start', 'md-ripple.end'])
  })

  it('toggles both start and end ripples in willUpdate when both hover states change together', async () => {
    const prevPointerEvent = globalThis.PointerEvent
    globalThis.PointerEvent ??= class PointerEvent {
      constructor(type, init = {}) {
        this.type = type
        this.isPrimary = Boolean(init.isPrimary)
        this.pointerId = init.pointerId ?? 0
      }
    }

    try {
      const events = []
      const makeRipple = (name) => ({
        handlePointerenter: (e) => events.push({ name, type: 'enter', isPrimary: e.isPrimary, pointerId: e.pointerId }),
        handlePointerleave: (e) => events.push({ name, type: 'leave', isPrimary: e.isPrimary, pointerId: e.pointerId }),
      })
      const startRipple = makeRipple('start')
      const endRipple = makeRipple('end')

      const slider = Object.create(Slider.prototype)
      slider.range = true
      slider.ripplePointerId = 7
      slider.handleStartHover = false
      slider.handleEndHover = true
      Object.defineProperty(slider, 'updateComplete', {
        value: Promise.resolve(true),
        configurable: true,
      })
      slider.renderRoot = {
        querySelector(sel) {
          if (sel === 'md-ripple.start') return startRipple
          if (sel === 'md-ripple.end') return endRipple
          return null
        },
      }

      slider.willUpdate(
        new Map([
          ['handleStartHover', true],
          ['handleEndHover', false],
        ]),
      )

      // Allow async toggleRippleHover microtasks to settle
      await Promise.resolve()
      await Promise.resolve()

      assert.deepEqual(events, [
        { name: 'start', type: 'leave', isPrimary: true, pointerId: 7 },
        { name: 'end', type: 'enter', isPrimary: true, pointerId: 7 },
      ])
    } finally {
      globalThis.PointerEvent = prevPointerEvent
    }
  })
})
