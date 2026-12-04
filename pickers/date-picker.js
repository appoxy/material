import { html, css, LitElement, nothing } from 'lit'
import { classMap } from 'lit/directives/class-map.js'
import '../icon/icon.js'
import '../buttons/icon-button.js'

export class DatePicker extends LitElement {
  static properties = {
    value: { type: String, reflect: true }, // YYYY-MM-DD
    min: { type: String },
    max: { type: String },
    open: { type: Boolean, reflect: true },
    displayDate: { state: true }, // Date object
    view: { state: true }, // 'day' | 'year' | 'month'
    hideHeader: { type: Boolean, attribute: 'hide-header' },
  }

  constructor() {
    super()
    this.value = ''
    this.displayDate = new Date()
    this.view = 'day'
    this.hideHeader = false
  }

  updated(changedProperties) {
    if (changedProperties.has('value') && this.value) {
      const date = this._parseDate(this.value)
      if (date) {
        this.displayDate = date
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
    this.displayDate = this._parseDate(value) || new Date()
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

  render() {
    return html`
      <div class="container">
        ${this.hideHeader ? nothing : this.renderHeader()} ${this.renderContent()} ${this.renderActions()}
      </div>
    `
  }

  renderHeader() {
    // In M3, the header typically shows the selected date or "Select date"
    // And also controls for switching views.

    // For embedded/modal, the top part usually has "Select date" (subhead) and the selected date (headline).
    // Then below that is the navigation bar (Month Year + Arrows).

    const selectedDate = this._parseDate(this.value)

    const dateString = selectedDate
      ? new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).format(selectedDate)
      : 'Select date'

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
    const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(date)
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

  renderCalendar() {
    const displayDate = this._displayDate
    const year = displayDate.getFullYear()
    const month = displayDate.getMonth()

    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)

    const startingDayOfWeek = firstDay.getDay() // 0 = Sunday
    const totalDays = lastDay.getDate()

    const days = []
    // Empty slots for previous month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(html`<div class="day empty" aria-hidden="true"></div>`)
    }

    // Days
    for (let i = 1; i <= totalDays; i++) {
      const date = new Date(year, month, i)
      const dateString = this.formatDate(date)
      const isSelected = this.value === dateString
      const isToday = this.isToday(date)
      const isDisabled = this.isDateDisabled(date)

      const classes = {
        day: true,
        selected: isSelected,
        today: isToday,
        disabled: isDisabled,
      }

      days.push(html`
        <button
          type="button"
          class=${classMap(classes)}
          ?disabled=${isDisabled}
          aria-pressed=${isSelected ? 'true' : 'false'}
          @click=${() => !isDisabled && this.selectDate(date)}>
          ${i}
        </button>
      `)
    }

    const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

    return html`
      <div class="calendar">
        <div class="weekdays">${weekdays.map((d) => html`<div class="weekday">${d}</div>`)}</div>
        <div class="days">${days}</div>
      </div>
    `
  }

  renderMonthList() {
    const year = this._displayDate.getFullYear()
    const selectedMonth = this._displayDate.getMonth()
    const formatter = new Intl.DateTimeFormat('en-US', { month: 'short' })
    const months = []

    for (let m = 0; m < 12; m++) {
      const isSelected = selectedMonth === m
      const isDisabled = this.isMonthDisabled(year, m)
      const label = formatter.format(new Date(year, m, 1))
      months.push(html`
        <button
          type="button"
          class="month ${isSelected ? 'selected' : ''}"
          ?disabled=${isDisabled}
          aria-pressed=${isSelected ? 'true' : 'false'}
          @click=${() => !isDisabled && this.selectMonth(m)}>
          ${label}
        </button>
      `)
    }

    return html`<div class="month-list" role="group" aria-label="Select month">${months}</div>`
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

  renderYearList() {
    const years = []
    const selectedYear = this._displayDate.getFullYear()
    const { startYear, endYear } = this._getYearRange()

    for (let y = startYear; y <= endYear; y++) {
      const isSelected = selectedYear === y
      years.push(html`
        <button
          type="button"
          class="year ${isSelected ? 'selected' : ''}"
          aria-pressed=${isSelected ? 'true' : 'false'}
          @click=${() => this.selectYear(y)}>
          ${y}
        </button>
      `)
    }

    return html`<div class="year-list" role="group" aria-label="Select year">${years}</div>`
  }

  renderActions() {
    return html`
      <div class="actions">
        <slot name="actions"></slot>
      </div>
    `
  }

  toggleView() {
    this.toggleYearView()
  }

  toggleYearView() {
    this.view = this.view === 'year' ? 'day' : 'year'
  }

  toggleMonthView() {
    this.view = this.view === 'month' ? 'day' : 'month'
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
    this.value = this.formatDate(date)
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
    this.dispatchEvent(new Event('change', { bubbles: true, composed: true }))
  }

  selectMonth(month) {
    const d = this._displayDate
    this.displayDate = new Date(d.getFullYear(), month, 1)
    this.view = 'day'
  }

  selectYear(year) {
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
    this.view = 'day'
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
      /* width: 320px; */ /* Let it be sized by content or container */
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
      font-size: 12px; /* label-medium */
      line-height: 16px;
      letter-spacing: 0.5px;
      font-weight: 500;
      color: var(--md-sys-color-on-surface-variant);
    }

    .headline {
      font-size: 32px; /* headline-large */
      line-height: 40px;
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
      font-size: 14px; /* label-large */
      color: var(--md-sys-color-on-surface-variant);
      white-space: nowrap;
    }

    .period-selector:hover {
      background-color: var(--md-sys-color-surface-variant); /* slightly darker */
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
      text-align: center;
      font-size: 12px;
      color: var(--md-sys-color-on-surface-variant);
      width: 40px;
      height: 24px;
      line-height: 24px;
    }

    .days {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      row-gap: 4px;
    }

    .day {
      width: 40px;
      height: 40px;
      line-height: 40px;
      padding: 0;
      border: none;
      background: transparent;
      font-family: inherit;
      text-align: center;
      border-radius: 50%;
      cursor: pointer;
      font-size: 14px;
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
      line-height: 38px; /* adjust for border */
    }

    .day.selected {
      background-color: var(--md-sys-color-primary);
      color: var(--md-sys-color-on-primary);
    }

    .day.selected:hover {
      background-color: var(--md-sys-color-primary); /* Keep it primary on hover if selected */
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
      font-size: 14px;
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
      font-size: 14px;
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
