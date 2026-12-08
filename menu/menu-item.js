/**
 * @license
 * Copyright 2022 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
/**
 * @summary Menus display a list of choices on a temporary surface.
 *
 * @description
 * Menu items are the selectable choices within the menu. Menu items must
 * implement the `MenuItem` interface and also have the `md-menu-item`
 * attribute. Additionally menu items are list items so they must also have the
 * `md-list-item` attribute.
 *
 * Menu items can control a menu by selectively firing the `close-menu` and
 * `deselect-items` events.
 *
 * @final
 * @suppress {visibility}
 */
import '../internal/focus/focus-ring.js'
import '../labs/item/item.js'
import '../internal/ripple/ripple.js'
import { css, html, LitElement, nothing } from 'lit'
import { classMap } from 'lit/directives/class-map.js'
import { literal, html as staticHtml } from 'lit/static-html.js'
import { MenuItemController } from './controllers/menuItemController.js'

export const menuItemStyles = css`
  :host {
    display: flex;
    text-wrap: nowrap;
    --_shape-start-start: var(--md-menu-item-shape, 0px);
    --_shape-start-end: var(--md-menu-item-shape, 0px);
    --_shape-end-start: var(--md-menu-item-shape, 0px);
    --_shape-end-end: var(--md-menu-item-shape, 0px);
    --_shape-duration: 200ms;
    --md-ripple-hover-color: var(--md-menu-item-hover-state-layer-color, var(--md-sys-color-on-surface, #1d1b20));
    --md-ripple-hover-opacity: var(--md-menu-item-hover-state-layer-opacity, 0.08);
    --md-ripple-pressed-color: var(--md-menu-item-pressed-state-layer-color, var(--md-sys-color-on-surface, #1d1b20));
    --md-ripple-pressed-opacity: var(--md-menu-item-pressed-state-layer-opacity, 0.12);
  }
  @media (prefers-reduced-motion: reduce) {
    :host {
      --_shape-duration: 0s;
    }
  }
  :host,
  .list-item,
  md-ripple,
  md-item {
    border-start-start-radius: var(--_shape-start-start);
    border-start-end-radius: var(--_shape-start-end);
    border-end-start-radius: var(--_shape-end-start);
    border-end-end-radius: var(--_shape-end-end);
    transition:
      background-color 200ms cubic-bezier(0.2, 0, 0, 1),
      border-radius var(--_shape-duration) cubic-bezier(0.2, 0, 0, 1),
      border-start-start-radius var(--_shape-duration) cubic-bezier(0.2, 0, 0, 1),
      border-start-end-radius var(--_shape-duration) cubic-bezier(0.2, 0, 0, 1),
      border-end-start-radius var(--_shape-duration) cubic-bezier(0.2, 0, 0, 1),
      border-end-end-radius var(--_shape-duration) cubic-bezier(0.2, 0, 0, 1);
  }
  :host([hidden]) {
    display: none;
  }
  :host([selected]),
  :host(:not([menu-position])) .list-item.selected {
    --_shape-start-start: var(--md-menu-item-selected-shape, var(--md-menu-item-shape, 0px));
    --_shape-start-end: var(--md-menu-item-selected-shape, var(--md-menu-item-shape, 0px));
    --_shape-end-start: var(--md-menu-item-selected-shape, var(--md-menu-item-shape, 0px));
    --_shape-end-end: var(--md-menu-item-selected-shape, var(--md-menu-item-shape, 0px));
  }
  :host([menu-position]) {
    margin: 2px 4px;
    --_shape-start-start: var(--md-menu-item-shape, var(--md-sys-shape-corner-extra-small, 4px));
    --_shape-start-end: var(--md-menu-item-shape, var(--md-sys-shape-corner-extra-small, 4px));
    --_shape-end-start: var(--md-menu-item-shape, var(--md-sys-shape-corner-extra-small, 4px));
    --_shape-end-end: var(--md-menu-item-shape, var(--md-sys-shape-corner-extra-small, 4px));
  }
  :host([menu-position='first']) {
    --_shape-start-start: var(--md-sys-shape-corner-medium, 12px);
    --_shape-start-end: var(--md-sys-shape-corner-medium, 12px);
    --_shape-end-start: var(--md-sys-shape-corner-extra-small, 4px);
    --_shape-end-end: var(--md-sys-shape-corner-extra-small, 4px);
  }
  :host([menu-position='last']) {
    --_shape-start-start: var(--md-sys-shape-corner-extra-small, 4px);
    --_shape-start-end: var(--md-sys-shape-corner-extra-small, 4px);
    --_shape-end-start: var(--md-sys-shape-corner-medium, 12px);
    --_shape-end-end: var(--md-sys-shape-corner-medium, 12px);
  }
  :host([menu-position='single']),
  :host([menu-position]:hover),
  :host([menu-position]:focus-within) {
    --_shape-start-start: var(--md-sys-shape-corner-medium, 12px);
    --_shape-start-end: var(--md-sys-shape-corner-medium, 12px);
    --_shape-end-start: var(--md-sys-shape-corner-medium, 12px);
    --_shape-end-end: var(--md-sys-shape-corner-medium, 12px);
  }
  :host([menu-position][selected]),
  :host([menu-position]) .list-item.selected {
    --_shape-start-start: var(--md-menu-item-selected-shape, var(--md-sys-shape-corner-medium, 12px));
    --_shape-start-end: var(--md-menu-item-selected-shape, var(--md-sys-shape-corner-medium, 12px));
    --_shape-end-start: var(--md-menu-item-selected-shape, var(--md-sys-shape-corner-medium, 12px));
    --_shape-end-end: var(--md-menu-item-selected-shape, var(--md-sys-shape-corner-medium, 12px));
  }
  :host([disabled]) {
    opacity: var(--md-menu-item-disabled-opacity, 0.38);
    pointer-events: none;
  }
  md-focus-ring {
    z-index: 1;
    --md-focus-ring-shape-start-start: var(--_shape-start-start);
    --md-focus-ring-shape-start-end: var(--_shape-start-end);
    --md-focus-ring-shape-end-start: var(--_shape-end-start);
    --md-focus-ring-shape-end-end: var(--_shape-end-end);
  }
  a,
  button,
  li {
    background: none;
    border: none;
    padding: 0;
    margin: 0;
    text-align: unset;
    text-decoration: none;
  }
  .list-item {
    display: flex;
    flex: 1;
    max-width: inherit;
    min-width: inherit;
    outline: none;
    -webkit-tap-highlight-color: rgba(0, 0, 0, 0);
    background-color: var(--md-menu-item-container-color, transparent);
  }
  .list-item:not(.disabled) {
    cursor: pointer;
  }
  [slot='container'] {
    pointer-events: none;
  }
  md-item {
    flex: 1;
    color: var(--md-menu-item-label-text-color, var(--md-sys-color-on-surface, #1d1b20));
    font-family: var(
      --md-menu-item-label-text-font,
      var(--md-sys-typescale-label-large-font, var(--md-ref-typeface-plain, Roboto))
    );
    font-size: var(--md-menu-item-label-text-size, var(--md-sys-typescale-label-large-size, 0.875rem));
    line-height: var(--md-menu-item-label-text-line-height, var(--md-sys-typescale-label-large-line-height, 1.25rem));
    font-weight: var(
      --md-menu-item-label-text-weight,
      var(--md-sys-typescale-label-large-weight, var(--md-ref-typeface-weight-medium, 500))
    );
    letter-spacing: var(--md-menu-item-label-text-tracking, var(--md-sys-typescale-label-large-tracking, 0.1px));
    min-height: var(--md-menu-item-one-line-container-height, 48px);
    gap: var(--md-menu-item-between-space, 8px);
    padding-top: var(--md-menu-item-top-space, 8px);
    padding-bottom: var(--md-menu-item-bottom-space, 8px);
    padding-inline-start: var(--md-menu-item-leading-space, 12px);
    padding-inline-end: var(--md-menu-item-trailing-space, 12px);
  }
  md-item[multiline] {
    min-height: var(--md-menu-item-two-line-container-height, 64px);
  }
  [slot='supporting-text'] {
    color: var(--md-menu-item-supporting-text-color, var(--md-sys-color-on-surface-variant, #49454f));
    font-family: var(
      --md-menu-item-supporting-text-font,
      var(--md-sys-typescale-body-small-font, var(--md-ref-typeface-plain, Roboto))
    );
    font-size: var(--md-menu-item-supporting-text-size, var(--md-sys-typescale-body-small-size, 0.75rem));
    line-height: var(--md-menu-item-supporting-text-line-height, var(--md-sys-typescale-body-small-line-height, 1rem));
    font-weight: var(
      --md-menu-item-supporting-text-weight,
      var(--md-sys-typescale-body-small-weight, var(--md-ref-typeface-weight-regular, 400))
    );
    letter-spacing: var(--md-menu-item-supporting-text-tracking, var(--md-sys-typescale-body-small-tracking, 0.4px));
  }
  [slot='trailing-supporting-text'] {
    color: var(--md-menu-item-trailing-supporting-text-color, var(--md-sys-color-on-surface-variant, #49454f));
    font-family: var(
      --md-menu-item-trailing-supporting-text-font,
      var(--md-sys-typescale-label-small-font, var(--md-ref-typeface-plain, Roboto))
    );
    font-size: var(--md-menu-item-trailing-supporting-text-size, var(--md-sys-typescale-label-small-size, 0.6875rem));
    line-height: var(
      --md-menu-item-trailing-supporting-text-line-height,
      var(--md-sys-typescale-label-small-line-height, 1rem)
    );
    font-weight: var(
      --md-menu-item-trailing-supporting-text-weight,
      var(--md-sys-typescale-label-small-weight, var(--md-ref-typeface-weight-medium, 500))
    );
  }
  :is([slot='start'], [slot='end'])::slotted(:not(md-checkbox, md-radio, md-switch)) {
    fill: currentColor;
    font-size: var(--md-menu-item-icon-size, 20px);
    width: var(--md-menu-item-icon-size, 20px);
    height: var(--md-menu-item-icon-size, 20px);
    max-width: var(--md-menu-item-icon-size, 20px);
    max-height: var(--md-menu-item-icon-size, 20px);
    box-sizing: border-box;
    object-fit: contain;
    flex-shrink: 0;
  }
  :is([slot='start'], [slot='end'])::slotted(img) {
    border-radius: inherit;
    object-fit: cover;
  }
  :is([slot='start'], [slot='end'])::slotted(md-icon) {
    --md-icon-size: var(--md-menu-item-icon-size, 20px);
    font-size: var(--md-menu-item-icon-size, 20px);
  }
  :is([slot='start'], [slot='end'])::slotted(:is(md-checkbox, md-radio, md-switch)) {
    flex-shrink: 0;
  }
  .list-item.checkable :is([slot='start'], [slot='end'])::slotted(:is(md-checkbox, md-radio, md-switch, input)) {
    pointer-events: none;
  }
  .selection-indicator {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--md-menu-item-icon-size, 20px);
    height: var(--md-menu-item-icon-size, 20px);
    flex-shrink: 0;
  }
  .selection-indicator svg {
    width: 18px;
    height: 18px;
    fill: currentColor;
  }
  [slot='start'] {
    color: var(--md-menu-item-leading-icon-color, var(--md-sys-color-on-surface-variant, #49454f));
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  [slot='end'] {
    color: var(--md-menu-item-trailing-icon-color, var(--md-sys-color-on-surface-variant, #49454f));
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .list-item.selected {
    background-color: var(--md-menu-item-selected-container-color, var(--md-sys-color-secondary-container, #e8def8));
  }
  .selected:not(.disabled) ::slotted(*) {
    color: var(--md-menu-item-selected-label-text-color, var(--md-sys-color-on-secondary-container, #1d192b));
  }
  .selected:not(.disabled) [slot='start'],
  .selected:not(.disabled) [slot='end'] {
    color: var(
      --md-menu-item-selected-icon-color,
      var(--md-menu-item-selected-label-text-color, var(--md-sys-color-on-secondary-container, #1d192b))
    );
  }
  @media (forced-colors: active) {
    :host([disabled]),
    :host([disabled]) slot {
      color: GrayText;
      opacity: 1;
    }
    .list-item {
      position: relative;
    }
    .list-item.selected::before {
      content: '';
      position: absolute;
      inset: 0;
      box-sizing: border-box;
      border-radius: inherit;
      pointer-events: none;
      border: 3px double CanvasText;
    }
  }
`

const SELECTION_CONTROL_SELECTOR = 'md-checkbox, md-radio, md-switch, input[type="checkbox"], input[type="radio"]'

const CHECKMARK_SVG = html`<svg viewBox="0 0 24 24" aria-hidden="true">
  <path d="M9.55 18 3.85 12.3l1.425-1.425L9.55 15.15l9.175-9.175L20.15 7.4Z" />
</svg>`

function findSelectionControls(elements) {
  const controls = []
  for (const el of elements) {
    if (!el) continue
    if (el.matches?.(SELECTION_CONTROL_SELECTOR)) {
      controls.push(el)
    } else if (el.querySelectorAll) {
      controls.push(...el.querySelectorAll(SELECTION_CONTROL_SELECTOR))
    }
  }
  return controls
}

/**
 * @typedef {'menuitem' | 'menuitemcheckbox' | 'menuitemradio' | 'option' | 'button' | 'link'} MenuItemType
 */

/**
 * A Material 3 menu item component.
 *
 * @slot - Default slot for the menu item headline text.
 * @slot headline - Primary headline text.
 * @slot supporting-text - Secondary supporting text.
 * @slot trailing-supporting-text - Trailing text or keyboard shortcut hint.
 * @slot overline - Overline text above the headline.
 * @slot start - Leading icon or selection control.
 * @slot end - Trailing icon or control.
 * @fires close-menu {CustomEvent<{initiator: MenuItem, reason: object, itemPath: MenuItem[]}>}
 * Closes the encapsulating menu on closable interaction. --bubbles --composed
 * @fires menu-item-select {CustomEvent<{item: MenuItem, originalEvent: Event}>}
 * Fired when a checkable menu item (`menuitemcheckbox` or `menuitemradio`) is activated. --bubbles --composed
 * @cssprop --md-menu-item-container-color - Container background color.
 * @cssprop --md-menu-item-shape - Border radius of the menu item.
 * @cssprop --md-menu-item-selected-shape - Border radius when selected.
 * @cssprop --md-menu-item-label-text-color - Headline text color.
 */
export class MenuItem extends LitElement {
  static properties = {
    disabled: { type: Boolean, reflect: true },
    type: { type: String },
    value: { type: String },
    href: { type: String },
    target: { type: String },
    keepOpen: { type: Boolean, attribute: 'keep-open' },
    selected: { type: Boolean, reflect: true },
    noCheckmark: { type: Boolean, attribute: 'no-checkmark', reflect: true },
    menuItemController: { type: MenuItemController },
    typeaheadText: { type: String, attribute: 'typeahead-text' },
    _hasStartContent: { state: true },
    _hasEndContent: { state: true },
    _hasSelectionControl: { state: true },
  }

  constructor() {
    super()
    /**
     * Disables the item and makes it non-selectable and non-interactive.
     */
    this.disabled = false
    /**
     * Sets the behavior and role of the menu item, defaults to "menuitem".
     * Supported values: "menuitem", "menuitemcheckbox", "menuitemradio", "option", "button", "link".
     * @type {MenuItemType}
     */
    this.type = 'menuitem'
    /**
     * Optional value associated with this item when used in selectable menus.
     */
    this.value = ''
    /**
     * Sets the underlying `HTMLAnchorElement`'s `href` resource attribute.
     */
    this.href = ''
    /**
     * Sets the underlying `HTMLAnchorElement`'s `target` attribute when `href` is
     * set.
     */
    this.target = ''
    /**
     * Keeps the menu open if clicked or keyboard selected.
     */
    this.keepOpen = false
    /**
     * Sets the item in the selected state.
     */
    this.selected = false
    /**
     * Suppresses the automatic checkmark indicator in checkable (`menuitemcheckbox`/`menuitemradio`) mode.
     */
    this.noCheckmark = false
    this._hasStartContent = false
    this._hasEndContent = false
    this._hasSelectionControl = false
    this.menuItemController = this.createMenuItemController({
      getHeadlineElements: () => {
        return this.headlineElements
      },
      getSupportingTextElements: () => {
        return this.supportingTextElements
      },
      getDefaultElements: () => {
        return this.defaultElements
      },
      getInteractiveElement: () => this.listItemRoot,
    })
  }
  /**
   * Creates the MenuItemController instance for this item. Subclasses can
   * override this hook to supply a specialized controller without creating
   * and removing a throwaway base controller.
   */
  createMenuItemController(config) {
    return new MenuItemController(this, config)
  }
  /**
   * The text that is selectable via typeahead. If not set, defaults to the
   * innerText of the item slotted into the `"headline"` slot.
   */
  get typeaheadText() {
    return this.menuItemController.typeaheadText
  }
  set typeaheadText(text) {
    this.menuItemController.setTypeaheadText(text)
  }

  get listItemRoot() {
    return this.renderRoot.querySelector('.list-item')
  }
  get headlineElements() {
    return this.renderRoot?.querySelector('slot[name="headline"]')?.assignedElements() ?? []
  }
  get supportingTextElements() {
    return this.renderRoot?.querySelector('slot[name="supporting-text"]')?.assignedElements() ?? []
  }
  get defaultElements() {
    return this.renderRoot?.querySelector('slot:not([name])')?.assignedNodes() ?? []
  }

  firstUpdated(changed) {
    super.firstUpdated?.(changed)
    this.syncSlottedContent()
  }

  updated(changed) {
    super.updated?.(changed)
    if (changed.has('selected') || changed.has('type') || changed.has('disabled')) {
      this.syncSlottedControls()
    }
  }

  handleSlotChange() {
    this.syncSlottedContent()
  }

  syncSlottedContent() {
    const startEls = this.renderRoot?.querySelector('slot[name="start"]')?.assignedElements() ?? []
    const endEls = this.renderRoot?.querySelector('slot[name="end"]')?.assignedElements() ?? []
    this._hasStartContent = startEls.length > 0
    this._hasEndContent = endEls.length > 0
    const controls = findSelectionControls([...startEls, ...endEls])
    this._hasSelectionControl = controls.length > 0
    this.syncSlottedControls(controls)
  }

  syncSlottedControls(controls) {
    if (!this.menuItemController.isCheckable) return
    const list =
      controls ??
      findSelectionControls([
        ...(this.renderRoot?.querySelector('slot[name="start"]')?.assignedElements() ?? []),
        ...(this.renderRoot?.querySelector('slot[name="end"]')?.assignedElements() ?? []),
      ])
    for (const control of list) {
      const tag = control.tagName?.toLowerCase()
      if (tag === 'md-switch') {
        control.selected = Boolean(this.selected)
      } else {
        control.checked = Boolean(this.selected)
      }
      control.tabIndex = -1
      control.setAttribute?.('aria-hidden', 'true')
    }
  }

  render() {
    const isCheckable = this.menuItemController.isCheckable
    const showAutoCheckmark = isCheckable && !this.noCheckmark && !this._hasSelectionControl
    const showLeadingCheckmark = showAutoCheckmark && !this._hasStartContent
    const showTrailingCheckmark = showAutoCheckmark && this._hasStartContent && !this._hasEndContent

    return this.renderListItem(html`
      <md-item>
        <div slot="container">${this.renderRipple()} ${this.renderFocusRing()}</div>
        ${
          showLeadingCheckmark
            ? html`<span class="selection-indicator" slot="start" aria-hidden="true">
                ${this.selected ? CHECKMARK_SVG : nothing}
                <slot name="start" @slotchange=${this.handleSlotChange}></slot>
              </span>`
            : html`<slot name="start" slot="start" @slotchange=${this.handleSlotChange}></slot>`
        }
        ${
          showTrailingCheckmark
            ? html`<span class="selection-indicator trailing" slot="end" aria-hidden="true">
                ${this.selected ? CHECKMARK_SVG : nothing}
                <slot name="end" @slotchange=${this.handleSlotChange}></slot>
              </span>`
            : html`<slot name="end" slot="end" @slotchange=${this.handleSlotChange}></slot>`
        }
        ${this.renderBody()}
      </md-item>
    `)
  }
  /**
   * Renders the root list item.
   *
   * @param content the child content of the list item.
   */
  renderListItem(content) {
    const isAnchor = this.type === 'link'
    let tag
    switch (this.menuItemController.tagName) {
      case 'a':
        tag = literal`a`
        break
      case 'button':
        tag = literal`button`
        break
      default:
      case 'li':
        tag = literal`li`
        break
    }
    const target = isAnchor && !!this.target ? this.target : nothing
    const ariaChecked = this.menuItemController.isCheckable
      ? this.ariaChecked || (this.selected ? 'true' : 'false')
      : this.ariaChecked || nothing
    const ariaSelected =
      this.menuItemController.role === 'option'
        ? this.ariaSelected || (this.selected ? 'true' : 'false')
        : this.ariaSelected || nothing
    return staticHtml`
      <${tag}
        id="item"
        tabindex=${this.disabled && !isAnchor ? -1 : 0}
        role=${this.menuItemController.role}
        aria-label=${this.ariaLabel || nothing}
        aria-selected=${ariaSelected}
        aria-checked=${ariaChecked}
        aria-disabled=${this.disabled ? 'true' : nothing}
        aria-expanded=${this.ariaExpanded || nothing}
        aria-haspopup=${this.ariaHasPopup || nothing}
        class="list-item ${classMap(this.getRenderClasses())}"
        href=${this.href || nothing}
        target=${target}
        @click=${this.menuItemController.onClick}
        @keydown=${this.menuItemController.onKeydown}
      >${content}</${tag}>
    `
  }
  /**
   * Handles rendering of the ripple element.
   */
  renderRipple() {
    return html` <md-ripple part="ripple" for="item" ?disabled=${this.disabled}></md-ripple>`
  }
  /**
   * Handles rendering of the focus ring.
   */
  renderFocusRing() {
    return html` <md-focus-ring part="focus-ring" for="item" inward></md-focus-ring>`
  }
  /**
   * Classes applied to the list item root.
   */
  getRenderClasses() {
    return {
      disabled: this.disabled,
      selected: this.selected,
      checkable: this.menuItemController.isCheckable,
    }
  }
  /**
   * Handles rendering the headline and supporting text.
   */
  renderBody() {
    return html`
      <slot></slot>
      <slot name="overline" slot="overline"></slot>
      <slot name="headline" slot="headline"></slot>
      <slot name="supporting-text" slot="supporting-text"></slot>
      <slot name="trailing-supporting-text" slot="trailing-supporting-text"></slot>
    `
  }
  focus() {
    // TODO(b/300334509): needed for some cases where delegatesFocus doesn't
    // work programmatically like in FF and select-option
    this.listItemRoot?.focus()
  }

  static styles = [menuItemStyles]
}

/** @nocollapse */
MenuItem.shadowRootOptions = {
  ...LitElement.shadowRootOptions,
  delegatesFocus: true,
}

customElements.define('md-menu-item', MenuItem)
