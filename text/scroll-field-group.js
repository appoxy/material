/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */

import { html, LitElement, nothing } from 'lit'
import { requestUpdateOnAriaChange } from '../internal/aria/delegate.js'
import { scrollFieldGroupStyles } from './scroll-field-styles.js'

export class ScrollFieldGroup extends LitElement {
  static styles = [scrollFieldGroupStyles]
  static properties = {
    label: { type: String },
    plain: { type: Boolean, reflect: true },
  }

  constructor() {
    super()
    this.label = ''
    this.plain = false
  }

  render() {
    const ariaLabel = this.ariaLabel || this.label || nothing
    return html`
      ${this.label ? html`<div class="group-header" part="header">${this.label}</div>` : nothing}
      <div class="group-row" part="group" role="group" aria-label=${ariaLabel}>
        <slot></slot>
      </div>
    `
  }
}

;(() => {
  requestUpdateOnAriaChange(ScrollFieldGroup)
})()

if (!customElements.get('md-scroll-field-group')) customElements.define('md-scroll-field-group', ScrollFieldGroup)
