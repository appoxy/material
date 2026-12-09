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

const { Menu, FocusState } = await import('../menu/menu.js')
const { MenuItem } = await import('../menu/menu-item.js')

function createMockTrigger(opts = {}) {
  const attrs = new Map()
  if (opts.disabledAttr) attrs.set('disabled', '')
  if (opts.ariaDisabled) attrs.set('aria-disabled', opts.ariaDisabled)
  if (opts.ariaHasPopup) attrs.set('aria-haspopup', opts.ariaHasPopup)
  let focusCount = 0
  return {
    tagName: opts.tagName || 'MD-BUTTON',
    disabled: Boolean(opts.disabled),
    ariaHasPopup: opts.ariaHasPopupProp ?? null,
    get focusCount() {
      return focusCount
    },
    focus() {
      focusCount++
    },
    hasAttribute(name) {
      return attrs.has(name)
    },
    getAttribute(name) {
      return attrs.get(name) ?? null
    },
    setAttribute(name, val) {
      attrs.set(name, String(val))
    },
    removeAttribute(name) {
      attrs.delete(name)
    },
    contains(target) {
      return target === this
    },
  }
}

function createMockMenuItem(value, label, opts = {}) {
  const attrs = new Map([['md-menu-item', '']])
  const item = new MenuItem()
  item.value = value
  item.disabled = Boolean(opts.disabled)
  item.typeaheadText = label
  item.tabIndex = -1
  let focusCount = 0
  item.focus = () => {
    focusCount++
  }
  Object.defineProperty(item, 'focusCount', { get: () => focusCount })
  item.hasAttribute = (name) => attrs.has(name)
  item.setAttribute = (name, val) => attrs.set(name, String(val))
  item.removeAttribute = (name) => attrs.delete(name)
  item.getAttribute = (name) => attrs.get(name) ?? null
  Object.defineProperty(item, 'tagName', { value: 'MD-MENU-ITEM', configurable: true })
  Object.defineProperty(item, 'updateComplete', { value: Promise.resolve(true), configurable: true })
  return item
}

function createMockMenu({ trigger = null, items = [], rootQueryMap = new Map() } = {}) {
  const menu = new Menu()
  const hostAttrs = new Map()
  menu.hasAttribute = (name) => hostAttrs.has(name)
  menu.getAttribute = (name) => hostAttrs.get(name) ?? null
  menu.setAttribute = (name, val) => hostAttrs.set(name, String(val))
  menu.removeAttribute = (name) => hostAttrs.delete(name)

  const surfaceEl = {
    className: 'menu',
    addEventListener() {},
    removeEventListener() {},
  }
  const defaultSlot = {
    assignedElements: () => items,
  }
  let currentTrigger = trigger
  const triggerSlot = {
    assignedElements: () => (currentTrigger ? [currentTrigger] : []),
  }

  menu.renderRoot = {
    querySelector(sel) {
      if (sel === 'slot:not([name])') return defaultSlot
      if (sel === 'slot[name="trigger"]') return triggerSlot
      if (sel === '.menu') return surfaceEl
      return null
    },
  }
  menu.getRootNode = () => ({
    querySelector(sel) {
      return rootQueryMap.get(sel) ?? null
    },
  })
  menu.dispatchEvent = () => true

  return {
    menu,
    hostAttrs,
    surfaceEl,
    setTrigger(next) {
      currentTrigger = next
      menu.handleTriggerSlotChange()
    },
  }
}

describe('md-menu declarative slot="trigger"', () => {
  it('resolves anchorElement with precedence: anchor > anchorElement > slot="trigger" > null', () => {
    const trigger = createMockTrigger()
    const externalById = createMockTrigger({ tagName: 'BUTTON' })
    const programmatic = createMockTrigger({ tagName: 'BUTTON' })
    const { menu, setTrigger } = createMockMenu({
      trigger,
      rootQueryMap: new Map([['#ext-btn', externalById]]),
    })

    // Falls back to slotted trigger when anchor and anchorElement are unset
    assert.equal(menu.triggerElement, trigger)
    assert.equal(menu.anchorElement, trigger)

    // Programmatic anchorElement overrides trigger slot
    menu.anchorElement = programmatic
    assert.equal(menu.anchorElement, programmatic)

    // String anchor idref overrides both programmatic anchorElement and trigger slot
    menu.anchor = 'ext-btn'
    assert.equal(menu.anchorElement, externalById)

    // Clearing anchor and anchorElement falls back to trigger slot again
    menu.anchor = ''
    menu.anchorElement = null
    assert.equal(menu.anchorElement, trigger)

    // Removing trigger slot returns null
    setTrigger(null)
    assert.equal(menu.anchorElement, null)
  })

  it('scopes slotItems and slotEl to slot:not([name]) so trigger nodes never mix with menu items', () => {
    const trigger = createMockTrigger()
    const a = createMockMenuItem('a', 'Alpha')
    const b = createMockMenuItem('b', 'Beta')
    const { menu } = createMockMenu({ trigger, items: [a, b] })

    assert.deepEqual(menu.slotItems, [a, b])
    assert.equal(menu.slotItems.includes(trigger), false)
    assert.ok(menu.slotEl)
    assert.notEqual(menu.slotEl, menu.triggerSlotEl)
  })

  it('syncs aria-haspopup="menu", preserves author aria-haspopup, and updates aria-expanded on open/close', () => {
    const trigger = createMockTrigger()
    const { menu, hostAttrs, setTrigger } = createMockMenu({ trigger })

    menu.firstUpdated(new Map())
    assert.equal(trigger.getAttribute('aria-haspopup'), 'menu')
    assert.equal(trigger.getAttribute('aria-expanded'), 'false')
    assert.equal(hostAttrs.has('data-has-trigger'), true)
    assert.equal(hostAttrs.has('aria-hidden'), false)

    // Opening updates aria-expanded to "true" and keeps host aria-hidden unset
    menu.open = true
    menu.willUpdate(new Map([['open', false]]))
    menu.updated(new Map([['open', false]]))
    assert.equal(trigger.getAttribute('aria-expanded'), 'true')
    assert.equal(hostAttrs.has('aria-hidden'), false)

    // Closing updates aria-expanded to "false"
    menu.open = false
    menu.willUpdate(new Map([['open', true]]))
    menu.updated(new Map([['open', true]]))
    assert.equal(trigger.getAttribute('aria-expanded'), 'false')
    assert.equal(hostAttrs.has('aria-hidden'), false)

    // Swapping to a trigger with author-supplied aria-haspopup preserves it and cleans up previous trigger
    const customTrigger = createMockTrigger({ ariaHasPopup: 'listbox' })
    setTrigger(customTrigger)
    assert.equal(trigger.getAttribute('aria-expanded'), null)
    assert.equal(trigger.getAttribute('aria-haspopup'), null)
    assert.equal(customTrigger.getAttribute('aria-haspopup'), 'listbox')
    assert.equal(customTrigger.getAttribute('aria-expanded'), 'false')

    // Removing trigger restores host aria-hidden when closed and removes data-has-trigger
    setTrigger(null)
    assert.equal(customTrigger.getAttribute('aria-haspopup'), 'listbox')
    assert.equal(customTrigger.getAttribute('aria-expanded'), null)
    assert.equal(hostAttrs.has('data-has-trigger'), false)
    assert.equal(hostAttrs.get('aria-hidden'), 'true')
  })

  it('renders role="menu" and aria-hidden on inner .menu surface when trigger is slotted', () => {
    const trigger = createMockTrigger()
    const { menu } = createMockMenu({ trigger })

    menu.firstUpdated(new Map())
    const closedResult = menu.renderSurface()
    // role is bound to 'menu', aria-hidden is bound to 'true'
    assert.ok(closedResult.values.includes('menu'))
    assert.ok(closedResult.values.includes('true'))

    menu.open = true
    const openResult = menu.renderSurface()
    assert.ok(openResult.values.includes('menu'))
    assert.equal(openResult.values.includes('true'), false)
  })

  it('toggles open on trigger click and skips disabled triggers and defaultPrevented events', () => {
    const trigger = createMockTrigger()
    const { menu } = createMockMenu({ trigger })

    assert.equal(menu.open, false)
    menu.handleTriggerClick({ defaultPrevented: false })
    assert.equal(menu.open, true)
    menu.handleTriggerClick({ defaultPrevented: false })
    assert.equal(menu.open, false)

    // Prevented click event does not toggle
    menu.handleTriggerClick({ defaultPrevented: true })
    assert.equal(menu.open, false)

    // Disabled via property
    trigger.disabled = true
    menu.handleTriggerClick({ defaultPrevented: false })
    assert.equal(menu.open, false)
    trigger.disabled = false

    // Disabled via attribute
    trigger.setAttribute('disabled', '')
    menu.handleTriggerClick({ defaultPrevented: false })
    assert.equal(menu.open, false)
    trigger.removeAttribute('disabled')

    // Disabled via aria-disabled="true"
    trigger.setAttribute('aria-disabled', 'true')
    menu.handleTriggerClick({ defaultPrevented: false })
    assert.equal(menu.open, false)
  })

  it('opens on ArrowDown (FIRST_ITEM) and ArrowUp (LAST_ITEM), restores defaultFocus, and ignores Enter/Space', async () => {
    const trigger = createMockTrigger()
    const first = createMockMenuItem('first', 'First')
    const last = createMockMenuItem('last', 'Last')
    const { menu } = createMockMenu({ trigger, items: [first, last] })
    menu.quick = true
    menu.defaultFocus = FocusState.NONE

    // Enter and Space on trigger do not toggle directly (avoids double-toggle with native button click)
    let enterPrevented = false
    menu.handleTriggerKeydown({
      key: 'Enter',
      defaultPrevented: false,
      preventDefault() {
        enterPrevented = true
      },
    })
    assert.equal(menu.open, false)
    assert.equal(enterPrevented, false)

    menu.handleTriggerKeydown({
      key: ' ',
      defaultPrevented: false,
      preventDefault() {},
    })
    assert.equal(menu.open, false)

    // ArrowDown opens with FIRST_ITEM and restores defaultFocus after onOpened
    let downPrevented = false
    menu.handleTriggerKeydown({
      key: 'ArrowDown',
      defaultPrevented: false,
      preventDefault() {
        downPrevented = true
      },
    })
    assert.equal(downPrevented, true)
    assert.equal(menu.open, true)
    assert.equal(menu.defaultFocus, FocusState.FIRST_ITEM)

    globalThis.document = { activeElement: null, body: {} }
    await menu.onOpened()
    assert.equal(first.focusCount, 1)
    assert.equal(first.tabIndex, 0)
    assert.equal(menu.defaultFocus, FocusState.NONE)

    // Escape closes and restores focus to trigger when lastFocusedElement is null/body
    await menu.beforeClose()
    assert.equal(menu.open, false)
    assert.equal(trigger.focusCount, 1)

    // ArrowUp opens with LAST_ITEM and restores defaultFocus after onOpened
    let upPrevented = false
    menu.handleTriggerKeydown({
      key: 'ArrowUp',
      defaultPrevented: false,
      preventDefault() {
        upPrevented = true
      },
    })
    assert.equal(upPrevented, true)
    assert.equal(menu.open, true)
    assert.equal(menu.defaultFocus, FocusState.LAST_ITEM)

    await menu.onOpened()
    assert.equal(last.focusCount, 1)
    assert.equal(last.tabIndex, 0)
    assert.equal(menu.defaultFocus, FocusState.NONE)
  })

  it('guards captureKeydown, handleKeydown, and onDocumentClick for trigger events', () => {
    const trigger = createMockTrigger()
    const a = createMockMenuItem('a', 'Alpha')
    const { menu } = createMockMenu({ trigger, items: [a] })
    menu.open = true

    let typeaheadCalled = false
    menu.typeaheadController.onKeydown = () => {
      typeaheadCalled = true
    }
    let listKeydownCalled = false
    menu.listController.handleKeydown = () => {
      listKeydownCalled = true
    }

    // Trigger keydown should not invoke typeahead or listController
    const triggerKeyEvent = {
      key: 'a',
      code: 'KeyA',
      target: trigger,
      composedPath: () => [trigger, menu],
    }
    menu.captureKeydown(triggerKeyEvent)
    menu.handleKeydown(triggerKeyEvent)
    assert.equal(typeaheadCalled, false)
    assert.equal(listKeydownCalled, false)

    // Menu item keydown still invokes typeahead and listController
    const itemKeyEvent = {
      key: 'a',
      code: 'KeyA',
      target: a,
      composedPath: () => [a, menu],
    }
    menu.captureKeydown(itemKeyEvent)
    menu.handleKeydown(itemKeyEvent)
    assert.equal(typeaheadCalled, true)
    assert.equal(listKeydownCalled, true)

    // Clicking the trigger does not close via onDocumentClick (so handleTriggerClick can toggle cleanly)
    menu.onDocumentClick({ composedPath: () => [trigger, menu] })
    assert.equal(menu.open, true)

    // Clicking outside closes via onDocumentClick
    menu.onDocumentClick({ composedPath: () => [{}] })
    assert.equal(menu.open, false)
  })

  it('preserves legacy anchor behavior when no trigger is slotted', () => {
    const external = createMockTrigger({ tagName: 'BUTTON' })
    const { menu, hostAttrs } = createMockMenu({
      trigger: null,
      rootQueryMap: new Map([['#legacy-btn', external]]),
    })
    menu.anchor = 'legacy-btn'
    menu.firstUpdated(new Map())

    assert.equal(menu.anchorElement, external)
    assert.equal(hostAttrs.has('data-has-trigger'), false)
    assert.equal(hostAttrs.get('aria-hidden'), 'true')
    assert.equal(external.getAttribute('aria-haspopup'), null)

    menu.open = true
    menu.willUpdate(new Map([['open', false]]))
    assert.equal(hostAttrs.has('aria-hidden'), false)
  })
})
