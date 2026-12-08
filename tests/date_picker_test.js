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

const { DatePicker } = await import('../pickers/date-picker.js')
const { DateTimePickerDialog } = await import('../pickers/datetime-picker-dialog.js')
const { TextField } = await import('../text/text-field.js')

function parseTopLevelRules(styles) {
  const list = Array.isArray(styles) ? styles : [styles]
  const cssText = list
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

describe('md-date-picker year/month selection and scrolling', () => {
  const rules = parseTopLevelRules(DatePicker.styles)

  it('registers md-date-picker and md-datetime-picker-dialog custom elements', () => {
    assert.equal(globalThis.customElements.get('md-date-picker'), DatePicker)
    assert.equal(globalThis.customElements.get('md-datetime-picker-dialog'), DateTimePickerDialog)
  })

  it('styles year-list as a 3-column scroll container and sets scroll-initial-target on the selected year', () => {
    const yearList = rules.get('.year-list')
    assert.ok(yearList, 'expected .year-list rule')
    assert.equal(yearList['display'], 'grid')
    assert.equal(yearList['grid-template-columns'], 'repeat(3, 1fr)')
    assert.equal(yearList['position'], 'relative')
    assert.equal(yearList['overflow-y'], 'auto')
    assert.equal(yearList['overscroll-behavior'], 'contain')
    assert.equal(yearList['padding'], '4px')

    const selectedYear = rules.get('.year.selected')
    assert.ok(selectedYear, 'expected .year.selected rule')
    assert.equal(selectedYear['scroll-initial-target'], 'nearest')

    const monthList = rules.get('.month-list')
    assert.ok(monthList, 'expected .month-list rule')
    assert.equal(monthList['display'], 'grid')
    assert.equal(monthList['grid-template-columns'], 'repeat(3, 1fr)')
    assert.ok(
      rules.get('.month:hover:not(:disabled):not(.selected)'),
      'expected selected month hover specificity guard',
    )
  })

  it('parses YYYY-MM-DD values as local calendar dates without UTC off-by-one shift', () => {
    const picker = new DatePicker()
    picker.value = '2026-01-01'
    picker.updated(new Map([['value', '']]))
    assert.equal(picker.displayDate.getFullYear(), 2026)
    assert.equal(picker.displayDate.getMonth(), 0)
    assert.equal(picker.displayDate.getDate(), 1)

    picker.value = '2026-12-01'
    picker.updated(new Map([['value', '2026-01-01']]))
    assert.equal(picker.displayDate.getFullYear(), 2026)
    assert.equal(picker.displayDate.getMonth(), 11)
    assert.equal(picker.displayDate.getDate(), 1)

    assert.equal(picker._parseDate('2026-02-31'), null)
  })

  it('centers the selected year inside .year-list when entering year view', () => {
    const picker = new DatePicker()
    picker.displayDate = new Date(2026, 8, 1)

    const selectedEl = { offsetTop: 1460, clientHeight: 36 }
    const listEl = {
      clientHeight: 250,
      scrollTop: 0,
      querySelector(sel) {
        return sel === '.year.selected' ? selectedEl : null
      },
    }
    picker.renderRoot = {
      querySelector(sel) {
        return sel === '.year-list' ? listEl : null
      },
    }

    picker.toggleYearView()
    assert.equal(picker.view, 'year')
    picker.updated(new Map([['view', 'day']]))

    // 1460 - (250 - 36) / 2 = 1353
    assert.equal(listEl.scrollTop, 1353)
  })

  it('falls back to instant centered scrollIntoView when .year-list has zero clientHeight', () => {
    const picker = new DatePicker()
    const scrollCalls = []
    const selectedEl = {
      offsetTop: 0,
      clientHeight: 0,
      scrollIntoView(opts) {
        scrollCalls.push(opts)
      },
    }
    const listEl = {
      clientHeight: 0,
      scrollTop: 0,
      querySelector(sel) {
        return sel === '.year.selected' ? selectedEl : null
      },
    }
    picker.renderRoot = {
      querySelector(sel) {
        return sel === '.year-list' ? listEl : null
      },
    }

    picker.view = 'year'
    picker.updated(new Map([['view', 'day']]))

    assert.deepEqual(scrollCalls, [{ behavior: 'instant', block: 'center' }])
  })

  it('supports direct month and year switching without day-of-month overflow', () => {
    const picker = new DatePicker()
    picker.displayDate = new Date(2026, 2, 31) // Mar 31, 2026

    picker.prevMonth()
    assert.equal(picker.displayDate.getFullYear(), 2026)
    assert.equal(picker.displayDate.getMonth(), 1) // Feb, not Mar 3

    picker.displayDate = new Date(2026, 0, 31) // Jan 31, 2026
    picker.nextMonth()
    assert.equal(picker.displayDate.getFullYear(), 2026)
    assert.equal(picker.displayDate.getMonth(), 1) // Feb, not Mar 3

    picker.toggleMonthView()
    assert.equal(picker.view, 'month')
    picker.selectMonth(8) // September
    assert.equal(picker.view, 'day')
    assert.equal(picker.displayDate.getFullYear(), 2026)
    assert.equal(picker.displayDate.getMonth(), 8)

    picker.toggleView()
    assert.equal(picker.view, 'year')
    picker.selectYear(2025)
    assert.equal(picker.view, 'day')
    assert.equal(picker.displayDate.getFullYear(), 2025)
    assert.equal(picker.displayDate.getMonth(), 8)
  })

  it('respects min/max bounds for year range and month availability', () => {
    const picker = new DatePicker()
    picker.min = '2024-04-15'
    picker.max = '2026-09-10'
    picker.displayDate = new Date(2025, 5, 1)

    assert.deepEqual(picker._getYearRange(), { startYear: 2024, endYear: 2026 })
    assert.equal(picker.isMonthDisabled(2024, 2), true) // Mar 2024 < min
    assert.equal(picker.isMonthDisabled(2024, 3), false) // Apr 2024 overlaps min
    assert.equal(picker.isMonthDisabled(2026, 8), false) // Sep 2026 overlaps max
    assert.equal(picker.isMonthDisabled(2026, 9), true) // Oct 2026 > max

    // Single-sided extreme min or max bounds should clamp the unbounded side cleanly
    const farFutureMin = new DatePicker()
    farFutureMin.min = '2150-01-01'
    assert.deepEqual(farFutureMin._getYearRange(), { startYear: 2150, endYear: 2150 })

    const farPastMax = new DatePicker()
    farPastMax.max = '1850-12-31'
    assert.deepEqual(farPastMax._getYearRange(), { startYear: 1850, endYear: 1850 })

    // datetime-local min/max strings with time component should not disable boundary month
    const dtBounds = new DatePicker()
    dtBounds.min = '2026-05-31T09:00'
    dtBounds.max = '2026-08-01T17:30'
    assert.equal(dtBounds.isMonthDisabled(2026, 4), false) // May 2026 includes May 31
    assert.equal(dtBounds.isMonthDisabled(2026, 7), false) // Aug 2026 includes Aug 1
    assert.equal(dtBounds.isDateDisabled(new Date(2026, 4, 31)), false)

    // selectYear clamps month within bounded year's valid months
    const clamped = new DatePicker()
    clamped.min = '2024-04-15'
    clamped.max = '2026-03-15'
    clamped.displayDate = new Date(2025, 9, 1) // Oct 2025
    clamped.selectYear(2026)
    assert.equal(clamped.displayDate.getFullYear(), 2026)
    assert.equal(clamped.displayDate.getMonth(), 2) // Clamped to Mar 2026
    clamped.displayDate = new Date(2025, 0, 1) // Jan 2025
    clamped.selectYear(2024)
    assert.equal(clamped.displayDate.getFullYear(), 2024)
    assert.equal(clamped.displayDate.getMonth(), 3) // Clamped to Apr 2024
  })

  it('resets child date-picker view to day when DateTimePickerDialog opens', () => {
    const dialog = new DateTimePickerDialog()
    dialog.type = 'date'
    dialog.value = '2026-09-05'
    dialog.open = true

    const resetArgs = []
    dialog.renderRoot = {
      querySelector(sel) {
        if (sel === 'md-date-picker') {
          return {
            resetView(val) {
              resetArgs.push(val)
            },
          }
        }
        return null
      },
    }

    dialog.updated(new Map([['open', false]]))
    assert.deepEqual(resetArgs, ['2026-09-05'])
  })

  it('hides native webkit calendar indicator and blocks picker dialog when text-field is disabled or readOnly', async () => {
    const textRules = parseTopLevelRules(TextField.styles)
    const indicator = textRules.get('.input::-webkit-calendar-picker-indicator')
    assert.ok(indicator, 'expected ::-webkit-calendar-picker-indicator rule')
    assert.equal(indicator['display'], 'none')
    assert.equal(indicator['appearance'], 'none')

    const field = new TextField()
    field.type = 'date'
    field.disabled = true
    let showed = false
    field.renderRoot = {
      getElementById() {
        return {
          show() {
            showed = true
          },
        }
      },
    }
    await field.openPickerDialog()
    assert.equal(showed, false)
  })

  it('renders ARIA grid roles, full localized date labels, aria-current on today, and one roving tabindex="0" stop per view', () => {
    const picker = new DatePicker()
    const today = new Date()
    const yyyy = today.getFullYear()
    const mm = String(today.getMonth() + 1).padStart(2, '0')
    picker.value = `${yyyy}-${mm}-15`
    picker.updated(new Map([['value', '']]))

    const collectStrings = (val, out = []) => {
      if (!val) return out
      if (Array.isArray(val)) {
        for (const item of val) collectStrings(item, out)
        return out
      }
      if (typeof val === 'object' && Array.isArray(val.strings)) {
        out.push({ raw: val.strings.join('${}'), values: val.values })
        for (const v of val.values) collectStrings(v, out)
      }
      return out
    }

    // Day view
    const dayTemplates = collectStrings(picker.renderCalendar())
    const dayRaw = dayTemplates.map((t) => t.raw).join('\n')
    assert.match(dayRaw, /class="calendar" role="grid" aria-label=/)
    assert.match(dayRaw, /class="weekdays" role="row"/)
    assert.match(dayRaw, /class="weekday" role="columnheader"/)
    assert.match(dayRaw, /class="week" role="row"/)
    assert.match(dayRaw, /role="gridcell"/)

    const dayBtnTemplates = dayTemplates.filter((t) => t.raw.includes('data-date='))
    const dayTabZero = dayBtnTemplates.filter((t) => t.values.includes('0'))
    assert.equal(dayTabZero.length, 1, 'expected exactly one tabindex="0" stop in .days')
    assert.ok(
      dayBtnTemplates.some((t) => t.values.includes('date')),
      'expected aria-current="date" on today',
    )

    // Month view
    const monthTemplates = collectStrings(picker.renderMonthList()).filter((t) => t.raw.includes('data-month='))
    assert.equal(monthTemplates.length, 12)
    assert.equal(
      monthTemplates.filter((t) => t.values.includes('0')).length,
      1,
      'expected one tabindex="0" stop in .month-list',
    )

    // Year view
    const yearTemplates = collectStrings(picker.renderYearList()).filter((t) => t.raw.includes('data-year='))
    assert.ok(yearTemplates.length >= 201)
    assert.equal(
      yearTemplates.filter((t) => t.values.includes('0')).length,
      1,
      'expected one tabindex="0" stop in .year-list',
    )
  })

  it('supports 2D keyboard navigation and restores focus across day, month, and year view transitions', async () => {
    const picker = new DatePicker()
    picker.value = '2026-09-15'
    picker.updated(new Map([['value', '']]))

    const focusedSelectors = []
    Object.defineProperty(picker, 'updateComplete', {
      configurable: true,
      get: () => Promise.resolve(true),
    })
    picker.renderRoot = {
      querySelector(sel) {
        if (
          sel === '.days .day[tabindex="0"]' ||
          sel === '.month-list .month[tabindex="0"]' ||
          sel === '.year-list .year[tabindex="0"]'
        ) {
          return {
            offsetTop: 100,
            clientHeight: 36,
            focus() {
              focusedSelectors.push(sel)
            },
          }
        }
        if (sel === '.year-list') {
          return {
            clientHeight: 250,
            scrollTop: 0,
            querySelector() {
              return null
            },
          }
        }
        return null
      },
    }

    const key = (k, shiftKey = false) => ({
      key: k,
      shiftKey,
      preventDefault() {},
      stopPropagation() {},
    })

    await picker._handleCalendarKeydown(key('ArrowRight'))
    assert.equal(picker.formatDate(picker._focusedDate), '2026-09-16')
    await picker._handleCalendarKeydown(key('ArrowDown'))
    assert.equal(picker.formatDate(picker._focusedDate), '2026-09-23')
    await picker._handleCalendarKeydown(key('PageDown'))
    assert.equal(picker.formatDate(picker._focusedDate), '2026-10-23')
    assert.equal(picker.displayDate.getMonth(), 9)

    await picker.toggleYearView()
    assert.equal(picker.view, 'year')
    assert.equal(focusedSelectors.at(-1), '.year-list .year[tabindex="0"]')

    await picker._handleYearKeydown(key('ArrowUp'))
    assert.equal(picker._focusedYear, 2023)
    await picker.selectYear(2023)
    assert.equal(picker.view, 'day')
    assert.equal(focusedSelectors.at(-1), '.days .day[tabindex="0"]')

    await picker.toggleMonthView()
    assert.equal(picker.view, 'month')
    assert.equal(focusedSelectors.at(-1), '.month-list .month[tabindex="0"]')
    await picker._handleMonthKeydown(key('Escape'))
    assert.equal(picker.view, 'day')
    assert.equal(focusedSelectors.at(-1), '.days .day[tabindex="0"]')
  })

  it('emits cancelable composed cancel events on md-datetime-picker-dialog without duplicates and rolls back uncommitted edits', () => {
    const dialog = new DateTimePickerDialog()
    dialog.type = 'date'
    dialog.value = '2026-05-10'
    dialog.open = true
    dialog.updated(new Map([['open', false]]))

    const received = []
    dialog.addEventListener('cancel', (e) => {
      received.push({ composed: e.composed, cancelable: e.cancelable })
    })

    // Simulate uncommitted date selection followed by Escape (@cancel from inner md-dialog)
    dialog.handleDateChange({ target: { value: '2026-05-22' } })
    assert.equal(dialog.value, '2026-05-22')

    let innerPrevented = false
    dialog.handleDialogCancel({
      preventDefault() {
        innerPrevented = true
      },
    })
    assert.equal(innerPrevented, false)
    assert.equal(received.length, 1)
    assert.deepEqual(received[0], { composed: true, cancelable: true })
    assert.equal(dialog.value, '2026-05-10')

    // Re-open and test Cancel button click emits exactly one cancel event
    dialog.open = true
    dialog.updated(new Map([['open', false]]))
    dialog.cancel()
    assert.equal(received.length, 2)
    assert.equal(dialog.open, false)
  })

  it('computes contextual aria-label and aria-haspopup="dialog" on default md-text-field picker triggers', () => {
    const field = new TextField()
    field.type = 'date'
    assert.equal(field.getPickerTriggerLabel('Choose date'), 'Choose date')
    field.ariaLabel = 'Start Date'
    assert.equal(field.getPickerTriggerLabel('Choose date'), 'Choose date, Start Date')
    field.label = 'Birthday'
    assert.equal(field.getPickerTriggerLabel('Choose date'), 'Choose date, Birthday')
    assert.equal(field.getPickerTriggerLabel('Choose time'), 'Choose time, Birthday')
    assert.equal(field.getPickerTriggerLabel('Choose date and time'), 'Choose date and time, Birthday')

    field.readOnly = true
    const dateIcon = field.renderDefaultDateIcon()
    assert.ok(dateIcon.strings.join('').includes('aria-haspopup="dialog"'))
    assert.ok(dateIcon.values.includes('Choose date, Birthday'))
    assert.ok(dateIcon.values.includes(true), 'expected readOnly picker trigger to be disabled')
  })

  it('resets child time-picker on open, blocks confirm on invalid time input, and checks nested shadow containment for focus restoration', () => {
    const dialog = new DateTimePickerDialog()
    dialog.type = 'time'
    dialog.value = '09:30'
    dialog.open = true

    const resetCalls = []
    let timeValid = false
    const timePickerMock = {
      value: '09:30',
      resetView(val) {
        resetCalls.push(val)
      },
      validateInputs() {
        return timeValid
      },
    }
    const dialogRenderRoot = {
      contains(node) {
        return node === timePickerMock
      },
      querySelector(sel) {
        if (sel === 'md-time-picker') return timePickerMock
        return null
      },
    }
    dialog.renderRoot = dialogRenderRoot

    dialog.updated(new Map([['open', false]]))
    assert.deepEqual(resetCalls, ['09:30'])

    // Confirm is blocked while time-picker inputs are invalid
    let confirmed = false
    dialog.addEventListener('confirm', () => {
      confirmed = true
    })
    dialog.confirm()
    assert.equal(confirmed, false)
    assert.equal(dialog.open, true)

    // Once valid, confirm succeeds
    timeValid = true
    dialog.confirm()
    assert.equal(confirmed, true)
    assert.equal(dialog.open, false)

    // Nested shadow root containment check: inner child element inside child shadow root should NOT be captured as return focus,
    // and focus still inside a nested shadow root on close SHOULD restore focus to trigger.
    const prevDoc = globalThis.document
    let triggerFocused = false
    const triggerEl = {
      isConnected: true,
      focus() {
        triggerFocused = true
      },
      getRootNode() {
        return globalThis.document
      },
    }
    const nestedInnerEl = {
      getRootNode() {
        return { host: timePickerMock }
      },
    }

    try {
      globalThis.document = { body: {}, activeElement: nestedInnerEl }
      dialog._returnFocusEl = null
      dialog._captureReturnFocus()
      assert.equal(dialog._returnFocusEl, null, 'must not capture element inside nested dialog shadow root')

      globalThis.document = { body: {}, activeElement: triggerEl }
      dialog.show()
      assert.equal(dialog._returnFocusEl, triggerEl)

      // Simulate focus still sitting inside nested shadow tree when dialog finishes closing
      globalThis.document = { body: {}, activeElement: nestedInnerEl }
      dialog.handleDialogClosed()
      assert.equal(triggerFocused, true, 'expected focus restoration when active element is inside nested shadow tree')
    } finally {
      if (prevDoc === undefined) {
        delete globalThis.document
      } else {
        globalThis.document = prevDoc
      }
    }
  })
})
