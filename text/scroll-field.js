/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */

import { html, isServer, LitElement, nothing } from 'lit'
import { classMap } from 'lit/directives/class-map.js'
import { styleMap } from 'lit/directives/style-map.js'
import { requestUpdateOnAriaChange } from '../internal/aria/delegate.js'
import {
  clampIndex,
  computeRangeSpec,
  computeWindowBounds,
  formatNumericValue,
  normalizeOptionsList,
  parseOptionsAttribute,
  prefersReducedMotion,
  resolveNumericIndex,
  resolveOptionIndex,
  setScrollTopInstant,
  WINDOW_RADIUS,
  WINDOW_THRESHOLD,
  wrapIndex,
} from './scroll-field-helpers.js'
import { scrollFieldStyles } from './scroll-field-styles.js'
export { ScrollFieldGroup } from './scroll-field-group.js'

const HANDLED_KEY = Symbol('handledScrollFieldKey')

/**
 * Material 3 Expressive Scroll Field (`md-scroll-field`).
 *
 * @fires input {InputEvent} Composed, bubbling event dispatched live when the value changes from user interaction.
 * @fires change {Event} Composed, bubbling event dispatched when a scroll gesture settles or direct input commits.
 */
export class ScrollField extends LitElement {
  static formAssociated = true
  static shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true }
  static styles = [scrollFieldStyles]

  static properties = {
    size: { type: String, reflect: true },
    min: { type: Number },
    max: { type: Number },
    step: { type: Number },
    pad: { type: Number },
    value: { type: String, noAccessor: true },
    options: { type: Array, converter: { fromAttribute: parseOptionsAttribute } },
    loop: { type: Boolean, reflect: true },
    label: { type: String },
    labelPosition: { type: String, attribute: 'label-position', reflect: true },
    suffix: { type: String },
    unit: { type: String },
    name: { type: String, reflect: true },
    disabled: { type: Boolean, reflect: true },
    readOnly: { type: Boolean, attribute: 'readonly', reflect: true },
    required: { type: Boolean, reflect: true },
    noTextInput: { type: Boolean, attribute: 'no-text-input', reflect: true },
    error: { type: Boolean, reflect: true },
    errorText: { type: String, attribute: 'error-text' },
    supportingText: { type: String, attribute: 'supporting-text' },
    _editing: { state: true },
    _editDraft: { state: true },
    _focused: { state: true },
    _dragging: { state: true },
    _windowCenterSlot: { state: true },
  }

  constructor() {
    super()
    this._internals = typeof this.attachInternals === 'function' ? this.attachInternals() : null
    this._supportsFormInternals = Boolean(this._internals && typeof this._internals.setFormValue === 'function')
    this.size = '1-2'
    this.labelPosition = 'bottom'
    this.min = this.pad = this._windowCenterSlot = this._wheelAccumulator = 0
    this.max = 99
    this.step = 1
    this.options = this._dragPointerId = this._gestureStartValue = this._lastCompositionEndAt = null
    this.label = this.suffix = this.unit = this.name = this.errorText = this.supportingText = this._editDraft = ''
    this.loop = this.disabled = this.readOnly = this.required = this.noTextInput = this.error = false
    this._editing = this._focused = this._dragging = false
    this._onHostKeyDown = this._onHostKeyDown.bind(this)
    this._wheelListener = { handleEvent: (e) => this._onScrollerWheel(e), passive: false }
  }

  get readonly() {
    return this.readOnly
  }
  set readonly(val) {
    this.readOnly = Boolean(val)
  }
  get isDisabled() {
    return Boolean(this.disabled || this._formDisabled)
  }
  get editing() {
    return Boolean(this._editing)
  }
  get normalizedSize() {
    return this.size === '3' || this.size === '4' || this.size === 'auto' ? this.size : '1-2'
  }

  get normalizedOptions() {
    if (!Array.isArray(this.options) || this.options.length === 0) {
      this._cachedOptionsRef = null
      this._cachedOptionsLen = 0
      this._cachedNormalizedOptions = []
      return this._cachedNormalizedOptions
    }
    if (this._cachedOptionsRef === this.options && this._cachedOptionsLen === this.options.length) {
      return this._cachedNormalizedOptions
    }
    this._cachedOptionsRef = this.options
    this._cachedOptionsLen = this.options.length
    this._cachedNormalizedOptions = normalizeOptionsList(this.options)
    return this._cachedNormalizedOptions
  }

  get isOptionsMode() {
    return Array.isArray(this.options) && this.options.length > 0
  }

  _rangeSpec() {
    return computeRangeSpec(this.min, this.max, this.step)
  }

  get itemCount() {
    if (this.isOptionsMode) return this.normalizedOptions.length
    const { min, max, step } = this._rangeSpec()
    return Math.floor((max - min) / step + 1e-9) + 1
  }

  get isLoopActive() {
    return Boolean(this.loop && this.itemCount >= 2)
  }

  get totalSlots() {
    const count = this.itemCount
    return count * (!this.isLoopActive ? 1 : count < 5 ? 5 : 3)
  }

  formatNumeric(num) {
    return formatNumericValue(num, this._rangeSpec().decimals, this.pad)
  }

  valueAtIndex(index) {
    const count = this.itemCount
    if (count <= 0) return ''
    const idx = clampIndex(index, count)
    if (this.isOptionsMode) return this.normalizedOptions[idx]?.value ?? ''
    const { min, step, decimals } = this._rangeSpec()
    return String(Number((min + idx * step).toFixed(decimals)))
  }

  labelAtIndex(index) {
    const count = this.itemCount
    if (count <= 0) return ''
    const idx = clampIndex(index, count)
    return this.isOptionsMode
      ? (this.normalizedOptions[idx]?.label ?? '')
      : this.formatNumeric(Number(this.valueAtIndex(idx)))
  }

  indexForValue(rawVal) {
    const count = this.itemCount
    if (count <= 0 || rawVal === undefined || rawVal === null || rawVal === '') return 0
    const str = String(rawVal).trim()
    const match = this.isOptionsMode
      ? resolveOptionIndex(this.normalizedOptions, str)
      : resolveNumericIndex(str, this._rangeSpec(), count)
    return match !== -1 ? match : 0
  }

  get selectedIndex() {
    return this.indexForValue(this._rawValue)
  }

  get canonicalSlot() {
    const mid = !this.isLoopActive ? 0 : this.itemCount < 5 ? 2 : 1
    return mid * this.itemCount + this.selectedIndex
  }

  get _isExplicitEmpty() {
    return Boolean(this.required && this._rawValue === '')
  }

  get value() {
    return this._isExplicitEmpty ? '' : this.valueAtIndex(this.selectedIndex)
  }

  set value(val) {
    const oldVal = this.value
    this._rawValue = val === null || val === undefined ? undefined : String(val)
    this._syncFormState()
    this.requestUpdate('value', oldVal)
  }

  get valueAsNumber() {
    if (this._isExplicitEmpty) return NaN
    if (this.isOptionsMode) {
      const parsed = Number(this.value)
      return Number.isFinite(parsed) ? parsed : this.selectedIndex
    }
    return Number(this.value)
  }

  set valueAsNumber(num) {
    if (Number.isFinite(num)) this.value = String(num)
  }

  get formattedValue() {
    return this._isExplicitEmpty ? '' : this.labelAtIndex(this.selectedIndex)
  }

  get computedAriaValueText() {
    if (this.ariaValueText) return this.ariaValueText
    if (this._isExplicitEmpty) return ''
    const formatted = this.formattedValue
    const sfx = this.suffix || this.unit || ''
    const base = this.isOptionsMode ? this.normalizedOptions[this.selectedIndex]?.ariaLabel || formatted : formatted
    return sfx ? `${base} ${sfx}` : base
  }

  get form() {
    return this._internals?.form ?? this.closest?.('form') ?? null
  }
  get labels() {
    return this._internals?.labels ?? null
  }
  get validity() {
    return this._internals?.validity ?? null
  }
  get validationMessage() {
    return this._internals?.validationMessage ?? ''
  }
  get willValidate() {
    return this._internals?.willValidate ?? !this.isDisabled
  }
  checkValidity() {
    this._syncFormState()
    return this._internals?.checkValidity ? this._internals.checkValidity() : !(this.required && this._isExplicitEmpty)
  }
  reportValidity() {
    this._syncFormState()
    return this._internals?.reportValidity ? this._internals.reportValidity() : this.checkValidity()
  }

  formDisabledCallback(disabled) {
    this._formDisabled = Boolean(disabled)
    if (this._formDisabled && this._editing) this.cancelEditing({ restoreFocus: false })
    this._syncFormState()
    this.requestUpdate()
  }

  formResetCallback() {
    const prevValue = this.value
    if (this._editing) this.cancelEditing({ restoreFocus: false })
    this._rawValue = this._initialAttrValue ?? undefined
    this._syncFormState()
    this.requestUpdate('value', prevValue)
    if (!isServer) this.updateComplete.then(() => this._syncScrollToSlot(this.canonicalSlot, false))
  }

  formStateRestoreCallback(state) {
    if (typeof state === 'string') this.value = state
  }

  connectedCallback() {
    if (!isServer) super.connectedCallback()
    if (this._initialAttrValue === undefined) {
      this._initialAttrValue = this.getAttribute('value')
      if (this._rawValue === undefined && this._initialAttrValue !== null) this._rawValue = this._initialAttrValue
    }
    if (!isServer) this.addEventListener('keydown', this._onHostKeyDown)
    this._syncFormState()
  }

  disconnectedCallback() {
    if (!isServer) {
      super.disconnectedCallback()
      this.removeEventListener('keydown', this._onHostKeyDown)
    }
    this._finishProgrammaticScroll(false)
    clearTimeout(this._scrollSettleTimer)
    clearTimeout(this._wheelChangeTimer)
    if (this._scrollRafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._scrollRafId)
      this._scrollRafId = 0
    }
  }

  willUpdate(changed) {
    if (['value', 'min', 'max', 'step', 'options', 'loop'].some((k) => changed.has(k))) {
      const targetSlot = this.canonicalSlot
      if (this.totalSlots > WINDOW_THRESHOLD && Math.abs(targetSlot - this._windowCenterSlot) > WINDOW_RADIUS / 2) {
        this._windowCenterSlot = targetSlot
      } else if (this.totalSlots <= WINDOW_THRESHOLD && this._windowCenterSlot !== 0) {
        this._windowCenterSlot = 0
      }
    }
    if (
      ['value', 'min', 'max', 'step', 'options', 'required', 'disabled', 'name', 'error', 'errorText'].some((k) =>
        changed.has(k),
      )
    ) {
      this._syncFormState()
    }
  }

  firstUpdated() {
    if (isServer) return
    this._domWindowBounds = this._windowBounds()
    this._syncScrollToSlot(this.canonicalSlot, false)
    this._syncFormState()
  }

  updated(changed) {
    if (isServer) return
    this._domWindowBounds = this._windowBounds()
    if (changed.has('_editing') && this._editing) {
      const input = this.directInputElement
      if (input) {
        input.focus({ preventScroll: true })
        if (this._editSelectAll) input.select()
        else input.setSelectionRange?.(input.value.length, input.value.length)
      }
    }
    if (
      !this._dragging &&
      !this._editing &&
      !this._userScrollActive &&
      ['value', 'min', 'max', 'step', 'options', 'loop'].some((k) => changed.has(k))
    ) {
      this._syncScrollToSlot(this.canonicalSlot, false)
    }
  }

  get scrollerElement() {
    return this.renderRoot?.querySelector('.scroller') ?? null
  }
  get spinbuttonElement() {
    return this.renderRoot?.querySelector('.spinbutton') ?? null
  }
  get directInputElement() {
    return this.renderRoot?.querySelector('.direct-input') ?? null
  }

  _getItemHeight() {
    const scroller = this.scrollerElement
    if (!scroller || typeof getComputedStyle !== 'function') return 48
    const firstItem = scroller.querySelector('.wheel-item')
    if (firstItem && firstItem.offsetHeight > 0) return firstItem.offsetHeight
    const parsed = parseFloat(getComputedStyle(this).getPropertyValue('--_item-height'))
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 48
  }

  _syncFormState() {
    if (!this._supportsFormInternals) return
    if (this.isDisabled) {
      this._internals.setFormValue(null)
      this._internals.setValidity({})
      return
    }
    const val = this.value
    this._internals.setFormValue(val)
    if (this.required && (this._isExplicitEmpty || val === '')) {
      this._internals.setValidity(
        { valueMissing: true },
        this.errorText || 'Please select a value.',
        this.spinbuttonElement || undefined,
      )
    } else {
      this._internals.setValidity({})
    }
  }

  _finishProgrammaticScroll(recenter = false) {
    clearTimeout(this._programmaticTimer)
    this._programmaticTimer = 0
    this._programmaticScroll = false
    this._programmaticTargetTop = null
    if (recenter) this._recenterLoopIfNeeded(true)
  }

  _activeVisualSlot(curIdx = this.selectedIndex) {
    if (!this.isLoopActive) return this.canonicalSlot
    const count = this.itemCount
    const total = this.totalSlots
    const scroller = this.scrollerElement
    const itemHeight = this._getItemHeight()
    if (count <= 0 || itemHeight <= 0) return this.canonicalSlot

    let candidate = null
    if (this._programmaticScroll && this._programmaticTargetTop !== null && this._programmaticTargetTop !== undefined) {
      candidate = Math.round(this._programmaticTargetTop / itemHeight)
    } else if (scroller) {
      candidate = Math.round(scroller.scrollTop / itemHeight)
    }

    if (candidate !== null && candidate >= 0 && candidate < total && wrapIndex(candidate, count) === curIdx) {
      return candidate
    }
    return this.canonicalSlot
  }

  _isSlotOutsideDomWindow(slot) {
    return (
      this.totalSlots > WINDOW_THRESHOLD &&
      (!this._domWindowBounds || slot < this._domWindowBounds.winStart || slot > this._domWindowBounds.winEnd)
    )
  }

  _shiftScrollerBySlots(deltaSlots) {
    if (!deltaSlots) return
    const scroller = this.scrollerElement
    if (!scroller) return
    const itemHeight = this._getItemHeight()
    const nextTop = Math.max(0, scroller.scrollTop + deltaSlots * itemHeight)
    const nextSlot = Math.round(nextTop / itemHeight)
    const needsWindowRender = this._isSlotOutsideDomWindow(nextSlot)
    this._isRecentering = true
    if (this.totalSlots > WINDOW_THRESHOLD) this._windowCenterSlot = nextSlot

    const applyShift = () => {
      const curScroller = this.scrollerElement
      if (!curScroller) {
        this._isRecentering = false
        return
      }
      setScrollTopInstant(curScroller, nextTop)
      const clear = () => (this._isRecentering = false)
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(clear)
      else setTimeout(clear, 0)
    }

    if (needsWindowRender && !isServer && this.updateComplete) {
      this.updateComplete.then(applyShift)
    } else {
      applyShift()
    }
  }

  _syncScrollToSlot(slot, smooth = false) {
    const scroller = this.scrollerElement
    if (!scroller) return
    const itemHeight = this._getItemHeight()
    const targetTop = Math.max(0, slot * itemHeight)
    const seq = (this._scrollSyncSeq = (this._scrollSyncSeq || 0) + 1)
    let windowChanged = false
    if (this.totalSlots > WINDOW_THRESHOLD && Math.abs(slot - this._windowCenterSlot) > WINDOW_RADIUS / 2) {
      this._windowCenterSlot = slot
      windowChanged = true
    }
    const needsWindowRender =
      (this.totalSlots > WINDOW_THRESHOLD && windowChanged) || this._isSlotOutsideDomWindow(slot)

    this._programmaticScroll = true
    this._programmaticTargetTop = targetTop
    clearTimeout(this._programmaticTimer)

    const applyScroll = () => {
      if (this._scrollSyncSeq !== seq || !this._programmaticScroll) return
      const curScroller = this.scrollerElement
      if (!curScroller) return
      if (
        smooth &&
        !needsWindowRender &&
        !prefersReducedMotion() &&
        typeof curScroller.scrollTo === 'function' &&
        Math.abs(curScroller.scrollTop - targetTop) >= 1
      ) {
        curScroller.scrollTo({ top: targetTop, behavior: 'smooth' })
        this._programmaticTimer = setTimeout(() => this._finishProgrammaticScroll(true), 1000)
      } else {
        setScrollTopInstant(curScroller, targetTop)
        this._programmaticTimer = setTimeout(() => this._finishProgrammaticScroll(false), 32)
      }
    }

    if (needsWindowRender && !isServer && this.updateComplete) {
      this.updateComplete.then(applyScroll)
    } else {
      applyScroll()
    }
  }

  _recenterLoopIfNeeded(strict = false) {
    if (!this.isLoopActive || this._dragging || this._editing) return
    const scroller = this.scrollerElement
    if (!scroller) return
    const itemHeight = this._getItemHeight()
    const count = this.itemCount
    if (count * itemHeight <= 0) return

    const repeats = this.totalSlots / count
    const mid = count < 5 ? 2 : 1
    const currentSlotFloat = scroller.scrollTop / itemHeight
    const roundedSlot = Math.round(currentSlotFloat)
    const needsRecenter = strict
      ? roundedSlot < mid * count || roundedSlot >= (mid + 1) * count
      : currentSlotFloat < count * 0.5 || currentSlotFloat >= (repeats - 0.5) * count
    if (needsRecenter) {
      const canonical = mid * count + wrapIndex(roundedSlot, count)
      this._shiftScrollerBySlots(canonical - roundedSlot)
    }
  }

  _emit(type) {
    const Ctor = type === 'input' && typeof InputEvent === 'function' ? InputEvent : Event
    this.dispatchEvent(new Ctor(type, { bubbles: true, composed: true }))
  }

  stepBy(deltaSteps, { emitEvents = false, commitChange = false, animate = true } = {}) {
    const count = this.itemCount
    if (count <= 0 || !Number.isFinite(deltaSteps) || deltaSteps === 0) return false
    const curIdx = this.selectedIndex
    const nextIdx = this.isLoopActive ? wrapIndex(curIdx + deltaSteps, count) : clampIndex(curIdx + deltaSteps, count)
    if (nextIdx === curIdx && !this._isExplicitEmpty) return false

    const shouldAnimate = Boolean(animate && !prefersReducedMotion())
    const canonicalCur = this.canonicalSlot
    let visualSlot
    if (this.isLoopActive && shouldAnimate) {
      let baseSlot = this._activeVisualSlot(curIdx)
      if (Math.abs(deltaSteps) <= count) {
        if (baseSlot + deltaSteps < 0 || baseSlot + deltaSteps >= this.totalSlots) {
          this._shiftScrollerBySlots(canonicalCur - baseSlot)
          baseSlot = canonicalCur
        }
        visualSlot = baseSlot + deltaSteps
      } else {
        if (baseSlot !== canonicalCur) this._shiftScrollerBySlots(canonicalCur - baseSlot)
        visualSlot = canonicalCur - curIdx + nextIdx
      }
    } else {
      visualSlot = canonicalCur - curIdx + nextIdx
    }

    this._rawValue = this.valueAtIndex(nextIdx)
    this._syncFormState()
    this.requestUpdate()
    this._syncScrollToSlot(visualSlot, shouldAnimate)
    if (emitEvents) {
      this._emit('input')
      if (commitChange) this._emit('change')
    }
    return true
  }

  stepUp(n = 1) {
    this.stepBy(Number.isFinite(Number(n)) ? Math.trunc(Number(n)) : 1, { animate: false })
  }
  stepDown(n = 1) {
    this.stepBy(-(Number.isFinite(Number(n)) ? Math.trunc(Number(n)) : 1), { animate: false })
  }

  startEditing(initialText = null) {
    if (this.isDisabled || this.readOnly || this.noTextInput || this.itemCount <= 0) return false
    if (this._editing) return true
    this._editCancel = false
    this._editCommitting = false
    this._editDraft = initialText !== null && initialText !== undefined ? String(initialText) : this.formattedValue
    this._editSelectAll = initialText === null || initialText === undefined
    this._editing = true
    return true
  }

  commitEditing({ restoreFocus = false } = {}) {
    if (!this._editing || this._editCommitting) return false
    this._editCommitting = true
    const raw = String(this._editDraft ?? '').trim()
    const prevValue = this.value
    const prevEmpty = this._isExplicitEmpty
    let nextIdx = null

    if (raw !== '') {
      const match = this.isOptionsMode
        ? resolveOptionIndex(this.normalizedOptions, raw, { allowPrefix: true })
        : resolveNumericIndex(raw, this._rangeSpec(), this.itemCount)
      if (match !== -1) nextIdx = match
    }

    this._editing = false
    this._editCommitting = false
    let changed = false
    if (nextIdx !== null) {
      this._rawValue = this.valueAtIndex(nextIdx)
      changed = prevEmpty || this._rawValue !== prevValue
      this._syncFormState()
      this._syncScrollToSlot(this.canonicalSlot, false)
    }
    if (restoreFocus && !isServer)
      this.updateComplete.then(() => this.spinbuttonElement?.focus({ preventScroll: true }))
    if (changed) {
      this._emit('input')
      this._emit('change')
    }
    return changed
  }

  cancelEditing({ restoreFocus = false } = {}) {
    if (!this._editing) return
    this._editCancel = true
    this._editing = false
    this._editDraft = this.formattedValue
    if (restoreFocus && !isServer)
      this.updateComplete.then(() => this.spinbuttonElement?.focus({ preventScroll: true }))
  }

  _applySlotFromUserScroll(slot, settled = false) {
    if (this.itemCount <= 0 || this.isDisabled || this.readOnly) return
    const nextIdx = this.isLoopActive ? wrapIndex(slot, this.itemCount) : clampIndex(slot, this.itemCount)
    const nextVal = this.valueAtIndex(nextIdx)
    if (this._gestureStartValue === null) this._gestureStartValue = this.value

    if (this._isExplicitEmpty || nextVal !== this.value) {
      this._rawValue = nextVal
      this._syncFormState()
      this.requestUpdate()
      this._emit('input')
    }
    if (this.totalSlots > WINDOW_THRESHOLD && Math.abs(slot - this._windowCenterSlot) > WINDOW_RADIUS / 2) {
      this._windowCenterSlot = slot
    }
    if (settled) {
      const startVal = this._gestureStartValue
      this._gestureStartValue = null
      this._userScrollActive = false
      this._recenterLoopIfNeeded(true)
      if (startVal !== null && startVal !== this.value) this._emit('change')
    }
  }

  _closestSlot() {
    const scroller = this.scrollerElement
    return scroller
      ? clampIndex(Math.round(scroller.scrollTop / this._getItemHeight()), this.totalSlots)
      : this.canonicalSlot
  }

  _onSnapEvent(event, settled) {
    if (this._programmaticScroll || this._isRecentering || this._editing) return
    if (this.isDisabled || this.readOnly) {
      if (settled) this._syncScrollToSlot(this.canonicalSlot, false)
      return
    }
    const slot = Number(event.snapTargetBlock?.dataset?.slot)
    if (Number.isFinite(slot)) {
      if (settled) clearTimeout(this._scrollSettleTimer)
      else this._userScrollActive = true
      this._applySlotFromUserScroll(slot, settled)
    }
  }

  _onScrollerScroll() {
    if (this._programmaticScroll || this._isRecentering || this._editing) return
    if (this.isDisabled || this.readOnly) return this._syncScrollToSlot(this.canonicalSlot, false)
    this._userScrollActive = true
    const updateFromScroll = () => {
      this._scrollRafId = 0
      if (this._programmaticScroll || this._isRecentering || this._editing) return
      if (!this._dragging) this._recenterLoopIfNeeded()
      this._applySlotFromUserScroll(this._closestSlot(), false)
    }
    if (typeof requestAnimationFrame === 'function') {
      if (!this._scrollRafId) this._scrollRafId = requestAnimationFrame(updateFromScroll)
    } else {
      updateFromScroll()
    }
    if (!this._dragging) {
      clearTimeout(this._scrollSettleTimer)
      this._scrollSettleTimer = setTimeout(() => this._applySlotFromUserScroll(this._closestSlot(), true), 120)
    }
  }

  _onScrollEnd() {
    if (this._programmaticScroll) {
      const scroller = this.scrollerElement
      const maxTop = scroller ? Math.max(0, scroller.scrollHeight - scroller.clientHeight) : 0
      const expectedTop =
        this._programmaticTargetTop !== null && this._programmaticTargetTop !== undefined
          ? Math.min(this._programmaticTargetTop, maxTop)
          : null
      if (expectedTop === null || !scroller || Math.abs(scroller.scrollTop - expectedTop) <= 2) {
        this._finishProgrammaticScroll(true)
      }
      return
    }
    if (this._isRecentering || this._editing || this._dragging) return
    clearTimeout(this._scrollSettleTimer)
    this._applySlotFromUserScroll(this._closestSlot(), true)
  }

  _onScrollerWheel(event) {
    if (this.isDisabled || this.readOnly || this._editing || this.itemCount <= 0) return
    const itemHeight = this._getItemHeight()
    const deltaPx = event.deltaY * (event.deltaMode === 1 ? itemHeight : event.deltaMode === 2 ? itemHeight * 3 : 1)
    if (deltaPx === 0) return
    if (event.cancelable) event.preventDefault()

    let steps = 0
    if (event.isTrusted === false) {
      steps = Math.sign(deltaPx) * Math.max(1, Math.round(Math.abs(deltaPx) / itemHeight))
    } else {
      this._wheelAccumulator += deltaPx
      if (Math.abs(this._wheelAccumulator) >= 28) {
        steps = Math.trunc(this._wheelAccumulator / 28)
        this._wheelAccumulator -= steps * 28
      }
    }

    if (steps !== 0 && this.stepBy(steps, { emitEvents: true, commitChange: false, animate: true })) {
      clearTimeout(this._wheelChangeTimer)
      if (event.isTrusted === false) this._emit('change')
      else {
        this._wheelChangeTimer = setTimeout(() => {
          this._wheelAccumulator = 0
          this._emit('change')
        }, 180)
      }
    }
  }

  _onPointerDown(event) {
    if (this.isDisabled || this.readOnly || this._editing) return
    this._dragMoved = false
    this._dragStartY = event.clientY
    const scroller = this.scrollerElement
    if (event.pointerType !== 'mouse' || event.button !== 0 || !scroller) return
    this._dragPointerId = event.pointerId
    this._dragStartScrollTop = scroller.scrollTop
  }

  _onPointerMove(event) {
    if (this._dragPointerId === null || event.pointerId !== this._dragPointerId) return
    const scroller = this.scrollerElement
    if (!scroller) return
    const dy = event.clientY - this._dragStartY
    if (!this._dragMoved && Math.abs(dy) > 5) {
      this._dragMoved = true
      this._dragging = true
      this._gestureStartValue = this.value
      if (this._programmaticScroll) this._finishProgrammaticScroll(false)
      scroller.setPointerCapture?.(event.pointerId)
    }
    if (!this._dragging) return

    let nextTop = this._dragStartScrollTop - dy
    if (this.isLoopActive) {
      const cyclePx = this.itemCount * this._getItemHeight()
      const repeats = this.totalSlots / this.itemCount
      if (nextTop < cyclePx * 0.5) {
        nextTop += cyclePx
        this._dragStartScrollTop += cyclePx
      } else if (nextTop >= cyclePx * (repeats - 0.5)) {
        nextTop -= cyclePx
        this._dragStartScrollTop -= cyclePx
      }
    }
    scroller.scrollTop = Math.max(0, nextTop)
    this._applySlotFromUserScroll(this._closestSlot(), false)
  }

  _onPointerUp(event) {
    if (this._dragPointerId === null || event.pointerId !== this._dragPointerId) return
    const scroller = this.scrollerElement
    const wasDragging = this._dragging
    if (scroller && wasDragging) scroller.releasePointerCapture?.(event.pointerId)
    this._dragPointerId = null
    this._dragging = false
    if (wasDragging) {
      const slot = this._closestSlot()
      this._applySlotFromUserScroll(slot, true)
      this._syncScrollToSlot(this._closestSlot(), true)
      setTimeout(() => (this._dragMoved = false), 0)
    }
  }

  _onItemClick(event, slot, itemIndex) {
    if (this.isDisabled || this._editing) return
    if (this._dragMoved) {
      this._dragMoved = false
      return
    }
    const curIdx = this.selectedIndex
    const curSlot = this._activeVisualSlot(curIdx)
    if (slot === curSlot || itemIndex === curIdx) {
      if (!this.readOnly && !this.noTextInput) {
        event.stopPropagation()
        this.startEditing(null)
      }
      return
    }
    if (this.readOnly) return
    const delta = slot - curSlot
    this.stepBy(delta !== 0 && Math.abs(delta) <= this.itemCount ? delta : itemIndex - curIdx, {
      emitEvents: true,
      commitChange: true,
      animate: true,
    })
  }

  _jumpToIndex(idx) {
    if (idx === this.selectedIndex && !this._isExplicitEmpty) return
    this._rawValue = this.valueAtIndex(idx)
    this._syncFormState()
    this.requestUpdate()
    this._syncScrollToSlot(this.canonicalSlot, true)
    this._emit('input')
    this._emit('change')
  }

  _onHostKeyDown(event) {
    if (event[HANDLED_KEY] || this.isDisabled || this._editing) return
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [event.target]
    if (path.some((node) => node?.classList?.contains?.('direct-input'))) return
    event[HANDLED_KEY] = true
    if (this.readOnly) return

    const keySteps = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }
    if (event.key in keySteps) {
      event.preventDefault()
      return void this.stepBy(keySteps[event.key], { emitEvents: true, commitChange: true, animate: true })
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      return void this._jumpToIndex(event.key === 'Home' ? 0 : Math.max(0, this.itemCount - 1))
    }
    if (event.key === 'Enter' || event.key === 'F2') {
      if (!this.noTextInput) {
        event.preventDefault()
        this.startEditing(null)
      }
      return
    }
    if (!this.noTextInput && !event.ctrlKey && !event.metaKey && !event.altKey && event.key.length === 1) {
      if (/^[0-9.-]$/.test(event.key) || (this.isOptionsMode && /^\S$/.test(event.key))) {
        event.preventDefault()
        this.startEditing(event.key)
      }
    }
  }

  _onDirectInput(event) {
    this._editDraft = event.target.value
  }
  _onDirectBlur() {
    if (this._editing && !this._editCancel && !this._editCommitting) this.commitEditing({ restoreFocus: false })
  }

  _onDirectKeyDown(event) {
    event.stopPropagation()
    if (event.key === 'Enter') {
      event.preventDefault()
      if (event.isComposing || event.keyCode === 229) return
      if (this._lastCompositionEndAt !== null && Math.abs(event.timeStamp - this._lastCompositionEndAt) < 50) return
      this.commitEditing({ restoreFocus: true })
    } else if (event.key === 'Escape') {
      event.preventDefault()
      this.cancelEditing({ restoreFocus: true })
    }
  }

  _windowBounds() {
    return computeWindowBounds(this.totalSlots, this._windowCenterSlot)
  }

  _renderWheelItems(bounds = this._windowBounds()) {
    const count = this.itemCount
    if (count <= 0) return nothing
    const { winStart, winEnd } = bounds
    const selectedIdx = this.selectedIndex
    const sfx = this.suffix || this.unit || ''
    const items = []
    for (let slot = winStart; slot <= winEnd; slot++) {
      const idx = slot % count
      const isSelected = !this._isExplicitEmpty && idx === selectedIdx
      items.push(html`
        <div
          class="wheel-item ${isSelected ? 'selected' : ''}"
          part="item ${isSelected ? 'selected-item' : ''}"
          data-slot="${slot}"
          data-index="${idx}"
          aria-hidden="true"
          @click=${(e) => this._onItemClick(e, slot, idx)}>
          <span class="item-text">${this.labelAtIndex(idx)}</span>
          ${sfx ? html`<span class="item-suffix">${sfx}</span>` : nothing}
        </div>
      `)
    }
    return items
  }

  render() {
    const bounds = this._windowBounds()
    const trackStyles = bounds.useWindow
      ? {
          paddingTop: `calc(var(--_item-height) * ${bounds.winStart})`,
          paddingBottom: `calc(var(--_item-height) * ${Math.max(0, bounds.total - 1 - bounds.winEnd)})`,
        }
      : {}
    const rootClasses = {
      focused: Boolean(this._focused),
      editing: Boolean(this._editing),
      disabled: this.isDisabled,
      readonly: this.readOnly,
      error: this.error,
    }
    const { min, max, decimals } = this._rangeSpec()
    const ariaNow = this._isExplicitEmpty ? NaN : this.isOptionsMode ? this.selectedIndex : this.valueAsNumber
    const ariaLabel = this.ariaLabel || this.label || 'Scroll field'
    const sfx = this.suffix || this.unit || ''
    const captionText = this.error && this.errorText ? this.errorText : this.label || this.supportingText
    const captionEl = captionText ? html`<div class="caption" part="label">${captionText}</div>` : nothing
    const labelTop = this.labelPosition === 'top'
    const inputMode = this.isOptionsMode ? 'text' : decimals > 0 ? 'decimal' : 'numeric'
    const editorEl = this._editing
      ? html`<div class="editor-overlay" part="editor">
          <input
            class="direct-input"
            part="input"
            type="text"
            inputmode="${inputMode}"
            aria-label="Edit ${ariaLabel}"
            .value=${this._editDraft}
            @input=${this._onDirectInput}
            @compositionend=${(e) => (this._lastCompositionEndAt = e.timeStamp)}
            @keydown=${this._onDirectKeyDown}
            @blur=${this._onDirectBlur} />
          ${sfx ? html`<span class="editor-suffix">${sfx}</span>` : nothing}
        </div>`
      : nothing

    return html`
      <div
        class="root ${classMap(rootClasses)}"
        @focusin=${() => (this._focused = true)}
        @focusout=${(e) => {
          if (!e.relatedTarget || !this.renderRoot?.contains?.(e.relatedTarget)) this._focused = false
        }}>
        ${labelTop ? captionEl : nothing}
        <div
          id="spinbutton"
          class="spinbutton"
          part="spinbutton"
          role="spinbutton"
          tabindex="${this.isDisabled || this._editing ? -1 : 0}"
          aria-label="${ariaLabel}"
          aria-valuenow=${Number.isFinite(ariaNow) ? String(ariaNow) : nothing}
          aria-valuemin="${String(this.isOptionsMode ? 0 : min)}"
          aria-valuemax="${String(this.isOptionsMode ? Math.max(0, this.itemCount - 1) : max)}"
          aria-valuetext=${this.computedAriaValueText || nothing}
          aria-disabled="${this.isDisabled ? 'true' : 'false'}"
          aria-readonly="${this.readOnly ? 'true' : 'false'}"
          aria-invalid=${this.error ? 'true' : this.ariaInvalid || nothing}
          aria-required=${this.required ? 'true' : nothing}>
          <div class="selection-indicator" part="indicator"></div>
          <div
            class="scroller ${this._dragging ? 'dragging' : ''}"
            part="scroller"
            @wheel=${this._wheelListener}
            @scroll=${this._onScrollerScroll}
            @scrollend=${this._onScrollEnd}
            @scrollsnapchanging=${(e) => this._onSnapEvent(e, false)}
            @scrollsnapchange=${(e) => this._onSnapEvent(e, true)}
            @pointerdown=${this._onPointerDown}
            @pointermove=${this._onPointerMove}
            @pointerup=${this._onPointerUp}
            @pointercancel=${this._onPointerUp}>
            <div class="wheel-track" style=${styleMap(trackStyles)}>${this._renderWheelItems(bounds)}</div>
          </div>
          ${editorEl}
        </div>
        ${!labelTop ? captionEl : nothing}
      </div>
    `
  }
}

;(() => {
  requestUpdateOnAriaChange(ScrollField)
})()

if (!customElements.get('md-scroll-field')) customElements.define('md-scroll-field', ScrollField)
