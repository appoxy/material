import '../internal/focus/focus-ring.js'
import '../labs/item/item.js'
import '../internal/ripple/ripple.js'
import { html, LitElement, nothing, css } from 'lit'
import { classMap } from 'lit/directives/class-map.js'
import { literal, html as staticHtml } from 'lit/static-html.js'
import { requestUpdateOnAriaChange } from '../internal/aria/delegate.js'
import { createRequestActivationEvent } from './internal/list-navigation-helpers.js'

const SELECTION_CONTROL_SELECTOR = 'md-checkbox, md-radio, md-switch, input[type="checkbox"], input[type="radio"]'
const AVATAR_SELECTOR = 'img, .avatar, [avatar], [data-avatar]'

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

function hasAvatarElement(elements) {
  for (const el of elements) {
    if (!el) continue
    if (el.matches?.(AVATAR_SELECTOR) || el.querySelector?.(AVATAR_SELECTOR)) {
      return true
    }
  }
  return false
}

/**
 * Creates a bubbling composed event signaling that a selectable list item was activated.
 */
export function createSelectListItemEvent(item, originalEvent) {
  return new CustomEvent('list-item-select', {
    bubbles: true,
    composed: true,
    detail: { item, originalEvent },
  })
}

/**
 * @typedef {'text' | 'button' | 'link'} ListItemType
 * @typedef {'single' | 'multi' | 'multiple' | ''} ListItemSelectionMode
 * @typedef {'item' | 'leading' | 'leading-mode'} ListItemSelectionTrigger
 */

/**
 * A Material 3 list item component.
 *
 * @slot - Default slot for the primary headline text.
 * @slot headline - Primary headline text.
 * @slot supporting-text - Secondary supporting text below the headline.
 * @slot trailing-supporting-text - Trailing supporting text or metadata.
 * @slot overline - Overline text above the headline.
 * @slot start - Leading icon, avatar, or selection control.
 * @slot end - Trailing icon, badge, or control.
 * @fires request-activation {Event} Requests the list to set `tabindex=0` on
 * the item and focus it. --bubbles --composed
 * @fires list-item-select {CustomEvent<{item: ListItem, originalEvent: Event}>}
 * Fired when a selectable list item is toggled. --bubbles --composed
 * @cssprop --md-list-item-container-color - Container background color.
 * @cssprop --md-list-item-shape - Border radius of the list item.
 * @cssprop --md-list-item-selected-shape - Border radius when selected.
 * @cssprop --md-list-item-label-text-color - Headline text color.
 * @cssprop --md-list-item-supporting-text-color - Supporting text color.
 */
export class ListItem extends LitElement {
  static properties = {
    disabled: { type: Boolean, reflect: true },
    type: { type: String },
    isListItem: { type: Boolean, attribute: 'md-list-item', reflect: true },
    href: { type: String },
    target: { type: String },
    selected: { type: Boolean, reflect: true },
    value: { type: String },
    selectionMode: { type: String, attribute: 'selection-mode', reflect: true },
    selectionTrigger: { type: String, attribute: 'selection-trigger', reflect: true },
    selectionActive: { type: Boolean, attribute: 'selection-active', reflect: true },
    noCheckmark: { type: Boolean, attribute: 'no-checkmark', reflect: true },
    _hasStartContent: { state: true },
    _hasEndContent: { state: true },
    _hasSelectionControl: { state: true },
    _hasAvatar: { state: true },
  }

  constructor() {
    super(...arguments)
    /**
     * Disables the item and makes it non-selectable and non-interactive.
     */
    this.disabled = false
    /**
     * Sets the behavior of the list item, defaults to "text". Change to "link" or
     * "button" for interactive items.
     * @type {ListItemType}
     */
    this.type = 'text'
    /**
     * READONLY. Sets the `md-list-item` attribute on the element.
     */
    this.isListItem = true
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
     * Whether the list item is currently selected.
     */
    this.selected = false
    /**
     * Optional machine value used by parent `<md-list>` `.value` getter/setter.
     */
    this.value = ''
    /**
     * Selection mode synced from parent `<md-list>`: '', 'single', or 'multi'.
     */
    this.selectionMode = ''
    /**
     * Selection trigger synced from parent `<md-list>`: 'item', 'leading', or 'leading-mode'.
     */
    this.selectionTrigger = 'item'
    /**
     * Whether the parent list currently has one or more items selected (used in 'leading-mode').
     */
    this.selectionActive = false
    /**
     * Suppresses the automatic fallback checkmark indicator in selection mode.
     */
    this.noCheckmark = false
    this._hasStartContent = false
    this._hasEndContent = false
    this._hasSelectionControl = false
    this._hasAvatar = false
  }

  get isDisabled() {
    return this.disabled && (this.type !== 'link' || this.isSelectable)
  }

  get isSelectable() {
    return this.selectionMode === 'single' || this.selectionMode === 'multi' || this.selectionMode === 'multiple'
  }

  get isLeadingTrigger() {
    return this.isSelectable && (this.selectionTrigger === 'leading' || this.selectionTrigger === 'leading-mode')
  }

  get headlineText() {
    const headlineEls = this.renderRoot?.querySelector('slot[name="headline"]')?.assignedElements() ?? []
    const headline = headlineEls
      .map((el) => el.textContent?.trim())
      .filter(Boolean)
      .join(' ')
    if (headline) return headline
    const lightHeadline = this.querySelector?.('[slot="headline"]')?.textContent?.trim()
    if (lightHeadline) return lightHeadline
    const defaultNodes = this.renderRoot?.querySelector('slot:not([name])')?.assignedNodes() ?? []
    const assignedText = defaultNodes
      .map((node) => node.textContent?.trim())
      .filter(Boolean)
      .join(' ')
    if (assignedText) return assignedText
    const lightDefaultNodes = Array.from(this.childNodes ?? []).filter(
      (node) => node.nodeType === 3 || (node.nodeType === 1 && !node.getAttribute?.('slot')),
    )
    return lightDefaultNodes
      .map((node) => node.textContent?.trim())
      .filter(Boolean)
      .join(' ')
  }

  willUpdate(changed) {
    if (this.href) {
      this.type = 'link'
    }
    super.willUpdate(changed)
  }

  firstUpdated(changed) {
    super.firstUpdated?.(changed)
    this.syncSlottedContent()
  }

  updated(changed) {
    super.updated?.(changed)
    if (
      changed.has('selected') ||
      changed.has('selectionMode') ||
      changed.has('selectionTrigger') ||
      changed.has('disabled')
    ) {
      this.syncSlottedControls()
    }
  }

  handleSlotChange() {
    this.syncSlottedContent()
  }

  handleBodySlotChange() {
    this.requestUpdate()
  }

  syncSlottedContent() {
    const startEls = this.renderRoot?.querySelector('slot[name="start"]')?.assignedElements() ?? []
    const endEls = this.renderRoot?.querySelector('slot[name="end"]')?.assignedElements() ?? []
    this._hasStartContent = startEls.length > 0
    this._hasEndContent = endEls.length > 0
    const controls = findSelectionControls([...startEls, ...endEls])
    this._hasSelectionControl = controls.length > 0
    this._hasAvatar = !this._hasSelectionControl && hasAvatarElement(startEls)
    this.syncSlottedControls(controls)
  }

  syncSlottedControls(controls) {
    if (!this.isSelectable) return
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
    if (this.isLeadingTrigger) {
      return this.renderLeadingSelectableItem()
    }
    if (this.isSelectable) {
      return this.renderWholeSelectableItem()
    }
    return this.renderListItem(html`
      <md-item>
        <div slot="container">${this.renderRipple()} ${this.renderFocusRing()}</div>
        <slot name="start" slot="start" @slotchange=${this.handleSlotChange}></slot>
        <slot name="end" slot="end" @slotchange=${this.handleSlotChange}></slot>
        ${this.renderBody()}
      </md-item>
    `)
  }

  /**
   * Renders a whole-item selectable list option (`role="option"`, `aria-selected`).
   */
  renderWholeSelectableItem() {
    const showAvatarMorph = this._hasAvatar
    const showAutoCheckmark = !this.noCheckmark && !this._hasSelectionControl && !showAvatarMorph
    const showLeadingCheckmark = showAutoCheckmark && !this._hasStartContent
    const showTrailingCheckmark = showAutoCheckmark && this._hasStartContent && !this._hasEndContent

    return html`
      <li
        id="item"
        tabindex=${this.isDisabled ? -1 : 0}
        role="option"
        aria-label=${this.ariaLabel || nothing}
        aria-selected=${this.selected ? 'true' : 'false'}
        aria-disabled=${this.isDisabled ? 'true' : nothing}
        class="list-item interactive selectable ${classMap(this.getRenderClasses())}"
        @click=${this.onSelectClick}
        @keydown=${this.onSelectKeydown}
        @keyup=${this.onSelectKeyup}
        @focus=${this.onFocus}>
        <md-item>
          <div slot="container">
            <md-ripple part="ripple" for="item" ?disabled=${this.isDisabled}></md-ripple>
            <md-focus-ring
              @visibility-changed=${this.onFocusRingVisibilityChanged}
              part="focus-ring"
              for="item"
              inward></md-focus-ring>
          </div>
          ${
            showAvatarMorph
              ? html`<span class="avatar-select ${this.selected ? 'selected' : ''}" slot="start">
                  <span class="leading-content"><slot name="start" @slotchange=${this.handleSlotChange}></slot></span>
                  <span class="leading-check" aria-hidden="true">${CHECKMARK_SVG}</span>
                </span>`
              : showLeadingCheckmark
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
      </li>
    `
  }

  /**
   * Renders a list item with a leading/avatar selection trigger button alongside an optional row action
   * without nesting interactive elements.
   */
  renderLeadingSelectableItem() {
    const label = this.ariaLabel || this.headlineText || 'item'
    const isLink = this.type === 'link' && Boolean(this.href)
    const isRowSelectionActive = this.selectionTrigger === 'leading-mode' && this.selectionActive
    const hasRowAction = isLink || this.type === 'button' || isRowSelectionActive
    const target = isLink && !!this.target ? this.target : nothing
    const leadingRole = this.selectionMode === 'single' ? 'radio' : 'checkbox'

    return html`
      <li
        id="item"
        role="listitem"
        class="list-item leading-selectable ${classMap({ ...this.getRenderClasses(), interactive: hasRowAction })}">
        <md-item>
          <div slot="container">
            ${
              hasRowAction
                ? isLink && !isRowSelectionActive
                  ? html`<a
                        id="row-action"
                        class="row-action"
                        href=${this.isDisabled ? nothing : this.href}
                        target=${this.isDisabled ? nothing : target}
                        tabindex=${this.isDisabled ? -1 : nothing}
                        aria-disabled=${this.isDisabled ? 'true' : nothing}
                        aria-label=${label}
                        @click=${this.onRowActionClick}
                        @focus=${this.onFocus}></a>
                      <md-ripple part="ripple" for="row-action" ?disabled=${this.isDisabled}></md-ripple>
                      <md-focus-ring
                        @visibility-changed=${this.onFocusRingVisibilityChanged}
                        part="focus-ring"
                        for="row-action"
                        inward></md-focus-ring>`
                  : html`<button
                        id="row-action"
                        type="button"
                        class="row-action"
                        ?disabled=${this.isDisabled}
                        aria-label=${label}
                        @click=${this.onRowActionClick}
                        @focus=${this.onFocus}></button>
                      <md-ripple part="ripple" for="row-action" ?disabled=${this.isDisabled}></md-ripple>
                      <md-focus-ring
                        @visibility-changed=${this.onFocusRingVisibilityChanged}
                        part="focus-ring"
                        for="row-action"
                        inward></md-focus-ring>`
                : nothing
            }
          </div>
          <button
            id="leading-select"
            type="button"
            class="leading-select ${this.selected ? 'selected' : ''} ${
              this._hasSelectionControl ? 'has-control' : ''
            } ${this._hasStartContent ? 'has-start' : ''}"
            slot="start"
            role=${leadingRole}
            aria-checked=${this.selected ? 'true' : 'false'}
            aria-label=${`Select ${label}`}
            ?disabled=${this.disabled}
            @click=${this.onLeadingSelectClick}
            @focus=${this.onFocus}>
            <span class="leading-content"><slot name="start" @slotchange=${this.handleSlotChange}></slot></span>
            ${
              this._hasSelectionControl
                ? nothing
                : html`<span class="leading-check" aria-hidden="true">${CHECKMARK_SVG}</span>`
            }
            <md-focus-ring part="leading-focus-ring" for="leading-select" inward></md-focus-ring>
          </button>
          <slot name="end" slot="end" @slotchange=${this.handleSlotChange}></slot>
          ${this.renderBody()}
        </md-item>
      </li>
    `
  }

  /**
   * Renders the root list item (non-selectable standard behavior).
   *
   * @param content the child content of the list item.
   */
  renderListItem(content) {
    const isAnchor = this.type === 'link'
    let tag
    switch (this.type) {
      case 'link':
        tag = literal`a`
        break
      case 'button':
        tag = literal`button`
        break
      default:
      case 'text':
        tag = literal`li`
        break
    }
    const isInteractive = this.type !== 'text'
    const target = isAnchor && !!this.target ? this.target : nothing
    return staticHtml`
      <${tag}
        id="item"
        tabindex="${this.isDisabled || !isInteractive ? -1 : 0}"
        ?disabled=${this.isDisabled}
        role="listitem"
        aria-selected=${this.ariaSelected || nothing}
        aria-checked=${this.ariaChecked || nothing}
        aria-expanded=${this.ariaExpanded || nothing}
        aria-haspopup=${this.ariaHasPopup || nothing}
        class="list-item ${classMap(this.getRenderClasses())}"
        href=${this.href || nothing}
        target=${target}
        @focus=${this.onFocus}
      >${content}</${tag}>
    `
  }

  onSelectClick(event) {
    if (this.isDisabled) return
    this.dispatchEvent(createSelectListItemEvent(this, event))
  }

  onSelectKeydown(event) {
    if (this.isDisabled || event.defaultPrevented) return
    if (event.code === 'Enter') {
      event.preventDefault()
      this.dispatchEvent(createSelectListItemEvent(this, event))
    } else if (event.code === 'Space') {
      // Prevent page scroll on Space; toggle on keyup to match native controls.
      event.preventDefault()
    }
  }

  onSelectKeyup(event) {
    if (this.isDisabled || event.defaultPrevented) return
    if (event.code === 'Space') {
      event.preventDefault()
      this.dispatchEvent(createSelectListItemEvent(this, event))
    }
  }

  onLeadingSelectClick(event) {
    event.stopPropagation()
    if (this.disabled) return
    this.dispatchEvent(createSelectListItemEvent(this, event))
  }

  onRowActionClick(event) {
    if (this.disabled) {
      event.preventDefault()
      event.stopPropagation()
      return
    }
    if (this.selectionTrigger === 'leading-mode' && this.selectionActive) {
      event.preventDefault()
      event.stopPropagation()
      this.dispatchEvent(createSelectListItemEvent(this, event))
    }
  }

  /**
   * Handles rendering of the ripple element.
   */
  renderRipple() {
    if (this.type === 'text') {
      return nothing
    }
    return html` <md-ripple part="ripple" for="item" ?disabled=${this.isDisabled}></md-ripple>`
  }

  /**
   * Handles rendering of the focus ring.
   */
  renderFocusRing() {
    if (this.type === 'text') {
      return nothing
    }
    return html` <md-focus-ring
      @visibility-changed=${this.onFocusRingVisibilityChanged}
      part="focus-ring"
      for="item"
      inward></md-focus-ring>`
  }

  onFocusRingVisibilityChanged(e) {}

  /**
   * Classes applied to the list item root.
   */
  getRenderClasses() {
    return {
      disabled: this.isDisabled,
      selected: this.selected,
    }
  }

  /**
   * Handles rendering the headline and supporting text.
   */
  renderBody() {
    return html`
      <slot @slotchange=${this.handleBodySlotChange}></slot>
      <slot name="overline" slot="overline"></slot>
      <slot name="headline" slot="headline" @slotchange=${this.handleBodySlotChange}></slot>
      <slot name="supporting-text" slot="supporting-text"></slot>
      <slot name="trailing-supporting-text" slot="trailing-supporting-text"></slot>
    `
  }

  onFocus() {
    if (this.tabIndex !== -1) {
      return
    }
    // Handles the case where the user clicks on the element and then tabs.
    this.dispatchEvent(createRequestActivationEvent())
  }

  focus() {
    if (this.renderRoot?.activeElement) return
    const target = this.renderRoot?.querySelector('#row-action, #leading-select, .list-item')
    target?.focus()
  }

  get listItemRoot() {
    return this.renderRoot.querySelector('.list-item')
  }

  static styles = [
    css`
      :host {
        display: flex;
        -webkit-tap-highlight-color: rgba(0, 0, 0, 0);
        --_shape-start-start: var(--md-list-item-shape, 0px);
        --_shape-start-end: var(--md-list-item-shape, 0px);
        --_shape-end-start: var(--md-list-item-shape, 0px);
        --_shape-end-end: var(--md-list-item-shape, 0px);
        --_shape-duration: 200ms;
        --md-ripple-hover-color: var(--md-list-item-hover-state-layer-color, var(--md-sys-color-on-surface, #1d1b20));
        --md-ripple-hover-opacity: var(--md-list-item-hover-state-layer-opacity, 0.08);
        --md-ripple-pressed-color: var(
          --md-list-item-pressed-state-layer-color,
          var(--md-sys-color-on-surface, #1d1b20)
        );
        --md-ripple-pressed-opacity: var(--md-list-item-pressed-state-layer-opacity, 0.12);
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
          background-color var(--_shape-duration) cubic-bezier(0.2, 0, 0, 1),
          border-start-start-radius var(--_shape-duration) cubic-bezier(0.2, 0, 0, 1),
          border-start-end-radius var(--_shape-duration) cubic-bezier(0.2, 0, 0, 1),
          border-end-start-radius var(--_shape-duration) cubic-bezier(0.2, 0, 0, 1),
          border-end-end-radius var(--_shape-duration) cubic-bezier(0.2, 0, 0, 1);
      }
      :host([hidden]) {
        display: none;
      }
      /* M3 Expressive Segmented list item shapes: 16px outer, 4px inner, morphing to 16px all-around when selected */
      :host([list-position]) {
        --md-list-item-container-color: var(
          --md-list-item-segmented-container-color,
          var(--md-sys-color-surface-container-lowest, #ffffff)
        );
        --_shape-start-start: var(--md-sys-shape-corner-extra-small, 4px);
        --_shape-start-end: var(--md-sys-shape-corner-extra-small, 4px);
        --_shape-end-start: var(--md-sys-shape-corner-extra-small, 4px);
        --_shape-end-end: var(--md-sys-shape-corner-extra-small, 4px);
      }
      :host([list-position='first']) {
        --_shape-start-start: var(--md-sys-shape-corner-large, 16px);
        --_shape-start-end: var(--md-sys-shape-corner-large, 16px);
      }
      :host([list-position='last']) {
        --_shape-end-start: var(--md-sys-shape-corner-large, 16px);
        --_shape-end-end: var(--md-sys-shape-corner-large, 16px);
      }
      :host([list-position='single']),
      :host([list-position][selected]) {
        --_shape-start-start: var(--md-list-item-selected-shape, var(--md-sys-shape-corner-large, 16px));
        --_shape-start-end: var(--md-list-item-selected-shape, var(--md-sys-shape-corner-large, 16px));
        --_shape-end-start: var(--md-list-item-selected-shape, var(--md-sys-shape-corner-large, 16px));
        --_shape-end-end: var(--md-list-item-selected-shape, var(--md-sys-shape-corner-large, 16px));
      }
      :host(:is([type='button']:not([disabled]), [type='link'])) {
        cursor: pointer;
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
        cursor: inherit;
        padding: 0;
        margin: 0;
        text-align: unset;
        text-decoration: none;
      }
      .list-item {
        background-color: var(--md-list-item-container-color, transparent);
        display: flex;
        flex: 1;
        max-width: inherit;
        min-width: inherit;
        outline: none;
        position: relative;
        -webkit-tap-highlight-color: rgba(0, 0, 0, 0);
        width: 100%;
      }
      .list-item.interactive:not(.disabled) {
        cursor: pointer;
      }
      .list-item.disabled {
        opacity: var(--md-list-item-disabled-opacity, 0.38);
        pointer-events: none;
      }
      .list-item.selected {
        background-color: var(
          --md-list-item-selected-container-color,
          var(--md-sys-color-secondary-container, #e8def8)
        );
      }
      .list-item.selected:not(.disabled) md-item {
        color: var(--md-list-item-selected-label-text-color, var(--md-sys-color-on-secondary-container, #1d192b));
      }
      .list-item.selected:not(.disabled) [slot='supporting-text'],
      .list-item.selected:not(.disabled) [slot='trailing-supporting-text'] {
        color: var(--md-list-item-selected-supporting-text-color, var(--md-sys-color-on-secondary-container, #1d192b));
      }
      .list-item.selected:not(.disabled) [slot='start'],
      .list-item.selected:not(.disabled) [slot='end'] {
        color: var(
          --md-list-item-selected-icon-color,
          var(--md-list-item-selected-label-text-color, var(--md-sys-color-on-secondary-container, #1d192b))
        );
      }
      [slot='container'] {
        pointer-events: none;
      }
      .row-action {
        position: absolute;
        inset: 0;
        z-index: 1;
        pointer-events: auto;
        cursor: pointer;
        border-radius: inherit;
        outline: none;
      }
      .leading-selectable [slot='end']::slotted(*) {
        position: relative;
        z-index: 2;
      }
      /* Prevent nested double-toggle when selection controls are inside selectable list items */
      .list-item.selectable :is([slot='start'], [slot='end'])::slotted(:is(md-checkbox, md-radio, md-switch, input)),
      .leading-select ::slotted(:is(md-checkbox, md-radio, md-switch, input)) {
        pointer-events: none;
      }
      .selection-indicator {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        flex-shrink: 0;
      }
      .selection-indicator svg {
        width: 20px;
        height: 20px;
        fill: currentColor;
      }
      /* Leading / Avatar selection button & avatar-to-checkmark morph */
      .leading-select,
      .avatar-select {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: var(--md-list-item-leading-avatar-size, 40px);
        height: var(--md-list-item-leading-avatar-size, 40px);
        border-radius: 50%;
        flex-shrink: 0;
        outline: none;
      }
      .leading-select {
        z-index: 2;
        cursor: pointer;
        -webkit-tap-highlight-color: rgba(0, 0, 0, 0);
      }
      /* Expand hit target to 48x48dp minimum without shifting visual 40px avatar alignment */
      .leading-select::after {
        content: '';
        position: absolute;
        inset: -4px;
        border-radius: 50%;
      }
      .leading-select md-focus-ring {
        --md-focus-ring-shape-start-start: 20px;
        --md-focus-ring-shape-start-end: 20px;
        --md-focus-ring-shape-end-start: 20px;
        --md-focus-ring-shape-end-end: 20px;
      }
      .leading-select.has-control {
        width: auto;
        height: auto;
        min-width: 40px;
        min-height: 40px;
      }
      .leading-select:not(.has-start):not(.selected) {
        border: 2px solid var(--md-sys-color-outline, #79747e);
        box-sizing: border-box;
      }
      .leading-content {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
        border-radius: 50%;
        transition:
          transform var(--_shape-duration) cubic-bezier(0.2, 0, 0, 1),
          opacity var(--_shape-duration) cubic-bezier(0.2, 0, 0, 1);
      }
      .leading-check {
        position: absolute;
        inset: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        background-color: var(--md-list-item-selected-avatar-color, var(--md-sys-color-primary, #6750a4));
        color: var(--md-list-item-selected-avatar-icon-color, var(--md-sys-color-on-primary, #ffffff));
        opacity: 0;
        transform: scale(0.6);
        pointer-events: none;
        transition:
          transform var(--_shape-duration) cubic-bezier(0.2, 0, 0, 1),
          opacity var(--_shape-duration) cubic-bezier(0.2, 0, 0, 1),
          background-color var(--_shape-duration) cubic-bezier(0.2, 0, 0, 1);
      }
      .leading-check svg {
        width: 22px;
        height: 22px;
        fill: currentColor;
      }
      .leading-select.selected .leading-check,
      .avatar-select.selected .leading-check {
        opacity: 1;
        transform: scale(1);
      }
      .leading-select.selected:not(.has-control) .leading-content,
      .avatar-select.selected .leading-content {
        opacity: 0;
        transform: scale(0.6);
      }
      /* Subtle desktop hover affordance on leading avatar trigger so users discover click-to-select */
      @media (hover: hover) {
        .leading-select:not(.selected):not(.has-control):hover .leading-check,
        .leading-select:not(.selected):not(.has-control):focus-visible .leading-check {
          opacity: 0.88;
          transform: scale(1);
          background-color: var(
            --md-list-item-leading-select-hover-color,
            var(--md-sys-color-surface-container-highest, #e6e0e9)
          );
          color: var(--md-sys-color-on-surface-variant, #49454f);
        }
      }
      md-item {
        flex: 1;
        height: 100%;
        color: var(--md-list-item-label-text-color, var(--md-sys-color-on-surface, #1d1b20));
        font-family: var(
          --md-list-item-label-text-font,
          var(--md-sys-typescale-body-large-font, var(--md-ref-typeface-plain, Roboto))
        );
        font-size: var(--md-list-item-label-text-size, var(--md-sys-typescale-body-large-size, 1rem));
        line-height: var(--md-list-item-label-text-line-height, var(--md-sys-typescale-body-large-line-height, 1.5rem));
        font-weight: var(
          --md-list-item-label-text-weight,
          var(--md-sys-typescale-body-large-weight, var(--md-ref-typeface-weight-regular, 400))
        );
        min-height: var(--md-list-item-one-line-container-height, 56px);
        padding-top: var(--md-list-item-top-space, 12px);
        padding-bottom: var(--md-list-item-bottom-space, 12px);
        padding-inline-start: var(--md-list-item-leading-space, 16px);
        padding-inline-end: var(--md-list-item-trailing-space, 16px);
      }
      md-item[multiline] {
        min-height: var(--md-list-item-two-line-container-height, 72px);
      }
      [slot='supporting-text'] {
        color: var(--md-list-item-supporting-text-color, var(--md-sys-color-on-surface-variant, #49454f));
        font-family: var(
          --md-list-item-supporting-text-font,
          var(--md-sys-typescale-body-medium-font, var(--md-ref-typeface-plain, Roboto))
        );
        font-size: var(--md-list-item-supporting-text-size, var(--md-sys-typescale-body-medium-size, 0.875rem));
        line-height: var(
          --md-list-item-supporting-text-line-height,
          var(--md-sys-typescale-body-medium-line-height, 1.25rem)
        );
        font-weight: var(
          --md-list-item-supporting-text-weight,
          var(--md-sys-typescale-body-medium-weight, var(--md-ref-typeface-weight-regular, 400))
        );
      }
      [slot='trailing-supporting-text'] {
        color: var(--md-list-item-trailing-supporting-text-color, var(--md-sys-color-on-surface-variant, #49454f));
        font-family: var(
          --md-list-item-trailing-supporting-text-font,
          var(--md-sys-typescale-label-small-font, var(--md-ref-typeface-plain, Roboto))
        );
        font-size: var(
          --md-list-item-trailing-supporting-text-size,
          var(--md-sys-typescale-label-small-size, 0.6875rem)
        );
        line-height: var(
          --md-list-item-trailing-supporting-text-line-height,
          var(--md-sys-typescale-label-small-line-height, 1rem)
        );
        font-weight: var(
          --md-list-item-trailing-supporting-text-weight,
          var(--md-sys-typescale-label-small-weight, var(--md-ref-typeface-weight-medium, 500))
        );
      }
      :is([slot='start'], [slot='end'])::slotted(*) {
        fill: currentColor;
      }
      [slot='start'] {
        color: var(--md-list-item-leading-icon-color, var(--md-sys-color-on-surface-variant, #49454f));
      }
      [slot='end'] {
        color: var(--md-list-item-trailing-icon-color, var(--md-sys-color-on-surface-variant, #49454f));
      }
      ::slotted(div) {
        display: flex;
        align-items: center;
      }
      @media (forced-colors: active) {
        .disabled slot {
          color: GrayText;
        }
        .list-item.disabled {
          color: GrayText;
          opacity: 1;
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
        .leading-select.selected .leading-check,
        .avatar-select.selected .leading-check {
          border: 2px solid Highlight;
        }
      }
    `,
  ]
}
;(() => {
  requestUpdateOnAriaChange(ListItem)
})()
/** @nocollapse */
ListItem.shadowRootOptions = {
  ...LitElement.shadowRootOptions,
  delegatesFocus: true,
}

customElements.define('md-list-item', ListItem)
