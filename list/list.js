import { html, isServer, LitElement, css } from 'lit'
import { ListController, NavigableKeys } from './internal/list-controller.js'

const NAVIGABLE_KEY_SET = new Set(Object.values(NavigableKeys))

function normalizeTrigger(trigger) {
  if (trigger === 'leading' || trigger === 'leading-mode') {
    return trigger
  }
  return 'item'
}

/**
 * @typedef {'' | 'single' | 'multi' | 'multiple'} ListSelection
 * @typedef {'item' | 'leading' | 'leading-mode'} ListSelectionTrigger
 */

/**
 * Material Design 3 List component.
 *
 * Supports standard and M3 Expressive segmented layouts, single-select and multi-select modes,
 * whole-item selection, and leading/avatar selection shortcuts.
 *
 * @slot - Default slot for `<md-list-item>` and `<md-divider>` children.
 * @fires change {CustomEvent<{item: import('./list-item.js').ListItem, selected: boolean, selectedItems: import('./list-item.js').ListItem[], value: string|string[], selectionActive: boolean}>}
 * Dispatched when item selection changes.
 * @cssprop --md-list-container-color - Background color of the list container.
 * @cssprop --md-list-segmented-container-color - Container color for segmented list items.
 * @cssprop --md-list-segmented-gap - Gap between segmented list items.
 */
export class List extends LitElement {
  #managedNoCheckmarkItems = new WeakMap()
  #hasPendingValue = false
  #pendingValue = undefined

  static properties = {
    selection: { type: String, reflect: true },
    multiselect: { type: Boolean, reflect: true },
    selectionTrigger: { type: String, attribute: 'selection-trigger', reflect: true },
    selectionRequired: { type: Boolean, attribute: 'selection-required', reflect: true },
    segmented: { type: Boolean, reflect: true },
    noCheckmark: { type: Boolean, attribute: 'no-checkmark', reflect: true },
    selectionActive: { type: Boolean, attribute: 'selection-active', reflect: true },
  }

  /** @export */
  get items() {
    return this.listController.items
  }

  /**
   * Normalized selection mode: '', 'single', or 'multi'.
   */
  get selectionMode() {
    if (this.multiselect || this.selection === 'multi' || this.selection === 'multiple') {
      return 'multi'
    }
    if (this.selection === 'single') {
      return 'single'
    }
    return ''
  }

  /**
   * Normalized selection trigger: 'item', 'leading', or 'leading-mode'.
   */
  get normalizedTrigger() {
    return normalizeTrigger(this.selectionTrigger)
  }

  /**
   * Currently selected list items.
   */
  get selectedItems() {
    return this.items.filter((item) => item.selected)
  }

  /**
   * Selected item value (string in single-select) or values (string[] in multi-select).
   */
  get value() {
    if (this.#hasPendingValue && this.items.length === 0) {
      if (this.selectionMode === 'multi') {
        return Array.isArray(this.#pendingValue)
          ? [...this.#pendingValue]
          : this.#pendingValue
            ? [String(this.#pendingValue)]
            : []
      }
      return Array.isArray(this.#pendingValue)
        ? String(this.#pendingValue[0] ?? '')
        : this.#pendingValue
          ? String(this.#pendingValue)
          : ''
    }
    const getItemValue = (item) => item.value || item.headlineText || item.textContent?.trim() || ''
    if (this.selectionMode === 'multi') {
      return this.selectedItems.map(getItemValue)
    }
    const first = this.selectedItems[0]
    return first ? getItemValue(first) : ''
  }

  set value(val) {
    const items = this.items
    if (!items.length) {
      this.#hasPendingValue = true
      this.#pendingValue = Array.isArray(val) ? [...val] : val
      return
    }
    this.#hasPendingValue = false
    this.#pendingValue = undefined
    this.#applyValueToItems(val, items)
    this.syncSelectionState()
  }

  #applyValueToItems(val, items) {
    const getItemValue = (item) => item.value || item.headlineText || item.textContent?.trim() || ''
    if (this.selectionMode === 'multi') {
      const targetValues = Array.isArray(val) ? new Set(val) : new Set(val ? [val] : [])
      for (const item of items) {
        item.selected = targetValues.has(getItemValue(item))
      }
    } else {
      let matched = false
      for (const item of items) {
        const isMatch = !matched && Boolean(val) && getItemValue(item) === val
        item.selected = isMatch
        if (isMatch) matched = true
      }
    }
  }

  #applyPendingValue() {
    if (!this.#hasPendingValue) return
    const items = this.items
    if (!items.length) return
    const val = this.#pendingValue
    this.#hasPendingValue = false
    this.#pendingValue = undefined
    this.#applyValueToItems(val, items)
    this.syncSelectionState()
  }

  constructor() {
    super()
    /**
     * Selection mode: '' (default), 'single', or 'multi' (alias 'multiple').
     * @type {ListSelection}
     */
    this.selection = ''
    /**
     * Shorthand boolean for selection="multi".
     */
    this.multiselect = false
    /**
     * Controls what triggers selection:
     * - 'item' (default): clicking anywhere on the list item toggles selection.
     * - 'leading': clicking the leading slot (e.g. avatar) toggles selection while row body keeps its primary action.
     * - 'leading-mode': clicking the leading slot enters selection mode; while items are selected, clicking anywhere toggles selection.
     * @type {ListSelectionTrigger}
     */
    this.selectionTrigger = 'item'
    /**
     * When true in multi-select mode, prevents deselecting the last remaining selected item.
     */
    this.selectionRequired = false
    /**
     * Enables Material 3 Expressive segmented list styling with 2px gaps and shape-morphing corners.
     */
    this.segmented = false
    /**
     * Suppresses automatic fallback checkmark indicators on selectable items.
     */
    this.noCheckmark = false
    /**
     * Reflected state indicating one or more items are currently selected.
     */
    this.selectionActive = false

    this.listController = new ListController({
      isItem: (item) => item.hasAttribute?.('md-list-item') || item.tagName?.toLowerCase() === 'md-list-item',
      getPossibleItems: () => this.slotItems,
      isRtl: () => (typeof getComputedStyle === 'function' ? getComputedStyle(this).direction === 'rtl' : false),
      deactivateItem: (item) => {
        item.tabIndex = -1
      },
      activateItem: (item) => {
        item.tabIndex = 0
      },
      isNavigableKey: (key) => NAVIGABLE_KEY_SET.has(key),
      isActivatable: (item) => !item.disabled && (item.type !== 'text' || Boolean(this.selectionMode)),
    })
    this.internals = this.attachInternals?.()
    if (!isServer) {
      if (this.internals) {
        this.internals.role = 'list'
      }
      this.addEventListener('keydown', this.listController.handleKeydown)
    }
  }

  willUpdate(changed) {
    if (changed.has('multiselect')) {
      if (this.multiselect) {
        this.selection = 'multi'
      } else if (changed.get('multiselect') === true) {
        if (this.selection === 'multi' || this.selection === 'multiple') {
          this.selection = ''
        }
      }
    }
    if (changed.has('selection')) {
      if (this.selection === 'multiple') {
        this.selection = 'multi'
      }
      this.multiselect = this.selection === 'multi'
    }
    super.willUpdate(changed)
  }

  firstUpdated(changed) {
    super.firstUpdated?.(changed)
    this.syncListAria()
    this.syncItemPositions()
    this.syncSelectionItems()
    this.#applyPendingValue()
    this.syncRovingTabIndex()
  }

  updated(changed) {
    super.updated?.(changed)
    const selectionChanged =
      changed.has('selection') || changed.has('multiselect') || changed.has('selectionTrigger')
    if (selectionChanged || changed.has('noCheckmark') || changed.has('selectionActive')) {
      this.syncListAria()
      this.syncSelectionItems()
    }
    if (selectionChanged) {
      this.syncRovingTabIndex()
    }
    if (changed.has('segmented')) {
      this.syncItemPositions()
    }
  }

  render() {
    return html`
      <slot
        @list-item-select=${this.onListItemSelect}
        @deactivate-items=${this.listController.onDeactivateItems}
        @request-activation=${this.listController.onRequestActivation}
        @slotchange=${this.handleSlotChange}>
      </slot>
    `
  }

  handleSlotChange() {
    this.syncListAria()
    this.syncItemPositions()
    this.syncSelectionItems()
    this.#applyPendingValue()
    this.syncRovingTabIndex()
  }

  syncRovingTabIndex() {
    const items = this.items
    for (const item of items) {
      if (!this.listController.isActivatable(item) && item.tabIndex > -1) {
        item.tabIndex = -1
      }
    }
    this.listController.onSlotchange()
    // Per M3 Lists accessibility, initial focus in a selection listbox lands on the selected item if one exists.
    if (this.selectionMode && this.normalizedTrigger === 'item') {
      const firstSelected = items.find((item) => !item.disabled && item.selected)
      if (firstSelected) {
        for (const item of items) {
          item.tabIndex = item === firstSelected ? 0 : -1
        }
      }
    }
  }

  syncListAria() {
    const mode = this.selectionMode
    const isListbox = Boolean(mode) && this.normalizedTrigger === 'item'
    if (this.internals) {
      this.internals.role = isListbox ? 'listbox' : 'list'
    }
    if (isListbox) {
      this.setAttribute?.('aria-multiselectable', mode === 'multi' ? 'true' : 'false')
    } else {
      this.removeAttribute?.('aria-multiselectable')
    }
  }

  syncSelectionState() {
    const active = Boolean(this.selectionMode) && this.selectedItems.length > 0
    this.selectionActive = active
    for (const item of this.items) {
      item.selectionActive = active
    }
  }

  syncSelectionItems() {
    const mode = this.selectionMode
    const trigger = this.normalizedTrigger
    const items = this.items
    const active = Boolean(mode) && items.some((item) => item.selected)
    if (this.selectionActive !== active) {
      this.selectionActive = active
    }
    for (const item of items) {
      item.selectionMode = mode
      item.selectionTrigger = trigger
      item.selectionActive = active
      const managed = this.#managedNoCheckmarkItems.get(item)
      if (!mode) {
        if (managed) {
          if (managed.setNoCheckmark) {
            item.noCheckmark = managed.prevNoCheckmark
          }
          this.#managedNoCheckmarkItems.delete(item)
        }
        continue
      }
      const prevNoCheckmark = managed ? managed.prevNoCheckmark : item.noCheckmark
      const explicitNoCheckmark = managed ? !managed.setNoCheckmark : Boolean(item.hasAttribute?.('no-checkmark'))
      if (!explicitNoCheckmark) {
        item.noCheckmark = Boolean(this.noCheckmark)
      }
      this.#managedNoCheckmarkItems.set(item, {
        prevNoCheckmark,
        setNoCheckmark: !explicitNoCheckmark,
      })
    }
  }

  syncItemPositions() {
    const slotEls = this.slotItems ?? []
    const isItem = (el) => el.hasAttribute?.('md-list-item') || el.tagName?.toLowerCase() === 'md-list-item'
    if (!this.segmented) {
      for (const el of slotEls) {
        if (isItem(el)) {
          el.removeAttribute?.('list-position')
        }
      }
      return
    }
    // Group contiguous list items split by dividers/separators so each segment gets outer/inner corners.
    const groups = []
    let currentGroup = []
    for (const el of slotEls) {
      if (isItem(el)) {
        currentGroup.push(el)
      } else if (currentGroup.length) {
        groups.push(currentGroup)
        currentGroup = []
      }
    }
    if (currentGroup.length) {
      groups.push(currentGroup)
    }
    for (const group of groups) {
      const count = group.length
      group.forEach((item, index) => {
        if (count === 1) {
          item.setAttribute('list-position', 'single')
        } else if (index === 0) {
          item.setAttribute('list-position', 'first')
        } else if (index === count - 1) {
          item.setAttribute('list-position', 'last')
        } else {
          item.setAttribute('list-position', 'middle')
        }
      })
    }
  }

  onListItemSelect(event) {
    const mode = this.selectionMode
    if (!mode) return
    const item = event.detail?.item
    const items = this.items
    if (!item || item.disabled || !items.includes(item)) return
    event.stopPropagation()
    this.#hasPendingValue = false
    this.#pendingValue = undefined

    if (mode === 'multi') {
      if (this.selectionRequired && item.selected && this.selectedItems.length <= 1) {
        return
      }
      item.selected = !item.selected
    } else {
      if (item.selected) {
        return
      }
      for (const other of items) {
        if (other !== item && other.selected) {
          other.selected = false
        }
      }
      item.selected = true
    }

    this.syncSelectionState()

    this.dispatchEvent(
      new CustomEvent('change', {
        detail: {
          item,
          selected: item.selected,
          selectedItems: this.selectedItems,
          value: this.value,
          selectionActive: this.selectionActive,
        },
        bubbles: true,
        composed: true,
      }),
    )
  }

  /**
   * Selects all non-disabled items when in multi-select mode.
   */
  selectAll() {
    if (this.selectionMode !== 'multi') return
    this.#hasPendingValue = false
    this.#pendingValue = undefined
    for (const item of this.items) {
      if (!item.disabled) {
        item.selected = true
      }
    }
    this.syncSelectionState()
  }

  /**
   * Clears selection on all items.
   */
  clearSelection() {
    this.#hasPendingValue = false
    this.#pendingValue = undefined
    for (const item of this.items) {
      item.selected = false
    }
    this.syncSelectionState()
  }

  /**
   * Activates the next item in the list. If at the end of the list, the first
   * item will be activated.
   *
   * @return The activated list item or `null` if there are no items.
   */
  activateNextItem() {
    return this.listController.activateNextItem()
  }

  /**
   * Activates the previous item in the list. If at the start of the list, the
   * last item will be activated.
   *
   * @return The activated list item or `null` if there are no items.
   */
  activatePreviousItem() {
    return this.listController.activatePreviousItem()
  }

  get slotItems() {
    const slot = this.renderRoot?.querySelector('slot')
    return slot?.assignedElements({ flatten: true }) ?? []
  }

  static styles = [
    css`
      :host {
        background: var(--md-list-container-color, var(--md-sys-color-surface, #fef7ff));
        color: unset;
        display: flex;
        flex-direction: column;
        outline: none;
        padding: 8px 0;
        position: relative;
      }
      :host([segmented]) {
        background: var(--md-list-segmented-container-color, transparent);
        gap: var(--md-list-segmented-gap, 2px);
        padding: 0;
      }
      :host([segmented]) ::slotted(:is(md-divider, [role='separator'])) {
        margin: 6px 0;
      }
    `,
  ]
}
customElements.define('md-list', List)
