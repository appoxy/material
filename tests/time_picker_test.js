/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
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

const { TimePicker } = await import('../pickers/time-picker.js')

const rootDir = path.resolve(import.meta.dirname, '..')

function collectTemplateStrings(value, out = []) {
  if (!value) return out
  if (Array.isArray(value)) {
    for (const item of value) collectTemplateStrings(item, out)
    return out
  }
  if (typeof value === 'object' && Array.isArray(value.strings)) {
    out.push(value.strings.join('${}'))
    if (Array.isArray(value.values)) {
      for (const v of value.values) collectTemplateStrings(v, out)
    }
  } else if (typeof value === 'string') {
    out.push(value)
  }
  return out
}

describe('md-time-picker accessibility, dual-mode input, and 24-hour dial', () => {
  it('registers md-time-picker and lazy-loads text-field without static import', () => {
    assert.equal(globalThis.customElements.get('md-time-picker'), TimePicker)
    const src = fs.readFileSync(path.join(rootDir, 'pickers/time-picker.js'), 'utf8')
    assert.doesNotMatch(src, /^import\s+['"]\.\.\/text\/text-field\.js['"]/m)
    assert.match(src, /import\(['"]\.\.\/text\/text-field\.js['"]\)/)
  })

  it('uses native <button type="button"> controls, role="slider" clock-face, and :focus-visible styles', () => {
    const picker = new TimePicker()
    picker.value = '09:30'
    picker.updated(new Map([['value', '00:00']]))

    const joined = collectTemplateStrings(picker.render()).join('\n')
    assert.match(joined, /<button[\s\S]*?type="button"[\s\S]*?class="time-part/)
    assert.match(joined, /<button[\s\S]*?type="button"[\s\S]*?class="period/)
    assert.doesNotMatch(joined, /<span class="time-part/)
    assert.doesNotMatch(joined, /<div class="period /)
    assert.match(joined, /class="clock-face"[\s\S]*?tabindex="0"[\s\S]*?role="slider"/)
    assert.match(joined, /<md-icon-button[\s\S]*?class="mode-toggle"[\s\S]*?aria-label=/)

    const cssText = [TimePicker.styles]
      .flat()
      .map((s) => s.cssText)
      .join('\n')
    assert.match(cssText, /\.time-part:focus-visible/)
    assert.match(cssText, /\.clock-face:focus-visible/)
    assert.match(cssText, /\.period:focus-visible/)
  })

  it('handles keyboard navigation on role="slider" clock dial and dispatches input/change events', () => {
    const picker = new TimePicker()
    picker.value = '09:30'
    picker.updated(new Map([['value', '00:00']]))

    const events = []
    picker.addEventListener('input', () => events.push(`input:${picker.value}`))
    picker.addEventListener('change', () => events.push(`change:${picker.value}`))

    const makeKey = (key) => ({
      key,
      prevented: false,
      preventDefault() {
        this.prevented = true
      },
    })

    // Hour slider stepping in 12h mode (AM)
    let ev = makeKey('ArrowRight')
    picker.handleClockKeydown(ev)
    assert.equal(ev.prevented, true)
    assert.equal(picker.value, '10:30')

    ev = makeKey('PageUp')
    picker.handleClockKeydown(ev)
    assert.equal(picker.value, '01:30') // 10 AM + 3 = 1 AM

    ev = makeKey('Home')
    picker.handleClockKeydown(ev)
    assert.equal(picker.value, '01:30') // 1 AM (min 12h value)

    ev = makeKey('End')
    picker.handleClockKeydown(ev)
    assert.equal(picker.value, '00:30') // 12 AM (max 12h value)

    // Enter advances view from hour to minute
    ev = makeKey('Enter')
    picker.handleClockKeydown(ev)
    assert.equal(picker.view, 'minute')

    // Minute slider stepping
    picker.handleClockKeydown(makeKey('ArrowUp'))
    assert.equal(picker.value, '00:31')
    picker.handleClockKeydown(makeKey('PageDown'))
    assert.equal(picker.value, '00:26')
    picker.handleClockKeydown(makeKey('Home'))
    assert.equal(picker.value, '00:00')
    picker.handleClockKeydown(makeKey('End'))
    assert.equal(picker.value, '00:59')

    assert.ok(events.includes('input:10:30'))
    assert.ok(events.includes('change:10:30'))
  })

  it('renders 24-stop hour selector (00..23) and selects inner/outer ring stops in 24h format', () => {
    const picker = new TimePicker()
    picker.format = 24
    picker.value = '14:15'
    picker.updated(
      new Map([
        ['format', 12],
        ['value', '00:00'],
      ]),
    )

    const nums = picker.getHourNumbers()
    assert.equal(nums.length, 24)
    assert.deepEqual(
      nums.map((n) => n.label),
      Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0')),
    )
    const selected = nums.filter((n) => n.selected)
    assert.equal(selected.length, 1)
    assert.equal(selected[0].label, '14')
    assert.equal(selected[0].inner, true)
    assert.equal(picker.getHandRadius(), 64)

    picker.value = '03:15'
    picker.updated(new Map([['value', '14:15']]))
    assert.equal(picker.getHandRadius(), 100)

    // Pointer selection on 256x256 clock face (center at 128, 128)
    picker.renderRoot = {
      querySelector(sel) {
        if (sel === '.clock-face') {
          return {
            getBoundingClientRect: () => ({ left: 0, top: 0, width: 256, height: 256 }),
          }
        }
        return null
      },
    }

    // Outer ring top (00:15): x = 128, y = 28 (dist = 100 >= 82, angle = 0)
    picker.setClockTimeFromEvent({ clientX: 128, clientY: 28 })
    assert.equal(picker.value, '00:15')

    // Inner ring right 3 o'clock (15:15): x = 128 + 60, y = 128 (dist = 60 < 82, base = 3 -> 15)
    picker.setClockTimeFromEvent({ clientX: 188, clientY: 128 })
    assert.equal(picker.value, '15:15')

    // Keyboard Home / End in 24h mode
    const noopKey = (key) => ({ key, preventDefault() {} })
    picker.handleClockKeydown(noopKey('Home'))
    assert.equal(picker.value, '00:15')
    picker.handleClockKeydown(noopKey('End'))
    assert.equal(picker.value, '23:15')
  })

  it('validates numeric Hour and Minute inputs in input mode and toggles focus cleanly', async () => {
    const picker = new TimePicker()
    picker.value = '09:05'
    picker.format = 12
    picker.updated(new Map([['value', '00:00']]))

    let focusedSelector = null
    const hourFieldMock = {
      updateComplete: Promise.resolve(true),
      focus() {
        focusedSelector = '.hour-input'
      },
    }
    const clockFaceMock = {
      focus() {
        focusedSelector = '.clock-face'
      },
    }
    Object.defineProperty(picker, 'updateComplete', {
      configurable: true,
      get: () => Promise.resolve(true),
    })
    picker.renderRoot = {
      querySelector(sel) {
        if (sel === '.hour-input') return hourFieldMock
        if (sel === '.clock-face') return clockFaceMock
        return null
      },
    }

    await picker.toggleInputMode()
    assert.equal(picker.inputMode, 'input')
    assert.equal(focusedSelector, '.hour-input')

    // Out-of-range hour in 12h mode (13) sets _hourError without corrupting value
    picker.handleHourInput({ target: { value: '13' } })
    assert.equal(picker._hourError, true)
    assert.equal(picker.value, '09:05')

    // Valid hour in 12h mode (7 AM -> 07:05), formatted to '07' on blur
    picker.handleHourInput({ target: { value: '7' } })
    assert.equal(picker._hourError, false)
    assert.equal(picker.value, '07:05')
    picker.handleHourBlur()
    assert.equal(picker._hourInput, '07')

    // Switch period to PM -> 19:05
    picker.setPeriod('PM')
    assert.equal(picker.value, '19:05')

    // Out-of-range minute (60) sets _minuteError without corrupting value
    picker.handleMinuteInput({ target: { value: '60' } })
    assert.equal(picker._minuteError, true)
    assert.equal(picker.value, '19:05')

    // Valid minute (45) -> 19:45
    picker.handleMinuteInput({ target: { value: '45' } })
    assert.equal(picker._minuteError, false)
    assert.equal(picker.value, '19:45')

    // Toggle back to dial mode focuses clock-face
    await picker.toggleInputMode()
    assert.equal(picker.inputMode, 'dial')
    assert.equal(focusedSelector, '.clock-face')
  })

  it('stops inner input/change propagation, avoids no-op updates, and clears _suppressInputSync cleanly', () => {
    const picker = new TimePicker()
    picker.value = '07:05'
    picker.format = 12
    picker.inputMode = 'input'
    picker.updated(new Map([['value', '00:00']]))

    const emitted = []
    picker.addEventListener('input', () => emitted.push(`input:${picker.value}`))
    picker.addEventListener('change', () => emitted.push(`change:${picker.value}`))

    const makeEvent = (value) => ({
      target: { value },
      stopped: false,
      stopPropagation() {
        this.stopped = true
      },
    })

    // Invalid and empty inputs stop propagation and emit no picker events
    const invalidEv = makeEvent('99')
    picker.handleHourInput(invalidEv)
    assert.equal(invalidEv.stopped, true)
    assert.equal(picker._hourError, true)
    assert.deepEqual(emitted, [])

    const emptyEv = makeEvent('')
    picker.handleHourInput(emptyEv)
    assert.equal(emptyEv.stopped, true)
    assert.equal(picker._hourError, false)
    assert.deepEqual(emitted, [])

    // Equivalent edit ('07' -> '7') stops propagation, emits no no-op event, and does not poison subsequent sync
    const equivEv = makeEvent('7')
    picker.handleHourInput(equivEv)
    assert.equal(equivEv.stopped, true)
    assert.equal(picker.value, '07:05')
    assert.deepEqual(emitted, [])
    picker.updated(new Map()) // render triggered by _hourInput change without value change

    // Subsequent external value change must still sync _hourInput
    picker.value = '15:20'
    picker.updated(new Map([['value', '07:05']]))
    assert.equal(picker._hourInput, '03')
    assert.equal(picker._minuteInput, '20')
    assert.equal(picker.period, 'PM')

    // Change handlers also stop inner propagation
    const changeEv = makeEvent('4')
    picker.handleHourChange(changeEv)
    assert.equal(changeEv.stopped, true)
    assert.equal(picker.value, '16:20')

    const minChangeEv = makeEvent('25')
    picker.handleMinuteChange(minChangeEv)
    assert.equal(minChangeEv.stopped, true)
    assert.equal(picker.value, '16:25')
  })

  it('validates input fields via validateInputs() and clears stale state via resetView()', () => {
    const picker = new TimePicker()
    picker.value = '09:30'
    picker.inputMode = 'input'
    picker.view = 'minute'
    picker.updated(new Map([['value', '00:00']]))

    const focused = []
    picker.renderRoot = {
      querySelector(sel) {
        if (sel === '.hour-input' || sel === '.minute-input') {
          return {
            focus() {
              focused.push(sel)
            },
          }
        }
        return null
      },
    }

    // Rejects negative zero ('-0') in both 24h hour and minute parsers
    picker.format = 24
    assert.equal(picker._parseHourString('-0'), null)
    assert.equal(picker._parseMinuteString('-0'), null)
    picker.format = 12

    // Invalid hour blocks validateInputs and focuses .hour-input
    picker.handleHourInput({ target: { value: '99' } })
    assert.equal(picker.validateInputs(), false)
    assert.equal(picker._hourError, true)
    assert.equal(focused.at(-1), '.hour-input')

    // Valid hour + invalid minute blocks validateInputs and focuses .minute-input
    picker.handleHourInput({ target: { value: '8' } })
    picker.handleMinuteInput({ target: { value: '75' } })
    assert.equal(picker.validateInputs(), false)
    assert.equal(picker._hourError, false)
    assert.equal(picker._minuteError, true)
    assert.equal(focused.at(-1), '.minute-input')

    // resetView restores view='hour' and clears invalid draft text even when value is unchanged
    picker.resetView('08:30')
    assert.equal(picker.view, 'hour')
    assert.equal(picker._hourInput, '08')
    assert.equal(picker._minuteInput, '30')
    assert.equal(picker._hourError, false)
    assert.equal(picker._minuteError, false)
    assert.equal(picker.validateInputs(), true)
  })

  it('preserves sibling draft text and error state when editing the other field or period in input mode', () => {
    const picker = new TimePicker()
    picker.value = '09:30'
    picker.format = 12
    picker.inputMode = 'input'
    picker.updated(new Map([['value', '00:00']]))

    // Invalid hour followed by valid minute edit + Lit updated() must preserve invalid hour draft and error
    picker.handleHourInput({ target: { value: '99' } })
    assert.equal(picker._hourInput, '99')
    assert.equal(picker._hourError, true)

    picker.handleMinuteInput({ target: { value: '15' } })
    assert.equal(picker.value, '09:15')
    picker.updated(new Map([['value', '09:30']]))
    assert.equal(picker._hourInput, '99')
    assert.equal(picker._hourError, true)
    assert.equal(picker._minuteInput, '15')
    assert.equal(picker.validateInputs(), false)

    // Toggling AM/PM in input mode must also preserve invalid hour draft and error
    picker.setPeriod('PM')
    assert.equal(picker.value, '21:15')
    picker.updated(new Map([['value', '09:15']]))
    assert.equal(picker._hourInput, '99')
    assert.equal(picker._hourError, true)

    // Symmetric: invalid minute preserved across hour change commit
    picker.resetView('09:15')
    picker.handleMinuteInput({ target: { value: '75' } })
    assert.equal(picker._minuteError, true)
    picker.handleHourChange({ target: { value: '7' } })
    assert.equal(picker.value, '07:15')
    picker.updated(new Map([['value', '09:15']]))
    assert.equal(picker._hourInput, '07')
    assert.equal(picker._minuteInput, '75')
    assert.equal(picker._minuteError, true)
    assert.equal(picker.validateInputs(), false)
  })
})
