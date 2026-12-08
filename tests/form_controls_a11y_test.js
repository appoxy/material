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

const { getValidityAnchor } = await import('../labs/behaviors/constraint-validation.js')
const { internals } = await import('../labs/behaviors/element-internals.js')
const { Select } = await import('../select/select.js')
const { SelectOption } = await import('../select/select-option.js')
const { Checkbox } = await import('../checkbox/checkbox.js')
const { Switch } = await import('../switch/switch.js')
const { Radio, SingleSelectionController } = await import('../radio/radio.js')
const { Slider } = await import('../slider/slider.js')
const { TextField } = await import('../text/text-field.js')

/**
 * Attaches a mock ElementInternals object on a form-associated instance for Node unit tests.
 */
function attachMockInternals(el, labels = []) {
  const realInternals = el[internals]
  Object.defineProperty(realInternals, 'labels', {
    value: labels,
    configurable: true,
    writable: true,
  })
  return realInternals
}

/**
 * Joins static strings and dynamic values from a Lit TemplateResult for inspection in Node.
 */
function flattenTemplate(result) {
  if (!result || typeof result !== 'object') {
    return String(result ?? '')
  }
  const strings = result.strings ?? []
  const values = result.values ?? []
  let out = ''
  for (let i = 0; i < strings.length; i++) {
    out += strings[i]
    if (i < values.length) {
      const val = values[i]
      if (Array.isArray(val)) {
        out += val.map(flattenTemplate).join('')
      } else if (val && typeof val === 'object' && 'strings' in val) {
        out += flattenTemplate(val)
      } else if (typeof val === 'symbol') {
        out += ''
      } else {
        out += String(val ?? '')
      }
    }
  }
  return out
}

describe('form-associated label resolution and MutationObserver syncing', () => {
  it('extracts normalized text from associated labels while excluding the control and hidden nodes', () => {
    const cb = new Checkbox()
    const hiddenSpan = {
      nodeType: 1,
      hidden: true,
      childNodes: [{ nodeType: 3, data: 'secret' }],
    }
    const ariaHiddenSpan = {
      nodeType: 1,
      hidden: false,
      getAttribute: (attr) => (attr === 'aria-hidden' ? 'true' : null),
      childNodes: [{ nodeType: 3, data: '*' }],
    }
    const labelNode = {
      nodeType: 1,
      hidden: false,
      getAttribute: () => null,
      childNodes: [
        cb,
        { nodeType: 3, data: '  Email ' },
        {
          nodeType: 1,
          hidden: false,
          getAttribute: () => null,
          childNodes: [{ nodeType: 3, data: 'updates  ' }],
        },
        hiddenSpan,
        ariaHiddenSpan,
      ],
    }
    attachMockInternals(cb, [labelNode])

    assert.equal(cb.getAssociatedLabelText(), 'Email updates')
  })

  it('observes associated <label> mutations while connected and disconnects cleanly', () => {
    const prevMO = globalThis.MutationObserver
    const observers = []
    class MockMutationObserver {
      constructor(cb) {
        this.cb = cb
        this.targets = []
        this.disconnected = false
        observers.push(this)
      }
      observe(target, options) {
        this.targets.push({ target, options })
      }
      disconnect() {
        this.disconnected = true
        this.targets = []
      }
    }
    globalThis.MutationObserver = MockMutationObserver

    try {
      const textNode = { nodeType: 3, data: 'Initial label' }
      const labelEl = {
        nodeType: 1,
        localName: 'label',
        hidden: false,
        getAttribute: () => null,
        childNodes: [textNode],
      }
      const rootNode = { nodeType: 11 }
      const sw = new Switch()
      sw.performUpdate = () => {}
      sw.nodeType = 1
      sw.isConnected = true
      sw.getRootNode = () => rootNode
      attachMockInternals(sw, [labelEl])

      let updateRequests = 0
      const origRequestUpdate = sw.requestUpdate.bind(sw)
      sw.requestUpdate = (...args) => {
        updateRequests++
        return origRequestUpdate(...args)
      }

      sw.connectedCallback()
      assert.equal(observers.length, 0, 'observers should attach lazily only when getAssociatedLabelText() is used')
      assert.equal(sw.getAssociatedLabelText(), 'Initial label')
      assert.ok(observers.length >= 2, 'expected root and label MutationObservers')

      const radio = new Radio()
      radio.performUpdate = () => {}
      radio.nodeType = 1
      radio.isConnected = true
      radio.getRootNode = () => rootNode
      attachMockInternals(radio, [labelEl])
      const observersBeforeRadio = observers.length
      radio.connectedCallback()
      assert.equal(observers.length, observersBeforeRadio, 'md-radio should not attach label MutationObservers')
      radio.disconnectedCallback()

      const instanceObserver = observers.find((o) => o.targets.some((t) => t.target === labelEl))
      assert.ok(instanceObserver, 'expected instance observer watching associated label')

      textNode.data = 'Updated label'
      const before = updateRequests
      instanceObserver.cb([{ type: 'characterData', target: textNode }])
      assert.equal(sw.getAssociatedLabelText(), 'Updated label')
      assert.equal(updateRequests, before + 1)

      sw.disconnectedCallback()
      for (const obs of observers) {
        assert.equal(obs.disconnected, true)
      }

      // Reconnecting an already-rendered control re-attaches observers and syncs stale labels
      textNode.data = 'Reconnected label'
      const beforeReconnect = updateRequests
      sw.connectedCallback()
      assert.equal(sw.getAssociatedLabelText(), 'Reconnected label')
      assert.equal(updateRequests, beforeReconnect + 1)

      const reconnectedObserver = observers.find((o) => !o.disconnected && o.targets.some((t) => t.target === labelEl))
      assert.ok(reconnectedObserver, 'expected instance observer re-attached after reconnect')

      sw.disconnectedCallback()
      for (const obs of observers) {
        assert.equal(obs.disconnected, true)
      }
    } finally {
      if (prevMO === undefined) {
        delete globalThis.MutationObserver
      } else {
        globalThis.MutationObserver = prevMO
      }
    }
  })
})

describe('md-select and md-select-option accessibility', () => {
  it('maps error-text and supporting-text attributes on Select.properties', () => {
    assert.equal(Select.properties.errorText?.attribute, 'error-text')
    assert.equal(Select.properties.supportingText?.attribute, 'supporting-text')
  })

  it('forwards label, associated label, aria-invalid, and aria-required to <md-field role="combobox">', () => {
    const sel = new Select()
    attachMockInternals(sel, [{ textContent: 'Fallback Label' }])
    sel.label = 'Fruit'
    sel.required = true
    sel.error = true
    sel.errorText = 'Required'
    sel.supportingText = 'Pick one'

    const rendered = flattenTemplate(sel.renderField())
    assert.match(rendered, /role="combobox"/)
    assert.match(rendered, /aria-label=Fruit/)
    assert.match(rendered, /aria-invalid=true/)
    assert.match(rendered, /aria-required=true/)
    assert.match(rendered, /error-text=Required/)
    assert.match(rendered, /supporting-text=Pick one/)

    sel.label = ''
    const renderedFromAssociated = flattenTemplate(sel.renderField())
    assert.match(renderedFromAssociated, /aria-label=Fallback Label/)
  })

  it('renders aria-selected on <li role="option"> without reflecting aria-selected onto host', () => {
    const unselected = new SelectOption()
    assert.equal(unselected.ariaSelected, undefined)
    const unselectedHtml = flattenTemplate(unselected.render())
    assert.match(unselectedHtml, /aria-selected=false/)

    const selected = new SelectOption()
    selected.selected = true
    assert.equal(selected.ariaSelected, undefined)
    const selectedHtml = flattenTemplate(selected.render())
    assert.match(selectedHtml, /aria-selected=true/)
  })

  it('focuses #field without opening and skips focus when disabled', () => {
    const sel = new Select()
    let focusCalls = 0
    const mockField = {
      focus() {
        focusCalls++
      },
    }
    sel.renderRoot = {
      querySelector: (q) => (q === '.field' ? mockField : null),
    }

    sel.focus()
    assert.equal(focusCalls, 1)
    assert.equal(sel.open, false)

    // Guard focus() when disabled
    sel.hasAttribute = (attr) => attr === 'disabled'
    sel.focus()
    assert.equal(focusCalls, 1, 'disabled md-select must ignore programmatic focus()')
  })
})

describe('md-checkbox and md-switch inner input getters and ARIA forwarding', () => {
  it('exposes get input(), validity anchor, and associated label forwarding on md-checkbox', () => {
    const cb = new Checkbox()
    attachMockInternals(cb, [{ textContent: 'Email updates' }])
    const mockInput = { id: 'input' }
    cb.renderRoot = {
      querySelector: (sel) => (sel === '#input' ? mockInput : null),
    }

    assert.equal(cb.input, mockInput)
    assert.equal(cb[getValidityAnchor](), mockInput)
    const html = flattenTemplate(cb.render())
    assert.match(html, /aria-label=Email updates/)
  })

  it('exposes get input(), validity anchor, associated label, and aria-invalid on md-switch', () => {
    const sw = new Switch()
    attachMockInternals(sw, [{ textContent: 'Notifications' }])
    sw.ariaInvalid = 'true'
    const mockSwitchInput = { id: 'switch' }
    sw.renderRoot = {
      querySelector: (sel) => (sel === '#switch' ? mockSwitchInput : null),
    }

    assert.equal(sw.input, mockSwitchInput)
    assert.equal(sw[getValidityAnchor](), mockSwitchInput)
    const html = flattenTemplate(sw.render())
    assert.match(html, /aria-label=Notifications/)
    assert.match(html, /aria-invalid=true/)
  })
})

describe('md-radio nested input removal, validity anchor, and disabled tabIndex', () => {
  it('renders zero inner <input> elements and exposes get container() for validity anchor', () => {
    const radio = new Radio()
    attachMockInternals(radio)
    const mockContainer = { className: 'container' }
    radio.renderRoot = {
      querySelector: (sel) => (sel === '.container' ? mockContainer : null),
    }

    assert.equal(radio.container, mockContainer)
    assert.equal(radio[getValidityAnchor](), mockContainer)
    const html = flattenTemplate(radio.render())
    assert.doesNotMatch(html, /<input\b/i)
  })

  it('sets tabIndex = -1 on disabled radios in SingleSelectionController', () => {
    const r1 = { checked: false, disabled: true, tabIndex: 0, hasAttribute: (a) => a === 'disabled' }
    const r2 = { checked: false, disabled: false, tabIndex: -1, hasAttribute: () => false }
    const r3 = { checked: true, disabled: true, tabIndex: 0, hasAttribute: (a) => a === 'disabled' }

    const root = {
      querySelectorAll: () => [r1, r2, r3],
    }
    r2.isConnected = true
    r2.getAttribute = (a) => (a === 'name' ? 'pets' : null)
    r2.getRootNode = () => root
    r2.addEventListener = () => {}
    r2.removeEventListener = () => {}

    const controller = new SingleSelectionController(r2)
    controller.hostConnected()

    assert.equal(r1.tabIndex, -1, 'disabled unchecked radio must have tabIndex -1')
    assert.equal(r3.tabIndex, -1, 'disabled checked radio must have tabIndex -1')
    assert.equal(r2.tabIndex, 0, 'enabled radio must remain focusable')

    const radio = new Radio()
    const radioInternals = attachMockInternals(radio)
    radio.required = true
    radio.updated(new Map([['disabled', false]]))
    assert.equal(radio[internals], radioInternals)
    assert.equal(radioInternals.ariaChecked, 'false')
    assert.equal(radioInternals.ariaDisabled, 'false')
    assert.equal(radioInternals.ariaRequired, '')
  })
})

describe('md-slider and md-text-field label and description forwarding', () => {
  it('forwards associated labels without numeric name fallbacks and sets tabIndex = 0 on slider thumbs', () => {
    const single = new Slider()
    attachMockInternals(single, [])
    single.value = 50
    assert.equal(single.renderAriaLabelEnd, '')

    attachMockInternals(single, [{ textContent: 'Volume' }])
    assert.equal(single.renderAriaLabelEnd, 'Volume')

    const range = new Slider()
    range.range = true
    range.valueStart = 25
    range.valueEnd = 75
    attachMockInternals(range, [{ textContent: 'Volume' }])
    assert.equal(range.renderAriaLabelStart, 'Volume start')
    assert.equal(range.renderAriaLabelEnd, 'Volume end')

    // Explicit ariaLabelStart / ariaLabelEnd short-circuit without calling getAssociatedLabelText()
    const explicitRange = new Slider()
    explicitRange.range = true
    explicitRange.ariaLabelStart = 'Min price'
    explicitRange.ariaLabelEnd = 'Max price'
    let labelReads = 0
    explicitRange.getAssociatedLabelText = () => {
      labelReads++
      return 'Should not read'
    }
    assert.equal(explicitRange.renderAriaLabelStart, 'Min price')
    assert.equal(explicitRange.renderAriaLabelEnd, 'Max price')
    assert.equal(labelReads, 0)

    const renderedRange = flattenTemplate(range.render())
    assert.doesNotMatch(renderedRange, /tabIndex=/i)
  })

  it('forwards associated labels and links prefix/suffix spans in aria-describedby on md-text-field', () => {
    const tf = new TextField()
    attachMockInternals(tf, [{ textContent: 'Price' }])
    tf.prefixText = '$'
    tf.suffixText = 'USD'

    const html = flattenTemplate(tf.renderInputOrTextarea())
    assert.match(html, /aria-label=Price/)
    assert.match(html, /aria-describedby=description prefix suffix/)
    assert.match(html, /<span id=prefix/)
    assert.match(html, /<span id=suffix/)
  })
})
