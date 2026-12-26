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

  it('multiplexes active md-loading instances onto one rAF loop, isolates frame errors, and guards detached elements', () => {
    const prevRaf = globalThis.requestAnimationFrame
    const prevCancel = globalThis.cancelAnimationFrame
    const prevConsoleError = console.error
    let nextId = 1
    let pendingCb = null
    let rafScheduleCount = 0
    let cancelCount = 0
    const errors = []
    const createdLoaders = []

    globalThis.requestAnimationFrame = (cb) => {
      rafScheduleCount++
      pendingCb = cb
      return nextId++
    }
    globalThis.cancelAnimationFrame = () => {
      cancelCount++
      pendingCb = null
    }
    console.error = (err) => errors.push(err)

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
      const loaders = Array.from({ length: 4 }, () => {
        const el = new Loading()
        el.ctx = makeMockCtx()
        el.renderRoot = {
          querySelector(sel) {
            return sel === '#canvas' ? {} : null
          },
        }
        createdLoaders.push(el)
        return el
      })

      // Detached element (isConnected === false) must not start or leak into the shared loop
      const detached = new Loading()
      detached.ctx = makeMockCtx()
      detached.renderRoot = loaders[0].renderRoot
      Object.defineProperty(detached, 'isConnected', { value: false, configurable: true })
      createdLoaders.push(detached)
      detached.startAnimation()
      assert.equal(detached.rafId, 0)
      assert.equal(rafScheduleCount, 0)

      for (const el of loaders) {
        el.startAnimation()
      }

      assert.equal(rafScheduleCount, 1, 'expected 4 loaders to share 1 initial requestAnimationFrame')
      const sharedId = loaders[0].rafId
      assert.ok(sharedId > 0)
      for (const el of loaders) {
        assert.equal(el.rafId, sharedId)
      }

      // Tick frame 1 -> all 4 advance on 1 callback and schedule 1 next frame
      const cb1 = pendingCb
      pendingCb = null
      cb1(16)
      assert.equal(rafScheduleCount, 2)
      for (const el of loaders) {
        assert.equal(el.frameCount, 1)
        assert.ok(el.rafId > 0)
      }

      // Stopping one loader leaves the shared loop running for the others
      loaders[1].stopAnimation()
      assert.equal(loaders[1].rafId, 0)
      assert.equal(cancelCount, 0)

      // One throwing loader and one newly detached loader are evicted without breaking sibling loaders
      loaders[2]._drawCurrentFrame = () => {
        throw new Error('canvas draw failure')
      }
      Object.defineProperty(loaders[3], 'isConnected', { value: false, configurable: true })
      const cb2 = pendingCb
      pendingCb = null
      cb2(32)
      assert.equal(errors.length, 1)
      assert.equal(loaders[2].rafId, 0)
      assert.equal(loaders[3].rafId, 0)
      assert.equal(loaders[3].frameCount, 1)
      assert.equal(loaders[0].frameCount, 2)
      assert.equal(rafScheduleCount, 3)

      // Stopping remaining loaders cancels the shared loop
      for (const el of loaders) {
        el.stopAnimation()
        assert.equal(el.rafId, 0)
      }
      assert.equal(cancelCount, 1)
      assert.equal(pendingCb, null)
    } finally {
      for (const el of createdLoaders) {
        el.stopAnimation()
      }
      globalThis.requestAnimationFrame = prevRaf
      globalThis.cancelAnimationFrame = prevCancel
      console.error = prevConsoleError
    }
  })

  it('multiplexes active circular wavy md-progress instances onto one rAF loop, isolates frame errors, and guards detached elements', () => {
    const prevRaf = globalThis.requestAnimationFrame
    const prevCancel = globalThis.cancelAnimationFrame
    const prevConsoleError = console.error
    let nextId = 1
    let pendingCb = null
    let rafScheduleCount = 0
    let cancelCount = 0
    const errors = []
    const createdItems = []

    globalThis.requestAnimationFrame = (cb) => {
      rafScheduleCount++
      pendingCb = cb
      return nextId++
    }
    globalThis.cancelAnimationFrame = () => {
      cancelCount++
      pendingCb = null
    }
    console.error = (err) => errors.push(err)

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
        createdItems.push(el)
        return el
      })

      // Detached element (isConnected === false) must not enter the shared wavy loop
      const detached = new Progress()
      detached.type = 'circular'
      detached.shape = 'wavy'
      detached.indeterminate = true
      Object.defineProperty(detached, 'isConnected', { value: false, configurable: true })
      createdItems.push(detached)
      detached._updateWavyAnimationState()
      assert.equal(detached._wavyAnimationActive, false)
      assert.equal(rafScheduleCount, 0)

      for (const el of items) {
        el._updateWavyAnimationState()
        assert.equal(el._wavyAnimationActive, true)
      }

      assert.equal(rafScheduleCount, 1, 'expected wavy Progress instances to share 1 rAF loop')
      const cb1 = pendingCb
      pendingCb = null
      cb1(16)
      assert.equal(rafScheduleCount, 2)
      for (const el of items) {
        assert.ok((el._attrs.get('.active-track.wavy-circle:d') ?? '').startsWith('M '))
      }

      // One throwing progress element and one newly detached element are evicted while siblings keep running
      items[1]._renderWavyCircularFrame = () => {
        throw new Error('svg render failure')
      }
      Object.defineProperty(items[2], 'isConnected', { value: false, configurable: true })
      const cb2 = pendingCb
      pendingCb = null
      cb2(32)
      assert.equal(errors.length, 1)
      assert.equal(items[1]._wavyAnimationActive, false)
      assert.equal(items[1]._wavyRafId, 0)
      assert.equal(items[2]._wavyAnimationActive, false)
      assert.equal(items[2]._wavyRafId, 0)
      assert.equal(items[0]._wavyAnimationActive, true)
      assert.equal(rafScheduleCount, 3)

      items[0]._stopWavyAnimation()
      assert.equal(cancelCount, 1)
      assert.equal(pendingCb, null)
    } finally {
      for (const el of createdItems) {
        el._stopWavyAnimation()
      }
      globalThis.requestAnimationFrame = prevRaf
      globalThis.cancelAnimationFrame = prevCancel
      console.error = prevConsoleError
    }
  })

  it('shares lazy v1 IntersectionObservers and ResizeObservers and gates by variant and explicit size', () => {
    const prevDoc = globalThis.document
    const prevIO = globalThis.IntersectionObserver
    const prevRO = globalThis.ResizeObserver
    const prevRaf = globalThis.requestAnimationFrame
    const prevCancel = globalThis.cancelAnimationFrame

    const ioInstances = []
    const roInstances = []
    const connectedEls = []
    let nextId = 1

    globalThis.document = {}
    globalThis.requestAnimationFrame = () => nextId++
    globalThis.cancelAnimationFrame = () => {}

    globalThis.IntersectionObserver = class MockIO {
      constructor(cb, options) {
        this.cb = cb
        this.options = options
        this.targets = new Set()
        this.disconnected = false
        ioInstances.push(this)
      }
      observe(target) {
        this.targets.add(target)
      }
      unobserve(target) {
        this.targets.delete(target)
      }
      disconnect() {
        this.disconnected = true
        this.targets.clear()
      }
    }

    globalThis.ResizeObserver = class MockRO {
      constructor(cb) {
        this.cb = cb
        this.targets = new Set()
        this.disconnected = false
        roInstances.push(this)
      }
      observe(target) {
        this.targets.add(target)
      }
      unobserve(target) {
        this.targets.delete(target)
      }
      disconnect() {
        this.disconnected = true
        this.targets.clear()
      }
    }

    try {
      // 1) Loading: 4 implicit-size + 1 explicit size="64" share 1 IO and 1 RO (4 RO targets)
      const loaders = Array.from({ length: 5 }, (_, i) => {
        const el = new Loading()
        el.scheduleUpdate = () => {}
        el.ctx = {}
        el.renderRoot = {
          querySelector(sel) {
            return sel === '#canvas' ? {} : null
          },
        }
        if (i === 4) el.size = 64
        el.connectedCallback()
        connectedEls.push(el)
        return el
      })

      assert.equal(ioInstances.length, 1, 'expected 1 shared IntersectionObserver for Loading')
      assert.equal(ioInstances[0].options.trackVisibility, undefined, 'must not enable expensive IOv2 trackVisibility')
      assert.equal(ioInstances[0].options.delay, undefined, 'must not add IOv2 delay')
      assert.equal(ioInstances[0].targets.size, 5)

      assert.equal(roInstances.length, 1, 'expected 1 shared ResizeObserver for Loading')
      assert.equal(roInstances[0].targets.size, 4, 'explicit size="64" Loading must attach 0 ResizeObserver targets')
      assert.equal(roInstances[0].targets.has(loaders[4]), false)

      // Shared ResizeObserver dispatches _syncCanvasSize only for observed implicit-size loaders
      let loadingResizeCalls = 0
      loaders[1]._syncCanvasSize = () => {
        loadingResizeCalls++
      }
      let explicitResizeCalls = 0
      loaders[4]._syncCanvasSize = () => {
        explicitResizeCalls++
      }
      roInstances[0].cb([{ target: loaders[1] }, { target: loaders[4] }])
      assert.equal(loadingResizeCalls, 1)
      assert.equal(explicitResizeCalls, 0)

      // Dynamic size toggle updates ResizeObserver membership immediately
      loaders[0].size = 64
      assert.equal(roInstances[0].targets.size, 3)
      loaders[4].size = null
      assert.equal(roInstances[0].targets.size, 4)

      // IO callbacks pause and resume Loading
      loaders[0].startAnimation()
      assert.ok(loaders[0].rafId > 0)
      ioInstances[0].cb([{ target: loaders[0], isIntersecting: false }])
      assert.equal(loaders[0]._isOffscreen, true)
      assert.equal(loaders[0].rafId, 0)
      ioInstances[0].cb([{ target: loaders[0], isIntersecting: true }])
      assert.equal(loaders[0]._isOffscreen, false)
      assert.ok(loaders[0].rafId > 0)

      // 2) CSS-only Progress variants create 0 IntersectionObservers
      const linearFlat = new Progress()
      linearFlat.scheduleUpdate = () => {}
      linearFlat.type = 'linear'
      linearFlat.shape = 'flat'
      linearFlat.connectedCallback()
      connectedEls.push(linearFlat)

      const linearWavy = new Progress()
      linearWavy.scheduleUpdate = () => {}
      linearWavy.type = 'linear'
      linearWavy.shape = 'wavy'
      linearWavy.connectedCallback()
      connectedEls.push(linearWavy)

      const circularFlat = new Progress()
      circularFlat.scheduleUpdate = () => {}
      circularFlat.type = 'circular'
      circularFlat.shape = 'flat'
      circularFlat.connectedCallback()
      connectedEls.push(circularFlat)

      assert.equal(ioInstances.length, 1, 'CSS-only Progress variants must create 0 IntersectionObservers')
      assert.equal(
        ioInstances[0].targets.size,
        5,
        'CSS-only Progress variants must not register with IntersectionObserver',
      )
      assert.equal(roInstances.length, 1, 'circular Progress shares the 1 ResizeObserver with Loading')
      assert.equal(roInstances[0].targets.size, 5)
      assert.equal(roInstances[0].targets.has(circularFlat), true)
      assert.equal(roInstances[0].targets.has(linearFlat), false)
      assert.equal(roInstances[0].targets.has(linearWavy), false)

      // Shared ResizeObserver dispatches _syncCircularMetrics for observed circular Progress
      let progressResizeCalls = 0
      circularFlat._syncCircularMetrics = () => {
        progressResizeCalls++
      }
      roInstances[0].cb([{ target: circularFlat }, { target: linearFlat }])
      assert.equal(progressResizeCalls, 1)

      // 3) Circular wavy Progress shares the same v1 IntersectionObserver and ResizeObserver
      const wavy1 = new Progress()
      wavy1.scheduleUpdate = () => {}
      wavy1.type = 'circular'
      wavy1.shape = 'wavy'
      wavy1.indeterminate = true
      wavy1.connectedCallback()
      connectedEls.push(wavy1)

      const wavy2 = new Progress()
      wavy2.scheduleUpdate = () => {}
      wavy2.type = 'circular'
      wavy2.shape = 'wavy'
      wavy2.value = 0.7
      wavy2.connectedCallback()
      connectedEls.push(wavy2)

      assert.equal(ioInstances.length, 1, 'expected 1 shared IntersectionObserver across Loading + Progress')
      assert.equal(ioInstances[0].options.trackVisibility, undefined)
      assert.equal(ioInstances[0].options.delay, undefined)
      assert.equal(ioInstances[0].targets.size, 7)
      assert.equal(roInstances.length, 1, 'expected 1 shared ResizeObserver across Loading + Progress')
      assert.equal(roInstances[0].targets.size, 7)

      // IO callback pauses and resumes wavy Progress
      wavy1._updateWavyAnimationState()
      assert.equal(wavy1._wavyAnimationActive, true)
      ioInstances[0].cb([{ target: wavy1, isIntersecting: false }])
      assert.equal(wavy1._wavyAnimationActive, false)
      ioInstances[0].cb([{ target: wavy1, isIntersecting: true }])
      assert.equal(wavy1._wavyAnimationActive, true)

      // Variant changes detach cleanly
      wavy1.shape = 'flat'
      wavy1.updated(new Map([['shape', 'wavy']]))
      assert.equal(ioInstances[0].targets.size, 6)
      assert.equal(ioInstances[0].targets.has(wavy1), false)

      wavy2.type = 'linear'
      wavy2.updated(new Map([['type', 'circular']]))
      assert.equal(ioInstances[0].targets.size, 5)
      assert.equal(ioInstances[0].targets.has(wavy2), false)
      assert.equal(ioInstances[0].disconnected, false)
      assert.equal(roInstances[0].targets.has(wavy2), false)

      // Disconnecting all elements disconnects shared observers cleanly
      for (const el of connectedEls) {
        el.disconnectedCallback()
      }
      assert.equal(ioInstances[0].disconnected, true)
      assert.equal(roInstances[0].disconnected, true)

      // Reconnecting CSS-only Progress creates 0 IntersectionObservers and lazily recreates shared ResizeObserver
      circularFlat.connectedCallback()
      assert.equal(ioInstances.length, 1)
      assert.equal(roInstances.length, 2)
      assert.equal(roInstances[1].targets.has(circularFlat), true)

      // Reconnecting Loading lazily recreates shared IntersectionObserver and reuses shared ResizeObserver
      loaders[1].connectedCallback()
      assert.equal(ioInstances.length, 2)
      assert.equal(roInstances.length, 2)
      assert.equal(ioInstances[1].targets.has(loaders[1]), true)
      assert.equal(roInstances[1].targets.has(loaders[1]), true)
    } finally {
      for (const el of connectedEls) {
        el.disconnectedCallback()
      }
      globalThis.document = prevDoc
      globalThis.IntersectionObserver = prevIO
      globalThis.ResizeObserver = prevRO
      globalThis.requestAnimationFrame = prevRaf
      globalThis.cancelAnimationFrame = prevCancel
    }
  })

  it('multiplexes Loading and circular wavy Progress onto one shared rAF loop with runtime reduced-motion fallback', () => {
    const prevRaf = globalThis.requestAnimationFrame
    const prevCancel = globalThis.cancelAnimationFrame
    const prevWindow = globalThis.window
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
    globalThis.window = {
      matchMedia: (query) => ({ matches: query === '(prefers-reduced-motion: reduce)' }),
    }

    const loader = new Loading()
    loader.ctx = {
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
    }
    loader.renderRoot = {
      querySelector(sel) {
        return sel === '#canvas' ? {} : null
      },
    }

    const progress = new Progress()
    progress.type = 'circular'
    progress.shape = 'wavy'
    progress.indeterminate = true
    const attrs = new Map()
    progress.renderRoot = {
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

    try {
      loader.startAnimation()
      progress._updateWavyAnimationState()

      assert.equal(rafScheduleCount, 1, 'expected Loading and circular wavy Progress to share 1 rAF loop')
      assert.equal(loader.rafId, progress._wavyRafId)
      assert.equal(progress._prefersReducedMotion(), true)

      const cb = pendingCb
      pendingCb = null
      cb(16)
      assert.equal(loader.frameCount, 1)
      assert.equal(loader.animator.speed, 0.25, 'expected Loading to honor runtime matchMedia reduced-motion fallback')
      assert.ok((attrs.get('.active-track.wavy-circle:d') ?? '').startsWith('M '))

      loader.stopAnimation()
      assert.equal(cancelCount, 0, 'stopping Loading keeps shared rAF alive for active Progress')
      progress._stopWavyAnimation()
      assert.equal(cancelCount, 1, 'stopping final active indicator cancels shared rAF')
    } finally {
      loader.stopAnimation()
      progress._stopWavyAnimation()
      globalThis.requestAnimationFrame = prevRaf
      globalThis.cancelAnimationFrame = prevCancel
      globalThis.window = prevWindow
    }
  })

  it('keeps minimal static imports and zero dynamic imports across indicator modules', () => {
    const extractImportSpecifiers = (src) =>
      [...src.matchAll(/^\s*import\s+[\s\S]*?\s+from\s+['"]([^'"]+)['"]/gm)].map((m) => m[1])

    const loadingSrc = fs.readFileSync(path.join(rootDir, 'indicators/loading.js'), 'utf8')
    assert.deepEqual(extractImportSpecifiers(loadingSrc), [
      'lit',
      '../internal/aria/delegate.js',
      './indicator-scheduler.js',
    ])
    assert.doesNotMatch(loadingSrc, /\bimport\s*\(/)

    const progressSrc = fs.readFileSync(path.join(rootDir, 'indicators/progress.js'), 'utf8')
    assert.deepEqual(extractImportSpecifiers(progressSrc), [
      'lit',
      'lit/directives/class-map.js',
      'lit/directives/style-map.js',
      '../internal/aria/delegate.js',
      './indicator-scheduler.js',
    ])
    assert.doesNotMatch(progressSrc, /\bimport\s*\(/)

    const schedulerSrc = fs.readFileSync(path.join(rootDir, 'indicators/indicator-scheduler.js'), 'utf8')
    assert.deepEqual(extractImportSpecifiers(schedulerSrc), [])
    assert.doesNotMatch(schedulerSrc, /\bimport\s*\(/)
  })
})
