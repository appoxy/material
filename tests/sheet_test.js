/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

// Lit provides server-side HTMLElement stubs, while customElements.define is browser-only.
globalThis.customElements ??= {
  registry: new Map(),
  define(name, ctor) {
    this.registry.set(name, ctor)
  },
  get(name) {
    return this.registry.get(name)
  },
}

const { Sheet } = await import('../sheet/sheet.js')
const { FocusRing } = await import('../internal/focus/focus-ring.js')

/**
 * Parses top-level CSS rules from Lit CSSResult styles into selector -> declarations map.
 * @param {Array<{cssText: string}>} styles
 * @return {Map<string, Record<string, string>>}
 */
function parseTopLevelRules(styles) {
  const cssText = styles
    .map((s) => s.cssText)
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '')

  const rules = new Map()
  const withoutAtRules = cssText.replace(/@media[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
  const ruleRegex = /([^{}]+)\{([^{}]*)\}/g

  for (const match of withoutAtRules.matchAll(ruleRegex)) {
    const selector = match[1].trim().replace(/\s+/g, ' ')
    const body = match[2]
    const decls = rules.get(selector) ?? {}
    for (const part of body.split(';')) {
      const colonIdx = part.indexOf(':')
      if (colonIdx === -1) continue
      const prop = part.slice(0, colonIdx).trim()
      const value = part.slice(colonIdx + 1).trim()
      if (prop) {
        decls[prop] = value
      }
    }
    rules.set(selector, decls)
  }
  return rules
}

/**
 * Flatten a Lit TemplateResult (and nested TemplateResults) into an HTML+values preview string.
 */
function renderTemplateToString(result) {
  if (result === null || result === undefined || typeof result === 'symbol') return ''
  if (typeof result !== 'object') return String(result)
  if (Array.isArray(result)) return result.map(renderTemplateToString).join('')
  if (Array.isArray(result.strings)) {
    let out = ''
    for (let i = 0; i < result.strings.length; i++) {
      out += result.strings[i]
      if (i < result.values.length) {
        out += renderTemplateToString(result.values[i])
      }
    }
    return out
  }
  return ''
}

function makeMockElement(tagName, opts = {}) {
  const attrs = new Map(Object.entries(opts.attrs ?? {}))
  const listeners = new Map()
  const el = {
    tagName: tagName.toUpperCase(),
    inert: Boolean(opts.inert ?? attrs.has('inert')),
    hidden: Boolean(opts.hidden ?? false),
    disabled: Boolean(opts.disabled ?? false),
    tabIndex: opts.tabIndex ?? (['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA'].includes(tagName.toUpperCase()) ? 0 : -1),
    style: { ...(opts.style ?? {}) },
    children: [],
    parentNode: null,
    parentElement: null,
    shadowRoot: opts.shadowRoot ?? null,
    setAttribute(name, value) {
      attrs.set(name, String(value))
      if (name === 'inert') this.inert = true
    },
    getAttribute(name) {
      return attrs.has(name) ? attrs.get(name) : null
    },
    hasAttribute(name) {
      return attrs.has(name)
    },
    removeAttribute(name) {
      attrs.delete(name)
      if (name === 'inert') this.inert = false
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set())
      listeners.get(type).add(fn)
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn)
    },
    setPointerCapture() {},
    releasePointerCapture() {},
    focus() {
      if (globalThis.document) {
        globalThis.document.activeElement = this
      }
      if (this.parentShadowRoot) {
        this.parentShadowRoot.activeElement = this
      }
    },
    contains(target) {
      if (target === this) return true
      return this.children.some((c) => (typeof c.contains === 'function' ? c.contains(target) : c === target))
    },
  }
  if (opts.children) {
    for (const child of opts.children) {
      child.parentNode = el
      child.parentElement = el
      el.children.push(child)
    }
  }
  return el
}

function setupMockDomEnvironment() {
  const hadDoc = 'document' in globalThis
  const prevDoc = globalThis.document
  const hadWin = 'window' in globalThis
  const prevWin = globalThis.window

  const windowListeners = new Map()
  const body = makeMockElement('body')
  const doc = {
    documentElement: makeMockElement('html', { children: [body] }),
    body,
    activeElement: body,
  }
  const win = {
    addEventListener(type, fn) {
      if (!windowListeners.has(type)) windowListeners.set(type, new Set())
      windowListeners.get(type).add(fn)
    },
    removeEventListener(type, fn) {
      windowListeners.get(type)?.delete(fn)
    },
    dispatchKeydown(eventInit) {
      let defaultPrevented = false
      const ev = {
        key: '',
        shiftKey: false,
        altKey: false,
        ctrlKey: false,
        metaKey: false,
        get defaultPrevented() {
          return defaultPrevented
        },
        preventDefault() {
          defaultPrevented = true
        },
        stopPropagation() {},
        ...eventInit,
      }
      for (const fn of [...(windowListeners.get('keydown') ?? [])]) {
        fn(ev)
      }
      return ev
    },
  }

  globalThis.document = doc
  globalThis.window = win

  return {
    doc,
    body,
    win,
    windowListeners,
    restore() {
      if (hadDoc) {
        globalThis.document = prevDoc
      } else {
        delete globalThis.document
      }
      if (hadWin) {
        globalThis.window = prevWin
      } else {
        delete globalThis.window
      }
    },
  }
}

function createSheetInstance({
  position = 'bottom',
  modal = true,
  hasDragHandle,
  hasCloseButton,
  slottedChildren = [],
  slottedCloseEls = [],
  autofocusEl = null,
  autofocusEls = null,
  closeWrapperVisible = undefined,
} = {}) {
  const sheetEl = new Sheet()
  sheetEl.inert = false
  sheetEl.quick = true
  sheetEl.position = position
  sheetEl.modal = modal
  if (hasDragHandle !== undefined) sheetEl.hasDragHandle = hasDragHandle
  if (hasCloseButton !== undefined) sheetEl.hasCloseButton = hasCloseButton
  if (slottedCloseEls.length > 0) sheetEl.hasCloseSlot = true

  const attrs = new Map()
  sheetEl.setAttribute = (k, v) => {
    attrs.set(k, String(v))
    if (k === 'inert') sheetEl.inert = true
  }
  sheetEl.getAttribute = (k) => (attrs.has(k) ? attrs.get(k) : null)
  sheetEl.hasAttribute = (k) => attrs.has(k)
  sheetEl.removeAttribute = (k) => {
    attrs.delete(k)
    if (k === 'inert') sheetEl.inert = false
  }

  Object.defineProperty(sheetEl, 'updateComplete', {
    configurable: true,
    get: () => Promise.resolve(true),
  })
  sheetEl.scheduleUpdate = () => {}

  const dragHandleBtn = sheetEl.hasDragHandle ? makeMockElement('button') : null
  const closeBtn = sheetEl.hasCloseButton ? makeMockElement('button') : null
  const isCloseVisible = closeWrapperVisible ?? Boolean(sheetEl.hasCloseButton || slottedCloseEls.length > 0)
  const closeSlot = {
    tagName: 'SLOT',
    children: closeBtn ? [closeBtn] : [],
    assignedElements: () => slottedCloseEls,
  }
  const defaultSlot = {
    tagName: 'SLOT',
    children: [],
    assignedElements: () => slottedChildren,
  }

  const surfaceChildren = []
  if (dragHandleBtn) surfaceChildren.push(dragHandleBtn)
  if (isCloseVisible) surfaceChildren.push(closeSlot)
  surfaceChildren.push(defaultSlot)

  const surface = makeMockElement('div', { children: surfaceChildren })
  const innerSheet = makeMockElement('div', { attrs: { tabindex: '-1' }, children: [surface] })
  const scrim = sheetEl.isModal ? makeMockElement('div') : null
  const scroller = { scrollTop: 25 }

  for (const child of [...slottedChildren, ...slottedCloseEls]) {
    child.parentNode = sheetEl
    child.parentElement = sheetEl
  }
  sheetEl.children = [...slottedCloseEls, ...slottedChildren]
  sheetEl.contains = (target) => {
    if (target === sheetEl) return true
    return sheetEl.children.some((c) => (typeof c.contains === 'function' ? c.contains(target) : c === target))
  }
  const resolvedAutofocusEls = autofocusEls ?? (autofocusEl ? [autofocusEl] : [])
  sheetEl.querySelector = (sel) => {
    if (sel === '[autofocus]') return resolvedAutofocusEls[0] ?? null
    return null
  }
  sheetEl.querySelectorAll = (sel) => {
    if (sel === '[autofocus]') return resolvedAutofocusEls
    return []
  }

  const events = []
  const listeners = new Map()
  sheetEl.addEventListener = (type, fn) => {
    if (!listeners.has(type)) listeners.set(type, new Set())
    listeners.get(type).add(fn)
  }
  sheetEl.removeEventListener = (type, fn) => {
    listeners.get(type)?.delete(fn)
  }
  sheetEl.dispatchEvent = (ev) => {
    events.push(ev)
    for (const fn of [...(listeners.get(ev.type) ?? [])]) {
      fn(ev)
    }
    return !ev.defaultPrevented
  }

  sheetEl.renderRoot = {
    children: scrim ? [scrim, innerSheet] : [innerSheet],
    contains(target) {
      return innerSheet.contains(target) || target === scrim
    },
    querySelector(sel) {
      if (sel === '.sheet') return innerSheet
      if (sel === '.scrim') return scrim
      if (sel === '.content-scroller') return scroller
      if (sel === '.drag-handle-container') return dragHandleBtn
      if (sel === '.close-button-wrapper.visible slot[name="close-button"]') {
        return isCloseVisible ? closeSlot : null
      }
      if (
        sel === '.close-button-wrapper.visible .close-btn' ||
        sel === '.close-button-wrapper.visible md-icon-button'
      ) {
        return isCloseVisible ? closeBtn : null
      }
      if (sel === '.close-btn') {
        return closeBtn
      }
      return null
    },
  }

  return { sheetEl, innerSheet, scrim, scroller, dragHandleBtn, closeBtn, events }
}

describe('md-sheet focus trap, inert management, and drag-handle button', () => {
  const rules = parseTopLevelRules(Sheet.styles)
  const rawCss = Sheet.styles.map((s) => s.cssText).join('\n')

  it('registers md-sheet and md-focus-ring custom elements and defines forced-colors and handle button styles', () => {
    assert.equal(globalThis.customElements.get('md-sheet'), Sheet)
    assert.equal(globalThis.customElements.get('md-focus-ring'), FocusRing)

    const sheetFocusRing = rules.get('.sheet > md-focus-ring')
    assert.ok(sheetFocusRing, 'expected .sheet > md-focus-ring rule')
    assert.equal(sheetFocusRing['border-radius'], 'inherit')

    const handleBarRule = rules.get('.drag-handle-bar')
    assert.ok(handleBarRule, 'expected full-width .drag-handle-bar rule')
    assert.equal(handleBarRule['width'], '100%')
    assert.equal(handleBarRule['height'], '48px')

    const handleRule = rules.get('.drag-handle-container')
    assert.ok(handleRule, 'expected .drag-handle-container button rule')
    assert.equal(handleRule['appearance'], 'none')
    assert.equal(handleRule['border'], 'none')
    assert.equal(handleRule['background'], 'transparent')

    const handleFocusRing = rules.get('.drag-handle-container md-focus-ring')
    assert.ok(handleFocusRing, 'expected .drag-handle-container md-focus-ring rule')
    assert.equal(handleFocusRing['--md-focus-ring-shape'], '9999px')

    assert.match(rawCss, /@media\s*\(forced-colors:\s*active\)[\s\S]*?\.sheet\s*\{\s*outline:\s*2px solid WindowText;/)
  })

  it('renders inward md-focus-ring on .sheet and accessible <button type="button"> for .drag-handle-container', () => {
    const el = new Sheet()
    el.headline = 'Modal Bottom Sheet'
    const markup = renderTemplateToString(el.render())

    assert.match(markup, /<md-focus-ring[^>]*part="focus-ring"[^>]*inward><\/md-focus-ring>/)
    assert.match(
      markup,
      /<div[^>]*class="drag-handle-bar"[\s\S]*?<button[\s\S]*?type="button"[\s\S]*?class="drag-handle-container"/,
    )
    assert.doesNotMatch(markup, /class="drag-handle-container"[\s\S]*?aria-hidden="true"/)
    assert.match(markup, /class="drag-handle-container"[\s\S]*?aria-label=Close/)
    assert.match(markup, /class="drag-handle-container"[\s\S]*?<md-focus-ring><\/md-focus-ring>/)

    el.closeLabel = ''
    const fallbackMarkup = renderTemplateToString(el.render())
    assert.match(fallbackMarkup, /class="drag-handle-container"[\s\S]*?aria-label=Close sheet/)

    el.closeLabel = 'Dismiss filters'
    const customMarkup = renderTemplateToString(el.render())
    assert.match(customMarkup, /class="drag-handle-container"[\s\S]*?aria-label=Dismiss filters/)
  })

  it('marks outside siblings inert on modal open, preserves pre-existing inert state, handles stacked modals, and cleans up on close or disconnect', async () => {
    const env = setupMockDomEnvironment()
    try {
      const triggerBtn = makeMockElement('button')
      const mainContent = makeMockElement('main', { children: [triggerBtn] })
      const preInertAside = makeMockElement('aside', { inert: true, attrs: { inert: '' } })
      const snackbar = makeMockElement('md-snackbar')
      const dialog = makeMockElement('md-dialog')

      const { sheetEl: sheet1, dragHandleBtn: handle1 } = createSheetInstance()
      const { sheetEl: sheet2, dragHandleBtn: handle2 } = createSheetInstance()

      for (const node of [mainContent, preInertAside, snackbar, dialog, sheet1, sheet2]) {
        node.parentNode = env.body
        node.parentElement = env.body
        env.body.children.push(node)
      }

      triggerBtn.focus()
      assert.equal(env.doc.activeElement, triggerBtn)

      await sheet1.show()
      assert.equal(sheet1.open, true)
      assert.equal(mainContent.inert, true)
      assert.equal(mainContent.hasAttribute('inert'), true)
      assert.equal(preInertAside.inert, true)
      assert.equal(snackbar.inert, false, 'md-snackbar stays exempt from sibling inert')
      assert.equal(dialog.inert, false, 'md-dialog stays exempt from sibling inert')
      assert.equal(sheet1.inert, false)
      assert.equal(sheet2.inert, true)
      assert.equal(env.doc.activeElement, handle1)

      // Open stacked second modal sheet: sheet1 becomes inert while sheet2 becomes interactive
      await sheet2.show()
      assert.equal(mainContent.inert, true)
      assert.equal(sheet1.inert, true)
      assert.equal(sheet2.inert, false)
      assert.equal(env.doc.activeElement, handle2)

      // Close stacked sheet2: mainContent stays inert because sheet1 is still open, and sheet1 is un-inerted
      await sheet2.close('done')
      assert.equal(sheet2.open, false)
      assert.equal(mainContent.inert, true)
      assert.equal(sheet1.inert, false)
      assert.equal(sheet2.inert, true)

      // Close sheet1: mainContent and sheet2 are restored to non-inert, preInertAside stays inert, focus returns to triggerBtn
      await sheet1.close('done')
      assert.equal(sheet1.open, false)
      assert.equal(mainContent.inert, false)
      assert.equal(mainContent.hasAttribute('inert'), false)
      assert.equal(sheet2.inert, false)
      assert.equal(preInertAside.inert, true)
      assert.equal(preInertAside.hasAttribute('inert'), true)
      assert.equal(env.doc.activeElement, triggerBtn)

      // Re-open sheet1 and simulate DOM removal (disconnectedCallback) while open
      await sheet1.show()
      assert.equal(mainContent.inert, true)
      sheet1.parentNode = null
      sheet1.parentElement = null
      sheet1.disconnectedCallback()
      assert.equal(mainContent.inert, false)
      assert.equal(preInertAside.inert, true)
    } finally {
      env.restore()
    }
  })

  it('wraps Tab and Shift+Tab across shadow and slotted controls including delegatesFocus custom elements', async () => {
    const env = setupMockDomEnvironment()
    try {
      // Create a delegatesFocus custom element mock (like md-button) plus disabled/hidden controls to skip
      const innerCancelBtn = makeMockElement('button')
      const cancelShadow = {
        delegatesFocus: true,
        activeElement: null,
        children: [innerCancelBtn],
      }
      innerCancelBtn.parentShadowRoot = cancelShadow
      const mdCancel = makeMockElement('md-button', { tabIndex: -1, shadowRoot: cancelShadow })

      const hiddenBtn = makeMockElement('button', { style: { display: 'none' } })
      const disabledBtn = makeMockElement('button', { disabled: true })
      const rovingInactiveItem = makeMockElement('md-list-item', {
        attrs: { tabindex: '-1' },
        tabIndex: -1,
        shadowRoot: { delegatesFocus: true, children: [makeMockElement('button')] },
      })
      const doneBtn = makeMockElement('button')

      const { sheetEl, dragHandleBtn } = createSheetInstance({
        slottedChildren: [mdCancel, hiddenBtn, disabledBtn, rovingInactiveItem, doneBtn],
      })
      sheetEl.parentNode = env.body
      sheetEl.parentElement = env.body
      env.body.children.push(sheetEl)

      await sheetEl.show()
      assert.deepEqual(sheetEl.getTabbableElements(), [dragHandleBtn, innerCancelBtn, doneBtn])
      assert.equal(env.doc.activeElement, dragHandleBtn)

      // Shift+Tab from first tabbable (dragHandleBtn) wraps to last tabbable (doneBtn)
      const shiftTabFromFirst = env.win.dispatchKeydown({ key: 'Tab', shiftKey: true })
      assert.equal(shiftTabFromFirst.defaultPrevented, true)
      assert.equal(env.doc.activeElement, doneBtn)

      // Forward Tab from last tabbable (doneBtn) wraps to first tabbable (dragHandleBtn)
      const tabFromLast = env.win.dispatchKeydown({ key: 'Tab', shiftKey: false })
      assert.equal(tabFromLast.defaultPrevented, true)
      assert.equal(env.doc.activeElement, dragHandleBtn)

      // Tab from middle element does not intercept native Tab movement
      env.doc.activeElement = mdCancel
      cancelShadow.activeElement = innerCancelBtn
      const tabFromMiddle = env.win.dispatchKeydown({ key: 'Tab', shiftKey: false })
      assert.equal(tabFromMiddle.defaultPrevented, false)

      await sheetEl.close()
    } finally {
      env.restore()
    }
  })

  it('dismisses non-modal standard sheets on Escape when focus is inside without setting sibling inert or trapping Tab', async () => {
    const env = setupMockDomEnvironment()
    try {
      const outsideBtn = makeMockElement('button')
      const insideBtn = makeMockElement('button')
      const { sheetEl } = createSheetInstance({
        modal: false,
        slottedChildren: [insideBtn],
      })

      for (const node of [outsideBtn, sheetEl]) {
        node.parentNode = env.body
        node.parentElement = env.body
        env.body.children.push(node)
      }

      outsideBtn.focus()
      await sheetEl.show()
      assert.equal(sheetEl.open, true)
      assert.equal(outsideBtn.inert, false, 'standard sheet must not mark outside siblings inert')

      // Escape while focus is outside standard sheet should leave it open
      env.win.dispatchKeydown({ key: 'Escape', target: outsideBtn })
      assert.equal(sheetEl.open, true)

      // Tab at last control inside standard sheet must not be trapped
      insideBtn.focus()
      const tabEv = env.win.dispatchKeydown({ key: 'Tab', target: insideBtn })
      assert.equal(tabEv.defaultPrevented, false)

      // Escape while focus is inside standard sheet dismisses it with returnValue 'escape'
      env.win.dispatchKeydown({ key: 'Escape', target: insideBtn })
      await Promise.resolve()
      await Promise.resolve()
      assert.equal(sheetEl.open, false)
      assert.equal(sheetEl.returnValue, 'escape')
    } finally {
      env.restore()
    }
  })

  it('focuses [autofocus], .close-btn, .drag-handle-container, first tabbable child, then .sheet in priority order', () => {
    const env = setupMockDomEnvironment()
    try {
      // 1. [autofocus] wins over close button and drag handle
      const autoInput = makeMockElement('input')
      const s1 = createSheetInstance({
        hasCloseButton: true,
        hasDragHandle: true,
        slottedChildren: [autoInput],
        autofocusEl: autoInput,
      })
      s1.sheetEl.focusContent()
      assert.equal(env.doc.activeElement, autoInput)

      // 2. .close-btn wins when no [autofocus]
      const s2 = createSheetInstance({
        position: 'end',
        hasCloseButton: true,
        hasDragHandle: true,
      })
      s2.sheetEl.focusContent()
      assert.equal(env.doc.activeElement, s2.closeBtn)

      // 3. .drag-handle-container wins on bottom sheets without .close-btn
      const actionBtn = makeMockElement('button')
      const s3 = createSheetInstance({
        hasCloseButton: false,
        hasDragHandle: true,
        slottedChildren: [actionBtn],
      })
      s3.sheetEl.focusContent()
      assert.equal(env.doc.activeElement, s3.dragHandleBtn)

      // 4. First tabbable child wins when neither .close-btn nor .drag-handle-container is shown
      const firstChildBtn = makeMockElement('button')
      const s4 = createSheetInstance({
        hasCloseButton: false,
        hasDragHandle: false,
        slottedChildren: [firstChildBtn],
      })
      s4.sheetEl.focusContent()
      assert.equal(env.doc.activeElement, firstChildBtn)

      // 5. Fallback to this.sheet when no interactive controls exist
      const s5 = createSheetInstance({
        hasCloseButton: false,
        hasDragHandle: false,
        slottedChildren: [],
      })
      s5.sheetEl.focusContent()
      assert.equal(env.doc.activeElement, s5.innerSheet)
    } finally {
      env.restore()
    }
  })

  it('dismisses on drag-handle click (< 6px) and suppresses post-drag click after spring-back (>= 6px)', async () => {
    const env = setupMockDomEnvironment()
    try {
      const { sheetEl, dragHandleBtn } = createSheetInstance()
      sheetEl.parentNode = env.body
      sheetEl.parentElement = env.body
      env.body.children.push(sheetEl)

      await sheetEl.show()
      assert.equal(sheetEl.open, true)

      // Spring-back drag of 24px (>= 6px, <= 96px) must NOT close and must suppress trailing click
      sheetEl.handleHandlePointerDown({
        button: 0,
        pointerType: 'mouse',
        pointerId: 1,
        clientX: 200,
        clientY: 100,
        currentTarget: dragHandleBtn,
      })
      // Ensure velocity stays below flick threshold by backdating dragStartTime
      sheetEl.dragStartTime = performance.now() - 500
      sheetEl.handlePointerMove({
        pointerId: 1,
        clientX: 200,
        clientY: 124,
        currentTarget: dragHandleBtn,
      })
      await sheetEl.handlePointerUp({
        type: 'pointerup',
        pointerId: 1,
        clientX: 200,
        clientY: 124,
        currentTarget: dragHandleBtn,
      })
      assert.equal(sheetEl.open, true, '24px slow drag springs back without closing')

      let clickPrevented = false
      sheetEl.handleHandleClick({
        detail: 1,
        preventDefault() {
          clickPrevented = true
        },
        stopPropagation() {},
      })
      assert.equal(clickPrevented, true, 'post-drag click event must be suppressed')
      assert.equal(sheetEl.open, true)
      if (sheetEl._springTimeout) {
        clearTimeout(sheetEl._springTimeout)
        sheetEl._springTimeout = null
      }

      // Tap with minor 3px jitter (< 6px) allows click dismissal
      sheetEl.handleHandlePointerDown({
        button: 0,
        pointerType: 'mouse',
        pointerId: 2,
        clientX: 200,
        clientY: 100,
        currentTarget: dragHandleBtn,
      })
      sheetEl.handlePointerMove({
        pointerId: 2,
        clientX: 200,
        clientY: 103,
        currentTarget: dragHandleBtn,
      })
      await sheetEl.handlePointerUp({
        type: 'pointerup',
        pointerId: 2,
        clientX: 200,
        clientY: 103,
        currentTarget: dragHandleBtn,
      })
      sheetEl.handleHandleClick({
        detail: 1,
        preventDefault() {},
        stopPropagation() {},
      })
      await Promise.resolve()
      await Promise.resolve()
      assert.equal(sheetEl.open, false)
      assert.equal(sheetEl.returnValue, 'close')

      // Keyboard click (detail === 0) dismisses cleanly
      await sheetEl.show()
      assert.equal(sheetEl.open, true)
      sheetEl.handleHandleClick({
        detail: 0,
        preventDefault() {},
        stopPropagation() {},
      })
      await Promise.resolve()
      await Promise.resolve()
      assert.equal(sheetEl.open, false)
      assert.equal(sheetEl.returnValue, 'close')
    } finally {
      env.restore()
    }
  })

  it('re-attaches keydown listener and sibling inert when an open modal sheet is re-parented', async () => {
    const env = setupMockDomEnvironment()
    try {
      const siblingA = makeMockElement('section')
      const siblingB = makeMockElement('section')
      const containerA = makeMockElement('div', { children: [siblingA] })
      const containerB = makeMockElement('div', { children: [siblingB] })
      const { sheetEl } = createSheetInstance()

      for (const node of [containerA, containerB]) {
        node.parentNode = env.body
        node.parentElement = env.body
        env.body.children.push(node)
      }
      sheetEl.parentNode = containerA
      sheetEl.parentElement = containerA
      containerA.children.push(sheetEl)

      await sheetEl.show()
      assert.equal(siblingA.inert, true)
      assert.equal(containerB.inert, true)

      // Disconnect from containerA and re-parent into containerB while open
      containerA.children.pop()
      sheetEl.parentNode = null
      sheetEl.parentElement = null
      sheetEl.disconnectedCallback()
      assert.equal(siblingA.inert, false)
      assert.equal(containerB.inert, false)

      sheetEl.parentNode = containerB
      sheetEl.parentElement = containerB
      containerB.children.push(sheetEl)
      sheetEl.connectedCallback()

      assert.equal(sheetEl.open, true)
      assert.equal(siblingB.inert, true, 'new container sibling must be marked inert after re-parenting')
      assert.equal(containerA.inert, true, 'old container must be marked inert after re-parenting')

      // Escape still dismisses via the re-attached keydown listener
      env.win.dispatchKeydown({ key: 'Escape' })
      await Promise.resolve()
      await Promise.resolve()
      assert.equal(sheetEl.open, false)
      assert.equal(siblingB.inert, false)
      assert.equal(containerA.inert, false)
    } finally {
      env.restore()
    }
  })

  it('restores deep shadow-root activeElement on close and preserves focus set by opened listener in quick mode', async () => {
    const env = setupMockDomEnvironment()
    try {
      const deepTriggerBtn = makeMockElement('button')
      const triggerShadow = {
        delegatesFocus: false,
        activeElement: deepTriggerBtn,
        children: [deepTriggerBtn],
      }
      const shadowHost = makeMockElement('custom-panel', { shadowRoot: triggerShadow })
      shadowHost.focus = () => {
        // Non-focusable shadow host without delegatesFocus does not move focus
      }
      deepTriggerBtn.focus = () => {
        env.doc.activeElement = shadowHost
        triggerShadow.activeElement = deepTriggerBtn
      }

      const customTarget = makeMockElement('button')
      const { sheetEl } = createSheetInstance({
        slottedChildren: [customTarget],
      })
      for (const node of [shadowHost, sheetEl]) {
        node.parentNode = env.body
        node.parentElement = env.body
        env.body.children.push(node)
      }

      deepTriggerBtn.focus()
      assert.equal(env.doc.activeElement, shadowHost)
      assert.equal(triggerShadow.activeElement, deepTriggerBtn)

      sheetEl.addEventListener('opened', () => {
        customTarget.focus()
      })

      await sheetEl.show()
      assert.equal(
        env.doc.activeElement,
        customTarget,
        'quick open path must not clobber focus moved by an opened listener',
      )

      // Verify isFocusInsideSheet respects an explicit outside argument even while document.activeElement is inside
      const outsideBtn = makeMockElement('button')
      assert.equal(sheetEl.isFocusInsideSheet(outsideBtn), false)
      assert.equal(sheetEl.isFocusInsideSheet(customTarget), true)

      await sheetEl.close('done')
      assert.equal(env.doc.activeElement, shadowHost)
      assert.equal(triggerShadow.activeElement, deepTriggerBtn)
    } finally {
      env.restore()
    }
  })

  it('skips hidden-ancestor [autofocus] and prioritizes custom slot="close-button" over fallback .close-btn', () => {
    const env = setupMockDomEnvironment()
    try {
      const hiddenAutoInput = makeMockElement('input')
      const hiddenStep = makeMockElement('div', {
        style: { display: 'none' },
        children: [hiddenAutoInput],
      })
      const visibleAutoInput = makeMockElement('input')
      const s1 = createSheetInstance({
        hasCloseButton: true,
        hasDragHandle: false,
        slottedChildren: [hiddenStep, visibleAutoInput],
        autofocusEls: [hiddenAutoInput, visibleAutoInput],
      })
      s1.sheetEl.focusContent()
      assert.equal(env.doc.activeElement, visibleAutoInput, 'should skip [autofocus] inside display:none ancestor')

      // Custom slot="close-button" wins over unrendered fallback .close-btn
      const customCloseBtn = makeMockElement('button')
      const s2 = createSheetInstance({
        position: 'end',
        hasCloseButton: true,
        slottedCloseEls: [customCloseBtn],
      })
      s2.sheetEl.focusContent()
      assert.equal(env.doc.activeElement, customCloseBtn, 'should focus custom slotted close button')

      // Unscoped .close-btn must NOT be focused when .close-button-wrapper is not visible
      const fallbackAction = makeMockElement('button')
      const s3 = createSheetInstance({
        position: 'bottom',
        hasCloseButton: true,
        hasDragHandle: false,
        closeWrapperVisible: false,
        slottedChildren: [fallbackAction],
      })
      s3.sheetEl.focusContent()
      assert.equal(env.doc.activeElement, fallbackAction, 'must not focus hidden .close-btn outside visible wrapper')
    } finally {
      env.restore()
    }
  })

  it('marks shadow-root siblings inert when md-sheet is slotted inside a custom layout host', async () => {
    const env = setupMockDomEnvironment()
    try {
      const shadowHeader = makeMockElement('header')
      const slotEl = makeMockElement('slot')
      const shadowMain = makeMockElement('main', { children: [slotEl] })
      const appShellShadow = {
        nodeType: 11,
        children: [shadowHeader, shadowMain],
        host: null,
      }
      shadowHeader.parentNode = appShellShadow
      shadowMain.parentNode = appShellShadow

      const appShell = makeMockElement('app-shell', { shadowRoot: appShellShadow })
      appShellShadow.host = appShell
      appShell.parentNode = env.body
      appShell.parentElement = env.body
      env.body.children.push(appShell)

      const lightSibling = makeMockElement('div')
      const { sheetEl } = createSheetInstance()
      sheetEl.assignedSlot = slotEl
      for (const node of [lightSibling, sheetEl]) {
        node.parentNode = appShell
        node.parentElement = appShell
        appShell.children.push(node)
      }

      await sheetEl.show()
      assert.equal(lightSibling.inert, true)
      assert.equal(shadowHeader.inert, true, 'sibling inside host shadow root must be marked inert')
      assert.equal(shadowMain.inert, false, 'ancestor of slot inside host shadow root must not be inert')

      await sheetEl.close('done')
      assert.equal(lightSibling.inert, false)
      assert.equal(shadowHeader.inert, false, 'shadow sibling inert must be restored on close')
    } finally {
      env.restore()
    }
  })

  it('yields Escape and Tab to an open top-layer md-dialog or modal dialog above a modal sheet', async () => {
    const env = setupMockDomEnvironment()
    try {
      const dialogBtn = makeMockElement('button')
      const modalDialog = makeMockElement('md-dialog', { attrs: { open: '' }, children: [dialogBtn] })
      modalDialog.open = true

      const { sheetEl } = createSheetInstance()
      for (const node of [sheetEl, modalDialog]) {
        node.parentNode = env.body
        node.parentElement = env.body
        env.body.children.push(node)
      }

      await sheetEl.show()
      assert.equal(sheetEl.open, true)

      dialogBtn.focus()
      const tabEv = env.win.dispatchKeydown({
        key: 'Tab',
        composedPath: () => [dialogBtn, modalDialog, env.body],
      })
      assert.equal(tabEv.defaultPrevented, false, 'sheet must not hijack Tab inside an open md-dialog')
      assert.equal(env.doc.activeElement, dialogBtn)

      const escEv = env.win.dispatchKeydown({
        key: 'Escape',
        composedPath: () => [dialogBtn, modalDialog, env.body],
      })
      assert.equal(escEv.defaultPrevented, false, 'sheet must not intercept Escape for an open md-dialog')
      assert.equal(sheetEl.open, true, 'sheet stays open when Escape targets the overlying md-dialog')

      await sheetEl.close('done')
    } finally {
      env.restore()
    }
  })

  it('ignores bubbled pointerdown on .drag-handle-bar for custom slotted drag-handle content via composedPath()', async () => {
    const env = setupMockDomEnvironment()
    try {
      const { sheetEl, dragHandleBtn } = createSheetInstance()
      dragHandleBtn.classList = { contains: (c) => c === 'drag-handle-container' }
      const dragHandleBar = makeMockElement('div')
      dragHandleBar.classList = { contains: (c) => c === 'drag-handle-bar' }
      const slottedHandleIcon = makeMockElement('span')
      slottedHandleIcon.closest = () => null

      let barCaptureCalls = 0
      dragHandleBar.setPointerCapture = () => {
        barCaptureCalls++
      }

      sheetEl.parentNode = env.body
      sheetEl.parentElement = env.body
      env.body.children.push(sheetEl)
      await sheetEl.show()

      // First pointerdown on .drag-handle-container starts tracking on the button
      sheetEl.handleHandlePointerDown({
        button: 0,
        pointerType: 'mouse',
        pointerId: 10,
        clientX: 100,
        clientY: 100,
        target: slottedHandleIcon,
        currentTarget: dragHandleBtn,
        composedPath: () => [slottedHandleIcon, dragHandleBtn, dragHandleBar],
      })
      // Bubbled pointerdown on .drag-handle-bar must be ignored even though target.closest() is null across shadow DOM
      sheetEl.handleHandlePointerDown({
        button: 0,
        pointerType: 'mouse',
        pointerId: 10,
        clientX: 100,
        clientY: 100,
        target: slottedHandleIcon,
        currentTarget: dragHandleBar,
        composedPath: () => [slottedHandleIcon, dragHandleBtn, dragHandleBar],
      })
      assert.equal(barCaptureCalls, 0, '.drag-handle-bar must not steal pointer capture from .drag-handle-container')

      await sheetEl.handlePointerUp({
        type: 'pointerup',
        pointerId: 10,
        clientX: 100,
        clientY: 100,
        currentTarget: dragHandleBtn,
      })
      await sheetEl.close('done')
    } finally {
      env.restore()
    }
  })

  it('moves focus into sheet and saves prevActiveElement when open standard sheet transitions to modal, and includes tabbable non-delegatesFocus shadow hosts', async () => {
    const env = setupMockDomEnvironment()
    try {
      const outsideBtn = makeMockElement('button')
      const innerShadowBtn = makeMockElement('button')
      const nonDelegateShadow = { delegatesFocus: false, children: [innerShadowBtn] }
      const customCard = makeMockElement('custom-card', {
        attrs: { tabindex: '0' },
        tabIndex: 0,
        shadowRoot: nonDelegateShadow,
      })

      const { sheetEl, dragHandleBtn } = createSheetInstance({
        modal: false,
        slottedChildren: [customCard],
      })
      for (const node of [outsideBtn, sheetEl]) {
        node.parentNode = env.body
        node.parentElement = env.body
        env.body.children.push(node)
      }

      // Non-delegatesFocus tabbable shadow host appears before its shadow descendants
      assert.deepEqual(sheetEl.getTabbableElements(), [dragHandleBtn, customCard, innerShadowBtn])

      outsideBtn.focus()
      await sheetEl.show()
      assert.equal(outsideBtn.inert, false)
      assert.equal(env.doc.activeElement, outsideBtn)

      // Dynamically switch standard sheet to modal while focus is outside
      sheetEl.modal = true
      sheetEl.updated(new Map([['modal', false]]))
      assert.equal(outsideBtn.inert, true)
      assert.equal(env.doc.activeElement, dragHandleBtn, 'focus must move inside sheet when transitioning to modal')

      await sheetEl.close('done')
      assert.equal(outsideBtn.inert, false)
      assert.equal(env.doc.activeElement, outsideBtn, 'prevActiveElement captured before modal transition is restored')
    } finally {
      env.restore()
    }
  })

  it('guards show() against disconnected sheets, exempts closed/modal native <dialog> siblings, and skips unchecked radios in checked groups', async () => {
    const env = setupMockDomEnvironment()
    try {
      const closedNativeDialog = makeMockElement('dialog')
      closedNativeDialog.open = false
      const modalNativeDialog = makeMockElement('dialog', { attrs: { open: '' } })
      modalNativeDialog.open = true
      modalNativeDialog.matches = (sel) => sel === ':modal'
      const nonModalNativeDialog = makeMockElement('dialog', { attrs: { open: '' } })
      nonModalNativeDialog.open = true
      nonModalNativeDialog.matches = () => false

      const radio1 = makeMockElement('input', { attrs: { type: 'radio', name: 'plan' }, tabIndex: 0 })
      radio1.type = 'radio'
      radio1.name = 'plan'
      radio1.checked = true
      const radio2 = makeMockElement('input', { attrs: { type: 'radio', name: 'plan' }, tabIndex: 0 })
      radio2.type = 'radio'
      radio2.name = 'plan'
      radio2.checked = false
      const mockRoot = {
        querySelectorAll(sel) {
          return sel === 'input[type="radio"]:checked' ? [radio1] : []
        },
      }
      radio1.getRootNode = () => mockRoot
      radio2.getRootNode = () => mockRoot

      const { sheetEl: activeSheet, dragHandleBtn } = createSheetInstance({
        slottedChildren: [radio1, radio2],
      })
      const { sheetEl: detachedSheet } = createSheetInstance()
      Object.defineProperty(detachedSheet, 'isConnected', { configurable: true, value: false })

      for (const node of [closedNativeDialog, modalNativeDialog, nonModalNativeDialog, activeSheet, detachedSheet]) {
        node.parentNode = env.body
        node.parentElement = env.body
        env.body.children.push(node)
      }

      await activeSheet.show()
      assert.equal(closedNativeDialog.inert, false, 'closed native <dialog> stays exempt from inert')
      assert.equal(modalNativeDialog.inert, false, 'modal native <dialog> stays exempt from inert')
      assert.equal(nonModalNativeDialog.inert, true, 'non-modal open <dialog> is marked inert')

      // Radio group tabbable check: unchecked radio2 is excluded so Tab from checked radio1 wraps to dragHandleBtn
      assert.deepEqual(activeSheet.getTabbableElements(), [dragHandleBtn, radio1])
      radio1.focus()
      const wrapTab = env.win.dispatchKeydown({ key: 'Tab', shiftKey: false })
      assert.equal(wrapTab.defaultPrevented, true)
      assert.equal(env.doc.activeElement, dragHandleBtn)

      // Calling show() on a disconnected sheet must not leak a keydown listener or un-inert background behind activeSheet
      const listenersBefore = env.windowListeners.get('keydown')?.size ?? 0
      await detachedSheet.show()
      assert.equal(
        env.windowListeners.get('keydown')?.size ?? 0,
        listenersBefore,
        'disconnected sheet show() must not register a window keydown listener',
      )
      assert.equal(
        nonModalNativeDialog.inert,
        true,
        'disconnected sheet show() must not displace activeSheet or un-inert siblings',
      )

      await activeSheet.close('done')
      assert.equal(nonModalNativeDialog.inert, false)
    } finally {
      env.restore()
    }
  })

  it('filters animated transitionend events, resolves fallback timeouts, and resets inline sheet and scrim styles', async () => {
    const env = setupMockDomEnvironment()
    try {
      env.win.matchMedia = () => ({ matches: false })
      const { sheetEl, innerSheet, scrim } = createSheetInstance()
      sheetEl.quick = false
      sheetEl.shouldSkipAnimation = () => false
      sheetEl.parentNode = env.body
      sheetEl.parentElement = env.body
      env.body.children.push(sheetEl)

      const transitionListeners = new Set()
      innerSheet.addEventListener = (type, fn) => {
        if (type === 'transitionend') transitionListeners.add(fn)
      }
      innerSheet.removeEventListener = (type, fn) => {
        if (type === 'transitionend') transitionListeners.delete(fn)
      }

      // Animated show(): ignores wrong target and wrong propertyName, resolves on matching transform transitionend
      const showPromise = sheetEl.show()
      await Promise.resolve()
      await Promise.resolve()
      assert.equal(transitionListeners.size, 1, 'expected transform transitionend listener during animated show()')
      assert.equal(innerSheet.style.transform, 'translate3d(0, 0, 0)')

      let showFinished = false
      showPromise.then(() => {
        showFinished = true
      })

      for (const fn of [...transitionListeners]) {
        fn({ target: scrim, propertyName: 'transform' })
        fn({ target: innerSheet, propertyName: 'opacity' })
      }
      await Promise.resolve()
      assert.equal(showFinished, false, 'unrelated transitionend events must not resolve waitForTransformTransition')
      assert.equal(transitionListeners.size, 1)

      for (const fn of [...transitionListeners]) {
        fn({ target: innerSheet, propertyName: 'transform' })
      }
      await showPromise
      assert.equal(transitionListeners.size, 0, 'matching transitionend must remove listener')
      assert.equal(innerSheet.style.transition, '')
      assert.equal(innerSheet.style.transform, '')
      assert.equal(scrim.style.transition, '')
      assert.equal(scrim.style.opacity, '')

      // Animated close() without firing transitionend: resolves via duration + 50ms fallback and resets styles
      await sheetEl.close('done')
      assert.equal(sheetEl.open, false)
      assert.equal(transitionListeners.size, 0, 'fallback timeout must remove transitionend listener')
      assert.equal(innerSheet.style.transition, '')
      assert.equal(innerSheet.style.transform, '')
      assert.equal(scrim.style.transition, '')
      assert.equal(scrim.style.opacity, '')
    } finally {
      env.restore()
    }
  })

  it('respects prevented cancel events during scrim click and drag dismiss, springing back on prevented drag', async () => {
    const env = setupMockDomEnvironment()
    try {
      const { sheetEl, innerSheet, scrim, dragHandleBtn, events } = createSheetInstance()
      sheetEl.parentNode = env.body
      sheetEl.parentElement = env.body
      env.body.children.push(sheetEl)

      await sheetEl.show()
      assert.equal(sheetEl.open, true)

      let shouldPreventCancel = true
      sheetEl.addEventListener('cancel', (e) => {
        if (shouldPreventCancel) e.preventDefault()
      })

      // Scrim click with prevented cancel keeps sheet open
      sheetEl.handleScrimClick({ target: scrim })
      await Promise.resolve()
      assert.equal(sheetEl.open, true, 'prevented cancel must abort scrim dismiss')
      assert.equal(
        events.some((ev) => ev.type === 'close'),
        false,
        'close event must not fire when scrim cancel is prevented',
      )

      // Drag past 96px threshold with prevented cancel falls through to spring-back
      sheetEl.handleHandlePointerDown({
        button: 0,
        pointerType: 'mouse',
        pointerId: 7,
        clientX: 150,
        clientY: 100,
        currentTarget: dragHandleBtn,
      })
      sheetEl.dragStartTime = performance.now() - 500
      sheetEl.handlePointerMove({
        pointerId: 7,
        clientX: 150,
        clientY: 240,
        currentTarget: dragHandleBtn,
      })
      assert.equal(innerSheet.style.transform, 'translateY(140px)')

      await sheetEl.handlePointerUp({
        type: 'pointerup',
        pointerId: 7,
        clientX: 150,
        clientY: 240,
        currentTarget: dragHandleBtn,
      })
      assert.equal(sheetEl.open, true, 'prevented cancel must abort drag dismiss and spring back')
      assert.equal(innerSheet.style.transform, 'translate3d(0, 0, 0)')
      assert.equal(innerSheet.style.transition, 'transform 200ms cubic-bezier(0.2, 0, 0, 1)')
      assert.equal(scrim.style.opacity, '')

      // Wait for spring-back cleanup timer to clear inline styles
      await new Promise((resolve) => setTimeout(resolve, 240))
      assert.equal(innerSheet.style.transition, '')
      assert.equal(innerSheet.style.transform, '')
      assert.equal(scrim.style.transition, '')
      assert.equal(scrim.style.opacity, '')

      // Unprevented scrim click closes with returnValue 'scrim'
      shouldPreventCancel = false
      sheetEl.handleScrimClick({ target: scrim })
      await Promise.resolve()
      await Promise.resolve()
      assert.equal(sheetEl.open, false)
      assert.equal(sheetEl.returnValue, 'scrim')
    } finally {
      env.restore()
    }
  })

  it('applies clamped translateX transforms and scrim opacity for right and left side-sheet drags', async () => {
    const env = setupMockDomEnvironment()
    try {
      // Right side sheet: positive dx translates right, negative dx clamps to 0
      const right = createSheetInstance({ position: 'right' })
      right.sheetEl.parentNode = env.body
      right.sheetEl.parentElement = env.body
      env.body.children.push(right.sheetEl)
      await right.sheetEl.show()

      const rightHeader = makeMockElement('div')
      rightHeader.setPointerCapture = () => {
        throw new Error('capture unavailable')
      }
      right.sheetEl.beginPointerTracking(
        {
          pointerId: 21,
          clientX: 300,
          clientY: 100,
          currentTarget: rightHeader,
        },
        true,
      )
      // Cross 8px threshold to the right (90px / 360px fallback width => ratio 0.75 => opacity 0.240)
      right.sheetEl.handlePointerMove({
        pointerId: 21,
        clientX: 390,
        clientY: 100,
        currentTarget: rightHeader,
      })
      assert.equal(right.innerSheet.style.transition, 'none')
      assert.equal(right.scrim.style.transition, 'none')
      assert.equal(right.innerSheet.style.transform, 'translateX(90px)')
      assert.equal(right.scrim.style.opacity, '0.240')

      // Dragging opposite direction clamps to 0px and full scrim opacity
      right.sheetEl.handlePointerMove({
        pointerId: 21,
        clientX: 250,
        clientY: 100,
        currentTarget: rightHeader,
      })
      assert.equal(right.innerSheet.style.transform, 'translateX(0px)')
      assert.equal(right.scrim.style.opacity, '0.320')

      await right.sheetEl.handlePointerUp({
        type: 'pointerup',
        pointerId: 21,
        clientX: 300,
        clientY: 100,
        currentTarget: rightHeader,
      })
      await right.sheetEl.close('done')

      // Left side sheet: negative dx translates left, positive dx clamps to 0
      const left = createSheetInstance({ position: 'left' })
      left.sheetEl.parentNode = env.body
      left.sheetEl.parentElement = env.body
      env.body.children.push(left.sheetEl)
      await left.sheetEl.show()

      const leftHeader = makeMockElement('div')
      left.sheetEl.beginPointerTracking(
        {
          pointerId: 22,
          clientX: 300,
          clientY: 100,
          currentTarget: leftHeader,
        },
        true,
      )
      // Cross 8px threshold to the left (-90px / 360px fallback width => ratio 0.75 => opacity 0.240)
      left.sheetEl.handlePointerMove({
        pointerId: 22,
        clientX: 210,
        clientY: 100,
        currentTarget: leftHeader,
      })
      assert.equal(left.innerSheet.style.transform, 'translateX(-90px)')
      assert.equal(left.scrim.style.opacity, '0.240')

      // Dragging right on left side sheet clamps to 0px
      left.sheetEl.handlePointerMove({
        pointerId: 22,
        clientX: 360,
        clientY: 100,
        currentTarget: leftHeader,
      })
      assert.equal(left.innerSheet.style.transform, 'translateX(0px)')
      assert.equal(left.scrim.style.opacity, '0.320')

      await left.sheetEl.handlePointerUp({
        type: 'pointerup',
        pointerId: 22,
        clientX: 300,
        clientY: 100,
        currentTarget: leftHeader,
      })
      await left.sheetEl.close('done')
    } finally {
      env.restore()
    }
  })
})
