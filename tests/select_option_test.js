/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import { ReactiveElement } from 'lit'

globalThis.customElements ??= {
  registry: new Map(),
  define(name, ctor) {
    void ctor.observedAttributes
    this.registry.set(name, ctor)
  },
  get(name) {
    return this.registry.get(name)
  },
}

const selectOptionModule = await import('../select/select-option.js')
const { SelectOption, SelectOptionController, createRequestSelectionEvent, createRequestDeselectionEvent } =
  selectOptionModule
const { MenuItem, menuItemStyles } = await import('../menu/menu-item.js')
const { MenuItemController } = await import('../menu/controllers/menuItemController.js')
const { Select } = await import('../select/select.js')
const allModule = await import('../all.js')
const commonModule = await import('../common.js')

SelectOption.finalize()
MenuItem.finalize()

/**
 * Returns the internal Lit ReactiveElement controllers Set for an element.
 * @param {object} el
 * @return {Set<object>}
 */
function getRegisteredControllers(el) {
  return el.__controllers ?? el._$EO ?? new Set()
}

/**
 * Prepares a LitElement instance for synchronous performUpdate() and
 * connectedCallback() in Node (without a browser DOM document), preserving
 * template evaluation, controller lifecycles, and ReactiveElement attribute
 * reflection.
 * @param {object} el
 * @return {object}
 */
function prepareNodeElement(el) {
  el.renderRoot = { querySelector: () => null }
  el.scheduleUpdate = () => {}
  el.update = function (changed) {
    const templateResult = this.render()
    assert.ok(templateResult, 'expected render() to return a Lit TemplateResult')
    ReactiveElement.prototype.update.call(this, changed)
  }
  return el
}

describe('md-select-option inheritance and controller behavior', () => {
  it('extends MenuItem and MenuItemController and registers md-select-option', () => {
    assert.equal(globalThis.customElements.get('md-select-option'), SelectOption)
    assert.ok(SelectOption.prototype instanceof MenuItem)
    assert.ok(SelectOptionController.prototype instanceof MenuItemController)

    const option = new SelectOption()
    assert.ok(option instanceof MenuItem)
    assert.ok(option.selectOptionController instanceof MenuItemController)
    assert.ok(option.selectOptionController instanceof SelectOptionController)
    assert.deepEqual(SelectOption.styles, [menuItemStyles])
    assert.equal(SelectOption.shadowRootOptions.delegatesFocus, true)
  })

  it('preserves all public exports on select/select-option.js, all.js, and common.js', () => {
    for (const mod of [selectOptionModule, allModule, commonModule]) {
      assert.equal(mod.SelectOption, SelectOption)
      assert.equal(mod.SelectOptionController, SelectOptionController)
      assert.equal(mod.createRequestSelectionEvent, createRequestSelectionEvent)
      assert.equal(mod.createRequestDeselectionEvent, createRequestDeselectionEvent)
    }

    const selEvent = createRequestSelectionEvent()
    assert.equal(selEvent.type, 'request-selection')
    assert.equal(selEvent.bubbles, true)
    assert.equal(selEvent.composed, true)

    const deselEvent = createRequestDeselectionEvent()
    assert.equal(deselEvent.type, 'request-deselection')
    assert.equal(deselEvent.bubbles, true)
    assert.equal(deselEvent.composed, true)
  })

  it('registers only a single MenuItemController instance and aliases menuItemController', () => {
    const option = new SelectOption()
    assert.equal(option.menuItemController, option.selectOptionController)
    assert.equal(option.type, 'option')
    assert.equal(option.isMenuItem, true)
    assert.equal(option.value, '')
    assert.equal(SelectOption.getPropertyOptions('value').type, String)
    assert.equal(option.disabled, false)
    assert.equal(option.selected, false)
    assert.equal(option.selectOptionController.role, 'option')
    assert.equal(option.selectOptionController.tagName, 'li')

    const controllers = [...getRegisteredControllers(option)]
    const menuControllers = controllers.filter((c) => c instanceof MenuItemController)
    assert.equal(menuControllers.length, 1)
    assert.equal(menuControllers[0], option.selectOptionController)

    // Behavioral lifecycle check: hostConnected() toggles md-menu-item once
    const connectedOption = prepareNodeElement(new SelectOption())
    const toggleCalls = []
    const origToggleAttribute = connectedOption.toggleAttribute.bind(connectedOption)
    connectedOption.toggleAttribute = (name, force) => {
      toggleCalls.push([name, force])
      return origToggleAttribute(name, force)
    }
    connectedOption.connectedCallback()
    assert.deepEqual(
      toggleCalls.filter(([name]) => name === 'md-menu-item'),
      [['md-menu-item', true]],
    )

    // Verifies menuItemController.onClick() delegation dispatches close-menu
    const closeEvents = []
    option.addEventListener('close-menu', (e) => closeEvents.push(e))
    option.menuItemController.onClick()
    assert.equal(closeEvents.length, 1)
    assert.equal(closeEvents[0].detail.initiator, option)
  })

  it('delegates ARIA presentation role on hostConnected via requestUpdateOnAriaChange', () => {
    const option = prepareNodeElement(new SelectOption())
    option.connectedCallback()

    assert.equal(option.getAttribute('role'), 'presentation')
    assert.equal(option.hasAttribute('md-menu-item'), true)

    // Verify select/select-option.js has no unused imports per AGENTS.md
    const src = fs.readFileSync(path.resolve(import.meta.dirname, '../select/select-option.js'), 'utf8')
    assert.doesNotMatch(src, /from\s+['"]lit['"]/)
    assert.doesNotMatch(src, /from\s+['"]lit\/directives\/class-map\.js['"]/)
    assert.doesNotMatch(src, /from\s+['"]\.\.\/utils\/query\.js['"]/)
  })

  it('overrides selected with reflect: false so Select.reset() restores initial markup attribute', () => {
    assert.equal(MenuItem.getPropertyOptions('selected').reflect, true)
    assert.equal(SelectOption.getPropertyOptions('selected').reflect, false)
    assert.equal(SelectOption.getPropertyOptions('isMenuItem').attribute, 'md-menu-item')
    assert.equal(SelectOption.getPropertyOptions('isMenuItem').reflect, true)
    assert.equal(SelectOption.getPropertyOptions('displayText').attribute, 'display-text')

    // Contrast: base MenuItem reflects selected to attribute
    const baseMenuItem = prepareNodeElement(new MenuItem())
    baseMenuItem.selected = true
    baseMenuItem.performUpdate()
    assert.equal(baseMenuItem.hasAttribute('selected'), true)

    const defaultOption = prepareNodeElement(new SelectOption())
    defaultOption.value = 'apple'
    defaultOption.setAttribute('selected', '')
    defaultOption.attributeChangedCallback('selected', null, '')
    defaultOption.performUpdate()

    const otherOption = prepareNodeElement(new SelectOption())
    otherOption.value = 'banana'
    otherOption.performUpdate()

    assert.equal(defaultOption.selected, true)
    assert.equal(defaultOption.hasAttribute('selected'), true)
    assert.equal(otherOption.selected, false)
    assert.equal(otherOption.hasAttribute('selected'), false)

    // Runtime selection switches to otherOption without mutating initial [selected] attributes
    defaultOption.selected = false
    otherOption.selected = true
    defaultOption.performUpdate()
    otherOption.performUpdate()

    assert.equal(defaultOption.selected, false)
    assert.equal(defaultOption.hasAttribute('selected'), true, 'initial selected attribute must be preserved')
    assert.equal(otherOption.selected, true)
    assert.equal(otherOption.hasAttribute('selected'), false, 'runtime selected must not reflect attribute')

    // Select.prototype.reset() relies on option.hasAttribute('selected')
    const selectStub = {
      options: [defaultOption, otherOption],
      nativeError: true,
      nativeErrorText: 'Required',
      updateValueAndDisplayTextCalls: 0,
      updateValueAndDisplayText() {
        this.updateValueAndDisplayTextCalls++
      },
    }
    Select.prototype.reset.call(selectStub)

    assert.equal(defaultOption.selected, true)
    assert.equal(otherOption.selected, false)
    assert.equal(selectStub.updateValueAndDisplayTextCalls, 1)
    assert.equal(selectStub.nativeError, false)
    assert.equal(selectStub.nativeErrorText, '')
  })

  it('resolves displayText from explicit value or falls back to typeaheadText and slot content', () => {
    const headlineNodes = [{ textContent: '  Apple  ' }]
    const defaultNodes = [{ textContent: 'Fallback Default' }]
    const supportingNodes = [{ textContent: 'Supporting' }]

    const host = {
      selected: false,
      type: 'option',
      addController() {},
    }
    const controller = new SelectOptionController(host, {
      getHeadlineElements: () => headlineNodes,
      getSupportingTextElements: () => supportingNodes,
      getDefaultElements: () => defaultNodes,
      getInteractiveElement: () => null,
    })

    // Falls back to typeaheadText from headline slot
    assert.equal(controller.typeaheadText, 'Apple')
    assert.equal(controller.displayText, 'Apple')

    // Falls back to default slot when headline is empty
    headlineNodes.length = 0
    assert.equal(controller.displayText, 'Fallback Default')

    // Falls back to supporting-text slot when headline and default are empty
    defaultNodes.length = 0
    assert.equal(controller.displayText, 'Supporting')

    // Explicit typeaheadText feeds displayText when internalDisplayText is null
    controller.setTypeaheadText('Custom Typeahead')
    assert.equal(controller.displayText, 'Custom Typeahead')

    // Explicit displayText (including empty string) overrides typeaheadText
    controller.setDisplayText('Displayed Apple')
    assert.equal(controller.displayText, 'Displayed Apple')
    controller.setDisplayText('')
    assert.equal(controller.displayText, '')

    // Resetting displayText to null restores fallback to typeaheadText
    controller.setDisplayText(null)
    assert.equal(controller.displayText, 'Custom Typeahead')

    // SelectOption property accessors delegate to controller
    const option = new SelectOption()
    option.typeaheadText = 'Typeahead Label'
    assert.equal(option.typeaheadText, 'Typeahead Label')
    assert.equal(option.displayText, 'Typeahead Label')
    option.displayText = 'Explicit Display'
    assert.equal(option.displayText, 'Explicit Display')
  })

  it('keeps host ariaSelected unset, inherits hostUpdate(), and dispatches selection events only after first update', () => {
    const option = prepareNodeElement(new SelectOption())
    const fired = []
    option.addEventListener('request-selection', () => fired.push('select'))
    option.addEventListener('request-deselection', () => fired.push('deselect'))

    // Boot-up with selected = true does NOT reflect ariaSelected onto host or dispatch request-selection
    option.selected = true
    option.performUpdate()
    assert.equal(option.ariaSelected, undefined)
    assert.deepEqual(fired, [])

    // Programmatic deselection after first update dispatches request-deselection
    option.selected = false
    option.performUpdate()
    assert.equal(option.ariaSelected, undefined)
    assert.deepEqual(fired, ['deselect'])

    // Programmatic selection after first update dispatches request-selection
    option.selected = true
    option.performUpdate()
    assert.equal(option.ariaSelected, undefined)
    assert.deepEqual(fired, ['deselect', 'select'])

    // Inherited hostUpdate() from MenuItemController sets type = 'link' when href is provided
    option.href = 'https://example.com'
    option.performUpdate()
    assert.equal(option.type, 'link')
  })
})
