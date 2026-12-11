import { html, css, LitElement } from 'lit'
import '../dialog/dialog.js'
import '../buttons/button.js'
import './date-picker.js'
import './time-picker.js'

function getDeepActiveElement() {
  if (typeof document === 'undefined') return null
  let active = document.activeElement
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement
  }
  return active
}

function isNodeInsideRoot(root, node) {
  if (!root || !node) return false
  let current = node
  while (current) {
    if (current === root) return true
    if (typeof root.contains === 'function' && root.contains(current)) return true
    const nodeRoot = typeof current.getRootNode === 'function' ? current.getRootNode() : null
    if (!nodeRoot || nodeRoot === current) break
    if (nodeRoot === root) return true
    current = nodeRoot.host || null
  }
  return false
}

/**
 * @typedef {'date' | 'time' | 'datetime-local'} DateTimePickerType
 */

/**
 * Material Design 3 modal dialog hosting date and/or time pickers (`<md-datetime-picker-dialog>`).
 *
 * @fires change {CustomEvent<{value: string}>} Dispatched when the user confirms a new value.
 * @fires confirm {CustomEvent<{value: string}>} Dispatched when the confirm action is activated.
 * @fires cancel {Event} Dispatched when the dialog is canceled.
 * @fires close {Event} Dispatched when the dialog closes.
 */
export class DateTimePickerDialog extends LitElement {
  static properties = {
    open: { type: Boolean, reflect: true },
    value: { type: String, reflect: true },
    type: { type: String, reflect: true }, // 'date' | 'time' | 'datetime-local'
    min: { type: String },
    max: { type: String },
    format: { type: Number }, // 12 | 24
    _date: { state: true },
    _time: { state: true },
  }

  constructor() {
    super()
    this.open = false
    this.value = ''
    /** @type {DateTimePickerType} */
    this.type = 'date'
    this.min = ''
    this.max = ''
    this.format = 12
    this._date = ''
    this._time = ''
    this._valueOnOpen = ''
    this._hasOpenSnapshot = false
    this._returnFocusEl = null
  }

  willUpdate(changedProperties) {
    if (changedProperties.has('open') && this.open && !changedProperties.get('open')) {
      this._captureReturnFocus()
    }
  }

  updated(changedProperties) {
    if (changedProperties.has('open') && this.open) {
      this._valueOnOpen = this.value
      this._hasOpenSnapshot = true
      this._captureReturnFocus()
      this.syncInternalState()
      this.renderRoot?.querySelector('md-date-picker')?.resetView?.(this._date)
      this.renderRoot?.querySelector('md-time-picker')?.resetView?.(this._time)
    } else if (changedProperties.has('value') && !this.open) {
      // If value changes while closed, also sync (optional, but good practice)
      this.syncInternalState()
    }
  }

  _captureReturnFocus() {
    if (this._returnFocusEl) return
    const active = getDeepActiveElement()
    if (!active || (typeof document !== 'undefined' && active === document.body)) return
    if (isNodeInsideRoot(this.renderRoot, active)) {
      return
    }
    this._returnFocusEl = active
  }

  syncInternalState() {
    if (this.type === 'date') {
      this._date = this.value || ''
    } else if (this.type === 'time') {
      this._time = this.value || '00:00'
    } else if (this.type === 'datetime-local') {
      if (this.value && typeof this.value === 'string') {
        const [d, t] = this.value.split('T')
        this._date = d || ''
        this._time = t || ''
      } else {
        this._date = ''
        this._time = ''
      }
    }
  }

  render() {
    return html`
      <md-dialog
        ?open=${this.open}
        @cancel=${this.handleDialogCancel}
        @close=${this.handleClose}
        @closed=${this.handleDialogClosed}
        .quick=${true}
        class="dialog">
        <div slot="headline">${this.getHeadline()}</div>
        <div slot="content" class="content">${this.renderPickers()}</div>
        <div slot="actions">
          <md-button @click=${this.cancel} color="text">Cancel</md-button>
          <md-button @click=${this.confirm} color="text">OK</md-button>
        </div>
      </md-dialog>
    `
  }

  getHeadline() {
    if (this.type === 'date') return 'Select Date'
    if (this.type === 'time') return 'Select Time'
    return 'Select Date and Time'
  }

  renderPickers() {
    if (this.type === 'date') {
      return html`<md-date-picker
        .value=${this._date}
        .min=${this.min}
        .max=${this.max}
        @change=${this.handleDateChange}
        hide-header></md-date-picker>`
    }
    if (this.type === 'time') {
      return html`<md-time-picker
        .value=${this._time}
        .format=${this.format}
        @change=${this.handleTimeChange}></md-time-picker>`
    }
    // datetime-local
    return html`
      <div class="combined-pickers">
        <md-date-picker
          .value=${this._date}
          .min=${this.min}
          .max=${this.max}
          @change=${this.handleDateChange}
          hide-header></md-date-picker>
        <div class="separator"></div>
        <md-time-picker .value=${this._time} .format=${this.format} @change=${this.handleTimeChange}></md-time-picker>
      </div>
    `
  }

  handleDateChange(e) {
    this._date = e.target.value
    if (this.type === 'date') {
      this.value = this._date
    } else {
      this.updateValue()
    }
  }

  handleTimeChange(e) {
    this._time = e.target.value
    if (this.type === 'time') {
      this.value = this._time
    } else {
      this.updateValue()
    }
  }

  updateValue() {
    if (this.type === 'datetime-local') {
      if (this._date && this._time) {
        this.value = `${this._date}T${this._time}`
      }
    }
  }

  confirm() {
    if (this.type === 'datetime-local') {
      const timePicker = this.renderRoot?.querySelector('md-time-picker')
      if (timePicker && typeof timePicker.validateInputs === 'function' && !timePicker.validateInputs()) {
        return
      }
      const pickerDate = this._date || this.renderRoot?.querySelector('md-date-picker')?.value || ''
      const pickerTime = this._time || timePicker?.value || '00:00'
      if (!pickerDate) return // Date is mandatory
      this._date = pickerDate
      this._time = pickerTime
      this.value = `${pickerDate}T${pickerTime}`
    } else if (this.type === 'date') {
      const pickerDate = this._date || this.renderRoot?.querySelector('md-date-picker')?.value || ''
      if (pickerDate) {
        this._date = pickerDate
        this.value = pickerDate
      }
    } else if (this.type === 'time') {
      const timePicker = this.renderRoot?.querySelector('md-time-picker')
      if (timePicker && typeof timePicker.validateInputs === 'function' && !timePicker.validateInputs()) {
        return
      }
      const pickerTime = this._time || timePicker?.value || '00:00'
      this._time = pickerTime
      this.value = pickerTime
    }

    this._hasOpenSnapshot = false
    this.open = false
    this.dispatchEvent(new Event('change', { bubbles: true }))
    this.dispatchEvent(new Event('confirm', { bubbles: true, composed: true }))
  }

  _revertUncommittedValue() {
    if (this._hasOpenSnapshot) {
      this.value = this._valueOnOpen
      this._hasOpenSnapshot = false
      this.syncInternalState()
    }
  }

  handleDialogCancel(e) {
    const allowed = this.dispatchEvent(new Event('cancel', { bubbles: true, composed: true, cancelable: true }))
    if (!allowed) {
      e.preventDefault()
      return
    }
    this._revertUncommittedValue()
  }

  cancel() {
    const allowed = this.dispatchEvent(new Event('cancel', { bubbles: true, composed: true, cancelable: true }))
    if (!allowed) {
      return
    }
    this._revertUncommittedValue()
    this.open = false
  }

  handleClose() {
    this._hasOpenSnapshot = false
    this.open = false
    this.dispatchEvent(new Event('close', { bubbles: true, composed: true }))
  }

  handleDialogClosed() {
    const target = this._returnFocusEl
    this._returnFocusEl = null
    if (!target || target.isConnected === false) return
    const current = getDeepActiveElement()
    const focusLost =
      !current ||
      (typeof document !== 'undefined' && current === document.body) ||
      isNodeInsideRoot(this.renderRoot, current)
    if (focusLost) {
      target.focus?.()
    }
  }

  show() {
    if (!this.open) {
      this._returnFocusEl = null
    }
    this._captureReturnFocus()
    this.open = true
  }

  close() {
    this.open = false
  }

  static styles = css`
    md-dialog {
      position: absolute;
      z-index: 1000;
      --md-dialog-container-max-width: 800px;
    }

    .combined-pickers {
      display: flex;
      flex-direction: column;
      gap: 24px;
      align-items: center;
      justify-content: center;
    }

    .separator {
      width: 100%;
      height: 1px;
      background-color: var(--md-sys-color-outline-variant, #cac4d0);
      display: block;
    }

    @media (min-width: 650px) {
      .combined-pickers {
        flex-direction: row;
        align-items: flex-start;
        flex-wrap: nowrap;
      }
      .separator {
        width: 1px;
        height: auto;
        align-self: stretch;
      }
    }
  `
}

customElements.define('md-datetime-picker-dialog', DateTimePickerDialog)
