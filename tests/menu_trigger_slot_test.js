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

  it('toggles open on trigger click, cascades close() to submenus, and skips disabled triggers and defaultPrevented events', () => {
    const trigger = createMockTrigger()
    let submenuClosed = 0
    const submenu = {
      close() {
        submenuClosed++
      },
    }
    const { menu } = createMockMenu({ trigger, items: [submenu] })

    assert.equal(menu.open, false)
    menu.handleTriggerClick({ defaultPrevented: false })
    assert.equal(menu.open, true)
    menu.handleTriggerClick({ defaultPrevented: false })
    assert.equal(menu.open, false)
    assert.equal(submenuClosed, 1)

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

  it('opens on ArrowDown (FIRST_ITEM) and ArrowUp (LAST_ITEM) without mutating defaultFocus, closes on Escape, and ignores Enter/Space', async () => {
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

    const prevDocument = globalThis.document
    globalThis.document = { activeElement: null, body: {} }
    try {
      // ArrowDown opens and focuses FIRST_ITEM without mutating public defaultFocus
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
      assert.equal(menu.defaultFocus, FocusState.NONE)

      await menu.onOpened()
      assert.equal(first.focusCount, 1)
      assert.equal(first.tabIndex, 0)
      assert.equal(menu.defaultFocus, FocusState.NONE)

      // Escape on trigger while open prevents default and closes the menu
      let escPrevented = false
      menu.handleTriggerKeydown({
        key: 'Escape',
        defaultPrevented: false,
        preventDefault() {
          escPrevented = true
        },
      })
      assert.equal(escPrevented, true)
      assert.equal(menu.open, false)

      // beforeClose restores focus to trigger when lastFocusedElement is null/body
      await menu.beforeClose()
      assert.equal(trigger.focusCount, 1)

      // ArrowUp opens and focuses LAST_ITEM without mutating public defaultFocus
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
      assert.equal(menu.defaultFocus, FocusState.NONE)

      await menu.onOpened()
      assert.equal(last.focusCount, 1)
      assert.equal(last.tabIndex, 0)
      assert.equal(menu.defaultFocus, FocusState.NONE)

      // Subsequent normal open respects defaultFocus = NONE (pending trigger focus was cleared)
      menu.close()
      menu.show()
      await menu.onOpened()
      assert.equal(first.focusCount, 1)
      assert.equal(last.focusCount, 1)
    } finally {
      if (prevDocument === undefined) {
        delete globalThis.document
      } else {
        globalThis.document = prevDocument
      }
    }
  })

  it('moves focus via ArrowDown/ArrowUp when already open without clearing selected state, and skips disabled triggers on keydown', () => {
    const trigger = createMockTrigger()
    const first = createMockMenuItem('first', 'First')
    const middle = createMockMenuItem('middle', 'Middle')
    const last = createMockMenuItem('last', 'Last')
    middle.selected = true
    middle.tabIndex = 0
    const { menu } = createMockMenu({ trigger, items: [first, middle, last] })
    menu.open = true

    // ArrowDown while open moves tabIndex/focus to first item and preserves middle.selected
    let downPrevented = false
    menu.handleTriggerKeydown({
      key: 'ArrowDown',
      defaultPrevented: false,
      preventDefault() {
        downPrevented = true
      },
    })
    assert.equal(downPrevented, true)
    assert.equal(first.focusCount, 1)
    assert.equal(first.tabIndex, 0)
    assert.equal(middle.tabIndex, -1)
    assert.equal(middle.selected, true)

    // ArrowUp while open moves tabIndex/focus to last item and preserves middle.selected
    let upPrevented = false
    menu.handleTriggerKeydown({
      key: 'ArrowUp',
      defaultPrevented: false,
      preventDefault() {
        upPrevented = true
      },
    })
    assert.equal(upPrevented, true)
    assert.equal(last.focusCount, 1)
    assert.equal(last.tabIndex, 0)
    assert.equal(first.tabIndex, -1)
    assert.equal(middle.selected, true)

    // Disabled triggers (property, attribute, aria-disabled) ignore keydown activation/close
    trigger.disabled = true
    menu.handleTriggerKeydown({ key: 'Escape', defaultPrevented: false, preventDefault() {} })
    assert.equal(menu.open, true)
    trigger.disabled = false

    menu.open = false
    trigger.setAttribute('disabled', '')
    menu.handleTriggerKeydown({ key: 'ArrowDown', defaultPrevented: false, preventDefault() {} })
    assert.equal(menu.open, false)
    trigger.removeAttribute('disabled')

    trigger.setAttribute('aria-disabled', 'true')
    menu.handleTriggerKeydown({ key: 'ArrowUp', defaultPrevented: false, preventDefault() {} })
    assert.equal(menu.open, false)
  })

  it('handles focusout accurately for slotted triggers, menu surface items, explicit anchors, and null anchors', async () => {
    function createEventNode(parent = null) {
      const listeners = new Map()
      const node = {
        parent,
        addEventListener(type, fn) {
          if (!listeners.has(type)) listeners.set(type, new Set())
          listeners.get(type).add(fn)
        },
        removeEventListener(type, fn) {
          listeners.get(type)?.delete(fn)
        },
        dispatchEvent(ev) {
          const path = []
          for (let cur = node; cur; cur = cur.parent) {
            path.push(cur)
          }
          ev.composedPath = () => path
          for (const cur of path) {
            for (const fn of cur._listeners.get(ev.type) ?? []) {
              fn(ev)
            }
          }
          return true
        },
        _listeners: listeners,
      }
      return node
    }

    const hostNode = createEventNode(null)
    const triggerNode = Object.assign(createEventNode(hostNode), createMockTrigger())
    const triggerInner = createEventNode(triggerNode)
    const externalAnchor = Object.assign(createEventNode(null), createMockTrigger({ tagName: 'BUTTON' }))
    const surfaceNode = createEventNode(hostNode)
    const itemInSurface = createEventNode(surfaceNode)
    const outsideNode = createEventNode(null)

    const { menu } = createMockMenu({ trigger: triggerNode })
    // Wire surfaceEl to our event-bubbling surfaceNode so isElementInSubtree works accurately
    const origQuerySelector = menu.renderRoot.querySelector.bind(menu.renderRoot)
    menu.renderRoot.querySelector = (sel) => (sel === '.menu' ? surfaceNode : origQuerySelector(sel))
    Object.defineProperty(menu, 'updateComplete', { value: Promise.resolve(true), configurable: true })

    // 1. Moving focus between items inside .menu surface keeps menu open
    menu.open = true
    menu.pointerPath = []
    await menu.handleFocusout({ relatedTarget: itemInSurface })
    assert.equal(menu.open, true)

    // 2. Keyboard focusout (Shift+Tab, empty pointerPath) from menu to slotted trigger closes menu
    menu.open = true
    menu.pointerPath = []
    await menu.handleFocusout({ relatedTarget: triggerNode })
    assert.equal(menu.open, false)

    // 3. Clicking trigger (pointerPath contains trigger) does not prematurely close before handleTriggerClick
    menu.open = true
    menu.pointerPath = [triggerInner, triggerNode, hostNode]
    await menu.handleFocusout({ relatedTarget: triggerInner })
    assert.equal(menu.open, true)

    // 4. Clicking trigger when an explicit different anchorElement is set still guards triggerElement
    menu.anchorElement = externalAnchor
    menu.open = true
    menu.pointerPath = [triggerInner, triggerNode, hostNode]
    await menu.handleFocusout({ relatedTarget: triggerInner })
    assert.equal(menu.open, true)

    // Also guard via relatedTarget subtree check when pointerPath doesn't directly contain triggerNode
    menu.open = true
    menu.pointerPath = [outsideNode]
    await menu.handleFocusout({ relatedTarget: triggerInner })
    assert.equal(menu.open, true)

    // 5. Moving focus outside closes the menu cleanly even when anchorElement and triggerElement are both null
    const legacy = createMockMenu({ trigger: null })
    const legacyMenuNode = createEventNode(null)
    legacy.menu.addEventListener = legacyMenuNode.addEventListener.bind(legacyMenuNode)
    legacy.menu.removeEventListener = legacyMenuNode.removeEventListener.bind(legacyMenuNode)
    Object.defineProperty(legacy.menu, 'updateComplete', { value: Promise.resolve(true), configurable: true })
    legacy.menu.open = true
    legacy.menu.pointerPath = [outsideNode]
    await legacy.menu.handleFocusout({ relatedTarget: outsideNode })
    assert.equal(legacy.menu.open, false)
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
