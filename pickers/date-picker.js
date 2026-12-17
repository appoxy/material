import { html, css, LitElement, nothing } from 'lit'
import { classMap } from 'lit/directives/class-map.js'
import '../icon/icon.js'
import '../buttons/icon-button.js'

const WEEKDAYS = [
  { short: 'S', full: 'Sunday' },
  { short: 'M', full: 'Monday' },
  { short: 'T', full: 'Tuesday' },
  { short: 'W', full: 'Wednesday' },
  { short: 'T', full: 'Thursday' },
  { short: 'F', full: 'Friday' },
  { short: 'S', full: 'Saturday' },
]

const HEADER_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
})
const MONTH_LONG_EN_FORMATTER = new Intl.DateTimeFormat('en-US', { month: 'long' })
const MONTH_SHORT_EN_FORMATTER = new Intl.DateTimeFormat('en-US', { month: 'short' })
const FULL_DATE_FORMATTER = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric',
})
const FULL_MONTH_YEAR_FORMATTER = new Intl.DateTimeFormat(undefined, {
  month: 'long',
  year: 'numeric',
})

export class DatePicker extends LitElement {
  static properties = {
    value: { type: String, reflect: true }, // YYYY-MM-DD
    min: { type: String },
    max: { type: String },
    open: { type: Boolean, reflect: true },
    displayDate: { state: true }, // Date object
    view: { state: true }, // 'day' | 'year' | 'month'
    hideHeader: { type: Boolean, attribute: 'hide-header' },
    _focusedDate: { state: true },
    _focusedMonth: { state: true },
    _focusedYear: { state: true },
  }

  constructor() {
    super()
    this.value = ''
    this.displayDate = new Date()
    this.view = 'day'
    this.hideHeader = false
    this._focusedDate = null
    this._focusedMonth = null
    this._focusedYear = null
  }

  updated(changedProperties) {
    if (changedProperties.has('value') && this.value) {
      const date = this._parseDate(this.value)
      if (date) {
        this.displayDate = date
        this._focusedDate = date
      }
    }
    if ((changedProperties.has('view') || changedProperties.has('displayDate')) && this.view === 'year') {
      this._scrollSelectedYearIntoView()
    }
  }

  get _displayDate() {
    return this.displayDate || new Date()
  }

  _parseDate(value) {
    if (!value || typeof value !== 'string') return null
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
    if (match) {
      const year = Number(match[1])
      const month = Number(match[2])
      const day = Number(match[3])
      const date = new Date(year, month - 1, day)
      if (date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day) {
        return date
      }
      return null
    }
    const parsed = new Date(value)
    return isNaN(parsed.getTime()) ? null : parsed
  }

  resetView(value = this.value) {
    this.view = 'day'
    const parsed = this._parseDate(value)
    this.displayDate = parsed || new Date()
    this._focusedDate = parsed
    this._focusedMonth = null
    this._focusedYear = null
  }

  _scrollSelectedYearIntoView() {
    const list = this.renderRoot?.querySelector('.year-list')
    const selected = list?.querySelector('.year.selected')
    if (!list || !selected) return
    if (list.clientHeight > 0 && typeof selected.offsetTop === 'number') {
      const targetTop = selected.offsetTop - (list.clientHeight - selected.clientHeight) / 2
      list.scrollTop = Math.max(0, targetTop)
    } else if (typeof selected.scrollIntoView === 'function') {
      selected.scrollIntoView({ behavior: 'instant', block: 'center' })
    }
  }

  _scrollYearElementIntoView(targetEl) {
    const list = this.renderRoot?.querySelector('.year-list')
    if (!list || !targetEl) return
    if (list.clientHeight > 0 && typeof targetEl.offsetTop === 'number') {
      const top = targetEl.offsetTop
      const bottom = top + (targetEl.clientHeight || 36)
      if (top < list.scrollTop) {
        list.scrollTop = Math.max(0, top - 4)
      } else if (bottom > list.scrollTop + list.clientHeight) {
        list.scrollTop = Math.max(0, bottom - list.clientHeight + 4)
      }
    } else if (typeof targetEl.scrollIntoView === 'function') {
      targetEl.scrollIntoView({ behavior: 'instant', block: 'nearest' })
    }
  }

  _focusActiveCell() {
    if (!this.renderRoot || typeof this.renderRoot.querySelector !== 'function') return
    if (this.view === 'month') {
      this.renderRoot.querySelector('.month-list .month[tabindex="0"]')?.focus?.()
    } else if (this.view === 'year') {
      const yearBtn = this.renderRoot.querySelector('.year-list .year[tabindex="0"]')
      if (yearBtn) {
        this._scrollYearElementIntoView(yearBtn)
        yearBtn.focus?.()
      }
    } else {
      this.renderRoot.querySelector('.days .day[tabindex="0"]')?.focus?.()
    }
  }

  render() {
    return html`
      <div class="container">
        ${this.hideHeader ? nothing : this.renderHeader()} ${this.renderContent()} ${this.renderActions()}
      </div>
    `
  }

  renderHeader() {
    const selectedDate = this._parseDate(this.value)

    const dateString = selectedDate ? HEADER_DATE_FORMATTER.format(selectedDate) : 'Select date'

    return html`
      <div class="header">
        <div class="subhead">Select date</div>
        <div class="headline">${dateString}</div>
      </div>
    `
  }

  renderContent() {
    let body
    if (this.view === 'year') {
      body = this.renderYearList()
    } else if (this.view === 'month') {
      body = this.renderMonthList()
    } else {
      body = this.renderCalendar()
    }
    return html` <div class="content">${this.renderControls()} ${body}</div> `
  }

  renderControls() {
    const date = this._displayDate
    const monthLabel = MONTH_LONG_EN_FORMATTER.format(date)
    const yearLabel = date.getFullYear()

    return html`
      <div class="controls">
        <div class="period-selectors">
          <button
            type="button"
            class="period-selector month-selector"
            aria-expanded=${this.view === 'month' ? 'true' : 'false'}
            aria-label=${`Select month, ${monthLabel}`}
            @click=${this.toggleMonthView}>
            <span>${monthLabel}</span>
            <md-icon class="dropdown-icon">${this.view === 'month' ? 'arrow_drop_up' : 'arrow_drop_down'}</md-icon>
          </button>
          <button
            type="button"
            class="period-selector year-selector"
            aria-expanded=${this.view === 'year' ? 'true' : 'false'}
            aria-label=${`Select year, ${yearLabel}`}
            @click=${this.toggleYearView}>
            <span>${yearLabel}</span>
            <md-icon class="dropdown-icon">${this.view === 'year' ? 'arrow_drop_up' : 'arrow_drop_down'}</md-icon>
          </button>
        </div>
        <div class="arrows">
          <md-icon-button aria-label="Previous month" @click=${this.prevMonth} ?disabled=${this.view !== 'day'}>
            <md-icon>chevron_left</md-icon>
          </md-icon-button>
          <md-icon-button aria-label="Next month" @click=${this.nextMonth} ?disabled=${this.view !== 'day'}>
            <md-icon>chevron_right</md-icon>
          </md-icon-button>
        </div>
      </div>
    `
  }

  _getActiveDayOfMonth(year, month, totalDays) {
    if (
      this._focusedDate &&
      this._focusedDate.getFullYear() === year &&
      this._focusedDate.getMonth() === month &&
      !this.isDateDisabled(this._focusedDate)
    ) {
      return this._focusedDate.getDate()
    }
    const selected = this._parseDate(this.value)
    if (
      selected &&
      selected.getFullYear() === year &&
      selected.getMonth() === month &&
      !this.isDateDisabled(selected)
    ) {
      return selected.getDate()
    }
    const today = new Date()
    if (today.getFullYear() === year && today.getMonth() === month && !this.isDateDisabled(today)) {
      return today.getDate()
    }
    for (let i = 1; i <= totalDays; i++) {
      const candidate = new Date(year, month, i)
      if (!this.isDateDisabled(candidate)) {
        return i
      }
    }
    return 1
  }

  renderCalendar() {
    const displayDate = this._displayDate
    const year = displayDate.getFullYear()
    const month = displayDate.getMonth()
    const monthLabel = MONTH_LONG_EN_FORMATTER.format(displayDate)

    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)

    const startingDayOfWeek = firstDay.getDay() // 0 = Sunday
    const totalDays = lastDay.getDate()
    const activeDay = this._getActiveDayOfMonth(year, month, totalDays)

    const cells = []
    for (let i = 0; i < startingDayOfWeek; i++) {
      cells.push(html`<div class="day empty" role="gridcell"></div>`)
    }

    for (let i = 1; i <= totalDays; i++) {
      const date = new Date(year, month, i)
      const dateString = this.formatDate(date)
      const isSelected = this.value === dateString
      const isToday = this.isToday(date)
      const isDisabled = this.isDateDisabled(date)
      const isFocusable = i === activeDay && !isDisabled
      const fullLabel = FULL_DATE_FORMATTER.format(date)

      const classes = {
        day: true,
        selected: isSelected,
        today: isToday,
        disabled: isDisabled,
      }

      cells.push(html`
        <button
          type="button"
          role="gridcell"
          class=${classMap(classes)}
          data-date=${dateString}
          ?disabled=${isDisabled}
          aria-disabled=${isDisabled ? 'true' : nothing}
          aria-label=${fullLabel}
          aria-selected=${isSelected ? 'true' : 'false'}
          aria-current=${isToday ? 'date' : nothing}
          tabindex=${isFocusable ? '0' : '-1'}
          @focus=${() => {
            this._focusedDate = date
          }}
          @click=${() => !isDisabled && this.selectDate(date)}>
          ${i}
        </button>
      `)
    }

    while (cells.length % 7 !== 0) {
      cells.push(html`<div class="day empty" role="gridcell"></div>`)
    }

    const weeks = []
    for (let i = 0; i < cells.length; i += 7) {
      weeks.push(html`<div class="week" role="row">${cells.slice(i, i + 7)}</div>`)
    }

    return html`
      <div class="calendar" role="grid" aria-label=${`${monthLabel} ${year}`}>
        <div class="weekdays" role="row">
          ${WEEKDAYS.map((d) => html`<div class="weekday" role="columnheader" aria-label=${d.full}>${d.short}</div>`)}
        </div>
        <div class="days" role="rowgroup" @keydown=${this._handleCalendarKeydown}>${weeks}</div>
      </div>
    `
  }

  _getActiveMonth(year) {
    if (
      typeof this._focusedMonth === 'number' &&
      this._focusedMonth >= 0 &&
      this._focusedMonth <= 11 &&
      !this.isMonthDisabled(year, this._focusedMonth)
    ) {
      return this._focusedMonth
    }
    const selectedMonth = this._displayDate.getMonth()
    if (!this.isMonthDisabled(year, selectedMonth)) {
      return selectedMonth
    }
    for (let m = 0; m < 12; m++) {
      if (!this.isMonthDisabled(year, m)) return m
    }
    return selectedMonth
  }

  renderMonthList() {
    const year = this._displayDate.getFullYear()
    const selectedMonth = this._displayDate.getMonth()
    const activeMonth = this._getActiveMonth(year)
    const months = []

    for (let m = 0; m < 12; m++) {
      const isSelected = selectedMonth === m
      const isDisabled = this.isMonthDisabled(year, m)
      const isFocusable = m === activeMonth && !isDisabled
      const monthDate = new Date(year, m, 1)
      const label = MONTH_SHORT_EN_FORMATTER.format(monthDate)
      const fullLabel = FULL_MONTH_YEAR_FORMATTER.format(monthDate)
      months.push(html`
        <button
          type="button"
          class="month ${isSelected ? 'selected' : ''}"
          data-month=${m}
          ?disabled=${isDisabled}
          aria-label=${fullLabel}
          aria-pressed=${isSelected ? 'true' : 'false'}
          tabindex=${isFocusable ? '0' : '-1'}
          @focus=${() => {
            this._focusedMonth = m
          }}
          @click=${() => !isDisabled && this.selectMonth(m)}>
          ${label}
        </button>
      `)
    }

    return html`<div class="month-list" role="group" aria-label="Select month" @keydown=${this._handleMonthKeydown}>
      ${months}
    </div>`
  }

  _getYearRange() {
    const currentYear = new Date().getFullYear()
    const selectedYear = this._displayDate.getFullYear()
    const minDate = this._parseDate(this.min)
    const maxDate = this._parseDate(this.max)

    let startYear = minDate ? minDate.getFullYear() : Math.min(currentYear - 100, selectedYear)
    let endYear = maxDate ? maxDate.getFullYear() : Math.max(currentYear + 100, selectedYear, startYear)
    if (!minDate && maxDate) {
      startYear = Math.min(startYear, endYear)
    }
    if (startYear > endYear) {
      ;[startYear, endYear] = [endYear, startYear]
    }
    return { startYear, endYear }
  }

  _getActiveYear(startYear, endYear) {
    const base = typeof this._focusedYear === 'number' ? this._focusedYear : this._displayDate.getFullYear()
    return Math.min(endYear, Math.max(startYear, base))
  }

  renderYearList() {
    const years = []
    const selectedYear = this._displayDate.getFullYear()
    const { startYear, endYear } = this._getYearRange()
    const activeYear = this._getActiveYear(startYear, endYear)

    for (let y = startYear; y <= endYear; y++) {
      const isSelected = selectedYear === y
      const isFocusable = y === activeYear
      years.push(html`
        <button
          type="button"
          class="year ${isSelected ? 'selected' : ''}"
          data-year=${y}
          aria-pressed=${isSelected ? 'true' : 'false'}
          tabindex=${isFocusable ? '0' : '-1'}
          @focus=${() => {
            this._focusedYear = y
          }}
          @click=${() => this.selectYear(y)}>
          ${y}
        </button>
      `)
    }

    return html`<div class="year-list" role="group" aria-label="Select year" @keydown=${this._handleYearKeydown}>
      ${years}
    </div>`
  }

  renderActions() {
    return html`
      <div class="actions">
        <slot name="actions"></slot>
      </div>
    `
  }

  _clampDateToBounds(date) {
    const minDate = this._parseDate(this.min)
    const maxDate = this._parseDate(this.max)
    const formatted = this.formatDate(date)
    if (minDate) {
      const minLocal = new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate())
      if (formatted < this.formatDate(minLocal)) return minLocal
    }
    if (maxDate) {
      const maxLocal = new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate())
      if (formatted > this.formatDate(maxLocal)) return maxLocal
    }
    return date
  }

  _shiftMonthClamped(date, deltaMonths) {
    const targetMonthDate = new Date(date.getFullYear(), date.getMonth() + deltaMonths, 1)
    const maxDay = new Date(targetMonthDate.getFullYear(), targetMonthDate.getMonth() + 1, 0).getDate()
    return new Date(targetMonthDate.getFullYear(), targetMonthDate.getMonth(), Math.min(date.getDate(), maxDay))
  }

  async _handleCalendarKeydown(e) {
    const displayDate = this._displayDate
    const year = displayDate.getFullYear()
    const month = displayDate.getMonth()
    const totalDays = new Date(year, month + 1, 0).getDate()
    const activeDay = this._getActiveDayOfMonth(year, month, totalDays)
    const current = new Date(year, month, activeDay)

    let next = null
    switch (e.key) {
      case 'ArrowLeft':
        next = new Date(year, month, activeDay - 1)
        break
      case 'ArrowRight':
        next = new Date(year, month, activeDay + 1)
        break
      case 'ArrowUp':
        next = new Date(year, month, activeDay - 7)
        break
      case 'ArrowDown':
        next = new Date(year, month, activeDay + 7)
        break
      case 'Home':
        next = new Date(year, month, activeDay - current.getDay())
        break
      case 'End':
        next = new Date(year, month, activeDay + (6 - current.getDay()))
        break
      case 'PageUp':
        next = this._shiftMonthClamped(current, e.shiftKey ? -12 : -1)
        break
      case 'PageDown':
        next = this._shiftMonthClamped(current, e.shiftKey ? 12 : 1)
        break
      case 'Escape': {
        // Reset roving cursor to committed value without blocking modal dialog Escape dismissal
        const selected = this._parseDate(this.value)
        if (selected && this.formatDate(selected) !== this.formatDate(current)) {
          this.displayDate = new Date(selected.getFullYear(), selected.getMonth(), 1)
          this._focusedDate = selected
          await this.updateComplete
          this._focusActiveCell()
        }
        return
      }
      default:
        return
    }

    e.preventDefault()
    const clamped = this._clampDateToBounds(next)
    this._focusedDate = clamped
    if (clamped.getFullYear() !== year || clamped.getMonth() !== month) {
      this.displayDate = new Date(clamped.getFullYear(), clamped.getMonth(), 1)
    }
    await this.updateComplete
    this._focusActiveCell()
  }

  async _handleMonthKeydown(e) {
    const year = this._displayDate.getFullYear()
    const current = this._getActiveMonth(year)
    const enabledMonths = []
    for (let m = 0; m < 12; m++) {
      if (!this.isMonthDisabled(year, m)) enabledMonths.push(m)
    }
    if (enabledMonths.length === 0) return

    let target = null
    let direction = 0
    switch (e.key) {
      case 'ArrowLeft':
        target = Math.max(0, current - 1)
        direction = -1
        break
      case 'ArrowRight':
        target = Math.min(11, current + 1)
        direction = 1
        break
      case 'ArrowUp':
        target = Math.max(0, current - 3)
        direction = -1
        break
      case 'ArrowDown':
        target = Math.min(11, current + 3)
        direction = 1
        break
      case 'PageUp':
        target = Math.max(0, current - 6)
        direction = -1
        break
      case 'PageDown':
        target = Math.min(11, current + 6)
        direction = 1
        break
      case 'Home':
        target = enabledMonths[0]
        break
      case 'End':
        target = enabledMonths[enabledMonths.length - 1]
        break
      case 'Escape':
        e.preventDefault()
        e.stopPropagation()
        await this.toggleMonthView()
        return
      default:
        return
    }

    e.preventDefault()
    if (this.isMonthDisabled(year, target)) {
      if (direction < 0) {
        const prev = [...enabledMonths].reverse().find((m) => m <= target)
        target = prev ?? enabledMonths[0]
      } else {
        const next = enabledMonths.find((m) => m >= target)
        target = next ?? enabledMonths[enabledMonths.length - 1]
      }
    }
    this._focusedMonth = target
    await this.updateComplete
    this._focusActiveCell()
  }

  async _handleYearKeydown(e) {
    const { startYear, endYear } = this._getYearRange()
    const current = this._getActiveYear(startYear, endYear)

    let target = null
    switch (e.key) {
      case 'ArrowLeft':
        target = Math.max(startYear, current - 1)
        break
      case 'ArrowRight':
        target = Math.min(endYear, current + 1)
        break
      case 'ArrowUp':
        target = Math.max(startYear, current - 3)
        break
      case 'ArrowDown':
        target = Math.min(endYear, current + 3)
        break
      case 'PageUp':
        target = Math.max(startYear, current - 12)
        break
      case 'PageDown':
        target = Math.min(endYear, current + 12)
        break
      case 'Home':
        target = startYear
        break
      case 'End':
        target = endYear
        break
      case 'Escape':
        e.preventDefault()
        e.stopPropagation()
        await this.toggleYearView()
        return
      default:
        return
    }

    e.preventDefault()
    this._focusedYear = target
    await this.updateComplete
    this._focusActiveCell()
  }

  toggleView() {
    return this.toggleYearView()
  }

  async toggleYearView() {
    const nextView = this.view === 'year' ? 'day' : 'year'
    if (nextView === 'year') {
      this._focusedYear = this._displayDate.getFullYear()
    }
    this.view = nextView
    await this.updateComplete
    this._focusActiveCell()
  }

  async toggleMonthView() {
    const nextView = this.view === 'month' ? 'day' : 'month'
    if (nextView === 'month') {
      this._focusedMonth = this._getActiveMonth(this._displayDate.getFullYear())
    }
    this.view = nextView
    await this.updateComplete
    this._focusActiveCell()
  }

  prevMonth() {
    const d = this._displayDate
    this.displayDate = new Date(d.getFullYear(), d.getMonth() - 1, 1)
  }

  nextMonth() {
    const d = this._displayDate
    this.displayDate = new Date(d.getFullYear(), d.getMonth() + 1, 1)
  }

  selectDate(date) {
    if (this.isDateDisabled(date)) return
    this._focusedDate = date
    this.value = this.formatDate(date)
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }))
  }

  _syncFocusedDateToMonth(year, month) {
    const refDate = this._focusedDate || this._parseDate(this.value)
    if (!refDate) return
    const maxDay = new Date(year, month + 1, 0).getDate()
    const candidate = new Date(year, month, Math.min(refDate.getDate(), maxDay))
    this._focusedDate = this._clampDateToBounds(candidate)
  }

  async selectMonth(month) {
    const d = this._displayDate
    const year = d.getFullYear()
    this.displayDate = new Date(year, month, 1)
    this._focusedMonth = month
    this._syncFocusedDateToMonth(year, month)
    this.view = 'day'
    await this.updateComplete
    this._focusActiveCell()
  }

  async selectYear(year) {
    const d = this._displayDate
    let month = d.getMonth()
    const minDate = this._parseDate(this.min)
    const maxDate = this._parseDate(this.max)
    if (minDate && year === minDate.getFullYear() && month < minDate.getMonth()) {
      month = minDate.getMonth()
    }
    if (maxDate && year === maxDate.getFullYear() && month > maxDate.getMonth()) {
      month = maxDate.getMonth()
    }
    this.displayDate = new Date(year, month, 1)
    this._focusedYear = year
    this._syncFocusedDateToMonth(year, month)
    this.view = 'day'
    await this.updateComplete
    this._focusActiveCell()
  }

  formatDate(date) {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }

  isToday(date) {
    const today = new Date()
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    )
  }

  isMonthDisabled(year, month) {
    const firstDay = this.formatDate(new Date(year, month, 1))
    const lastDay = this.formatDate(new Date(year, month + 1, 0))
    const minDate = this._parseDate(this.min)
    const maxDate = this._parseDate(this.max)
    if (minDate && lastDay < this.formatDate(minDate)) return true
    if (maxDate && firstDay > this.formatDate(maxDate)) return true
    return false
  }

  isDateDisabled(date) {
    const dateString = this.formatDate(date)
    const minDate = this._parseDate(this.min)
    const maxDate = this._parseDate(this.max)
    if (minDate && dateString < this.formatDate(minDate)) return true
    if (maxDate && dateString > this.formatDate(maxDate)) return true
    return false
  }

  static styles = css`
    :host {
      display: inline-block;
      background-color: var(--md-sys-color-surface-container-high, #ece6f0);
      border-radius: 16px;
      overflow: hidden;
    }

    .container {
      display: flex;
      flex-direction: column;
      width: 320px;
    }

    .header {
      padding: 16px 24px;
      color: var(--md-sys-color-on-surface-variant);
    }

    .subhead {
      font-size: var(--md-sys-typescale-label-medium-size, 0.75rem);
      line-height: var(--md-sys-typescale-label-medium-line-height, 1rem);
      letter-spacing: var(--md-sys-typescale-label-medium-tracking, 0.03125rem);
      font-weight: var(--md-sys-typescale-label-medium-weight, var(--md-ref-typeface-weight-medium, 500));
      color: var(--md-sys-color-on-surface-variant);
    }

    .headline {
      font-size: var(--md-sys-typescale-headline-large-size, 2rem);
      line-height: var(--md-sys-typescale-headline-large-line-height, 2.5rem);
      color: var(--md-sys-color-on-surface);
      margin-top: 4px;
    }

    .content {
      padding: 0 12px 12px;
    }

    .controls {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 48px;
      margin-bottom: 8px;
      gap: 4px;
    }

    .period-selectors {
      display: flex;
      align-items: center;
      gap: 2px;
      min-width: 0;
    }

    .period-selector {
      display: inline-flex;
      align-items: center;
      cursor: pointer;
      padding: 6px 8px;
      border: none;
      background: transparent;
      font-family: inherit;
      border-radius: 20px;
      font-weight: 500;
      font-size: var(--md-sys-typescale-label-large-size, 0.875rem);
      color: var(--md-sys-color-on-surface-variant);
      white-space: nowrap;
    }

    .period-selector:hover {
      background-color: var(--md-sys-color-surface-variant);
    }

    .period-selector:focus-visible,
    .day:focus-visible,
    .month:focus-visible,
    .year:focus-visible {
      outline: 2px solid var(--md-sys-color-primary);
      outline-offset: 1px;
    }

    .dropdown-icon {
      font-size: 18px;
      margin-left: 2px;
    }

    .arrows {
      display: flex;
      flex-shrink: 0;
    }

    .calendar {
      display: flex;
      flex-direction: column;
    }

    .weekdays {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      margin-bottom: 4px;
    }

    .weekday {
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      font-size: var(--md-sys-typescale-body-small-size, 0.75rem);
      line-height: var(--md-sys-typescale-body-small-line-height, 1rem);
      color: var(--md-sys-color-on-surface-variant);
      width: 40px;
      height: 24px;
    }

    .days {
      display: flex;
      flex-direction: column;
      row-gap: 4px;
    }

    .week {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
    }

    .day {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      padding: 0;
      border: none;
      background: transparent;
      font-family: inherit;
      text-align: center;
      border-radius: 50%;
      cursor: pointer;
      font-size: var(--md-sys-typescale-body-medium-size, 0.875rem);
      line-height: var(--md-sys-typescale-body-medium-line-height, 1.25rem);
      color: var(--md-sys-color-on-surface);
      position: relative;
    }

    .day:hover {
      background-color: var(--md-sys-color-surface-variant);
    }

    .day.empty {
      pointer-events: none;
    }

    .day.disabled {
      color: var(--md-sys-color-on-surface-variant);
      opacity: 0.38;
      pointer-events: none;
    }

    .day.today {
      border: 1px solid var(--md-sys-color-primary);
      color: var(--md-sys-color-primary);
      box-sizing: border-box;
    }

    .day.selected {
      background-color: var(--md-sys-color-primary);
      color: var(--md-sys-color-on-primary);
    }

    .day.selected:hover {
      background-color: var(--md-sys-color-primary);
    }

    .month-list {
      height: 250px;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px 8px;
      align-content: center;
      padding: 8px 4px;
      box-sizing: border-box;
    }

    .month {
      height: 40px;
      border: none;
      background: transparent;
      font-family: inherit;
      color: var(--md-sys-color-on-surface);
      cursor: pointer;
      border-radius: 20px;
      font-size: var(--md-sys-typescale-label-large-size, 0.875rem);
      font-weight: 500;
    }

    .month:hover:not(:disabled):not(.selected) {
      background-color: var(--md-sys-color-surface-variant);
    }

    .month:disabled {
      color: var(--md-sys-color-on-surface-variant);
      opacity: 0.38;
      cursor: default;
    }

    .month.selected {
      background-color: var(--md-sys-color-primary);
      color: var(--md-sys-color-on-primary);
    }

    .year-list {
      position: relative;
      height: 250px;
      overflow-y: auto;
      overscroll-behavior: contain;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px 4px;
      align-content: start;
      padding: 4px;
      box-sizing: border-box;
    }

    .year {
      height: 36px;
      border: none;
      background: transparent;
      font-family: inherit;
      color: var(--md-sys-color-on-surface);
      cursor: pointer;
      border-radius: 18px;
      font-size: var(--md-sys-typescale-label-large-size, 0.875rem);
      font-weight: 500;
    }

    .year:hover {
      background-color: var(--md-sys-color-surface-variant);
    }

    .year.selected {
      background-color: var(--md-sys-color-primary);
      color: var(--md-sys-color-on-primary);
      scroll-initial-target: nearest;
    }

    .actions {
      display: flex;
      justify-content: flex-end;
      padding: 8px 12px;
      gap: 8px;
    }
  `
}

customElements.define('md-date-picker', DatePicker)
