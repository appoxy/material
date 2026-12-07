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
const { Carousel } = await import('../carousel/carousel.js')
const { Field } = await import('../internal/field/field.js')
const { MenuItem } = await import('../menu/menu-item.js')
const { SubMenu } = await import('../menu/sub-menu.js')
const { SelectOption } = await import('../select/select-option.js')
const { Select } = await import('../select/select.js')
const { Tab } = await import('../tabs/tab.js')
const { Tabs } = await import('../tabs/tabs.js')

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

  it('does not import lit/decorators.js, lit/directives/when.js, utils/query.js, or leave broken sourceMappingURL comments', () => {
    assert.equal(fs.existsSync(path.join(rootDir, 'utils/query.js')), false, 'utils/query.js shim should not exist')
    for (const file of walkJs(rootDir)) {
      const src = fs.readFileSync(file, 'utf8')
      const rel = path.relative(rootDir, file).replaceAll(path.sep, '/')
      assert.notEqual(rel, 'utils/query.js', 'utils/query.js shim should not exist')
      assert.doesNotMatch(src, /from\s+['"]lit\/decorators\.js['"]/, `${rel} should not import lit/decorators.js`)
      assert.doesNotMatch(
        src,
        /from\s+['"]lit\/directives\/when\.js['"]/,
        `${rel} should not import lit/directives/when.js`,
      )
      assert.doesNotMatch(
        src,
        /(?:from\s+|import\s*\(\s*|import\s+)['"][^'"]*utils\/query\.js['"]/,
        `${rel} should not import utils/query.js`,
      )
      assert.doesNotMatch(src, /\/\/#\s*sourceMappingURL=/, `${rel} should not contain broken sourceMappingURL`)
    }
  })

  it('resolves all 19 migrated slot getters via native HTMLSlotElement APIs with empty-array fallbacks', () => {
    const cases = [
      {
        Ctor: Carousel,
        getter: 'items',
        slotSelector: 'slot:not([name])',
        method: 'assignedElements',
        options: { flatten: true },
        sample: [
          { id: 'slide-1', matches: (sel) => sel === '[md-carousel-item], md-carousel-item' },
          { id: 'non-item', matches: () => false },
        ],
        expectedIds: ['slide-1'],
      },
      {
        Ctor: Field,
        getter: 'slottedAriaDescribedBy',
        slotSelector: 'slot[name="aria-describedby"]',
        method: 'assignedElements',
        options: undefined,
      },
      {
        Ctor: MenuItem,
        getter: 'headlineElements',
        slotSelector: 'slot[name="headline"]',
        method: 'assignedElements',
        options: undefined,
      },
      {
        Ctor: MenuItem,
        getter: 'supportingTextElements',
        slotSelector: 'slot[name="supporting-text"]',
        method: 'assignedElements',
        options: undefined,
      },
      {
        Ctor: MenuItem,
        getter: 'defaultElements',
        slotSelector: 'slot:not([name])',
        method: 'assignedNodes',
        options: undefined,
      },
      {
        Ctor: SubMenu,
        getter: 'items',
        slotSelector: 'slot[name="item"]',
        method: 'assignedElements',
        options: undefined,
      },
      {
        Ctor: SubMenu,
        getter: 'menus',
        slotSelector: 'slot[name="menu"]',
        method: 'assignedElements',
        options: undefined,
      },
      {
        Ctor: SelectOption,
        getter: 'headlineElements',
        slotSelector: 'slot[name="headline"]',
        method: 'assignedElements',
        options: undefined,
      },
      {
        Ctor: SelectOption,
        getter: 'supportingTextElements',
        slotSelector: 'slot[name="supporting-text"]',
        method: 'assignedElements',
        options: undefined,
      },
      {
        Ctor: SelectOption,
        getter: 'defaultElements',
        slotSelector: 'slot:not([name])',
        method: 'assignedNodes',
        options: undefined,
      },
      {
        Ctor: Select,
        getter: 'headlineElements',
        slotSelector: 'slot[name="headline"]',
        method: 'assignedElements',
        options: undefined,
      },
      {
        Ctor: Select,
        getter: 'supportingTextElements',
        slotSelector: 'slot[name="supporting-text"]',
        method: 'assignedElements',
        options: undefined,
      },
      {
        Ctor: Select,
        getter: 'defaultElements',
        slotSelector: 'slot:not([name])',
        method: 'assignedElements',
        options: { flatten: true },
      },
      {
        Ctor: Select,
        getter: 'leadingIcons',
        slotSelector: 'slot[name="leading-icon"]',
        method: 'assignedElements',
        options: { flatten: true },
      },
      {
        Ctor: Select,
        getter: 'trailingIcons',
        slotSelector: 'slot[name="trailing-icon"]',
        method: 'assignedElements',
        options: { flatten: true },
      },
      {
        Ctor: Tab,
        getter: 'assignedIcons',
        slotSelector: 'slot[name="icon"]',
        method: 'assignedElements',
        options: { flatten: true },
      },
      {
        Ctor: Tab,
        getter: 'assignedBadges',
        slotSelector: 'slot[name="badge"]',
        method: 'assignedElements',
        options: { flatten: true },
      },
      {
        Ctor: Tab,
        getter: 'assignedDefaultNodes',
        slotSelector: 'slot:not([name])',
        method: 'assignedNodes',
        options: { flatten: true },
      },
      {
        Ctor: Tabs,
        getter: 'tabs',
        slotSelector: 'slot:not([name])',
        method: 'assignedElements',
        options: { flatten: true },
        sample: [
          { id: 'tab-1', matches: (sel) => sel === '[md-tab]' },
          { id: 'divider', matches: () => false },
        ],
        expectedIds: ['tab-1'],
      },
    ]

    assert.equal(cases.length, 19)

    for (const { Ctor, getter, slotSelector, method, options, sample, expectedIds } of cases) {
      const label = `${Ctor.name}.${getter}`
      const host = Object.create(Ctor.prototype)

      // 1. Absent renderRoot returns a fresh empty array []
      host.renderRoot = undefined
      const emptyNoRoot = host[getter]
      assert.deepEqual(emptyNoRoot, [], `${label} should return [] when renderRoot is absent`)
      emptyNoRoot.push('mutated')
      assert.deepEqual(host[getter], [], `${label} should return a fresh [] instance`)

      // 2. Absent <slot> before initial render returns a fresh empty array []
      host.renderRoot = { querySelector: () => null }
      const emptyNoSlot = host[getter]
      assert.deepEqual(emptyNoSlot, [], `${label} should return [] when target slot is absent`)
      emptyNoSlot.push('mutated')
      assert.deepEqual(host[getter], [], `${label} should return a fresh [] when slot is absent`)

      // 3. Matching <slot> invokes native method with expected flatten option and selector filtering
      const items = sample ?? [{ id: 'a' }, { id: 'b' }]
      let queriedSelector = null
      let receivedOptions = null
      host.renderRoot = {
        querySelector(sel) {
          queriedSelector = sel
          if (sel !== slotSelector) return null
          return {
            [method](opts) {
              receivedOptions = opts
              return items
            },
          }
        },
      }

      const result = host[getter]
      assert.equal(queriedSelector, slotSelector, `${label} should query ${slotSelector}`)
      assert.deepEqual(receivedOptions, options, `${label} should pass expected options to ${method}`)
      if (expectedIds) {
        assert.deepEqual(
          result.map((el) => el.id),
          expectedIds,
          `${label} should filter assigned elements with Element.matches()`,
        )
      } else {
        assert.deepEqual(result, items, `${label} should return assigned slot nodes/elements`)
      }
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
})
