/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

// Lit provides server-side HTMLElement stubs, while customElements.define is browser-only.
globalThis.customElements ??= {
  registry: new Map(),
  define(name, ctor) {
    this.registry.set(name, ctor)
  },
  get(name) {
    return this.registry.get(name)
  },
}

const { Chip } = await import('../chips/chip.js')

describe('md-chip property reflection and default styling', () => {
  it('registers md-chip custom element', () => {
    assert.equal(globalThis.customElements.get('md-chip'), Chip)
  })

  it('reflects type and avatar attributes used by :host selectors', () => {
    assert.equal(Chip.properties.type?.reflect, true)
    assert.equal(Chip.properties.avatar?.reflect, true)
  })

  it('defaults type to assist', () => {
    const chip = new Chip()
    assert.equal(chip.type, 'assist')
  })

  it('styles bare <md-chip> without a type attribute using assist chip tokens', () => {
    const cssText = Chip.styles.map((s) => s.cssText).join('\n')
    assert.match(cssText, /:host\(:not\(\[type\]\)\),\s*:host\(\[type='assist'\]\)\s*\{/)
    assert.match(cssText, /--_label-text-color:\s*var\(--md-assist-chip-label-text-color/)
    assert.match(cssText, /--_outline-color:\s*var\(--md-assist-chip-outline-color/)
  })
})
