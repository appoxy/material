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

const { TextField } = await import('../text/text-field.js')

const OUTLINED_SELECTOR = ":host([color='outlined']), :host(:not([color='filled']))"
const FILLED_SELECTOR = ":host([color='filled'])"

const EXPECTED_SHARED_TOKENS = [
  '--_caret-color',
  '--_disabled-input-text-color',
  '--_disabled-input-text-opacity',
  '--_disabled-label-text-color',
  '--_disabled-label-text-opacity',
  '--_disabled-leading-icon-color',
  '--_disabled-leading-icon-opacity',
  '--_disabled-supporting-text-color',
  '--_disabled-supporting-text-opacity',
  '--_disabled-trailing-icon-color',
  '--_disabled-trailing-icon-opacity',
  '--_error-focus-caret-color',
  '--_error-focus-input-text-color',
  '--_error-focus-label-text-color',
  '--_error-focus-leading-icon-color',
  '--_error-focus-supporting-text-color',
  '--_error-focus-trailing-icon-color',
  '--_error-hover-input-text-color',
  '--_error-hover-label-text-color',
  '--_error-hover-leading-icon-color',
  '--_error-hover-supporting-text-color',
  '--_error-hover-trailing-icon-color',
  '--_error-input-text-color',
  '--_error-label-text-color',
  '--_error-leading-icon-color',
  '--_error-supporting-text-color',
  '--_error-trailing-icon-color',
  '--_focus-input-text-color',
  '--_focus-label-text-color',
  '--_focus-leading-icon-color',
  '--_focus-supporting-text-color',
  '--_focus-trailing-icon-color',
  '--_hover-input-text-color',
  '--_hover-leading-icon-color',
  '--_hover-supporting-text-color',
  '--_hover-trailing-icon-color',
  '--_input-text-color',
  '--_input-text-font',
  '--_input-text-line-height',
  '--_input-text-placeholder-color',
  '--_input-text-prefix-color',
  '--_input-text-size',
  '--_input-text-suffix-color',
  '--_input-text-weight',
  '--_label-text-color',
  '--_label-text-font',
  '--_label-text-line-height',
  '--_label-text-populated-line-height',
  '--_label-text-populated-size',
  '--_label-text-size',
  '--_label-text-weight',
  '--_leading-icon-color',
  '--_leading-icon-size',
  '--_supporting-text-color',
  '--_supporting-text-font',
  '--_supporting-text-line-height',
  '--_supporting-text-size',
  '--_supporting-text-weight',
  '--_trailing-icon-color',
  '--_trailing-icon-size',
  '--_container-shape-start-start',
  '--_container-shape-start-end',
  '--_leading-space',
  '--_trailing-space',
  '--_top-space',
  '--_bottom-space',
  '--_input-text-prefix-trailing-space',
  '--_input-text-suffix-leading-space',
  '--_focus-caret-color',
]

const EXPECTED_DIFFERING_TOKENS = [
  '--_hover-label-text-color',
  '--_container-shape-end-end',
  '--_container-shape-end-start',
]

const EXPECTED_OUTLINED_ONLY_TOKENS = [
  '--_disabled-outline-color',
  '--_disabled-outline-opacity',
  '--_disabled-outline-width',
  '--_error-focus-outline-color',
  '--_error-hover-outline-color',
  '--_error-outline-color',
  '--_focus-outline-color',
  '--_focus-outline-width',
  '--_hover-outline-color',
  '--_hover-outline-width',
  '--_outline-color',
  '--_outline-width',
]

const EXPECTED_FILLED_ONLY_TOKENS = [
  '--_active-indicator-color',
  '--_active-indicator-height',
  '--_container-color',
  '--_disabled-active-indicator-color',
  '--_disabled-active-indicator-height',
  '--_disabled-active-indicator-opacity',
  '--_disabled-container-color',
  '--_disabled-container-opacity',
  '--_error-active-indicator-color',
  '--_error-focus-active-indicator-color',
  '--_error-hover-active-indicator-color',
  '--_error-hover-state-layer-color',
  '--_error-hover-state-layer-opacity',
  '--_focus-active-indicator-color',
  '--_focus-active-indicator-height',
  '--_hover-active-indicator-color',
  '--_hover-active-indicator-height',
  '--_hover-state-layer-color',
  '--_hover-state-layer-opacity',
  '--_with-label-top-space',
  '--_with-label-bottom-space',
]

function parseTopLevelRules(styles) {
  const list = Array.isArray(styles) ? styles : [styles]
  const cssText = list
    .map((s) => s.cssText)
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '')

  const rules = new Map()
  const duplicates = []
  const withoutAtRules = cssText.replace(/@media[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
  const ruleRegex = /([^{}]+)\{([^{}]*)\}/g

  for (const match of withoutAtRules.matchAll(ruleRegex)) {
    const selector = match[1].trim().replace(/\s+/g, ' ')
    const body = match[2]
    const decls = rules.get(selector) ?? {}
    for (const part of body.split(';')) {
      const colonIdx = part.indexOf(':')
      if (colonIdx === -1) continue
      const prop = part.slice(0, colonIdx).trim()
      const value = part
        .slice(colonIdx + 1)
        .trim()
        .replace(/\s+/g, ' ')
      if (prop) {
        if (Object.hasOwn(decls, prop)) {
          duplicates.push({ selector, prop })
        }
        decls[prop] = value
      }
    }
    rules.set(selector, decls)
  }
  return { rules, duplicates }
}

describe('md-text-field hoisted CSS tokens', () => {
  const { rules, duplicates } = parseTopLevelRules(TextField.styles)
  const baseHost = rules.get(':host')
  const outlined = rules.get(OUTLINED_SELECTOR)
  const filled = rules.get(FILLED_SELECTOR)

  it('defines all 69 shared --_* tokens in the base :host rule before variant blocks', () => {
    assert.ok(baseHost, 'expected base :host rule')
    assert.ok(outlined, 'expected outlined variant rule')
    assert.ok(filled, 'expected filled variant rule')

    const baseInternalTokens = Object.keys(baseHost).filter((prop) => prop.startsWith('--_'))
    assert.equal(baseInternalTokens.length, 69)
    assert.deepEqual([...baseInternalTokens].sort(), [...EXPECTED_SHARED_TOKENS].sort())

    for (const token of EXPECTED_SHARED_TOKENS) {
      assert.match(
        baseHost[token],
        /^var\(\s*--md-text-field-/,
        `expected ${token} to expose public --md-text-field-* token`,
      )
    }

    const joinedCss = TextField.styles.map((s) => s.cssText).join('\n')
    const baseTokenIndex = joinedCss.indexOf('--_caret-color:')
    const outlinedIndex = joinedCss.indexOf(":host([color='outlined'])")
    const filledIndex = joinedCss.indexOf(":host([color='filled'])")
    assert.ok(baseTokenIndex !== -1 && baseTokenIndex < outlinedIndex, 'base :host tokens must precede outlined block')
    assert.ok(outlinedIndex < filledIndex, 'outlined block must precede filled block')
  })

  it('contains zero duplicate --_* declarations across base :host and variant blocks', () => {
    const duplicateInternalInHostBlocks = duplicates.filter(
      ({ selector, prop }) => selector.includes(':host') && prop.startsWith('--_'),
    )
    assert.deepEqual(
      duplicateInternalInHostBlocks,
      [],
      'host blocks must not declare any --_* token more than once for the same selector',
    )

    const baseInternalSet = new Set(Object.keys(baseHost).filter((prop) => prop.startsWith('--_')))
    const outlinedInternal = Object.keys(outlined).filter((prop) => prop.startsWith('--_'))
    const filledInternal = Object.keys(filled).filter((prop) => prop.startsWith('--_'))

    const duplicatedInOutlined = outlinedInternal.filter((prop) => baseInternalSet.has(prop))
    const duplicatedInFilled = filledInternal.filter((prop) => baseInternalSet.has(prop))
    assert.deepEqual(duplicatedInOutlined, [], 'outlined block must not redeclare hoisted base :host tokens')
    assert.deepEqual(duplicatedInFilled, [], 'filled block must not redeclare hoisted base :host tokens')

    const identicalAcrossVariants = outlinedInternal.filter((prop) => prop in filled && outlined[prop] === filled[prop])
    assert.deepEqual(identicalAcrossVariants, [], 'variant blocks must not duplicate identical --_* declarations')
  })

  it('keeps differing shared tokens, variant-only tokens, and field mappings in each variant block', () => {
    const outlinedInternal = Object.keys(outlined).filter((prop) => prop.startsWith('--_'))
    const filledInternal = Object.keys(filled).filter((prop) => prop.startsWith('--_'))
    const outlinedMappings = Object.keys(outlined).filter((prop) => prop.startsWith('--md-outlined-field-'))
    const filledMappings = Object.keys(filled).filter((prop) => prop.startsWith('--md-filled-field-'))

    assert.equal(outlinedInternal.length, EXPECTED_DIFFERING_TOKENS.length + EXPECTED_OUTLINED_ONLY_TOKENS.length)
    assert.deepEqual(
      [...outlinedInternal].sort(),
      [...EXPECTED_DIFFERING_TOKENS, ...EXPECTED_OUTLINED_ONLY_TOKENS].sort(),
    )

    assert.equal(filledInternal.length, EXPECTED_DIFFERING_TOKENS.length + EXPECTED_FILLED_ONLY_TOKENS.length)
    assert.deepEqual([...filledInternal].sort(), [...EXPECTED_DIFFERING_TOKENS, ...EXPECTED_FILLED_ONLY_TOKENS].sort())

    assert.equal(outlinedMappings.length, 74)
    assert.equal(filledMappings.length, 83)

    // Verify the 3 differing shared tokens retain their distinct variant fallbacks.
    assert.match(outlined['--_hover-label-text-color'], /--md-sys-color-on-surface, #1d1b20/)
    assert.match(filled['--_hover-label-text-color'], /--md-sys-color-on-surface-variant, #49454f/)

    assert.match(outlined['--_container-shape-end-end'], /--md-sys-shape-corner-extra-small, 4px/)
    assert.match(filled['--_container-shape-end-end'], /--md-sys-shape-corner-none, 0px/)

    assert.match(outlined['--_container-shape-end-start'], /--md-sys-shape-corner-extra-small, 4px/)
    assert.match(filled['--_container-shape-end-start'], /--md-sys-shape-corner-none, 0px/)
  })

  it('resolves every internal token referenced by outlined and filled field mappings', () => {
    const outlinedAvailable = new Set([
      ...Object.keys(baseHost).filter((prop) => prop.startsWith('--_')),
      ...Object.keys(outlined).filter((prop) => prop.startsWith('--_')),
    ])
    const filledAvailable = new Set([
      ...Object.keys(baseHost).filter((prop) => prop.startsWith('--_')),
      ...Object.keys(filled).filter((prop) => prop.startsWith('--_')),
    ])

    for (const [prop, val] of Object.entries(outlined)) {
      if (!prop.startsWith('--md-outlined-field-')) continue
      const match = val.match(/^var\((--_[^)]+)\)$/)
      assert.ok(match, `expected ${prop} to reference an internal --_* token, got ${val}`)
      assert.ok(outlinedAvailable.has(match[1]), `missing internal token ${match[1]} referenced by ${prop}`)
    }

    for (const [prop, val] of Object.entries(filled)) {
      if (!prop.startsWith('--md-filled-field-')) continue
      const match = val.match(/^var\((--_[^)]+)\)$/)
      assert.ok(match, `expected ${prop} to reference an internal --_* token, got ${val}`)
      assert.ok(filledAvailable.has(match[1]), `missing internal token ${match[1]} referenced by ${prop}`)
    }
  })
})
