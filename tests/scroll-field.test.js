/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { CSSResult, nothing } from 'lit'
import { ScrollField, ScrollFieldGroup } from '../text/scroll-field.js'
import { scrollFieldStyles, scrollFieldGroupStyles } from '../text/scroll-field-styles.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '..')

/**
 * Recursively renders a Lit TemplateResult (including classMap/styleMap directives)
 * into an HTML string in pure Node without requiring JSDOM.
 */
function renderTemplateToString(val) {
  if (val === null || val === undefined || val === nothing || typeof val === 'boolean') {
    return ''
  }
  if (Array.isArray(val)) {
    return val.map(renderTemplateToString).join('')
  }
  if (typeof val === 'object' && Array.isArray(val.strings) && Array.isArray(val.values)) {
    let out = ''
    for (let i = 0; i < val.strings.length; i++) {
      out += val.strings[i]
      if (i < val.values.length) {
        const v = val.values[i]
        if (v && typeof v === 'object' && '_$litDirective$' in v) {
          const arg = v.values?.[0]
          if (arg && typeof arg === 'object') {
            // Handle classMap and styleMap directive payloads
            const entries = Object.entries(arg)
            if (entries.every(([, entryVal]) => typeof entryVal === 'boolean')) {
              out += entries
                .filter(([, enabled]) => enabled)
                .map(([k]) => k)
                .join(' ')
            } else {
              out += entries
                .filter(([, styleVal]) => styleVal !== undefined && styleVal !== null)
                .map(([k, styleVal]) => `${k}:${styleVal}`)
                .join(';')
            }
          }
        } else if (typeof v === 'function') {
          out += '[handler]'
        } else {
          out += renderTemplateToString(v)
        }
      }
    }
    return out
  }
  return String(val)
}

function makeKeyEvent(key, extra = {}) {
  let prevented = false
  let stopped = false
  return {
    key,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    isComposing: false,
    keyCode: key === 'Enter' ? 13 : 0,
    timeStamp: 1000,
    ...extra,
    get defaultPrevented() {
      return prevented
    },
    get propagationStopped() {
      return stopped
    },
    preventDefault() {
      prevented = true
    },
    stopPropagation() {
      stopped = true
    },
    composedPath() {
      return extra.path || []
    },
  }
}

test('Custom elements and Lit CSSResult styles are properly defined', () => {
  assert.equal(customElements.get('md-scroll-field'), ScrollField)
  assert.equal(customElements.get('md-scroll-field-group'), ScrollFieldGroup)
  assert.equal(ScrollField.formAssociated, true)
  assert.equal(ScrollField.shadowRootOptions.delegatesFocus, true)

  assert.ok(scrollFieldStyles instanceof CSSResult, 'scrollFieldStyles must use Lit css tagged template')
  assert.ok(scrollFieldGroupStyles instanceof CSSResult, 'scrollFieldGroupStyles must use Lit css tagged template')
  assert.ok(ScrollField.styles.every((s) => s instanceof CSSResult))
  assert.ok(ScrollFieldGroup.styles.every((s) => s instanceof CSSResult))
})

test('File size & modularity rule: all scroll-field JS files are well under 1,000 lines', () => {
  const filesToCheck = [
    'text/scroll-field.js',
    'text/scroll-field-group.js',
    'text/scroll-field-helpers.js',
    'text/scroll-field-styles.js',
    'tests/scroll-field.test.js',
    'tests/scroll-field-browser.test.js',
  ]
  for (const relPath of filesToCheck) {
    const absPath = path.join(repoRoot, relPath)
    const content = fs.readFileSync(absPath, 'utf8')
    const lineCount = content.split(/\r?\n/).length
    assert.ok(lineCount < 1000, `${relPath} has ${lineCount} lines (must be < 1,000)`)
  }
})

test('Digit sizes: supports 1-2 (default + 1/2 aliases), 3, 4, and auto', () => {
  const el = new ScrollField()
  assert.equal(el.size, '1-2')
  assert.equal(el.normalizedSize, '1-2')

  el.size = '1'
  assert.equal(el.normalizedSize, '1-2')
  el.size = '2'
  assert.equal(el.normalizedSize, '1-2')

  el.size = '3'
  assert.equal(el.normalizedSize, '3')

  el.size = '4'
  assert.equal(el.normalizedSize, '4')

  el.size = 'auto'
  assert.equal(el.normalizedSize, 'auto')
})

test('Numeric range mode: min, max, step, decimal steps, pad formatting, and property order resilience', () => {
  const el = new ScrollField()
  assert.equal(el.min, 0)
  assert.equal(el.max, 99)
  assert.equal(el.step, 1)
  assert.equal(el.itemCount, 100)
  assert.equal(el.value, '0')
  assert.equal(el.valueAsNumber, 0)

  // Zero-padding formatting
  el.pad = 2
  el.value = 5
  assert.equal(el.value, '5')
  assert.equal(el.valueAsNumber, 5)
  assert.equal(el.formattedValue, '05')

  // Negative number zero-padding
  el.min = -10
  el.max = 10
  el.value = -5
  assert.equal(el.formattedValue, '-05')

  // Decimal step without IEEE-754 float drift
  const temp = new ScrollField()
  temp.min = 35
  temp.max = 42
  temp.step = 0.1
  temp.value = 35.3
  assert.equal(temp.value, '35.3')
  assert.equal(temp.formattedValue, '35.3')
  temp.stepBy(1)
  assert.equal(temp.value, '35.4')

  // Out-of-order assignment: setting 4-digit year value BEFORE max=2100
  const year = new ScrollField()
  year.value = '2026'
  year.min = 1900
  year.max = 2100
  year.size = '4'
  assert.equal(year.value, '2026')
  assert.equal(year.valueAsNumber, 2026)
  assert.equal(year.selectedIndex, 126)
})

test('Discrete options mode: array of strings, array of {value, label, ariaLabel}, and JSON attribute parsing', () => {
  const period = new ScrollField()
  period.options = ['AM', 'PM']
  assert.equal(period.isOptionsMode, true)
  assert.equal(period.itemCount, 2)
  assert.equal(period.value, 'AM')

  period.value = 'pm' // case-insensitive match
  assert.equal(period.value, 'PM')
  assert.equal(period.selectedIndex, 1)

  // Object options + JSON converter
  const unit = new ScrollField()
  const converter = ScrollField.properties.options.converter
  unit.options = converter.fromAttribute(
    '[{"value":"kg","label":"kg","ariaLabel":"kilograms"},{"value":"lb","label":"lb","ariaLabel":"pounds"}]',
  )
  unit.value = 'lb'
  assert.equal(unit.value, 'lb')
  assert.equal(unit.formattedValue, 'lb')
  assert.equal(unit.computedAriaValueText, 'pounds')

  // normalizedOptions caches result per options array reference
  const cachedFirst = unit.normalizedOptions
  unit._renderWheelItems()
  assert.strictEqual(unit.normalizedOptions, cachedFirst)
  unit.options = ['kg', 'lb', 'oz']
  assert.notStrictEqual(unit.normalizedOptions, cachedFirst)
  assert.equal(unit.normalizedOptions.length, 3)
})

test('Finite vs Looping (loop) scroll math, wrap-around, and virtual windowing', () => {
  // Finite mode clamps at min and max without firing spurious events
  const finite = new ScrollField()
  finite.min = 0
  finite.max = 59
  finite.value = 0

  let inputCount = 0
  let changeCount = 0
  finite.addEventListener('input', () => inputCount++)
  finite.addEventListener('change', () => changeCount++)

  assert.equal(finite.stepBy(-1, { emitEvents: true, commitChange: true }), false)
  assert.equal(finite.value, '0')
  assert.equal(inputCount, 0)
  assert.equal(changeCount, 0)

  assert.equal(finite.stepBy(1, { emitEvents: true, commitChange: true }), true)
  assert.equal(finite.value, '1')
  assert.equal(inputCount, 1)
  assert.equal(changeCount, 1)

  finite.value = 59
  assert.equal(finite.stepBy(1, { emitEvents: true, commitChange: true }), false)
  assert.equal(finite.value, '59')

  // Looping mode wraps seamlessly 0 <-> 59 and triples slots
  const looping = new ScrollField()
  looping.min = 0
  looping.max = 59
  looping.pad = 2
  looping.loop = true
  looping.value = 0

  assert.equal(looping.isLoopActive, true)
  assert.equal(looping.totalSlots, 180)
  assert.equal(looping.canonicalSlot, 60)

  // Step backward from 00 -> wraps to 59
  assert.equal(looping.stepBy(-1, { emitEvents: true, commitChange: true }), true)
  assert.equal(looping.value, '59')
  assert.equal(looping.formattedValue, '59')

  // Step forward from 59 -> wraps back to 00
  assert.equal(looping.stepBy(1, { emitEvents: true, commitChange: true }), true)
  assert.equal(looping.value, '0')
  assert.equal(looping.formattedValue, '00')

  // Verify recenter helper brings outer copy scrollTop back to canonical middle copy
  const mockScroller = { scrollTop: 5 * 48, style: { scrollBehavior: '' } }
  Object.defineProperty(looping, 'scrollerElement', { get: () => mockScroller })
  looping._getItemHeight = () => 48
  looping._recenterLoopIfNeeded()
  assert.equal(mockScroller.scrollTop, (60 + 5) * 48)

  // Verify large 4-digit looping range uses virtual windowing (< 250 rendered items instead of 30,000)
  const big = new ScrollField()
  big.size = '4'
  big.min = 0
  big.max = 9999
  big.loop = true
  big.value = 2026
  big._windowCenterSlot = big.canonicalSlot
  const items = big._renderWheelItems()
  assert.equal(big.totalSlots, 30000)
  assert.ok(items.length <= 205, `Expected windowed item count <= 205, got ${items.length}`)
})

test('Looping consecutive steps, outer-copy clicks, and pointer drag release avoid reverse spin and races', () => {
  // 1. Consecutive upward steps across 12 -> 1 -> 2 advance monotonically without spinning backwards
  const hours = new ScrollField()
  hours.min = 1
  hours.max = 12
  hours.loop = true
  hours.value = 12 // curIdx = 11, canonicalSlot = 23

  const scrollCalls = []
  const mockScroller = {
    scrollTop: 23 * 48,
    style: { scrollBehavior: '' },
    scrollTo({ top, behavior }) {
      scrollCalls.push({ top, behavior })
      this.scrollTop = top
    },
  }
  Object.defineProperty(hours, 'scrollerElement', { get: () => mockScroller })
  hours._getItemHeight = () => 48

  hours.stepBy(1, { emitEvents: true, commitChange: true, animate: true })
  assert.equal(hours.value, '1')
  assert.deepEqual(scrollCalls.at(-1), { top: 24 * 48, behavior: 'smooth' })

  // Second consecutive step before recenter advances 24 -> 25 (not backwards to 13)
  hours.stepBy(1, { emitEvents: true, commitChange: true, animate: true })
  assert.equal(hours.value, '2')
  assert.deepEqual(scrollCalls.at(-1), { top: 25 * 48, behavior: 'smooth' })

  // Clicking adjacent slot 26 while resting at outer copy slot 25 advances +1 to slot 26
  hours._finishProgrammaticScroll(false)
  hours._onItemClick({ stopPropagation() {} }, 26, 2)
  assert.equal(hours.value, '3')
  assert.deepEqual(scrollCalls.at(-1), { top: 26 * 48, behavior: 'smooth' })

  // Settling programmatic scroll strictly recenters outer copy (slot 26 -> middle copy slot 14)
  hours._finishProgrammaticScroll(true)
  assert.equal(mockScroller.scrollTop, 14 * 48)

  // Stepping past outer boundary (slot 35 -> +1) shifts synchronously into middle copy before smooth scroll
  hours._rawValue = '12'
  mockScroller.scrollTop = 35 * 48
  hours.stepBy(1, { emitEvents: true, commitChange: true, animate: true })
  assert.equal(hours.value, '1')
  assert.deepEqual(scrollCalls.at(-1), { top: 24 * 48, behavior: 'smooth' })
  hours._finishProgrammaticScroll(true)

  // 2. Consecutive downward steps across 00 -> 59 -> 58 step 60 -> 59 -> 58 without reverse spin
  const mins = new ScrollField()
  mins.min = 0
  mins.max = 59
  mins.loop = true
  mins.value = 0
  const minScrollCalls = []
  const minScroller = {
    scrollTop: 60 * 48,
    style: { scrollBehavior: '' },
    scrollTo({ top, behavior }) {
      minScrollCalls.push({ top, behavior })
      this.scrollTop = top
    },
  }
  Object.defineProperty(mins, 'scrollerElement', { get: () => minScroller })
  mins._getItemHeight = () => 48

  mins.stepBy(-1, { emitEvents: true, commitChange: true, animate: true })
  assert.equal(mins.value, '59')
  assert.deepEqual(minScrollCalls.at(-1), { top: 59 * 48, behavior: 'smooth' })

  mins.stepBy(-1, { emitEvents: true, commitChange: true, animate: true })
  assert.equal(mins.value, '58')
  assert.deepEqual(minScrollCalls.at(-1), { top: 58 * 48, behavior: 'smooth' })
  mins._finishProgrammaticScroll(true)
  assert.equal(minScroller.scrollTop, (60 + 58) * 48)

  // 3. Non-drag pointer click does not leave stale _gestureStartValue for subsequent native scrolls
  let changeEvents = 0
  mins.addEventListener('change', () => changeEvents++)
  mins._onPointerDown({ pointerType: 'mouse', button: 0, pointerId: 1, clientY: 100 })
  mins._onPointerUp({ pointerId: 1 })
  assert.equal(mins._gestureStartValue, null)

  // Settled scroll without value change does not emit spurious change
  mins._applySlotFromUserScroll(60 + 58, true)
  assert.equal(changeEvents, 0)

  // 4. Mouse drag released inside outer loop copy with sub-pixel offset recenters BEFORE smooth snap
  minScrollCalls.length = 0
  mins._onPointerDown({ pointerType: 'mouse', button: 0, pointerId: 2, clientY: 100 })
  mins._onPointerMove({ pointerId: 2, clientY: 80 })
  assert.equal(mins._dragging, true)
  // Place scroller in copy 0 (slot 5) with +18px sub-pixel offset
  minScroller.scrollTop = 5 * 48 + 18
  mins._onPointerUp({ pointerId: 2 })
  assert.equal(mins.value, '5')
  assert.deepEqual(minScrollCalls.at(-1), { top: (60 + 5) * 48, behavior: 'smooth' })
  assert.equal(mins._programmaticTargetTop, (60 + 5) * 48)
  mins._finishProgrammaticScroll(false)
})

test('Spinbutton ARIA attributes & keyboard navigation (ArrowUp/Down, PageUp/Down, Home/End)', () => {
  const el = new ScrollField()
  el.min = 0
  el.max = 100
  el.step = 5
  el.value = 25
  el.label = 'Target Speed'
  el.unit = 'km/h'

  const htmlOut = renderTemplateToString(el.render())
  assert.match(htmlOut, /role="spinbutton"/)
  assert.match(htmlOut, /aria-label="Target Speed"/)
  assert.match(htmlOut, /aria-valuenow="?25"?/)
  assert.match(htmlOut, /aria-valuemin="0"/)
  assert.match(htmlOut, /aria-valuemax="100"/)
  assert.match(htmlOut, /aria-valuetext="?25 km\/h"?/)
  assert.match(htmlOut, /aria-disabled="false"/)
  assert.match(htmlOut, /aria-readonly="false"/)

  // ArrowUp -> +1 step (30)
  const up = makeKeyEvent('ArrowUp')
  el._onHostKeyDown(up)
  assert.equal(up.defaultPrevented, true)
  assert.equal(el.value, '30')

  // ArrowDown -> -1 step (25)
  el._onHostKeyDown(makeKeyEvent('ArrowDown'))
  assert.equal(el.value, '25')

  // PageUp -> +10 steps (75)
  el._onHostKeyDown(makeKeyEvent('PageUp'))
  assert.equal(el.value, '75')

  // PageDown -> -10 steps (25)
  el._onHostKeyDown(makeKeyEvent('PageDown'))
  assert.equal(el.value, '25')

  // End -> max (100)
  el._onHostKeyDown(makeKeyEvent('End'))
  assert.equal(el.value, '100')

  // Home -> min (0)
  el._onHostKeyDown(makeKeyEvent('Home'))
  assert.equal(el.value, '0')
})

test('Wheel interaction steps value and dispatches input + change', () => {
  const el = new ScrollField()
  el.min = 0
  el.max = 59
  el.loop = true
  el.value = 0

  const events = []
  el.addEventListener('input', () => events.push('input'))
  el.addEventListener('change', () => events.push('change'))

  let prevented = false
  el._onScrollerWheel({
    deltaY: -48,
    deltaMode: 0,
    cancelable: true,
    isTrusted: false,
    preventDefault() {
      prevented = true
    },
  })

  assert.equal(prevented, true)
  assert.equal(el.value, '59')
  assert.deepEqual(events, ['input', 'change'])

  // Trusted discrete mouse-wheel notches step exactly +/-1 (including on 2- and 4-item looping wheels)
  const twoOpt = new ScrollField()
  twoOpt.options = ['AM', 'PM']
  twoOpt.loop = true
  twoOpt.value = 'AM'
  twoOpt._onScrollerWheel({ deltaY: 120, deltaMode: 0, cancelable: true, isTrusted: true, preventDefault() {} })
  assert.equal(twoOpt.value, 'PM')
  twoOpt._onScrollerWheel({ deltaY: 100, deltaMode: 0, cancelable: true, isTrusted: true, preventDefault() {} })
  assert.equal(twoOpt.value, 'AM')
  twoOpt._onScrollerWheel({ deltaY: 3, deltaMode: 1, cancelable: true, isTrusted: true, preventDefault() {} })
  assert.equal(twoOpt.value, 'PM')
  clearTimeout(twoOpt._wheelChangeTimer)

  // Trusted smooth trackpad accumulates against itemHeight (48px) and resets on direction reversal
  const padField = new ScrollField()
  padField.min = 0
  padField.max = 20
  padField.value = 10
  padField._onScrollerWheel({ deltaY: 30, deltaMode: 0, cancelable: true, isTrusted: true, preventDefault() {} })
  assert.equal(padField.value, '10')
  assert.equal(padField._wheelAccumulator, 30)
  // Reversing direction clears positive remainder before accumulating negative delta
  padField._onScrollerWheel({ deltaY: -20, deltaMode: 0, cancelable: true, isTrusted: true, preventDefault() {} })
  assert.equal(padField.value, '10')
  assert.equal(padField._wheelAccumulator, -20)
  padField._onScrollerWheel({ deltaY: -30, deltaMode: 0, cancelable: true, isTrusted: true, preventDefault() {} })
  assert.equal(padField.value, '9')
  assert.equal(padField._wheelAccumulator, -2)
  clearTimeout(padField._wheelChangeTimer)

  // Fast single-frame mouse drag larger than cyclePx wraps cleanly across multiple cycles on a 2-option loop wheel
  const fastDrag = new ScrollField()
  fastDrag.options = ['AM', 'PM']
  fastDrag.loop = true
  fastDrag.value = 'AM' // totalSlots = 10, cyclePx = 96
  const fastScroller = { scrollTop: 4 * 48, style: { scrollBehavior: '' } }
  Object.defineProperty(fastDrag, 'scrollerElement', { get: () => fastScroller })
  fastDrag._getItemHeight = () => 48
  fastDrag._onPointerDown({ pointerType: 'mouse', button: 0, pointerId: 3, clientY: 100 })
  fastDrag._onPointerMove({ pointerId: 3, clientY: 400 }) // dy = +300 (> 3 cycles)
  assert.ok(fastScroller.scrollTop >= 48 && fastScroller.scrollTop < 4.5 * 96, `scrollTop=${fastScroller.scrollTop}`)
  fastDrag._onPointerUp({ pointerId: 3 })
})

test('Direct text input: click/digit opens editor, Enter/blur clamps & snaps, Escape cancels, IME-safe', () => {
  const el = new ScrollField()
  el.min = 10
  el.max = 100
  el.step = 5
  el.value = 25

  const events = []
  el.addEventListener('input', () => events.push(`input:${el.value}`))
  el.addEventListener('change', () => events.push(`change:${el.value}`))

  // 1. Clicking center item enters editing mode with formattedValue
  el._onItemClick({ stopPropagation() {} }, el.canonicalSlot, el.selectedIndex)
  assert.equal(el.editing, true)
  assert.equal(el._editDraft, '25')
  const editHtml = renderTemplateToString(el.render())
  assert.match(editHtml, /class="direct-input"/)
  assert.match(editHtml, /inputmode="numeric"/)

  // 2. Typing "43" and pressing IME-composing Enter does NOT commit prematurely
  el._onDirectInput({ target: { value: '43' } })
  el._onDirectKeyDown(makeKeyEvent('Enter', { isComposing: true }))
  assert.equal(el.editing, true)
  el._onDirectKeyDown(makeKeyEvent('Enter', { keyCode: 229 }))
  assert.equal(el.editing, true)

  // 3. Real Enter commits and snaps 43 -> 45 (nearest step of 5), firing input & change
  el._onDirectKeyDown(makeKeyEvent('Enter'))
  assert.equal(el.editing, false)
  assert.equal(el.value, '45')
  assert.deepEqual(events, ['input:45', 'change:45'])

  // 4. Typing digit key on focused spinbutton opens editing with that digit, Escape cancels
  el._onHostKeyDown(makeKeyEvent('9'))
  assert.equal(el.editing, true)
  assert.equal(el._editDraft, '9')
  el._onDirectInput({ target: { value: '99' } })
  el._onDirectKeyDown(makeKeyEvent('Escape'))
  assert.equal(el.editing, false)
  assert.equal(el.value, '45') // unchanged!
  assert.equal(events.length, 2) // no new events!

  // 5. Blur commits & clamps out-of-range value (999 -> 100)
  el.startEditing('999')
  el._onDirectBlur()
  assert.equal(el.editing, false)
  assert.equal(el.value, '100')
  assert.deepEqual(events, ['input:45', 'change:45', 'input:100', 'change:100'])

  // 6. Options mode prefix text matching ('p' -> 'PM')
  const period = new ScrollField()
  period.options = ['AM', 'PM']
  period.value = 'AM'
  period.startEditing('p')
  period.commitEditing()
  assert.equal(period.value, 'PM')

  // 7. readonly and no-text-input prevent opening editor
  el.readOnly = true
  assert.equal(el.startEditing(), false)
  el.readOnly = false
  el.noTextInput = true
  assert.equal(el.startEditing(), false)
})

test('Form-associated lifecycle: setFormValue, formResetCallback, formStateRestoreCallback, fieldset disabled', () => {
  const el = new ScrollField()
  let recordedFormValue = undefined
  let recordedValidity = null
  el._internals = {
    setFormValue(v) {
      recordedFormValue = v
    },
    setValidity(flags) {
      recordedValidity = flags
    },
    checkValidity() {
      return !recordedValidity || Object.keys(recordedValidity).length === 0
    },
  }
  el._supportsFormInternals = true

  el.setAttribute('value', '42')
  el.connectedCallback()
  assert.equal(el.value, '42')
  assert.equal(recordedFormValue, '42')

  el.value = '77'
  assert.equal(recordedFormValue, '77')

  // formDisabledCallback disables without mutating host disabled attribute
  el.formDisabledCallback(true)
  assert.equal(el.isDisabled, true)
  assert.equal(el.disabled, false)
  assert.equal(recordedFormValue, null)

  el.formDisabledCallback(false)
  assert.equal(el.isDisabled, false)
  assert.equal(recordedFormValue, '77')

  // formResetCallback cancels active editing and restores initial attribute value
  el.startEditing('99')
  assert.equal(el.editing, true)
  el.formResetCallback()
  assert.equal(el.editing, false)
  el._onDirectBlur()
  assert.equal(el.value, '42')
  assert.equal(recordedFormValue, '42')

  // Dynamic min/max/options updates sync form state in willUpdate
  el.min = 50
  el.willUpdate(new Map([['min', 0]]))
  assert.equal(el.value, '50')
  assert.equal(recordedFormValue, '50')

  el.options = ['AM', 'PM']
  el.willUpdate(new Map([['options', null]]))
  assert.equal(el.value, 'AM')
  assert.equal(recordedFormValue, 'AM')
  el.options = null
  el.min = 0
  el.willUpdate(
    new Map([
      ['options', ['AM', 'PM']],
      ['min', 50],
    ]),
  )

  // formStateRestoreCallback restores saved state
  el.formStateRestoreCallback('64')
  assert.equal(el.value, '64')

  // Required + explicit empty triggers valueMissing validity and omits aria-valuenow/aria-valuetext
  el.min = 10
  el.suffix = 'spm'
  el.required = true
  el.value = ''
  assert.equal(Number.isNaN(el.valueAsNumber), true)
  assert.equal(el.computedAriaValueText, '')
  assert.doesNotMatch(renderTemplateToString(el.render()), /aria-valuenow="?0"?/)
  assert.equal(el.checkValidity(), false)
  assert.deepEqual(recordedValidity, { valueMissing: true })

  // Options mode required + explicit empty also yields empty computedAriaValueText
  el.options = [{ value: 'kg', label: 'kg', ariaLabel: 'kilograms' }]
  assert.equal(el.computedAriaValueText, '')
  el.options = null
  el.suffix = ''

  const elReverse = new ScrollField()
  let reverseValidity = {}
  elReverse._internals = {
    setFormValue() {},
    setValidity(flags) {
      reverseValidity = flags
    },
    checkValidity() {
      return !reverseValidity || Object.keys(reverseValidity).length === 0
    },
  }
  elReverse._supportsFormInternals = true
  elReverse.value = ''
  elReverse.required = true
  assert.equal(elReverse.value, '')
  assert.equal(elReverse.checkValidity(), false)
  assert.deepEqual(reverseValidity, { valueMissing: true })
})
