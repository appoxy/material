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
    const assistRule = cssText.match(/:host\(:not\(\[type\]\)\),\s*:host\(\[type='assist'\]\)\s*\{([^}]*)\}/)
    assert.ok(assistRule, 'expected bare host and assist type rule block')
    assert.match(assistRule[1], /--_label-text-color:\s*var\(--md-assist-chip-label-text-color/)
    assert.match(assistRule[1], /--_outline-color:\s*var\(--md-assist-chip-outline-color/)
  })

  it('places :host([avatar]) after chip type token rules so pill shape wins the cascade', () => {
    const cssText = Chip.styles.map((s) => s.cssText).join('\n')
    const avatarRule = cssText.match(/:host\(\[avatar\]\)\s*\{([^}]*)\}/)
    assert.ok(avatarRule, 'expected :host([avatar]) rule block')
    assert.match(avatarRule[1], /--_container-shape-start-start:[\s\S]*calc\(var\(--_container-height\) \/ 2\)/)
    const avatarIndex = avatarRule.index
    for (const type of ['assist', 'suggestion', 'filter', 'input']) {
      const typeIndex = cssText.indexOf(`:host([type='${type}'])`)
      assert.ok(typeIndex !== -1, `expected :host([type='${type}']) rule`)
      assert.ok(
        avatarIndex > typeIndex,
        `expected :host([avatar]) (at ${avatarIndex}) to follow :host([type='${type}']) (at ${typeIndex})`,
      )
    }
  })
})
