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

  it('allocates at most 2 MutationObservers per root across N controls and caches connected label reads', () => {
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
      const rootNode = { nodeType: 9 }
      const controls = []
      const readCounts = []

      for (let i = 0; i < 20; i++) {
        const cb = new Checkbox()
        cb.performUpdate = () => {}
        cb.nodeType = 1
        cb.isConnected = true
        cb.id = `cb-${i}`
        cb.getAttribute = (attr) => (attr === 'id' ? cb.id : null)
        cb.getRootNode = () => rootNode

        const labelEl = {
          nodeType: 1,
          localName: 'label',
          hidden: false,
          getAttribute: (attr) => (attr === 'for' ? cb.id : null),
          childNodes: [{ nodeType: 3, data: `Option ${i}` }],
        }

        let reads = 0
        Object.defineProperty(cb[internals], 'labels', {
          configurable: true,
          get() {
            reads++
            return [labelEl]
          },
        })

        cb.connectedCallback()
        assert.equal(cb.getAssociatedLabelText(), `Option ${i}`)
        // Repeated connected reads and reactive updated() calls hit the cache with 0 extra reads
        assert.equal(cb.getAssociatedLabelText(), `Option ${i}`)
        assert.equal(cb.getAssociatedLabelText(), `Option ${i}`)
        cb.updated(new Map([['checked', false]]))
        readCounts.push(reads)
        controls.push(cb)
      }

      assert.equal(observers.length, 2, 'expected at most 2 MutationObservers shared across all 20 controls')
      assert.deepEqual(
        readCounts,
        Array(20).fill(1),
        'each mounted control should read ElementInternals.labels exactly once',
      )

      for (const cb of controls) {
        cb.disconnectedCallback()
      }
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

  it('dispatches structural and content mutations only to affected controls and skips non-label subtree scans', async () => {
    const prevMO = globalThis.MutationObserver
    const observers = []
    class MockMutationObserver {
      constructor(cb) {
        this.cb = cb
        this.targets = []
        this.disconnectCount = 0
        this.disconnected = false
        observers.push(this)
      }
      observe(target, options) {
        this.disconnected = false
        this.targets.push({ target, options })
      }
      disconnect() {
        this.disconnectCount++
        this.disconnected = true
        this.targets = []
      }
    }
    globalThis.MutationObserver = MockMutationObserver

    try {
      const rootNode = { nodeType: 11 }
      const makeControl = (id, labelListRef) => {
        const el = new Checkbox()
        el.performUpdate = () => {}
        el.nodeType = 1
        el.isConnected = true
        el.id = id
        el.getAttribute = (attr) => (attr === 'id' ? el.id : null)
        el.getRootNode = () => rootNode
        el._reads = 0
        el._updates = 0
        const origReq = el.requestUpdate.bind(el)
        el.requestUpdate = (...args) => {
          el._updates++
          return origReq(...args)
        }
        Object.defineProperty(el[internals], 'labels', {
          configurable: true,
          get() {
            el._reads++
            return labelListRef.current
          },
        })
        return el
      }

      const text1 = { nodeType: 3, data: 'Alpha' }
      const badge1 = {
        nodeType: 1,
        localName: 'span',
        hidden: false,
        _ariaHidden: null,
        getAttribute(attr) {
          return attr === 'aria-hidden' ? this._ariaHidden : null
        },
        childNodes: [{ nodeType: 3, data: ' (new)' }],
      }
      const label1 = {
        nodeType: 1,
        localName: 'label',
        _for: 'c1',
        getAttribute(attr) {
          return attr === 'for' ? this._for : null
        },
        childNodes: [text1, badge1],
      }
      text1.parentNode = label1
      badge1.parentNode = label1

      const text2 = { nodeType: 3, data: 'Beta' }
      const label2 = {
        nodeType: 1,
        localName: 'label',
        _for: 'c2',
        getAttribute(attr) {
          return attr === 'for' ? this._for : null
        },
        childNodes: [text2],
      }
      text2.parentNode = label2

      const labels1 = { current: [label1] }
      const labels2 = { current: [label2] }
      const c1 = makeControl('c1', labels1)
      const c2 = makeControl('c2', labels2)

      assert.equal(c1.getAssociatedLabelText(), 'Alpha (new)')
      assert.equal(c2.getAssociatedLabelText(), 'Beta')
      assert.equal(observers.length, 2)

      const structuralObs = observers[0]
      const contentObs = observers[1]
      c1._reads = c2._reads = c1._updates = c2._updates = 0

      // 1. Unrelated <label> append, `for` change, and removal trigger 0 reads and 0 updates
      const unrelatedLabel = {
        nodeType: 1,
        localName: 'label',
        firstElementChild: null,
        getAttribute: (attr) => (attr === 'for' ? 'nonexistent' : null),
      }
      structuralObs.cb([{ type: 'childList', target: rootNode, addedNodes: [unrelatedLabel], removedNodes: [] }])
      structuralObs.cb([{ type: 'attributes', attributeName: 'for', target: unrelatedLabel, oldValue: 'nonexistent' }])
      structuralObs.cb([{ type: 'childList', target: rootNode, addedNodes: [], removedNodes: [unrelatedLabel] }])
      assert.equal(c1._reads, 0)
      assert.equal(c2._reads, 0)
      assert.equal(c1._updates, 0)
      assert.equal(c2._updates, 0)

      // 2. Content mutation on label1 (aria-hidden toggle) updates ONLY c1, not c2
      badge1._ariaHidden = 'true'
      contentObs.cb([{ type: 'attributes', attributeName: 'aria-hidden', target: badge1 }])
      assert.equal(c1.getAssociatedLabelText(), 'Alpha')
      assert.equal(c1._reads, 1)
      assert.equal(c1._updates, 1)
      assert.equal(c2._reads, 0)
      assert.equal(c2._updates, 0)

      // 3. Dynamic <label for> rebinding from c1 to c2 updates both old and new targets
      label1._for = 'c2'
      labels1.current = []
      labels2.current = [label2, label1]
      c1._reads = c2._reads = c1._updates = c2._updates = 0
      structuralObs.cb([{ type: 'attributes', attributeName: 'for', target: label1, oldValue: 'c1' }])
      assert.equal(c1.getAssociatedLabelText(), '')
      assert.equal(c2.getAssociatedLabelText(), 'Beta Alpha')
      assert.equal(c1._updates, 1)
      assert.equal(c2._updates, 1)

      // 4. Control `id` change re-indexes only that control and syncs only that control
      c1.id = 'c1-renamed'
      const renamedLabel = {
        nodeType: 1,
        localName: 'label',
        getAttribute: (attr) => (attr === 'for' ? 'c1-renamed' : null),
        childNodes: [{ nodeType: 3, data: 'Renamed' }],
      }
      labels1.current = [renamedLabel]
      c1._reads = c2._reads = c1._updates = c2._updates = 0
      structuralObs.cb([{ type: 'attributes', attributeName: 'id', target: c1, oldValue: 'c1' }])
      assert.equal(c1.getAssociatedLabelText(), 'Renamed')
      assert.equal(c1._reads, 1)
      assert.equal(c1._updates, 1)
      assert.equal(c2._reads, 0)
      assert.equal(c2._updates, 0)

      // 5. Partial disconnect schedules batched microtask compaction once
      const disconnectsBefore = contentObs.disconnectCount
      c1.disconnectedCallback()
      await Promise.resolve()
      assert.equal(contentObs.disconnectCount, disconnectsBefore + 1, 'expected compacted labelContentObserver')
      assert.equal(
        contentObs.targets.some((t) => t.target === renamedLabel),
        false,
        'unreferenced label should be dropped after compaction',
      )
      assert.equal(
        contentObs.targets.some((t) => t.target === label2),
        true,
        'remaining active label should stay observed after compaction',
      )

      c2.disconnectedCallback()
      assert.equal(structuralObs.disconnected, true)
      assert.equal(contentObs.disconnected, true)

      // 6. When no registered controls have an id, non-label <div> appends skip querySelector/getElementsByTagName
      const rootNoId = { nodeType: 11 }
      const wrapLabel = {
        nodeType: 1,
        localName: 'label',
        getAttribute: () => null,
        childNodes: [{ nodeType: 3, data: 'Wrapped' }],
      }
      const noIdControl = makeControl('', { current: [wrapLabel] })
      noIdControl.getRootNode = () => rootNoId
      assert.equal(noIdControl.getAssociatedLabelText(), 'Wrapped')

      const noIdStructuralObs = observers.find((o) => !o.disconnected && o.targets.some((t) => t.target === rootNoId))
      let scanCalls = 0
      const unrelatedDiv = {
        nodeType: 1,
        localName: 'div',
        firstElementChild: { nodeType: 1, localName: 'span', firstElementChild: null },
        querySelector() {
          scanCalls++
          return null
        },
        querySelectorAll() {
          scanCalls++
          return []
        },
        getElementsByTagName() {
          scanCalls++
          return []
        },
      }
      noIdControl._reads = 0
      noIdStructuralObs.cb([{ type: 'childList', target: rootNoId, addedNodes: [unrelatedDiv], removedNodes: [] }])
      assert.equal(scanCalls, 0, 'non-label subtree scan must be skipped when controlsById is empty')
      assert.equal(noIdControl._reads, 0)

      noIdControl.disconnectedCallback()
    } finally {
      if (prevMO === undefined) {
        delete globalThis.MutationObserver
      } else {
        globalThis.MutationObserver = prevMO
      }
    }
  })

  it('drains pending labelContentObserver records before compaction, promotes wrapped controls, and handles non-tracked id collisions', async () => {
    const prevMO = globalThis.MutationObserver
    const observers = []
    class MockMutationObserver {
      constructor(cb) {
        this.cb = cb
        this.targets = []
        this.pendingRecords = []
        this.disconnected = false
        observers.push(this)
      }
      observe(target, options) {
        this.disconnected = false
        this.targets.push({ target, options })
      }
      takeRecords() {
        const records = this.pendingRecords
        this.pendingRecords = []
        return records
      }
      disconnect() {
        this.pendingRecords = []
        this.disconnected = true
        this.targets = []
      }
    }
    globalThis.MutationObserver = MockMutationObserver

    try {
      const rootNode = { nodeType: 11 }
      const makeControl = (id, labelListRef) => {
        const el = new Checkbox()
        el.performUpdate = () => {}
        el.nodeType = 1
        el.isConnected = true
        el.id = id
        el.getAttribute = (attr) => (attr === 'id' ? el.id : null)
        el.getRootNode = () => rootNode
        el._reads = 0
        el._updates = 0
        const origReq = el.requestUpdate.bind(el)
        el.requestUpdate = (...args) => {
          el._updates++
          return origReq(...args)
        }
        Object.defineProperty(el[internals], 'labels', {
          configurable: true,
          get() {
            el._reads++
            return labelListRef.current
          },
        })
        return el
      }

      // 1. Same-tick disconnect + surviving label mutation must not be lost during compaction
      const textA = { nodeType: 3, data: 'Row A' }
      const labelA = {
        nodeType: 1,
        localName: 'label',
        getAttribute: (attr) => (attr === 'for' ? 'a' : null),
        childNodes: [textA],
      }
      textA.parentNode = labelA

      const textB = { nodeType: 3, data: 'Row B' }
      const labelB = {
        nodeType: 1,
        localName: 'label',
        getAttribute: (attr) => (attr === 'for' ? 'b' : null),
        childNodes: [textB],
      }
      textB.parentNode = labelB

      const labelsA = { current: [labelA] }
      const labelsB = { current: [labelB] }
      const cA = makeControl('a', labelsA)
      const cB = makeControl('b', labelsB)
      assert.equal(cA.getAssociatedLabelText(), 'Row A')
      assert.equal(cB.getAssociatedLabelText(), 'Row B')

      const structuralObs = observers[0]
      const contentObs = observers[1]
      cB._reads = 0
      cB._updates = 0

      // Disconnect cA (queues compaction microtask) and mutate labelB in the same synchronous turn
      cA.disconnectedCallback()
      textB.data = 'Row B updated'
      contentObs.pendingRecords.push({ type: 'characterData', target: textB })
      await Promise.resolve()

      assert.equal(cB.getAssociatedLabelText(), 'Row B updated')
      assert.equal(cB._reads, 1, 'pending record drained before disconnect must sync surviving control')
      assert.equal(cB._updates, 1)

      // 2. Non-tracked element `id` mutation unshadowing/shadowing a tracked control's id
      const nonTrackedDiv = {
        nodeType: 1,
        localName: 'div',
        id: 'other',
        getAttribute(attr) {
          return attr === 'id' ? this.id : null
        },
      }
      // Shadowing cB by assigning id="b" to a non-tracked element
      nonTrackedDiv.id = 'b'
      labelsB.current = []
      cB._reads = 0
      cB._updates = 0
      structuralObs.cb([{ type: 'attributes', attributeName: 'id', target: nonTrackedDiv, oldValue: 'other' }])
      assert.equal(cB.getAssociatedLabelText(), '')
      assert.equal(cB._reads, 1)
      assert.equal(cB._updates, 1)

      // Unshadowing cB by changing non-tracked element's id away from "b"
      nonTrackedDiv.id = 'unrelated'
      labelsB.current = [labelB]
      cB._reads = 0
      cB._updates = 0
      structuralObs.cb([{ type: 'attributes', attributeName: 'id', target: nonTrackedDiv, oldValue: 'b' }])
      assert.equal(cB.getAssociatedLabelText(), 'Row B updated')
      assert.equal(cB._reads, 1)
      assert.equal(cB._updates, 1)

      // Unrelated id mutation triggers 0 reads
      nonTrackedDiv.id = 'still-unrelated'
      cB._reads = 0
      cB._updates = 0
      structuralObs.cb([{ type: 'attributes', attributeName: 'id', target: nonTrackedDiv, oldValue: 'unrelated' }])
      assert.equal(cB._reads, 0)
      assert.equal(cB._updates, 0)

      // 3. Removing a preceding labelable element inside a wrapping <label> promotes a remaining control
      const precedingInput = { nodeType: 1, localName: 'input', firstElementChild: null }
      const labelsWrapped = { current: [] }
      const wrappedControl = makeControl('', labelsWrapped)
      const wrapLabel = {
        nodeType: 1,
        localName: 'label',
        parentNode: rootNode,
        getAttribute: () => null,
        childNodes: [{ nodeType: 3, data: 'Agree' }, wrappedControl],
        firstElementChild: wrappedControl,
      }
      wrappedControl.parentNode = wrapLabel
      wrappedControl.nextElementSibling = null

      assert.equal(wrappedControl.getAssociatedLabelText(), '')
      wrappedControl._reads = 0
      wrappedControl._updates = 0
      labelsWrapped.current = [wrapLabel]
      structuralObs.cb([{ type: 'childList', target: wrapLabel, addedNodes: [], removedNodes: [precedingInput] }])

      assert.equal(wrappedControl.getAssociatedLabelText(), 'Agree')
      assert.equal(wrappedControl._reads, 1)
      assert.equal(wrappedControl._updates, 1)

      wrappedControl.disconnectedCallback()
      cB.disconnectedCallback()
      assert.equal(structuralObs.disconnected, true)
      assert.equal(contentObs.disconnected, true)
    } finally {
      if (prevMO === undefined) {
        delete globalThis.MutationObserver
      } else {
        globalThis.MutationObserver = prevMO
      }
    }
  })

  it('deduplicates getAssociatedLabelText() calls during a single render pass in md-select and md-slider', () => {
    const sel = new Select()
    attachMockInternals(sel, [{ textContent: 'Category' }])
    let selectLabelCalls = 0
    const origSelectGet = sel.getAssociatedLabelText.bind(sel)
    sel.getAssociatedLabelText = () => {
      selectLabelCalls++
      return origSelectGet()
    }
    const selHtml = flattenTemplate(sel.render())
    assert.equal(selectLabelCalls, 1, 'Select.render() should call getAssociatedLabelText() at most once')
    assert.match(selHtml, /aria-label=Category/)

    const rangeSlider = new Slider()
    rangeSlider.range = true
    rangeSlider.valueStart = 20
    rangeSlider.valueEnd = 80
    attachMockInternals(rangeSlider, [{ textContent: 'Range' }])
    let sliderLabelCalls = 0
    const origSliderGet = rangeSlider.getAssociatedLabelText.bind(rangeSlider)
    rangeSlider.getAssociatedLabelText = () => {
      sliderLabelCalls++
      return origSliderGet()
    }
    const sliderHtml = flattenTemplate(rangeSlider.render())
    assert.equal(sliderLabelCalls, 1, 'Slider.render() should call getAssociatedLabelText() at most once for range')
    assert.match(sliderHtml, /aria-label=Range start/)
    assert.match(sliderHtml, /aria-label=Range end/)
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
