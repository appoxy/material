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

const { List } = await import('../list/list.js')
const { ListItem } = await import('../list/list-item.js')

function createMockListItem(value, label, opts = {}) {
  const attrs = new Map([['md-list-item', '']])
  const item = new ListItem()
  item.value = value
  item.selected = Boolean(opts.selected)
  item.disabled = Boolean(opts.disabled)
  item.type = opts.type ?? 'text'
  item.href = opts.href ?? ''
  Object.defineProperty(item, 'tagName', { value: 'MD-LIST-ITEM', configurable: true })
  item.textContent = label
  item.hasAttribute = (name) => attrs.has(name)
  item.setAttribute = (name, val) => attrs.set(name, String(val))
  item.removeAttribute = (name) => attrs.delete(name)
  item.getAttribute = (name) => attrs.get(name) ?? null
  return item
}

function createMockList(children, opts = {}) {
  const attrs = new Map()
  const list = new List()
  list.internals = { role: 'list' }
  if (opts.selection) list.selection = opts.selection
  if (opts.multiselect) list.multiselect = opts.multiselect
  if (opts.selectionTrigger) list.selectionTrigger = opts.selectionTrigger
  if (opts.selectionRequired) list.selectionRequired = opts.selectionRequired
  if (opts.segmented) list.segmented = opts.segmented
  if (opts.noCheckmark) list.noCheckmark = opts.noCheckmark

  list.setAttribute = (name, val) => attrs.set(name, String(val))
  list.removeAttribute = (name) => attrs.delete(name)
  list.getAttribute = (name) => attrs.get(name) ?? null
  list.hasAttribute = (name) => attrs.has(name)
  list.renderRoot = {
    querySelector(sel) {
      if (sel === 'slot') {
        return { assignedElements: () => children }
      }
      return null
    },
  }
  const events = []
  list.dispatchEvent = (ev) => {
    events.push(ev)
    return true
  }
  list.syncListAria()
  list.syncItemPositions()
  list.syncSelectionItems()
  return { list, events, attrs }
}

describe('md-list single- and multi-select', () => {
  it('configures listbox ARIA semantics for whole-item selection and toggles multiple items', () => {
    const a = createMockListItem('alice', 'Alice', { selected: true })
    const b = createMockListItem('bob', 'Bob')
    const c = createMockListItem('carol', 'Carol', { disabled: true })
    const { list, events, attrs } = createMockList([a, b, c], { selection: 'multi' })

    assert.equal(list.internals.role, 'listbox')
    assert.equal(attrs.get('aria-multiselectable'), 'true')
    assert.equal(list.selectionActive, true)
    assert.deepEqual(list.value, ['alice'])

    // Click item B
    b.dispatchEvent = (ev) => {
      if (ev.type === 'list-item-select') list.onListItemSelect(ev)
      return true
    }
    b.onSelectClick({ type: 'click' })
    assert.equal(b.selected, true)
    assert.deepEqual(list.value, ['alice', 'bob'])
    assert.equal(events.length, 1)
    assert.equal(events[0].type, 'change')
    assert.deepEqual(events[0].detail.value, ['alice', 'bob'])
    assert.equal(events[0].detail.selectionActive, true)

    // Space keyup toggles item B back off
    let prevented = false
    b.onSelectKeydown({
      code: 'Space',
      defaultPrevented: false,
      preventDefault() {
        prevented = true
      },
    })
    assert.equal(prevented, true)
    b.onSelectKeyup({ code: 'Space', defaultPrevented: false, preventDefault() {} })
    assert.equal(b.selected, false)
    assert.deepEqual(list.value, ['alice'])

    // Disabled item cannot be selected
    c.dispatchEvent = (ev) => {
      if (ev.type === 'list-item-select') list.onListItemSelect(ev)
      return true
    }
    c.onSelectClick({ type: 'click' })
    assert.equal(c.selected, false)
  })

  it('supports single-select list mode with exclusive selection and aria-multiselectable="false"', () => {
    const a = createMockListItem('red', 'Red', { selected: true })
    const b = createMockListItem('blue', 'Blue')
    const { list, events, attrs } = createMockList([a, b], { selection: 'single' })

    assert.equal(list.internals.role, 'listbox')
    assert.equal(attrs.get('aria-multiselectable'), 'false')
    assert.equal(list.value, 'red')

    b.dispatchEvent = (ev) => {
      if (ev.type === 'list-item-select') list.onListItemSelect(ev)
      return true
    }
    b.onSelectKeydown({ code: 'Enter', defaultPrevented: false, preventDefault() {} })
    assert.equal(a.selected, false)
    assert.equal(b.selected, true)
    assert.equal(list.value, 'blue')
    assert.equal(events.length, 1)
  })

  it('supports selection-trigger="leading" (avatar click selects while row body keeps primary action)', () => {
    const a = createMockListItem('msg-1', 'Alice', { type: 'button' })
    const b = createMockListItem('msg-2', 'Bob', { type: 'link', href: '#bob' })
    const { list, events, attrs } = createMockList([a, b], {
      selection: 'multi',
      selectionTrigger: 'leading',
    })

    // Leading-trigger lists keep list role (since items have both selection button and primary action)
    assert.equal(list.internals.role, 'list')
    assert.equal(attrs.has('aria-multiselectable'), false)
    assert.equal(a.isLeadingTrigger, true)

    // Clicking leading avatar stops propagation and toggles selection
    let stopped = false
    a.dispatchEvent = (ev) => {
      if (ev.type === 'list-item-select') list.onListItemSelect(ev)
      return true
    }
    a.onLeadingSelectClick({
      stopPropagation() {
        stopped = true
      },
    })
    assert.equal(stopped, true)
    assert.equal(a.selected, true)
    assert.deepEqual(list.value, ['msg-1'])
    assert.equal(events.length, 1)

    // Clicking row body in "leading" trigger does NOT toggle selection or prevent navigation
    let rowPrevented = false
    let rowStopped = false
    b.dispatchEvent = (ev) => {
      if (ev.type === 'list-item-select') list.onListItemSelect(ev)
      return true
    }
    b.onRowActionClick({
      preventDefault() {
        rowPrevented = true
      },
      stopPropagation() {
        rowStopped = true
      },
    })
    assert.equal(rowPrevented, false)
    assert.equal(rowStopped, false)
    assert.equal(b.selected, false)
  })

  it('supports selection-trigger="leading-mode" (avatar enters selection mode, then row taps select until cleared)', () => {
    const a = createMockListItem('msg-1', 'Alice', { type: 'button' })
    const b = createMockListItem('msg-2', 'Bob', { type: 'link', href: '#bob' })
    const { list } = createMockList([a, b], {
      selection: 'multi',
      selectionTrigger: 'leading-mode',
    })

    a.dispatchEvent = (ev) => {
      if (ev.type === 'list-item-select') list.onListItemSelect(ev)
      return true
    }
    b.dispatchEvent = (ev) => {
      if (ev.type === 'list-item-select') list.onListItemSelect(ev)
      return true
    }

    // Initially not in selection mode: clicking row body leaves selection untouched
    assert.equal(list.selectionActive, false)
    let prevented = false
    b.onRowActionClick({
      preventDefault() {
        prevented = true
      },
      stopPropagation() {},
    })
    assert.equal(prevented, false)
    assert.equal(b.selected, false)

    // Clicking Alice's avatar enters selection mode
    a.onLeadingSelectClick({ stopPropagation() {} })
    assert.equal(list.selectionActive, true)
    assert.equal(a.selectionActive, true)
    assert.equal(b.selectionActive, true)

    // Now clicking Bob's row body toggles Bob and prevents navigation
    let rowStopped = false
    b.onRowActionClick({
      preventDefault() {
        prevented = true
      },
      stopPropagation() {
        rowStopped = true
      },
    })
    assert.equal(prevented, true)
    assert.equal(rowStopped, true)
    assert.equal(b.selected, true)
    assert.deepEqual(list.value, ['msg-1', 'msg-2'])

    // Clearing selection exits selection mode
    list.clearSelection()
    assert.equal(list.selectionActive, false)
    assert.equal(b.selectionActive, false)
    assert.deepEqual(list.value, [])
  })

  it('assigns segmented list-position attributes across groups separated by dividers', () => {
    const a = createMockListItem('a', 'A')
    const b = createMockListItem('b', 'B')
    const divider = { tagName: 'MD-DIVIDER', hasAttribute: () => false }
    const c = createMockListItem('c', 'C')
    const { list } = createMockList([a, b, divider, c], { segmented: true })

    assert.equal(a.getAttribute('list-position'), 'first')
    assert.equal(b.getAttribute('list-position'), 'last')
    assert.equal(c.getAttribute('list-position'), 'single')

    list.segmented = false
    list.syncItemPositions()
    assert.equal(a.getAttribute('list-position'), null)
  })

  it('syncs slotted md-checkbox and md-switch controls with item.selected only when selectable', () => {
    const checkbox = { tagName: 'MD-CHECKBOX', checked: true, tabIndex: 0, setAttribute() {} }
    const sw = { tagName: 'MD-SWITCH', selected: true, tabIndex: 0, setAttribute() {} }
    const nonSelectable = createMockListItem('opt', 'Option', { selected: false })
    nonSelectable.syncSlottedControls([checkbox, sw])

    // Non-selectable list items must not clobber slotted control state or tabIndex
    assert.equal(checkbox.checked, true)
    assert.equal(checkbox.tabIndex, 0)
    assert.equal(sw.selected, true)
    assert.equal(sw.tabIndex, 0)

    const item = createMockListItem('opt', 'Option', { selected: true })
    item.selectionMode = 'multi'
    checkbox.checked = false
    sw.selected = false
    item.syncSlottedControls([checkbox, sw])

    assert.equal(checkbox.checked, true)
    assert.equal(checkbox.tabIndex, -1)
    assert.equal(sw.selected, true)
    assert.equal(sw.tabIndex, -1)
  })

  it('restores reflected no-checkmark state on list items when toggled or leaving selection mode', () => {
    const a = createMockListItem('a', 'Alpha')
    const b = createMockListItem('b', 'Beta')
    b.setAttribute('no-checkmark', '')
    b.noCheckmark = true

    // Simulate Lit reflect: true on ListItem.noCheckmark
    const syncReflectedAttr = (item) => {
      if (item.noCheckmark) item.setAttribute('no-checkmark', '')
      else item.removeAttribute('no-checkmark')
    }

    const { list } = createMockList([a, b], { selection: 'multi', noCheckmark: true })
    syncReflectedAttr(a)
    assert.equal(a.noCheckmark, true)
    assert.equal(a.hasAttribute('no-checkmark'), true)
    assert.equal(b.noCheckmark, true)

    // Toggling list.noCheckmark back to false must clear parent-managed item without touching explicit item
    list.noCheckmark = false
    list.syncSelectionItems()
    syncReflectedAttr(a)
    assert.equal(a.noCheckmark, false)
    assert.equal(b.noCheckmark, true)

    // Re-enabling then exiting selection mode restores parent-managed item
    list.noCheckmark = true
    list.syncSelectionItems()
    syncReflectedAttr(a)
    assert.equal(a.noCheckmark, true)

    list.selection = ''
    list.multiselect = false
    list.syncSelectionItems()
    assert.equal(a.noCheckmark, false)
    assert.equal(b.noCheckmark, true)
  })

  it('treats disabled links as disabled in selectable lists and blocks row navigation', () => {
    const link = createMockListItem('l1', 'Link', { type: 'link', href: '/docs', disabled: true })
    assert.equal(link.isDisabled, false)

    link.selectionMode = 'multi'
    assert.equal(link.isDisabled, true)

    let prevented = false
    let stopped = false
    link.onRowActionClick({
      preventDefault() {
        prevented = true
      },
      stopPropagation() {
        stopped = true
      },
    })
    assert.equal(prevented, true)
    assert.equal(stopped, true)
  })

  it('refreshes roving tabIndex when selection mode toggles dynamically', () => {
    const a = createMockListItem('a', 'Alpha')
    const b = createMockListItem('b', 'Beta', { selected: true })
    a.tabIndex = -1
    b.tabIndex = -1
    const { list } = createMockList([a, b])
    list.handleSlotChange()
    assert.equal(a.tabIndex, -1)
    assert.equal(b.tabIndex, -1)

    // Switching to multi-select activates the selected item for keyboard focus
    list.selection = 'multi'
    list.updated(new Map([['selection', '']]))
    assert.equal(a.tabIndex, -1)
    assert.equal(b.tabIndex, 0)

    // Turning selection off clears tabIndex on non-interactive type="text" items
    list.selection = ''
    list.multiselect = false
    list.updated(new Map([['selection', 'multi']]))
    assert.equal(a.tabIndex, -1)
    assert.equal(b.tabIndex, -1)
  })

  it('derives headlineText from default-slot light DOM nodes and stacks trailing slotted controls above row-action', () => {
    const item = createMockListItem('u1', '')
    item.childNodes = [
      { nodeType: 1, getAttribute: (n) => (n === 'slot' ? 'start' : null), textContent: 'AV' },
      { nodeType: 3, textContent: '  Alice Chen  ' },
    ]
    assert.equal(item.headlineText, 'Alice Chen')

    const cssText = ListItem.styles.map((s) => s.cssText).join('\n')
    assert.match(cssText, /\.leading-selectable \[slot='end'\]::slotted\(\*\)/)
  })

  it('retains .value set before items are slotted and applies it on slotchange/firstUpdated', () => {
    const a = createMockListItem('a', 'Alpha')
    const b = createMockListItem('b', 'Beta')
    const list = new List()
    list.internals = { role: 'list' }
    list.selection = 'multi'
    let slotted = []
    list.setAttribute = () => {}
    list.removeAttribute = () => {}
    list.renderRoot = {
      querySelector(sel) {
        if (sel === 'slot') return { assignedElements: () => slotted }
        return null
      },
    }

    // Set .value before items mount
    list.value = ['b']
    assert.deepEqual(list.value, ['b'])

    // Items slot in and handleSlotChange applies pending value & focuses selected item
    slotted = [a, b]
    list.handleSlotChange()
    assert.equal(a.selected, false)
    assert.equal(b.selected, true)
    assert.deepEqual(list.value, ['b'])
    assert.equal(list.selectionActive, true)
    assert.equal(b.tabIndex, 0)
  })

  it('renders button row-action for links when leading-mode is active and preserves inner focus in focus()', () => {
    const link = createMockListItem('msg-1', 'Alice', { type: 'link', href: '/alice' })
    link.selectionMode = 'multi'
    link.selectionTrigger = 'leading-mode'
    link.selectionActive = false
    const inactiveRowAction = link.renderLeadingSelectableItem().values[1]
    assert.match(inactiveRowAction.strings.join(''), /<a[\s\S]*id="row-action"/)
    assert.match(inactiveRowAction.strings.join(''), /<md-ripple[\s\S]*for="row-action"/)
    assert.match(inactiveRowAction.strings.join(''), /<md-focus-ring[\s\S]*for="row-action"/)

    link.selectionActive = true
    const activeRowAction = link.renderLeadingSelectableItem().values[1]
    assert.match(activeRowAction.strings.join(''), /<button[\s\S]*id="row-action"/)
    assert.doesNotMatch(activeRowAction.strings.join(''), /<a[\s\S]*id="row-action"/)
    assert.match(activeRowAction.strings.join(''), /<md-ripple[\s\S]*for="row-action"/)
    assert.match(activeRowAction.strings.join(''), /<md-focus-ring[\s\S]*for="row-action"/)

    // focus() should not steal focus away when an inner shadow control (like #leading-select) already has focus
    let rowFocused = false
    const leadingBtn = { id: 'leading-select' }
    const rowAction = {
      focus() {
        rowFocused = true
      },
    }
    link.renderRoot = {
      activeElement: leadingBtn,
      querySelector: () => rowAction,
    }
    link.focus()
    assert.equal(rowFocused, false)

    link.renderRoot.activeElement = null
    link.focus()
    assert.equal(rowFocused, true)
  })
})
