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
const { ListItem } = await import('../list/list-item.js')
const { MenuItem } = await import('../menu/menu-item.js')
const { SubMenu } = await import('../menu/sub-menu.js')
const { SelectOption } = await import('../select/select-option.js')
const { Select } = await import('../select/select.js')
const { Tab } = await import('../tabs/tab.js')
const { Tabs } = await import('../tabs/tabs.js')

const rootDir = path.resolve(import.meta.dirname, '..')

function walkFiles(dir, ext, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') {
      continue
    }
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walkFiles(full, ext, out)
    } else if (entry.name.endsWith(ext)) {
      out.push(full)
    }
  }
  return out
}

function walkJs(dir, out = []) {
  return walkFiles(dir, '.js', out)
}

function stripJsComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}

function extractModuleSpecifiers(src, { stripComments = false } = {}) {
  const text = stripComments ? stripJsComments(src) : src
  const specs = []
  const sideEffectRe = /(?:^|;)\s*import\s*['"]([^'"]+)['"]/gm
  const fromRe = /(?:^|;)\s*(?:import|export)\s+[^'";]+?\bfrom\s*['"]([^'"]+)['"]/gm
  const dynamicRe = /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g
  for (const match of text.matchAll(sideEffectRe)) specs.push(match[1])
  for (const match of text.matchAll(fromRe)) specs.push(match[1])
  for (const match of text.matchAll(dynamicRe)) specs.push(match[1])
  return specs
}

function resolveRepoModule(fromFile, spec, jsSet) {
  let candidate = null
  if (spec.startsWith('.')) {
    candidate = path.resolve(path.dirname(fromFile), spec)
  } else if (spec.startsWith('material/')) {
    candidate = path.join(rootDir, spec.slice('material/'.length))
  }
  return candidate && jsSet.has(candidate) ? candidate : null
}

function extractCatalogSpecifiers(docFile, src) {
  const specs = extractModuleSpecifiers(src)
  if (docFile.endsWith('.html')) {
    for (const match of src.matchAll(/<script\b[^>]*\bsrc\s*=\s*['"]([^'"]+)['"]/gi)) {
      specs.push(match[1])
    }
  } else {
    for (const match of src.matchAll(/`import\s+(?:[^`'"\n]+?\bfrom\s*)?['"]([^'"]+)['"]`/g)) {
      specs.push(match[1])
    }
  }
  return specs
}

function findUnreachableJsModules() {
  const jsFiles = walkJs(rootDir)
  const jsSet = new Set(jsFiles)
  const roots = new Set()

  for (const entry of ['all.js', 'common.js']) {
    const full = path.join(rootDir, entry)
    if (jsSet.has(full)) {
      roots.add(full)
    }
  }

  for (const file of jsFiles) {
    const rel = path.relative(rootDir, file).split(path.sep).join('/')
    if (rel.startsWith('tests/') && (rel.endsWith('_test.js') || rel.endsWith('.test.js'))) {
      roots.add(file)
    }
  }

  const catalogFiles = [path.join(rootDir, 'llms.txt'), ...walkFiles(rootDir, '.html')]
  for (const docFile of catalogFiles) {
    if (!fs.existsSync(docFile)) continue
    const src = fs.readFileSync(docFile, 'utf8')
    for (const spec of extractCatalogSpecifiers(docFile, src)) {
      const target = resolveRepoModule(docFile, spec, jsSet)
      if (target) {
        roots.add(target)
      }
    }
  }

  const visited = new Set(roots)
  const queue = [...roots]
  while (queue.length > 0) {
    const current = queue.shift()
    const src = fs.readFileSync(current, 'utf8')
    for (const spec of extractModuleSpecifiers(src, { stripComments: true })) {
      const target = resolveRepoModule(current, spec, jsSet)
      if (target && !visited.has(target)) {
        visited.add(target)
        queue.push(target)
      }
    }
  }

  return jsFiles
    .filter((file) => !visited.has(file))
    .map((file) => path.relative(rootDir, file).split(path.sep).join('/'))
    .sort()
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
      assert.doesNotMatch(src, /\bqueryAsync\s*\(/, `${rel} should not call removed queryAsync helper`)
      assert.doesNotMatch(src, /\/\/#\s*sourceMappingURL=/, `${rel} should not contain broken sourceMappingURL`)
    }
  })

  it('keeps every tracked JavaScript module reachable from entrypoints, llms.txt, demos, or active tests', () => {
    const llmsPath = path.join(rootDir, 'llms.txt')
    const llmsSpecs = new Set(extractCatalogSpecifiers(llmsPath, fs.readFileSync(llmsPath, 'utf8')))
    assert.ok(llmsSpecs.has('material/buttons/split-button.js'))
    assert.ok(llmsSpecs.has('material/nav/rail.js'))

    const tooltipDemoPath = path.join(rootDir, 'demo/tooltip.html')
    const tooltipSpecs = new Set(extractCatalogSpecifiers(tooltipDemoPath, fs.readFileSync(tooltipDemoPath, 'utf8')))
    assert.ok(tooltipSpecs.has('../tooltip/tooltip.js'))

    assert.deepEqual(findUnreachableJsModules(), [])
  })

  it('co-locates navigation item utility styles in NavigationItem.styles without external shared stylesheet', async () => {
    const navItemPath = path.join(rootDir, 'nav/item.js')
    const navItemSrc = fs.readFileSync(navItemPath, 'utf8')
    assert.doesNotMatch(navItemSrc, /\.\.\/shared\//)
    assert.doesNotMatch(navItemSrc, /\bsharedStyles\b/)
    assert.equal(fs.existsSync(path.join(rootDir, 'shared')), false)

    const navItemUrl = new URL('../nav/item.js', import.meta.url)
    const { NavigationItem } = await import(navItemUrl)
    assert.equal(globalThis.customElements.get('md-nav-item'), NavigationItem)
    assert.equal(Array.isArray(NavigationItem.styles), false)

    const cssText = NavigationItem.styles.cssText

    const expectedOrder = ['.flex', '.col', '.row', '.aic', '.jcc', '.g8', '.g12', ':host']

    let lastIndex = -1
    for (const selector of expectedOrder) {
      const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const match = new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{`).exec(cssText)
      assert.ok(match, `expected selector ${selector} in NavigationItem.styles`)
      assert.ok(match.index > lastIndex, `expected ${selector} to appear in order after previous utility rule`)
      lastIndex = match.index
    }

    for (const unused of ['.fw', '.g4', '.g16', '.g24', '.pl4', '.pl8', '.pl16', '.pr4', '.pr8', '.pr16']) {
      const escaped = unused.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      assert.doesNotMatch(cssText, new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{`), `unexpected unused rule ${unused}`)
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

  it('resolves migrated ListItem and MenuItem slot queries in headlineText, syncSlottedContent, and syncSlottedControls', () => {
    const makeControl = (tagName) => {
      const attrs = new Map()
      return {
        tagName,
        checked: false,
        selected: false,
        tabIndex: 0,
        matches: (sel) => sel.includes(tagName.toLowerCase()),
        setAttribute: (k, v) => attrs.set(k, v),
        getAttribute: (k) => attrs.get(k),
      }
    }

    const makeSlotRoot = (slotMap, calls) => ({
      querySelector(sel) {
        calls.push(sel)
        const entry = slotMap[sel]
        if (!entry) return null
        return {
          assignedElements(opts) {
            calls.push({ sel, method: 'assignedElements', opts })
            return entry.elements ?? []
          },
          assignedNodes(opts) {
            calls.push({ sel, method: 'assignedNodes', opts })
            return entry.nodes ?? []
          },
        }
      },
    })

    // 1. ListItem.headlineText: missing renderRoot, missing slots, slot[name="headline"], and slot:not([name]) fallback
    const headlineHost = Object.create(ListItem.prototype)
    headlineHost.renderRoot = undefined
    assert.equal(headlineHost.headlineText, '')

    headlineHost.renderRoot = { querySelector: () => null }
    assert.equal(headlineHost.headlineText, '')

    const headlineCalls = []
    headlineHost.renderRoot = makeSlotRoot(
      {
        'slot[name="headline"]': { elements: [{ textContent: '  Alpha ' }, { textContent: 'Beta' }] },
      },
      headlineCalls,
    )
    assert.equal(headlineHost.headlineText, 'Alpha Beta')
    assert.deepEqual(headlineCalls, [
      'slot[name="headline"]',
      { sel: 'slot[name="headline"]', method: 'assignedElements', opts: undefined },
    ])

    const defaultCalls = []
    headlineHost.renderRoot = makeSlotRoot(
      {
        'slot[name="headline"]': { elements: [] },
        'slot:not([name])': { nodes: [{ textContent: '  Default ' }, { textContent: '   ' }, { textContent: 'Text' }] },
      },
      defaultCalls,
    )
    assert.equal(headlineHost.headlineText, 'Default Text')
    assert.deepEqual(defaultCalls, [
      'slot[name="headline"]',
      { sel: 'slot[name="headline"]', method: 'assignedElements', opts: undefined },
      'slot:not([name])',
      { sel: 'slot:not([name])', method: 'assignedNodes', opts: undefined },
    ])

    // 2. ListItem.syncSlottedContent() & no-arg ListItem.syncSlottedControls()
    const listItem = new ListItem()
    listItem.selectionMode = 'multi'
    listItem.selected = true

    listItem.renderRoot = undefined
    listItem.syncSlottedContent()
    listItem.syncSlottedControls()
    assert.equal(listItem._hasStartContent, false)
    assert.equal(listItem._hasEndContent, false)
    assert.equal(listItem._hasSelectionControl, false)
    assert.equal(listItem._hasAvatar, false)

    listItem.renderRoot = { querySelector: () => null }
    listItem.syncSlottedContent()
    listItem.syncSlottedControls()
    assert.equal(listItem._hasStartContent, false)
    assert.equal(listItem._hasEndContent, false)

    const avatarEl = { matches: (sel) => sel.includes('img') }
    const trailingIcon = { matches: () => false }
    const listAvatarCalls = []
    listItem.renderRoot = makeSlotRoot(
      {
        'slot[name="start"]': { elements: [avatarEl] },
        'slot[name="end"]': { elements: [trailingIcon] },
      },
      listAvatarCalls,
    )
    listItem.syncSlottedContent()
    assert.equal(listItem._hasStartContent, true)
    assert.equal(listItem._hasEndContent, true)
    assert.equal(listItem._hasSelectionControl, false)
    assert.equal(listItem._hasAvatar, true)
    assert.deepEqual(listAvatarCalls, [
      'slot[name="start"]',
      { sel: 'slot[name="start"]', method: 'assignedElements', opts: undefined },
      'slot[name="end"]',
      { sel: 'slot[name="end"]', method: 'assignedElements', opts: undefined },
    ])

    const listCheckbox = makeControl('MD-CHECKBOX')
    const listSwitch = makeControl('MD-SWITCH')
    const listControlCalls = []
    listItem.renderRoot = makeSlotRoot(
      {
        'slot[name="start"]': { elements: [listCheckbox] },
        'slot[name="end"]': { elements: [listSwitch] },
      },
      listControlCalls,
    )
    listItem.syncSlottedContent()
    assert.equal(listItem._hasSelectionControl, true)
    assert.equal(listItem._hasAvatar, false)
    assert.equal(listCheckbox.checked, true)
    assert.equal(listSwitch.selected, true)
    assert.equal(listCheckbox.tabIndex, -1)
    assert.equal(listCheckbox.getAttribute('aria-hidden'), 'true')
    assert.equal(listSwitch.tabIndex, -1)
    assert.equal(listSwitch.getAttribute('aria-hidden'), 'true')

    listControlCalls.length = 0
    listItem.selected = false
    listItem.syncSlottedControls()
    assert.deepEqual(listControlCalls, [
      'slot[name="start"]',
      { sel: 'slot[name="start"]', method: 'assignedElements', opts: undefined },
      'slot[name="end"]',
      { sel: 'slot[name="end"]', method: 'assignedElements', opts: undefined },
    ])
    assert.equal(listCheckbox.checked, false)
    assert.equal(listSwitch.selected, false)

    // 3. MenuItem.syncSlottedContent() & no-arg MenuItem.syncSlottedControls()
    const menuItem = new MenuItem()
    menuItem.type = 'menuitemcheckbox'
    menuItem.selected = true

    menuItem.renderRoot = undefined
    menuItem.syncSlottedContent()
    menuItem.syncSlottedControls()
    assert.equal(menuItem._hasStartContent, false)
    assert.equal(menuItem._hasEndContent, false)
    assert.equal(menuItem._hasSelectionControl, false)

    menuItem.renderRoot = { querySelector: () => null }
    menuItem.syncSlottedContent()
    menuItem.syncSlottedControls()
    assert.equal(menuItem._hasStartContent, false)
    assert.equal(menuItem._hasEndContent, false)

    const menuCheckbox = makeControl('MD-CHECKBOX')
    const menuSwitch = makeControl('MD-SWITCH')
    const menuControlCalls = []
    menuItem.renderRoot = makeSlotRoot(
      {
        'slot[name="start"]': { elements: [menuCheckbox] },
        'slot[name="end"]': { elements: [menuSwitch] },
      },
      menuControlCalls,
    )
    menuItem.syncSlottedContent()
    assert.equal(menuItem._hasStartContent, true)
    assert.equal(menuItem._hasEndContent, true)
    assert.equal(menuItem._hasSelectionControl, true)
    assert.equal(menuCheckbox.checked, true)
    assert.equal(menuSwitch.selected, true)
    assert.equal(menuCheckbox.tabIndex, -1)
    assert.equal(menuCheckbox.getAttribute('aria-hidden'), 'true')
    assert.equal(menuSwitch.tabIndex, -1)
    assert.equal(menuSwitch.getAttribute('aria-hidden'), 'true')
    assert.deepEqual(menuControlCalls, [
      'slot[name="start"]',
      { sel: 'slot[name="start"]', method: 'assignedElements', opts: undefined },
      'slot[name="end"]',
      { sel: 'slot[name="end"]', method: 'assignedElements', opts: undefined },
    ])

    menuControlCalls.length = 0
    menuItem.selected = false
    menuItem.syncSlottedControls()
    assert.deepEqual(menuControlCalls, [
      'slot[name="start"]',
      { sel: 'slot[name="start"]', method: 'assignedElements', opts: undefined },
      'slot[name="end"]',
      { sel: 'slot[name="end"]', method: 'assignedElements', opts: undefined },
    ])
    assert.equal(menuCheckbox.checked, false)
    assert.equal(menuSwitch.selected, false)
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
