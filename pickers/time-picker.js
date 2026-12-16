import { html, css, LitElement, nothing } from 'lit'
import { classMap } from 'lit/directives/class-map.js'
import '../icon/icon.js'
import '../buttons/icon-button.js'

let _textFieldDepPromise = null
export function ensureTextFieldDep() {
  if (!_textFieldDepPromise) {
    _textFieldDepPromise = import('../text/text-field.js').catch((err) => {
      _textFieldDepPromise = null
      throw err
    })
  }
  return _textFieldDepPromise
}

export class TimePicker extends LitElement {
  static properties = {
    value: { type: String, reflect: true }, // HH:MM (24h format)
    format: { type: Number }, // 12 or 24
    inputMode: { type: String, attribute: 'input-mode' }, // 'dial' | 'input'
    view: { state: true }, // 'hour' | 'minute'
    period: { state: true }, // 'AM' | 'PM'
    _hourInput: { state: true },
    _minuteInput: { state: true },
    _hourError: { state: true },
    _minuteError: { state: true },
  }

  constructor() {
    super()
    this.value = '00:00'
    this.format = 12
    this.inputMode = 'dial'
    this.view = 'hour'
    this.period = 'AM'
    this._hourInput = '12'
    this._minuteInput = '00'
    this._hourError = false
    this._minuteError = false
    this._suppressInputSync = false
  }

  get _is24Hour() {
    return Number(this.format) === 24
  }

  updated(changedProperties) {
    const suppressInputSync = this._suppressInputSync
    this._suppressInputSync = false
    if (changedProperties.has('format') || (changedProperties.has('value') && !suppressInputSync)) {
      this.syncFromValue()
    }
    if (changedProperties.has('inputMode') && this.inputMode === 'input') {
      ensureTextFieldDep().catch(() => {})
      this.syncFromValue()
    }
  }

  resetView(value = this.value) {
    this.view = 'hour'
    this._suppressInputSync = false
    if (value !== undefined) {
      const normalized = value || '00:00'
      if (this.value !== normalized) {
        this.value = normalized
      }
    }
    this.syncFromValue()
  }

  validateInputs() {
    if (this.inputMode !== 'input') return true
    const h24 = this._parseHourString(this._hourInput)
    const minute = this._parseMinuteString(this._minuteInput)
    this._hourError = h24 === null
    this._minuteError = minute === null
    if (this._hourError) {
      this.renderRoot?.querySelector('.hour-input')?.focus?.()
      return false
    }
    if (this._minuteError) {
      this.renderRoot?.querySelector('.minute-input')?.focus?.()
      return false
    }
    const { h, m } = this._parsedTime
    this._hourInput = String(this._getDisplayHour(h24)).padStart(2, '0')
    this._minuteInput = String(minute).padStart(2, '0')
    if (h !== h24 || m !== minute) {
      this.updateValue(h24, minute)
    }
    return true
  }

  syncFromValue() {
    const { h, m } = this._parsedTime
    if (!this._is24Hour) {
      this.period = h >= 12 ? 'PM' : 'AM'
    }
    const displayHour = this._getDisplayHour(h)
    this._hourInput = String(displayHour).padStart(2, '0')
    this._hourError = false
    this._minuteInput = String(m).padStart(2, '0')
    this._minuteError = false
  }

  _getDisplayHour(h) {
    if (this._is24Hour) {
      return h
    }
    const hour12 = h % 12
    return hour12 === 0 ? 12 : hour12
  }

  get _parsedTime() {
    if (!this.value || typeof this.value !== 'string') return { h: 0, m: 0 }
    const [rawH, rawM] = this.value.split(':').map(Number)
    const h = Number.isInteger(rawH) && rawH >= 0 && rawH <= 23 ? rawH : 0
    const m = Number.isInteger(rawM) && rawM >= 0 && rawM <= 59 ? rawM : 0
    return { h, m }
  }

  render() {
    const isInput = this.inputMode === 'input'
    return html`
      <div class="container ${isInput ? 'input-mode' : 'dial-mode'}">
        <div class="subhead">${isInput ? 'Enter time' : 'Select time'}</div>
        ${isInput ? this.renderInputMode() : html`${this.renderHeader()} ${this.renderClock()}`} ${this.renderActions()}
      </div>
    `
  }

  renderPeriodSelector() {
    if (this._is24Hour) return nothing
    const amActive = this.period === 'AM'
    const pmActive = this.period === 'PM'
    return html`
      <div class="period-selector" role="group" aria-label="AM or PM">
        <button
          type="button"
          class="period ${amActive ? 'active' : ''}"
          aria-pressed=${amActive ? 'true' : 'false'}
          @click=${() => this.setPeriod('AM')}>
          AM
        </button>
        <button
          type="button"
          class="period ${pmActive ? 'active' : ''}"
          aria-pressed=${pmActive ? 'true' : 'false'}
          @click=${() => this.setPeriod('PM')}>
          PM
        </button>
      </div>
    `
  }

  renderHeader() {
    const { h, m } = this._parsedTime
    const displayHour = String(this._getDisplayHour(h)).padStart(2, '0')
    const displayMinute = String(m).padStart(2, '0')

    const hourClasses = { active: this.view === 'hour' }
    const minuteClasses = { active: this.view === 'minute' }

    return html`
      <div class="header">
        <div class="time-display">
          <button
            type="button"
            class="time-part ${classMap(hourClasses)}"
            aria-label=${`Hour, ${displayHour}`}
            aria-pressed=${this.view === 'hour' ? 'true' : 'false'}
            @click=${() => (this.view = 'hour')}
            @keydown=${(e) => this.handleTimePartKeydown(e, 'hour')}>
            ${displayHour}
          </button>
          <span class="separator" aria-hidden="true">:</span>
          <button
            type="button"
            class="time-part ${classMap(minuteClasses)}"
            aria-label=${`Minute, ${displayMinute}`}
            aria-pressed=${this.view === 'minute' ? 'true' : 'false'}
            @click=${() => (this.view = 'minute')}
            @keydown=${(e) => this.handleTimePartKeydown(e, 'minute')}>
            ${displayMinute}
          </button>
        </div>
        ${this.renderPeriodSelector()}
      </div>
    `
  }

  renderInputMode() {
    const minHour = this._is24Hour ? 0 : 1
    const maxHour = this._is24Hour ? 23 : 12

    return html`
      <div class="input-row">
        <div class="input-column">
          <md-text-field
            class="time-input hour-input"
            color="outlined"
            type="number"
            no-spinner
            required
            inputmode="numeric"
            aria-label="Hour"
            min=${String(minHour)}
            max=${String(maxHour)}
            step="1"
            ?error=${this._hourError}
            .value=${this._hourInput}
            @input=${this.handleHourInput}
            @change=${this.handleHourChange}
            @blur=${this.handleHourBlur}></md-text-field>
          <span class="input-caption ${this._hourError ? 'error' : ''}" role=${this._hourError ? 'alert' : nothing}>
            ${this._hourError ? `${minHour}–${maxHour}` : 'Hour'}
          </span>
        </div>
        <span class="separator input-separator" aria-hidden="true">:</span>
        <div class="input-column">
          <md-text-field
            class="time-input minute-input"
            color="outlined"
            type="number"
            no-spinner
            required
            inputmode="numeric"
            aria-label="Minute"
            min="0"
            max="59"
            step="1"
            ?error=${this._minuteError}
            .value=${this._minuteInput}
            @input=${this.handleMinuteInput}
            @change=${this.handleMinuteChange}
            @blur=${this.handleMinuteBlur}></md-text-field>
          <span class="input-caption ${this._minuteError ? 'error' : ''}" role=${this._minuteError ? 'alert' : nothing}>
            ${this._minuteError ? '0–59' : 'Minute'}
          </span>
        </div>
        ${this.renderPeriodSelector()}
      </div>
    `
  }

  renderClock() {
    const { h, m } = this._parsedTime
    const isHourView = this.view === 'hour'
    const numbers = isHourView ? this.getHourNumbers() : this.getMinuteNumbers()
    const rotation = this.getHandRotation()
    const handRadius = this.getHandRadius()

    let valueMin = 0
    let valueMax = 59
    let valueNow = m
    let valueText = `${String(m).padStart(2, '0')} minutes`
    let sliderLabel = 'Select minutes'

    if (isHourView) {
      sliderLabel = 'Select hour'
      if (this._is24Hour) {
        valueMin = 0
        valueMax = 23
        valueNow = h
        valueText = `${String(h).padStart(2, '0')} hours`
      } else {
        const h12 = this._getDisplayHour(h)
        valueMin = 1
        valueMax = 12
        valueNow = h12
        valueText = `${h12} ${this.period}`
      }
    }

    return html`
      <div
        class="clock-face"
        tabindex="0"
        role="slider"
        aria-label=${sliderLabel}
        aria-valuemin=${String(valueMin)}
        aria-valuemax=${String(valueMax)}
        aria-valuenow=${String(valueNow)}
        aria-valuetext=${valueText}
        @keydown=${this.handleClockKeydown}
        @pointerdown=${this.handlePointerDown}
        @pointermove=${this.handlePointerMove}
        @pointerup=${this.handlePointerUp}
        @pointercancel=${this.handlePointerUp}>
        <div class="center-dot"></div>
        <div
          class="hand ${handRadius < 100 ? 'inner' : ''}"
          style="height: ${handRadius}px; margin-top: -${handRadius}px; transform: rotate(${rotation}deg)">
          <div class="hand-line"></div>
          <div class="hand-circle"></div>
        </div>
        ${numbers.map(
          (n) => html`
            <div
              class="number ${n.inner ? 'inner' : ''} ${n.selected ? 'selected' : ''}"
              aria-hidden="true"
              style="left: ${n.x}px; top: ${n.y}px">
              ${n.label}
            </div>
          `,
        )}
      </div>
    `
  }

  getHourNumbers() {
    const { h } = this._parsedTime
    const outerRadius = 100
    const innerRadius = 64
    const center = 128
    const nums = []

    if (this._is24Hour) {
      for (let i = 0; i < 12; i++) {
        const angle = (i * 30 - 90) * (Math.PI / 180)
        const cos = Math.cos(angle)
        const sin = Math.sin(angle)

        nums.push({
          value: i,
          label: String(i).padStart(2, '0'),
          x: center + outerRadius * cos,
          y: center + outerRadius * sin,
          inner: false,
          selected: h === i,
        })
      }
      for (let i = 0; i < 12; i++) {
        const val = i + 12
        const angle = (i * 30 - 90) * (Math.PI / 180)
        const cos = Math.cos(angle)
        const sin = Math.sin(angle)

        nums.push({
          value: val,
          label: String(val).padStart(2, '0'),
          x: center + innerRadius * cos,
          y: center + innerRadius * sin,
          inner: true,
          selected: h === val,
        })
      }
      return nums
    }

    const currentH12 = this._getDisplayHour(h)
    for (let i = 1; i <= 12; i++) {
      const angle = (i * 30 - 90) * (Math.PI / 180)
      const x = center + outerRadius * Math.cos(angle)
      const y = center + outerRadius * Math.sin(angle)
      nums.push({
        value: i,
        label: String(i),
        x,
        y,
        inner: false,
        selected: currentH12 === i,
      })
    }
    return nums
  }

  getMinuteNumbers() {
    const { m } = this._parsedTime
    const radius = 100
    const center = 128
    const nums = []

    for (let i = 0; i < 12; i++) {
      const val = i * 5
      const angle = (i * 30 - 90) * (Math.PI / 180)
      const x = center + radius * Math.cos(angle)
      const y = center + radius * Math.sin(angle)
      const selected = m === val
      nums.push({ value: val, label: String(val).padStart(2, '0'), x, y, inner: false, selected })
    }
    return nums
  }

  getHandRadius() {
    const { h } = this._parsedTime
    if (this.view === 'hour' && this._is24Hour && h >= 12) {
      return 64
    }
    return 100
  }

  getHandRotation() {
    const { h, m } = this._parsedTime
    if (this.view === 'hour') {
      return (h % 12) * 30
    }
    return m * 6
  }

  renderActions() {
    const isInput = this.inputMode === 'input'
    const toggleLabel = isInput ? 'Switch to clock dial' : 'Switch to text input'
    const toggleIcon = isInput ? 'schedule' : 'keyboard'

    return html`
      <div class="actions">
        <md-icon-button
          class="mode-toggle"
          aria-label=${toggleLabel}
          title=${toggleLabel}
          @click=${this.toggleInputMode}>
          <md-icon>${toggleIcon}</md-icon>
        </md-icon-button>
        <div class="actions-slot">
          <slot name="actions"></slot>
        </div>
      </div>
    `
  }

  async toggleInputMode() {
    const nextMode = this.inputMode === 'input' ? 'dial' : 'input'
    if (nextMode === 'input') {
      try {
        await ensureTextFieldDep()
      } catch {
        // Ignore dynamic import error in non-browser stubs
      }
    }
    this.inputMode = nextMode
    await this.updateComplete
    if (nextMode === 'input') {
      const hourInput = this.renderRoot?.querySelector('.hour-input')
      await hourInput?.updateComplete
      hourInput?.focus?.()
    } else {
      this.renderRoot?.querySelector('.clock-face')?.focus?.()
    }
  }

  _hour12To24(hour12, period = this.period) {
    if (period === 'PM') {
      return hour12 === 12 ? 12 : hour12 + 12
    }
    return hour12 === 12 ? 0 : hour12
  }

  _parseHourString(rawValue) {
    const trimmed = String(rawValue ?? '').trim()
    if (!/^\d+$/.test(trimmed)) return null
    const num = Number(trimmed)
    if (!Number.isInteger(num)) return null
    if (this._is24Hour) {
      if (num < 0 || num > 23) return null
      return num
    }
    if (num < 1 || num > 12) return null
    return this._hour12To24(num)
  }

  _parseMinuteString(rawValue) {
    const trimmed = String(rawValue ?? '').trim()
    if (!/^\d+$/.test(trimmed)) return null
    const num = Number(trimmed)
    if (!Number.isInteger(num) || num < 0 || num > 59) return null
    return num
  }

  handleHourInput(e) {
    e.stopPropagation?.()
    const raw = e.target?.value ?? ''
    this._hourInput = raw
    if (String(raw).trim() === '') {
      this._hourError = false
      return
    }
    const h24 = this._parseHourString(raw)
    if (h24 === null) {
      this._hourError = true
      return
    }
    this._hourError = false
    const { h, m } = this._parsedTime
    if (h !== h24) {
      this._suppressInputSync = true
      this.updateValue(h24, m)
    }
  }

  handleHourChange(e) {
    e.stopPropagation?.()
    const raw = e.target?.value ?? this._hourInput
    const h24 = this._parseHourString(raw)
    if (h24 === null) {
      this._hourError = true
      return
    }
    this._hourError = false
    this._hourInput = String(this._getDisplayHour(h24)).padStart(2, '0')
    const { h, m } = this._parsedTime
    if (h !== h24) {
      this._suppressInputSync = true
      this.updateValue(h24, m)
    }
  }

  handleHourBlur() {
    const h24 = this._parseHourString(this._hourInput)
    if (h24 === null) {
      this._hourError = true
      return
    }
    this._hourError = false
    this._hourInput = String(this._getDisplayHour(h24)).padStart(2, '0')
  }

  handleMinuteInput(e) {
    e.stopPropagation?.()
    const raw = e.target?.value ?? ''
    this._minuteInput = raw
    if (String(raw).trim() === '') {
      this._minuteError = false
      return
    }
    const minute = this._parseMinuteString(raw)
    if (minute === null) {
      this._minuteError = true
      return
    }
    this._minuteError = false
    const { h, m } = this._parsedTime
    if (m !== minute) {
      this._suppressInputSync = true
      this.updateValue(h, minute)
    }
  }

  handleMinuteChange(e) {
    e.stopPropagation?.()
    const raw = e.target?.value ?? this._minuteInput
    const minute = this._parseMinuteString(raw)
    if (minute === null) {
      this._minuteError = true
      return
    }
    this._minuteError = false
    this._minuteInput = String(minute).padStart(2, '0')
    const { h, m } = this._parsedTime
    if (m !== minute) {
      this._suppressInputSync = true
      this.updateValue(h, minute)
    }
  }

  handleMinuteBlur() {
    const minute = this._parseMinuteString(this._minuteInput)
    if (minute === null) {
      this._minuteError = true
      return
    }
    this._minuteError = false
    this._minuteInput = String(minute).padStart(2, '0')
  }

  handleTimePartKeydown(e, part) {
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault()
      this.view = part
      this._stepTime(part, 1)
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault()
      this.view = part
      this._stepTime(part, -1)
    }
  }

  handleClockKeydown(e) {
    const { h, m } = this._parsedTime
    const isHour = this.view === 'hour'

    switch (e.key) {
      case 'ArrowUp':
      case 'ArrowRight':
        e.preventDefault()
        this._stepTime(this.view, 1)
        break
      case 'ArrowDown':
      case 'ArrowLeft':
        e.preventDefault()
        this._stepTime(this.view, -1)
        break
      case 'PageUp':
        e.preventDefault()
        this._stepTime(this.view, isHour ? 3 : 5)
        break
      case 'PageDown':
        e.preventDefault()
        this._stepTime(this.view, isHour ? -3 : -5)
        break
      case 'Home':
        e.preventDefault()
        if (isHour) {
          const minH = this._is24Hour ? 0 : this._hour12To24(1)
          this.updateValue(minH, m)
        } else {
          this.updateValue(h, 0)
        }
        break
      case 'End':
        e.preventDefault()
        if (isHour) {
          const maxH = this._is24Hour ? 23 : this._hour12To24(12)
          this.updateValue(maxH, m)
        } else {
          this.updateValue(h, 59)
        }
        break
      case 'Enter':
      case ' ':
        if (isHour) {
          e.preventDefault()
          this.view = 'minute'
        }
        break
      default:
        break
    }
  }

  _stepTime(part, delta) {
    const { h, m } = this._parsedTime
    if (part === 'hour') {
      if (this._is24Hour) {
        const nextH = (((h + delta) % 24) + 24) % 24
        this.updateValue(nextH, m)
      } else {
        const currentH12 = this._getDisplayHour(h)
        const nextH12 = ((((currentH12 - 1 + delta) % 12) + 12) % 12) + 1
        const nextH24 = this._hour12To24(nextH12)
        this.updateValue(nextH24, m)
      }
    } else {
      const nextM = (((m + delta) % 60) + 60) % 60
      this.updateValue(h, nextM)
    }
  }

  setPeriod(p) {
    if (this._is24Hour || this.period === p) return
    this.period = p
    let { h, m } = this._parsedTime
    if (p === 'AM' && h >= 12) {
      h -= 12
    } else if (p === 'PM' && h < 12) {
      h += 12
    }
    if (this.inputMode === 'input') {
      this._suppressInputSync = true
    }
    this.updateValue(h, m)
  }

  updateValue(h, m) {
    const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
    this.value = time
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }))
  }

  handlePointerDown(e) {
    this._isDragging = true
    try {
      e.currentTarget?.setPointerCapture?.(e.pointerId)
    } catch (_) {}
    this.setClockTimeFromEvent(e)
  }

  handlePointerMove(e) {
    if (!this._isDragging) return
    e.preventDefault()
    this.setClockTimeFromEvent(e)
  }

  handlePointerUp(e) {
    if (this._isDragging) {
      try {
        e.currentTarget?.releasePointerCapture?.(e.pointerId)
      } catch (_) {}
      this._isDragging = false
      if (this.view === 'hour') {
        this.view = 'minute'
      }
    }
  }

  setClockTimeFromEvent(e) {
    const clockEl = this.renderRoot?.querySelector('.clock-face')
    if (!clockEl) return
    const rect = clockEl.getBoundingClientRect()
    const centerX = rect.width / 2
    const centerY = rect.height / 2
    const x = e.clientX - rect.left - centerX
    const y = e.clientY - rect.top - centerY

    let angle = Math.atan2(y, x) * (180 / Math.PI) + 90
    if (angle < 0) angle += 360

    if (this.view === 'hour') {
      const { m } = this._parsedTime
      if (this._is24Hour) {
        const scale = rect.width > 0 ? rect.width / 256 : 1
        const dist = Math.hypot(x, y)
        const isInner = dist < 82 * scale
        const base = Math.round(angle / 30) % 12
        const hour24 = isInner ? base + 12 : base
        this.updateValue(hour24, m)
      } else {
        let hour = Math.round(angle / 30) % 12
        if (hour === 0) hour = 12
        const hour24 = this._hour12To24(hour)
        this.updateValue(hour24, m)
      }
    } else {
      let minute = Math.round(angle / 6)
      if (minute === 60) minute = 0
      const { h } = this._parsedTime
      this.updateValue(h, minute)
    }
  }

  static styles = css`
    :host {
      display: inline-block;
      background-color: var(--md-sys-color-surface-container-high, #ece6f0);
      border-radius: 28px;
      overflow: hidden;
      user-select: none;
    }

    .container {
      display: flex;
      flex-direction: column;
      align-items: center;
      width: 320px;
      padding: 20px 24px 16px;
      box-sizing: border-box;
    }

    .subhead {
      align-self: flex-start;
      font-size: var(--md-sys-typescale-label-medium-size, 0.75rem);
      line-height: var(--md-sys-typescale-label-medium-line-height, 1rem);
      font-weight: var(--md-sys-typescale-label-medium-weight, var(--md-ref-typeface-weight-medium, 500));
      letter-spacing: var(--md-sys-typescale-label-medium-tracking, 0.03125rem);
      color: var(--md-sys-color-on-surface-variant, #49454f);
      margin-bottom: 16px;
    }

    .header {
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 0 24px;
      gap: 12px;
      width: 100%;
    }

    .time-display {
      display: flex;
      align-items: center;
      gap: 4px;
      color: var(--md-sys-color-on-surface, #1d1b20);
    }

    .time-part {
      appearance: none;
      border: none;
      font-family: inherit;
      font-size: var(--md-sys-typescale-display-medium-size, 2.8125rem);
      line-height: var(--md-sys-typescale-display-medium-line-height, 3.25rem);
      font-weight: 400;
      min-width: 92px;
      height: 72px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      border-radius: 8px;
      padding: 0 8px;
      box-sizing: border-box;
      color: var(--md-sys-color-on-surface, #1d1b20);
      background-color: var(--md-sys-color-surface-container-highest, #e6e0e9);
      transition:
        background-color 150ms ease,
        color 150ms ease;
    }

    .time-part:hover:not(.active) {
      filter: brightness(0.97);
    }

    .time-part.active {
      background-color: var(--md-sys-color-primary-container, #eaddff);
      color: var(--md-sys-color-on-primary-container, #21005d);
    }

    .separator {
      font-size: var(--md-sys-typescale-display-medium-size, 2.8125rem);
      line-height: var(--md-sys-typescale-display-medium-line-height, 3.25rem);
      margin: 0 2px;
      color: var(--md-sys-color-on-surface, #1d1b20);
    }

    .input-row {
      display: flex;
      align-items: flex-start;
      justify-content: center;
      gap: 6px;
      width: 100%;
    }

    .input-column {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
    }

    .time-input {
      width: 92px;
      height: 72px;
      text-align: center;
      user-select: text;
      border-radius: 8px;
      background-color: var(--md-sys-color-surface-container-highest, #e6e0e9);
      --md-text-field-container-shape: 8px;
      --md-text-field-input-text-size: 2.5rem;
      --md-text-field-input-text-line-height: 3rem;
      --md-text-field-top-space: 12px;
      --md-text-field-bottom-space: 12px;
      --md-text-field-leading-space: 6px;
      --md-text-field-trailing-space: 6px;
      --md-text-field-focus-outline-width: 2px;
    }

    .time-input[focused] {
      background-color: var(--md-sys-color-primary-container, #eaddff);
      --md-text-field-focus-input-text-color: var(--md-sys-color-on-primary-container, #21005d);
    }

    .time-input[error] {
      --md-text-field-input-text-size: var(--md-sys-typescale-headline-small-size, 1.5rem);
      --md-text-field-input-text-line-height: var(--md-sys-typescale-headline-small-line-height, 2rem);
      --md-text-field-leading-space: 6px;
      --md-text-field-trailing-space: 2px;
    }

    .input-separator {
      display: inline-flex;
      align-items: center;
      height: 72px;
      font-size: 2.5rem;
      line-height: 1;
      margin: 0;
    }

    .input-caption {
      margin-top: 6px;
      font-size: var(--md-sys-typescale-body-small-size, 0.75rem);
      line-height: var(--md-sys-typescale-body-small-line-height, 1rem);
      color: var(--md-sys-color-on-surface-variant, #49454f);
    }

    .input-caption.error {
      color: var(--md-sys-color-error, #b3261e);
    }

    .period-selector {
      display: flex;
      flex-direction: column;
      width: 52px;
      height: 72px;
      margin-left: 6px;
      border: 1px solid var(--md-sys-color-outline, #79747e);
      border-radius: 8px;
      overflow: hidden;
      box-sizing: border-box;
      flex-shrink: 0;
    }

    .period {
      appearance: none;
      border: none;
      background: transparent;
      font-family: inherit;
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0 8px;
      font-size: var(--md-sys-typescale-label-large-size, 0.875rem);
      font-weight: 500;
      cursor: pointer;
      color: var(--md-sys-color-on-surface-variant, #49454f);
    }

    .period + .period {
      border-top: 1px solid var(--md-sys-color-outline, #79747e);
    }

    .period:hover:not(.active) {
      background-color: var(--md-sys-color-surface-variant, #e7e0ec);
    }

    .period.active {
      background-color: var(--md-sys-color-tertiary-container, #ffd8e4);
      color: var(--md-sys-color-on-tertiary-container, #31111d);
    }

    .time-part:focus-visible,
    .clock-face:focus-visible {
      outline: 2px solid var(--md-sys-color-primary, #6750a4);
      outline-offset: 2px;
    }

    .period:focus-visible {
      outline: 2px solid var(--md-sys-color-primary, #6750a4);
      outline-offset: -2px;
      position: relative;
      z-index: 1;
    }

    .clock-face {
      position: relative;
      width: 256px;
      height: 256px;
      background-color: var(--md-sys-color-surface-variant, #e7e0ec);
      border-radius: 50%;
      cursor: pointer;
      touch-action: none;
    }

    .center-dot {
      position: absolute;
      top: 50%;
      left: 50%;
      width: 8px;
      height: 8px;
      background-color: var(--md-sys-color-primary, #6750a4);
      border-radius: 50%;
      transform: translate(-50%, -50%);
      z-index: 2;
    }

    .hand {
      position: absolute;
      top: 50%;
      left: 50%;
      width: 2px;
      height: 100px;
      background-color: transparent;
      transform-origin: bottom center;
      margin-top: -100px;
      margin-left: -1px;
      pointer-events: none;
    }

    .hand-line {
      width: 2px;
      height: 100%;
      background-color: var(--md-sys-color-primary, #6750a4);
      margin: 0 auto;
    }

    .hand-circle {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background-color: var(--md-sys-color-primary, #6750a4);
      position: absolute;
      top: -22px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 1;
    }

    .hand.inner .hand-circle {
      width: 36px;
      height: 36px;
      top: -18px;
    }

    .number {
      position: absolute;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      line-height: 1;
      text-align: center;
      transform: translate(-50%, -50%);
      font-size: 0.9375rem;
      color: var(--md-sys-color-on-surface, #1d1b20);
      pointer-events: none;
      z-index: 3;
    }

    .number.inner {
      width: 36px;
      height: 36px;
      font-size: 0.8125rem;
      color: var(--md-sys-color-on-surface-variant, #49454f);
    }

    .number.selected {
      color: var(--md-sys-color-on-primary, #ffffff);
      font-weight: 500;
    }

    .actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      margin-top: 16px;
      margin-left: -8px;
    }

    .actions-slot {
      display: flex;
      align-items: center;
      gap: 8px;
    }
  `
}

customElements.define('md-time-picker', TimePicker)
