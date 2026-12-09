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

const { Menu } = await import('../menu/menu.js')
const { MenuItem } = await import('../menu/menu-item.js')
const { MenuItemController } = await import('../menu/controllers/menuItemController.js')

function createMockMenuItem(value, label, opts = {}) {
  const attrs = new Map([['md-menu-item', '']])
  if (opts.keepOpen) attrs.set('keep-open', '')
  const item = new MenuItem()
  item.value = value
  item.selected = Boolean(opts.selected)
  item.disabled = Boolean(opts.disabled)
  item.keepOpen = Boolean(opts.keepOpen)
  item.typeaheadText = label
  item.hasAttribute = (name) => attrs.has(name)
  item.setAttribute = (name, val) => attrs.set(name, String(val))
  item.removeAttribute = (name) => attrs.delete(name)
  item.getAttribute = (name) => attrs.get(name) ?? null
  Object.defineProperty(item, 'tagName', { value: 'MD-MENU-ITEM', configurable: true })
  return item
}

function createMockMenu(items, opts = {}) {
  const menu = new Menu()
  if (opts.selection) menu.selection = opts.selection
  if (opts.multiselect) menu.multiselect = opts.multiselect
  if (opts.selectionRequired) menu.selectionRequired = opts.selectionRequired
  if (opts.noCheckmark) menu.noCheckmark = opts.noCheckmark
  menu.renderRoot = {
    querySelector(sel) {
      if (sel === 'slot' || sel === 'slot:not([name])') {
        return { assignedElements: () => items }
      }
      return null
    },
  }
  const events = []
  menu.dispatchEvent = (ev) => {
    events.push(ev)
    return true
  }
  menu.syncSelectionItems()
  return { menu, events }
}

describe('md-menu single- and multi-select', () => {
  it('normalizes selection="multiple" and multiselect shorthand to multi mode', () => {
    const a = createMockMenuItem('vegan', 'Vegan')
    const b = createMockMenuItem('gf', 'Gluten-free')

    const { menu } = createMockMenu([a, b], { multiselect: true })
    assert.equal(menu.selectionMode, 'multi')
    assert.equal(a.type, 'menuitemcheckbox')
    assert.equal(a.keepOpen, true)
    assert.equal(b.type, 'menuitemcheckbox')
    assert.equal(b.keepOpen, true)

    const m2 = new Menu()
    m2.selection = 'multiple'
    assert.equal(m2.selectionMode, 'multi')
    m2.willUpdate(new Map([['selection', '']]))
    assert.equal(m2.selection, 'multi')
    assert.equal(m2.multiselect, true)
  })

  it('toggles multiple items in multi-select mode, keeps menu open, and fires change with array value', () => {
    const a = createMockMenuItem('vegan', 'Vegan', { selected: true })
    const b = createMockMenuItem('gf', 'Gluten-free')
    const c = createMockMenuItem('nut-free', 'Nut-free', { disabled: true })
    const { menu, events } = createMockMenu([a, b, c], { selection: 'multi' })

    assert.deepEqual(menu.value, ['vegan'])

    // Click item B via MenuItemController: should emit menu-item-select and NOT close-menu because keepOpen is true
    const itemEvents = []
    b.dispatchEvent = (ev) => {
      itemEvents.push(ev)
      if (ev.type === 'menu-item-select') {
        menu.onMenuItemSelect(ev)
      }
      return true
    }
    b.menuItemController.onClick({ type: 'click' })

    assert.equal(
      itemEvents.some((e) => e.type === 'menu-item-select'),
      true,
    )
    assert.equal(
      itemEvents.some((e) => e.type === 'close-menu'),
      false,
    )
    assert.equal(b.selected, true)
    assert.deepEqual(menu.value, ['vegan', 'gf'])
    assert.equal(events.length, 1)
    assert.equal(events[0].type, 'change')
    assert.deepEqual(events[0].detail.value, ['vegan', 'gf'])
    assert.equal(events[0].detail.item, b)
    assert.equal(events[0].detail.selected, true)

    // Space key toggles item B back off without closing menu
    itemEvents.length = 0
    let prevented = false
    b.menuItemController.onKeydown({
      code: 'Space',
      defaultPrevented: false,
      preventDefault() {
        prevented = true
      },
    })
    assert.equal(prevented, true)
    assert.equal(
      itemEvents.some((e) => e.type === 'close-menu'),
      false,
    )
    assert.equal(b.selected, false)
    assert.deepEqual(menu.value, ['vegan'])

    // Disabled item cannot be selected
    c.dispatchEvent = (ev) => {
      if (ev.type === 'menu-item-select') menu.onMenuItemSelect(ev)
      return true
    }
    c.menuItemController.onClick({ type: 'click' })
    assert.equal(c.selected, false)
    assert.deepEqual(menu.value, ['vegan'])
  })

  it('supports single-select mode with menuitemradio role, exclusive selection, and closes on selection', () => {
    const a = createMockMenuItem('sm', 'Small', { selected: true })
    const b = createMockMenuItem('md', 'Medium')
    const { menu, events } = createMockMenu([a, b], { selection: 'single' })

    assert.equal(a.type, 'menuitemradio')
    assert.equal(a.keepOpen, false)
    assert.equal(a.menuItemController.role, 'menuitemradio')
    assert.equal(menu.value, 'sm')

    const itemEvents = []
    b.dispatchEvent = (ev) => {
      itemEvents.push(ev)
      if (ev.type === 'menu-item-select') menu.onMenuItemSelect(ev)
      return true
    }
    b.menuItemController.onClick({ type: 'click' })

    assert.equal(
      itemEvents.some((e) => e.type === 'close-menu'),
      true,
    )
    assert.equal(a.selected, false)
    assert.equal(b.selected, true)
    assert.equal(menu.value, 'md')
    assert.equal(events.length, 1)
    assert.equal(events[0].detail.value, 'md')

    // Selecting already-selected single item is a no-op (no duplicate change event)
    b.menuItemController.onClick({ type: 'click' })
    assert.equal(events.length, 1)
  })

  it('respects selection-required in multi-select mode and supports selectAll, clearSelection, and value setter', () => {
    const a = createMockMenuItem('a', 'Alpha', { selected: true })
    const b = createMockMenuItem('b', 'Beta')
    const c = createMockMenuItem('c', 'Gamma', { disabled: true })
    const { menu, events } = createMockMenu([a, b, c], { selection: 'multi', selectionRequired: true })

    // Attempting to deselect the only selected item is prevented when selectionRequired=true
    menu.onMenuItemSelect({ detail: { item: a }, stopPropagation() {} })
    assert.equal(a.selected, true)
    assert.equal(events.length, 0)

    // selectAll selects all non-disabled items
    menu.selectAll()
    assert.deepEqual(menu.value, ['a', 'b'])
    assert.equal(c.selected, false)

    // value setter replaces selection
    menu.value = ['b']
    assert.equal(a.selected, false)
    assert.equal(b.selected, true)

    // clearSelection clears all
    menu.clearSelection()
    assert.deepEqual(menu.value, [])
  })

  it('preserves item.selected when ListController deactivates/activates focus in selection mode', () => {
    const a = createMockMenuItem('a', 'Alpha', { selected: true })
    const b = createMockMenuItem('b', 'Beta', { selected: true })
    const { menu } = createMockMenu([a, b], { selection: 'multi' })

    menu.listController.onDeactivateItems()
    assert.equal(a.selected, true)
    assert.equal(b.selected, true)
    assert.equal(a.tabIndex, -1)
    assert.equal(b.tabIndex, -1)
  })

  it('restores item type and keepOpen when selection mode is turned off', () => {
    const a = createMockMenuItem('a', 'Alpha')
    const { menu } = createMockMenu([a], { selection: 'multi' })
    assert.equal(a.type, 'menuitemcheckbox')
    assert.equal(a.keepOpen, true)

    menu.selection = ''
    menu.multiselect = false
    menu.syncSelectionItems()
    assert.equal(a.type, 'menuitem')
    assert.equal(a.keepOpen, false)
  })

  it('MenuItemController maps checkable roles accurately and still closes on Escape', () => {
    const dispatched = []
    const host = {
      type: 'menuitemcheckbox',
      keepOpen: true,
      disabled: false,
      href: '',
      addController() {},
      dispatchEvent(ev) {
        dispatched.push(ev)
      },
    }
    const ctrl = new MenuItemController(host, {
      getHeadlineElements: () => [],
      getSupportingTextElements: () => [],
      getDefaultElements: () => [],
      getInteractiveElement: () => null,
    })
    assert.equal(ctrl.role, 'menuitemcheckbox')
    assert.equal(ctrl.isCheckable, true)

    ctrl.onKeydown({ code: 'Escape', defaultPrevented: false, preventDefault() {} })
    assert.equal(
      dispatched.some((e) => e.type === 'close-menu'),
      true,
    )
  })

  it('does not overwrite slotted checkbox or switch state on non-checkable menu items', () => {
    const checkbox = { tagName: 'MD-CHECKBOX', checked: true, tabIndex: 0, setAttribute() {} }
    const sw = { tagName: 'MD-SWITCH', selected: true, tabIndex: 0, setAttribute() {} }
    const item = createMockMenuItem('action', 'Toggle', { selected: false })
    item.syncSlottedControls([checkbox, sw])

    assert.equal(checkbox.checked, true)
    assert.equal(checkbox.tabIndex, 0)
    assert.equal(sw.selected, true)
    assert.equal(sw.tabIndex, 0)

    item.type = 'menuitemcheckbox'
    item.selected = true
    checkbox.checked = false
    sw.selected = false
    item.syncSlottedControls([checkbox, sw])

    assert.equal(checkbox.checked, true)
    assert.equal(checkbox.tabIndex, -1)
    assert.equal(sw.selected, true)
    assert.equal(sw.tabIndex, -1)
  })

  it('restores reflected no-checkmark state when toggled on menu or when leaving selection mode', () => {
    const a = createMockMenuItem('a', 'Alpha')
    const b = createMockMenuItem('b', 'Beta')
    b.setAttribute('no-checkmark', '')
    b.noCheckmark = true

    // Simulate Lit reflect: true on MenuItem.noCheckmark
    const syncReflectedAttr = (item) => {
      if (item.noCheckmark) item.setAttribute('no-checkmark', '')
      else item.removeAttribute('no-checkmark')
    }

    const { menu } = createMockMenu([a, b], { selection: 'multi', noCheckmark: true })
    syncReflectedAttr(a)
    assert.equal(a.noCheckmark, true)
    assert.equal(a.hasAttribute('no-checkmark'), true)
    assert.equal(b.noCheckmark, true)

    // Toggling menu.noCheckmark back to false restores parent-managed item without altering explicit item
    menu.noCheckmark = false
    menu.syncSelectionItems()
    syncReflectedAttr(a)
    assert.equal(a.noCheckmark, false)
    assert.equal(b.noCheckmark, true)

    // Re-enabling then turning selection off restores parent-managed item
    menu.noCheckmark = true
    menu.syncSelectionItems()
    syncReflectedAttr(a)
    assert.equal(a.noCheckmark, true)

    menu.selection = ''
    menu.multiselect = false
    menu.syncSelectionItems()
    assert.equal(a.noCheckmark, false)
    assert.equal(b.noCheckmark, true)
  })

  it('retains .value set before menu items are slotted and applies it on slotchange/firstUpdated', () => {
    const a = createMockMenuItem('a', 'Alpha')
    const b = createMockMenuItem('b', 'Beta')
    const menu = new Menu()
    menu.selection = 'multi'
    let slotted = []
    menu.renderRoot = {
      querySelector(sel) {
        if (sel === 'slot' || sel === 'slot:not([name])') return { assignedElements: () => slotted }
        return null
      },
    }

    menu.value = ['b']
    assert.deepEqual(menu.value, ['b'])

    slotted = [a, b]
    menu.handleSlotChange()
    assert.equal(a.selected, false)
    assert.equal(b.selected, true)
    assert.deepEqual(menu.value, ['b'])
  })

  it('clears selected on non-checkable submenu triggers during deactivateItem in selectable menus', () => {
    const checkable = createMockMenuItem('a', 'Alpha', { selected: true })
    const submenuTrigger = createMockMenuItem('sub', 'More', { selected: true })
    const submenuWrapper = {
      tagName: 'MD-SUB-MENU',
      hasAttribute: () => false,
      item: submenuTrigger,
    }
    const { menu } = createMockMenu([checkable, submenuWrapper], { selection: 'multi' })

    // Submenu trigger stays non-checkable ('menuitem') while direct item is 'menuitemcheckbox'
    assert.equal(checkable.menuItemController.isCheckable, true)
    assert.equal(submenuTrigger.menuItemController.isCheckable, false)

    menu.listController.onDeactivateItems()
    assert.equal(checkable.selected, true)
    assert.equal(submenuTrigger.selected, false)
  })

  it('updates roving tabIndex to the clicked item on multi-select activation', () => {
    const a = createMockMenuItem('a', 'Alpha')
    const b = createMockMenuItem('b', 'Beta')
    const c = createMockMenuItem('c', 'Gamma')
    a.tabIndex = 0
    b.tabIndex = -1
    c.tabIndex = -1
    const { menu } = createMockMenu([a, b, c], { selection: 'multi' })

    menu.onMenuItemSelect({ detail: { item: c }, stopPropagation() {} })
    assert.equal(a.tabIndex, -1)
    assert.equal(b.tabIndex, -1)
    assert.equal(c.tabIndex, 0)
  })
})
