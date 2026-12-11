/**
 * @summary Menus display a list of choices on a temporary surface.
 *
 * @description
 * Menus appear when users interact with a button, action, or other control.
 *
 * They can be opened from a variety of elements, most commonly icon buttons,
 * buttons, and text fields.
 *
 * md-menu listens for the `close-menu` and `deselect-items` events.
 *
 * - `close-menu` closes the menu when dispatched from a child element.
 * - `deselect-items` deselects all of its immediate menu-item children.
 *
 * @example
 * ```html
 * <div style="position:relative;">
 *   <button
 *       id="anchor"
 *       @click=${() => this.menuRef.value.show()}>
 *     Click to open menu
 *   </button>
 *   <!--
 *     `has-overflow` is required when using a submenu which overflows the
 *     menu's contents.
 *
 *     Additionally, `anchor` ingests an idref which do not pass through shadow
 *     roots. You can also set `.anchorElement` to an element reference if
 *     necessary.
 *   -->
 *   <md-menu anchor="anchor" has-overflow ${ref(menuRef)}>
 *     <md-menu-item headline="This is a headline"></md-menu-item>
 *     <md-sub-menu>
 *       <md-menu-item
 *           slot="item"
 *           headline="this is a submenu item">
 *       </md-menu-item>
 *       <md-menu slot="menu">
 *         <md-menu-item headline="This is an item inside a submenu">
 *         </md-menu-item>
 *       </md-menu>
 *     </md-sub-menu>
 *   </md-menu>
 * </div>
 * ```
 *
 * @final
 * @suppress {visibility}
 */
export { FocusState } from './controllers/shared.js'
import '../internal/elevation/elevation.js'
import '../internal/focus/focus-ring.js'
import { LitElement, css, html, isServer, nothing } from 'lit'
import { classMap } from 'lit/directives/class-map.js'
import { styleMap } from 'lit/directives/style-map.js'
import { EASING, createAnimationSignal } from '../internal/motion/animation.js'
import { ListController, NavigableKeys } from '../list/internal/list-controller.js'
import {
  getActiveItem,
  getFirstActivatableItem,
  getLastActivatableItem,
} from '../list/internal/list-navigation-helpers.js'
import { FocusState, isClosableKey, isElementInSubtree } from './controllers/shared.js'
import { TypeaheadController } from './controllers/typeaheadController.js'
/**
 * An enum of supported Menu corners
 */
// tslint:disable-next-line:enforce-name-casing We are mimicking enum style
export const Corner = {
  END_START: 'end-start',
  END_END: 'end-end',
  START_START: 'start-start',
  START_END: 'start-end',
}
/**
 * Given a surface, an anchor, corners, and some options, this surface will
 * calculate the position of a surface to align the two given corners and keep
 * the surface inside the window viewport. It also provides a StyleInfo map that
 * can be applied to the surface to handle visiblility and position.
 */
export class SurfacePositionController {
  /**
   * @param host The host to connect the controller to.
   * @param getProperties A function that returns the properties for the
   * controller.
   */
  constructor(host, getProperties) {
    this.host = host
    this.getProperties = getProperties
    // The current styles to apply to the surface.
    this.surfaceStylesInternal = {
      display: 'none',
    }
    // Previous values stored for change detection. Open change detection is
    // calculated separately so initialize it here.
    this.lastValues = {
      isOpen: false,
    }
    this.host.addController(this)
  }
  /**
   * The StyleInfo map to apply to the surface via Lit's stylemap
   */
  get surfaceStyles() {
    return this.surfaceStylesInternal
  }
  /**
   * Calculates the surface's new position required so that the surface's
   * `surfaceCorner` aligns to the anchor's `anchorCorner` while keeping the
   * surface inside the window viewport. This positioning also respects RTL by
   * checking `getComputedStyle()` on the surface element.
   */
  async position() {
    const {
      surfaceEl,
      anchorEl,
      anchorCorner: anchorCornerRaw,
      surfaceCorner: surfaceCornerRaw,
      positioning,
      xOffset,
      yOffset,
      repositionStrategy,
    } = this.getProperties()
    const anchorCorner = anchorCornerRaw.toLowerCase().trim()
    const surfaceCorner = surfaceCornerRaw.toLowerCase().trim()
    if (!surfaceEl || !anchorEl) {
      return
    }
    // Store these before we potentially resize the window with the next set of
    // lines
    const windowInnerWidth = window.innerWidth
    const windowInnerHeight = window.innerHeight
    const div = document.createElement('div')
    div.style.opacity = '0'
    div.style.position = 'fixed'
    div.style.display = 'block'
    div.style.inset = '0'
    document.body.appendChild(div)
    const scrollbarTestRect = div.getBoundingClientRect()
    div.remove()
    // Calculate the widths of the scrollbars in the inline and block directions
    // to account for window-relative calculations.
    const blockScrollbarHeight = window.innerHeight - scrollbarTestRect.bottom
    const inlineScrollbarWidth = window.innerWidth - scrollbarTestRect.right
    // Paint the surface transparently so that we can get the position and the
    // rect info of the surface.
    this.surfaceStylesInternal = {
      display: 'block',
      opacity: '0',
    }
    // Wait for it to be visible.
    this.host.requestUpdate()
    await this.host.updateComplete
    // Safari has a bug that makes popovers render incorrectly if the node is
    // made visible + Animation Frame before calling showPopover().
    // https://bugs.webkit.org/show_bug.cgi?id=264069
    // also the cast is required due to differing TS types in Google and OSS.
    if (surfaceEl.popover && surfaceEl.isConnected) {
      surfaceEl.showPopover()
    }
    const surfaceRect = surfaceEl.getSurfacePositionClientRect
      ? surfaceEl.getSurfacePositionClientRect()
      : surfaceEl.getBoundingClientRect()
    const anchorRect = anchorEl.getSurfacePositionClientRect
      ? anchorEl.getSurfacePositionClientRect()
      : anchorEl.getBoundingClientRect()
    const [surfaceBlock, surfaceInline] = surfaceCorner.split('-')
    const [anchorBlock, anchorInline] = anchorCorner.split('-')
    // LTR depends on the direction of the SURFACE not the anchor.
    const isLTR = getComputedStyle(surfaceEl).direction === 'ltr'
    /*
     * For more on inline and block dimensions, see MDN article:
     * https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_logical_properties_and_values
     *
     * ┌───── inline/blockDocumentOffset  inlineScrollbarWidth
     * │       │                                    │
     * │     ┌─▼─────┐                              │Document
     * │    ┌┼───────┴──────────────────────────────┼────────┐
     * │    ││                                      │        │
     * └──► ││ ┌───── inline/blockWindowOffset      │        │
     *      ││ │       │                            ▼        │
     *      ││ │     ┌─▼───┐                 Window┌┐        │
     *      └┤ │    ┌┼─────┴───────────────────────┼│        │
     *       │ │    ││                             ││        │
     *       │ └──► ││  ┌──inline/blockAnchorOffset││        │
     *       │      ││  │     │                    ││        │
     *       │      └┤  │  ┌──▼───┐                ││        │
     *       │       │  │ ┌┼──────┤                ││        │
     *       │       │  └─►│Anchor│                ││        │
     *       │       │    └┴──────┘                ││        │
     *       │       │                             ││        │
     *       │       │     ┌───────────────────────┼┼────┐   │
     *       │       │     │ Surface               ││    │   │
     *       │       │     │                       ││    │   │
     *       │       │     │                       ││    │   │
     *       │       │     │                       ││    │   │
     *       │       │     │                       ││    │   │
     *       │      ┌┼─────┼───────────────────────┼│    │   │
     *       │   ┌─►┴──────┼────────────────────────┘    ├┐  │
     *       │   │         │ inline/blockOOBCorrection   ││  │
     *       │   │         │                         │   ││  │
     *       │   │         │                         ├──►├│  │
     *       │   │         │                         │   ││  │
     *       │   │         └────────────────────────┐▼───┼┘  │
     *       │  blockScrollbarHeight                └────┘   │
     *       │                                               │
     *       └───────────────────────────────────────────────┘
     */
    // Calculate the block positioning properties
    let { blockInset, blockOutOfBoundsCorrection, surfaceBlockProperty } = this.calculateBlock({
      surfaceRect,
      anchorRect,
      anchorBlock,
      surfaceBlock,
      yOffset,
      positioning,
      windowInnerHeight,
      blockScrollbarHeight,
    })
    // If the surface should be out of bounds in the block direction, flip the
    // surface and anchor corner block values and recalculate
    if (blockOutOfBoundsCorrection) {
      const flippedSurfaceBlock = surfaceBlock === 'start' ? 'end' : 'start'
      const flippedAnchorBlock = anchorBlock === 'start' ? 'end' : 'start'
      const flippedBlock = this.calculateBlock({
        surfaceRect,
        anchorRect,
        anchorBlock: flippedAnchorBlock,
        surfaceBlock: flippedSurfaceBlock,
        yOffset,
        positioning,
        windowInnerHeight,
        blockScrollbarHeight,
      })
      // In the case that the flipped verion would require less out of bounds
      // correcting, use the flipped corner block values
      if (blockOutOfBoundsCorrection > flippedBlock.blockOutOfBoundsCorrection) {
        blockInset = flippedBlock.blockInset
        blockOutOfBoundsCorrection = flippedBlock.blockOutOfBoundsCorrection
        surfaceBlockProperty = flippedBlock.surfaceBlockProperty
      }
    }
    // Calculate the inline positioning properties
    let { inlineInset, inlineOutOfBoundsCorrection, surfaceInlineProperty } = this.calculateInline({
      surfaceRect,
      anchorRect,
      anchorInline,
      surfaceInline,
      xOffset,
      positioning,
      isLTR,
      windowInnerWidth,
      inlineScrollbarWidth,
    })
    // If the surface should be out of bounds in the inline direction, flip the
    // surface and anchor corner inline values and recalculate
    if (inlineOutOfBoundsCorrection) {
      const flippedSurfaceInline = surfaceInline === 'start' ? 'end' : 'start'
      const flippedAnchorInline = anchorInline === 'start' ? 'end' : 'start'
      const flippedInline = this.calculateInline({
        surfaceRect,
        anchorRect,
        anchorInline: flippedAnchorInline,
        surfaceInline: flippedSurfaceInline,
        xOffset,
        positioning,
        isLTR,
        windowInnerWidth,
        inlineScrollbarWidth,
      })
      // In the case that the flipped verion would require less out of bounds
      // correcting, use the flipped corner inline values
      if (Math.abs(inlineOutOfBoundsCorrection) > Math.abs(flippedInline.inlineOutOfBoundsCorrection)) {
        inlineInset = flippedInline.inlineInset
        inlineOutOfBoundsCorrection = flippedInline.inlineOutOfBoundsCorrection
        surfaceInlineProperty = flippedInline.surfaceInlineProperty
      }
    }
    // If we are simply repositioning the surface back inside the viewport,
    // subtract the out of bounds correction values from the positioning.
    if (repositionStrategy === 'move') {
      blockInset = blockInset - blockOutOfBoundsCorrection
      inlineInset = inlineInset - inlineOutOfBoundsCorrection
    }
    this.surfaceStylesInternal = {
      display: 'block',
      opacity: '1',
      [surfaceBlockProperty]: `${blockInset}px`,
      [surfaceInlineProperty]: `${inlineInset}px`,
    }
    // In the case that we are resizing the surface to stay inside the viewport
    // we need to set height and width on the surface.
    if (repositionStrategy === 'resize') {
      // Add a height property to the styles if there is block height correction
      if (blockOutOfBoundsCorrection) {
        this.surfaceStylesInternal['height'] = `${surfaceRect.height - blockOutOfBoundsCorrection}px`
      }
      // Add a width property to the styles if there is block height correction
      if (inlineOutOfBoundsCorrection) {
        this.surfaceStylesInternal['width'] = `${surfaceRect.width - inlineOutOfBoundsCorrection}px`
      }
    }
    this.host.requestUpdate()
  }
  /**
   * Calculates the css property, the inset, and the out of bounds correction
   * for the surface in the block direction.
   */
  calculateBlock(config) {
    const {
      surfaceRect,
      anchorRect,
      anchorBlock,
      surfaceBlock,
      yOffset,
      positioning,
      windowInnerHeight,
      blockScrollbarHeight,
    } = config
    // We use number booleans to multiply values rather than `if` / ternary
    // statements because it _heavily_ cuts down on nesting and readability
    const relativeToWindow = positioning === 'fixed' || positioning === 'document' ? 1 : 0
    const relativeToDocument = positioning === 'document' ? 1 : 0
    const isSurfaceBlockStart = surfaceBlock === 'start' ? 1 : 0
    const isSurfaceBlockEnd = surfaceBlock === 'end' ? 1 : 0
    const isOneBlockEnd = anchorBlock !== surfaceBlock ? 1 : 0
    // Whether or not to apply the height of the anchor
    const blockAnchorOffset = isOneBlockEnd * anchorRect.height + yOffset
    // The absolute block position of the anchor relative to window
    const blockTopLayerOffset =
      isSurfaceBlockStart * anchorRect.top +
      isSurfaceBlockEnd * (windowInnerHeight - anchorRect.bottom - blockScrollbarHeight)
    const blockDocumentOffset = isSurfaceBlockStart * window.scrollY - isSurfaceBlockEnd * window.scrollY
    // If the surface's block would be out of bounds of the window, move it back
    // in
    const blockOutOfBoundsCorrection = Math.abs(
      Math.min(0, windowInnerHeight - blockTopLayerOffset - blockAnchorOffset - surfaceRect.height),
    )
    // The block logical value of the surface
    const blockInset =
      relativeToWindow * blockTopLayerOffset + relativeToDocument * blockDocumentOffset + blockAnchorOffset
    const surfaceBlockProperty = surfaceBlock === 'start' ? 'inset-block-start' : 'inset-block-end'
    return { blockInset, blockOutOfBoundsCorrection, surfaceBlockProperty }
  }
  /**
   * Calculates the css property, the inset, and the out of bounds correction
   * for the surface in the inline direction.
   */
  calculateInline(config) {
    const {
      isLTR: isLTRBool,
      surfaceInline,
      anchorInline,
      anchorRect,
      surfaceRect,
      xOffset,
      positioning,
      windowInnerWidth,
      inlineScrollbarWidth,
    } = config
    // We use number booleans to multiply values rather than `if` / ternary
    // statements because it _heavily_ cuts down on nesting and readability
    const relativeToWindow = positioning === 'fixed' || positioning === 'document' ? 1 : 0
    const relativeToDocument = positioning === 'document' ? 1 : 0
    const isLTR = isLTRBool ? 1 : 0
    const isRTL = isLTRBool ? 0 : 1
    const isSurfaceInlineStart = surfaceInline === 'start' ? 1 : 0
    const isSurfaceInlineEnd = surfaceInline === 'end' ? 1 : 0
    const isOneInlineEnd = anchorInline !== surfaceInline ? 1 : 0
    // Whether or not to apply the width of the anchor
    const inlineAnchorOffset = isOneInlineEnd * anchorRect.width + xOffset
    // The inline position of the anchor relative to window in LTR
    const inlineTopLayerOffsetLTR =
      isSurfaceInlineStart * anchorRect.left +
      isSurfaceInlineEnd * (windowInnerWidth - anchorRect.right - inlineScrollbarWidth)
    // The inline position of the anchor relative to window in RTL
    const inlineTopLayerOffsetRTL =
      isSurfaceInlineStart * (windowInnerWidth - anchorRect.right - inlineScrollbarWidth) +
      isSurfaceInlineEnd * anchorRect.left
    // The inline position of the anchor relative to window
    const inlineTopLayerOffset = isLTR * inlineTopLayerOffsetLTR + isRTL * inlineTopLayerOffsetRTL
    // The inline position of the anchor relative to window in LTR
    const inlineDocumentOffsetLTR = isSurfaceInlineStart * window.scrollX - isSurfaceInlineEnd * window.scrollX
    // The inline position of the anchor relative to window in RTL
    const inlineDocumentOffsetRTL = isSurfaceInlineEnd * window.scrollX - isSurfaceInlineStart * window.scrollX
    // The inline position of the anchor relative to window
    const inlineDocumentOffset = isLTR * inlineDocumentOffsetLTR + isRTL * inlineDocumentOffsetRTL
    // If the surface's inline would be out of bounds of the window, move it
    // back in
    const inlineOutOfBoundsCorrection = Math.abs(
      Math.min(0, windowInnerWidth - inlineTopLayerOffset - inlineAnchorOffset - surfaceRect.width),
    )
    // The inline logical value of the surface
    const inlineInset =
      relativeToWindow * inlineTopLayerOffset + inlineAnchorOffset + relativeToDocument * inlineDocumentOffset
    let surfaceInlineProperty = surfaceInline === 'start' ? 'inset-inline-start' : 'inset-inline-end'
    // There are cases where the element is RTL but the root of the page is not.
    // In these cases we want to not use logical properties.
    if (positioning === 'document' || positioning === 'fixed') {
      if ((surfaceInline === 'start' && isLTRBool) || (surfaceInline === 'end' && !isLTRBool)) {
        surfaceInlineProperty = 'left'
      } else {
        surfaceInlineProperty = 'right'
      }
    }
    return {
      inlineInset,
      inlineOutOfBoundsCorrection,
      surfaceInlineProperty,
    }
  }
  hostUpdate() {
    this.onUpdate()
  }
  hostUpdated() {
    this.onUpdate()
  }
  /**
   * Checks whether the properties passed into the controller have changed since
   * the last positioning. If so, it will reposition if the surface is open or
   * close it if the surface should close.
   */
  async onUpdate() {
    const props = this.getProperties()
    let hasChanged = false
    for (const [key, value] of Object.entries(props)) {
      // tslint:disable-next-line
      hasChanged = hasChanged || value !== this.lastValues[key]
      if (hasChanged) break
    }
    const openChanged = this.lastValues.isOpen !== props.isOpen
    const hasAnchor = !!props.anchorEl
    const hasSurface = !!props.surfaceEl
    if (hasChanged && hasAnchor && hasSurface) {
      // Only update isOpen, because if it's closed, we do not want to waste
      // time on a useless reposition calculation. So save the other "dirty"
      // values until next time it opens.
      this.lastValues.isOpen = props.isOpen
      if (props.isOpen) {
        // We are going to do a reposition, so save the prop values for future
        // dirty checking.
        this.lastValues = props
        await this.position()
        props.onOpen()
      } else if (openChanged) {
        await props.beforeClose()
        this.close()
        props.onClose()
      }
    }
  }
  /**
   * Hides the surface.
   */
  close() {
    this.surfaceStylesInternal = {
      display: 'none',
    }
    this.host.requestUpdate()
    const surfaceEl = this.getProperties().surfaceEl
    // The following type casts are required due to differing TS types in Google
    // and open source.
    if (surfaceEl?.popover && surfaceEl?.isConnected) {
      surfaceEl.hidePopover()
    }
  }
}
/**
 * The default value for the typeahead buffer time in Milliseconds.
 */
export const DEFAULT_TYPEAHEAD_BUFFER_TIME = 200
const submenuNavKeys = new Set([NavigableKeys.ArrowDown, NavigableKeys.ArrowUp, NavigableKeys.Home, NavigableKeys.End])
const menuNavKeys = new Set([NavigableKeys.ArrowLeft, NavigableKeys.ArrowRight, ...submenuNavKeys])
/**
 * Gets the currently focused element on the page.
 *
 * @param activeDoc The document or shadowroot from which to start the search.
 *    Defaults to `window.document`
 * @return Returns the currently deeply focused element or `null` if none.
 */
function getFocusedElement(activeDoc = document) {
  let activeEl = activeDoc.activeElement
  // Check for activeElement in the case that an element with a shadow root host
  // is currently focused.
  while (activeEl && activeEl?.shadowRoot?.activeElement) {
    activeEl = activeEl.shadowRoot.activeElement
  }
  return activeEl
}
/**
 * A Material 3 Menu component (`<md-menu>`).
 *
 * @slot - Default slot for `<md-menu-item>`, `<md-sub-menu>`, and `<md-divider>` children.
 * @fires opening {Event} Fired before the opening animation begins
 * @fires opened {Event} Fired once the menu is open, after any animations
 * @fires closing {Event} Fired before the closing animation begins
 * @fires closed {Event} Fired once the menu is closed, after any animations
 * @fires change {CustomEvent<{item: import('./menu-item.js').MenuItem, selected: boolean, selectedItems: import('./menu-item.js').MenuItem[], value: string|string[]}>} Fired when selection changes in selectable menu mode.
 * @cssprop --md-menu-container-color - Background color of the menu surface.
 * @cssprop --md-menu-container-shape - Border radius of the menu surface.
 * @cssprop --md-menu-container-elevation - Elevation level of the menu surface.
 * @cssprop --md-menu-container-max-width - Maximum width of the menu surface.
 */
export class Menu extends LitElement {
  static properties = {
    anchor: { type: String },
    positioning: { type: String },
    quick: { type: Boolean },
    hasOverflow: { type: Boolean, attribute: 'has-overflow' },
    open: { type: Boolean, reflect: true },
    xOffset: { type: Number },
    yOffset: { type: Number },
    typeaheadDelay: { type: Number, attribute: 'typeahead-delay' },
    anchorCorner: { type: String, attribute: 'anchor-corner' },
    menuCorner: { type: String, attribute: 'menu-corner' },
    stayOpenOnOutsideClick: { type: Boolean, attribute: 'stay-open-on-outside-click' },
    stayOpenOnFocusout: { type: Boolean, attribute: 'stay-open-on-focusout' },
    skipRestoreFocus: { type: Boolean, attribute: 'skip-restore-focus' },
    defaultFocus: { type: String, attribute: 'default-focus' },
    noNavigationWrap: { type: Boolean, attribute: 'no-navigation-wrap' },
    variant: { type: String, reflect: true },
    vertical: { type: Boolean, reflect: true },
    baseline: { type: Boolean, reflect: true },
    colorStyle: { type: String, attribute: 'color-style', reflect: true },
    vibrant: { type: Boolean, reflect: true },
    selection: { type: String, reflect: true },
    multiselect: { type: Boolean, reflect: true },
    selectionRequired: { type: Boolean, attribute: 'selection-required', reflect: true },
    noCheckmark: { type: Boolean, attribute: 'no-checkmark', reflect: true },
  }
  #managedSelectionItems = new WeakMap()
  #hasPendingValue = false
  #pendingValue = undefined
  #hasTrigger = false
  #managedTrigger = null
  #managedTriggerHasPopup = false
  #pendingTriggerFocus = null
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
   * Direct selectable menu items (excludes submenu triggers and link items).
   */
  get selectableItems() {
    return (this.slotItems ?? []).filter(
      (el) =>
        (el.hasAttribute?.('md-menu-item') || el.tagName?.toLowerCase() === 'md-menu-item') &&
        !el.href &&
        el.type !== 'link',
    )
  }
  /**
   * Currently selected menu items.
   */
  get selectedItems() {
    return this.selectableItems.filter((item) => item.selected)
  }
  /**
   * Value of the selected item (string in single-select) or values (string[] in multi-select).
   */
  get value() {
    if (this.#hasPendingValue && this.selectableItems.length === 0) {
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
    const getItemValue = (item) => item.value || item.typeaheadText || item.textContent?.trim() || ''
    if (this.selectionMode === 'multi') {
      return this.selectedItems.map(getItemValue)
    }
    const first = this.selectedItems[0]
    return first ? getItemValue(first) : ''
  }
  set value(val) {
    const items = this.selectableItems
    if (!items.length) {
      this.#hasPendingValue = true
      this.#pendingValue = Array.isArray(val) ? [...val] : val
      return
    }
    this.#hasPendingValue = false
    this.#pendingValue = undefined
    this.#applyValueToItems(val, items)
  }
  #applyValueToItems(val, items) {
    const getItemValue = (item) => item.value || item.typeaheadText || item.textContent?.trim() || ''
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
    const items = this.selectableItems
    if (!items.length) return
    const val = this.#pendingValue
    this.#hasPendingValue = false
    this.#pendingValue = undefined
    this.#applyValueToItems(val, items)
  }
  /**
   * Selects all non-disabled selectable items when in multi-select mode.
   */
  selectAll() {
    if (this.selectionMode !== 'multi') return
    this.#hasPendingValue = false
    this.#pendingValue = undefined
    for (const item of this.selectableItems) {
      if (!item.disabled) {
        item.selected = true
      }
    }
  }
  /**
   * Clears selection on all selectable items.
   */
  clearSelection() {
    this.#hasPendingValue = false
    this.#pendingValue = undefined
    for (const item of this.selectableItems) {
      item.selected = false
    }
  }
  /**
   * Whether the menu is animating upwards or downwards when opening. This is
   * helpful for calculating some animation calculations.
   */
  get openDirection() {
    const menuCornerBlock = this.menuCorner.split('-')[0]
    return menuCornerBlock === 'start' ? 'DOWN' : 'UP'
  }
  /**
   * The element which the menu should align to. If `anchor` is set to a
   * non-empty idref string, then `anchorEl` will resolve to the element with
   * the given id in the same root node. Otherwise, returns `currentAnchorElement`
   * if set, or falls back to the first element assigned to `slot="trigger"`.
   */
  get anchorElement() {
    if (this.anchor) {
      return this.getRootNode().querySelector(`#${this.anchor}`)
    }
    return this.currentAnchorElement ?? this.triggerElement
  }
  set anchorElement(element) {
    this.currentAnchorElement = element
    this.requestUpdate('anchorElement')
  }
  /**
   * The first element assigned to the named `trigger` slot, if any.
   */
  get triggerElement() {
    return this.triggerSlotEl?.assignedElements?.({ flatten: true })?.[0] ?? null
  }
  /**
   * Whether the menu is rendered in the Material 3 Expressive vertical menu variant (default).
   */
  get isVertical() {
    return !this.baseline && this.variant !== 'baseline'
  }
  /**
   * Whether the menu is rendered in the classic Material 3 baseline menu variant.
   */
  get isBaseline() {
    return !this.isVertical
  }
  /**
   * Whether the menu uses the vibrant color style.
   */
  get isVibrant() {
    return this.vibrant || this.colorStyle === 'vibrant'
  }
  constructor() {
    super()
    /**
     * The ID of the element in the same root node in which the menu should align
     * to. Overrides setting `anchorElement = elementReference`.
     *
     * __NOTE__: anchor or anchorElement must either be an HTMLElement or resolve
     * to an HTMLElement in order for menu to open.
     */
    this.anchor = ''
    /**
     * Whether the positioning algorithm should calculate relative to the parent
     * of the anchor element (`absolute`), relative to the window (`fixed`), or
     * relative to the document (`document`). `popover` will use the popover API
     * to render the menu in the top-layer. If your browser does not support the
     * popover API, it will fall back to `fixed`.
     *
     * __Examples for `position = 'fixed'`:__
     *
     * - If there is no `position:relative` in the given parent tree and the
     *   surface is `position:absolute`
     * - If the surface is `position:fixed`
     * - If the surface is in the "top layer"
     * - The anchor and the surface do not share a common `position:relative`
     *   ancestor
     *
     * When using `positioning=fixed`, in most cases, the menu should position
     * itself above most other `position:absolute` or `position:fixed` elements
     * when placed inside of them. e.g. using a menu inside of an `md-dialog`.
     *
     * __NOTE__: Fixed menus will not scroll with the page and will be fixed to
     * the window instead.
     *
     * __Examples for `position = 'document'`:__
     *
     * - There is no parent that creates a relative positioning context e.g.
     *   `position: relative`, `position: absolute`, `transform: translate(x, y)`,
     *   etc.
     * - You put the effort into hoisting the menu to the top of the DOM like the
     *   end of the `<body>` to render over everything or in a top-layer.
     * - You are reusing a single `md-menu` element that dynamically renders
     *   content.
     *
     * __Examples for `position = 'popover'`:__
     *
     * - Your browser supports `popover`.
     * - Most cases. Once popover is in browsers, this will become the default.
     * @type {'absolute' | 'fixed' | 'document' | 'popover'}
     */
    this.positioning = 'popover'
    /**
     * Skips the opening and closing animations.
     */
    this.quick = false
    /**
     * Displays overflow content like a submenu. Not required in most cases when
     * using `positioning="popover"`.
     *
     * __NOTE__: This may cause adverse effects if you set
     * `md-menu {max-height:...}`
     * and have items overflowing items in the "y" direction.
     */
    this.hasOverflow = false
    /**
     * Opens the menu and makes it visible. Alternative to the `.show()` and
     * `.close()` methods
     */
    this.open = false
    /**
     * Offsets the menu's inline alignment from the anchor by the given number in
     * pixels. This value is direction aware and will follow the LTR / RTL
     * direction.
     *
     * e.g. LTR: positive -> right, negative -> left
     *      RTL: positive -> left, negative -> right
     */
    this.xOffset = 0
    /**
     * Offsets the menu's block alignment from the anchor by the given number in
     * pixels.
     *
     * e.g. positive -> down, negative -> up
     */
    this.yOffset = 0
    /**
     * The max time between the keystrokes of the typeahead menu behavior before
     * it clears the typeahead buffer.
     */
    this.typeaheadDelay = DEFAULT_TYPEAHEAD_BUFFER_TIME
    /**
     * The corner of the anchor which to align the menu in the standard logical
     * property style of <block>-<inline> e.g. `'end-start'`.
     *
     * NOTE: This value may not be respected by the menu positioning algorithm
     * if the menu would render outisde the viewport.
     */
    this.anchorCorner = Corner.END_START
    /**
     * The corner of the menu which to align the anchor in the standard logical
     * property style of <block>-<inline> e.g. `'start-start'`.
     *
     * NOTE: This value may not be respected by the menu positioning algorithm
     * if the menu would render outisde the viewport.
     */
    this.menuCorner = Corner.START_START
    /**
     * Keeps the user clicks outside the menu.
     *
     * NOTE: clicking outside may still cause focusout to close the menu so see
     * `stayOpenOnFocusout`.
     */
    this.stayOpenOnOutsideClick = false
    /**
     * Keeps the menu open when focus leaves the menu's composed subtree.
     *
     * NOTE: Focusout behavior will stop propagation of the focusout event. Set
     * this property to true to opt-out of menu's focusout handling altogether.
     */
    this.stayOpenOnFocusout = false
    /**
     * After closing, does not restore focus to the last focused element before
     * the menu was opened.
     */
    this.skipRestoreFocus = false
    /**
     * The element that should be focused by default once opened.
     *
     * NOTE: When setting default focus to 'LIST_ROOT', remember to change
     * `tabindex` to `0` and change md-menu's display to something other than
     * `display: contents` when necessary.
     */
    this.defaultFocus = FocusState.FIRST_ITEM
    /**
     * Turns off navigation wrapping. By default, navigating past the end of the
     * menu items will wrap focus back to the beginning and vice versa. Use this
     * for ARIA patterns that do not wrap focus, like combobox.
     */
    this.noNavigationWrap = false
    this.typeaheadActive = true
    /**
     * Whether or not the current menu is a submenu and should not handle specific
     * navigation keys.
     *
     * @export
     */
    this.isSubmenu = false
    /**
     * The event path of the last window pointerdown event.
     */
    this.pointerPath = []
    /**
     * The menu design variant: 'vertical' (default, Material 3 Expressive) or 'baseline'.
     */
    this.variant = 'vertical'
    /**
     * Shorthand boolean to enable the Material 3 Expressive vertical menu variant.
     */
    this.vertical = false
    /**
     * Shorthand boolean to opt into the classic Material 3 baseline menu variant.
     */
    this.baseline = false
    /**
     * The color style for vertical menus: 'standard' (default) or 'vibrant'.
     */
    this.colorStyle = 'standard'
    /**
     * Shorthand boolean to enable vibrant tertiary color style.
     */
    this.vibrant = false
    /**
     * Selection mode: '' (default action menu), 'single', or 'multi' (alias 'multiple').
     */
    this.selection = ''
    /**
     * Shorthand boolean for selection="multi".
     */
    this.multiselect = false
    /**
     * When true in multi-select mode, prevents deselecting the last remaining selected item.
     */
    this.selectionRequired = false
    /**
     * Suppresses automatic checkmark indicators on selectable items.
     */
    this.noCheckmark = false
    /**
     * Whether or not the menu is repositoining due to window / document resize
     */
    this.isRepositioning = false
    this.openCloseAnimationSignal = createAnimationSignal()
    this.listController = new ListController({
      isItem: (maybeItem) => {
        return maybeItem.hasAttribute('md-menu-item')
      },
      getPossibleItems: () => this.slotItems,
      isRtl: () => getComputedStyle(this).direction === 'rtl',
      deactivateItem: (item) => {
        if (!this.selectionMode || !item.menuItemController?.isCheckable) {
          item.selected = false
        }
        item.tabIndex = -1
      },
      activateItem: (item) => {
        if (!this.selectionMode) {
          item.selected = true
        }
        item.tabIndex = 0
      },
      isNavigableKey: (key) => {
        if (!this.isSubmenu) {
          return menuNavKeys.has(key)
        }
        const isRtl = getComputedStyle(this).direction === 'rtl'
        // we want md-submenu to handle the submenu's left/right arrow exit
        // key so it can close the menu instead of navigate the list.
        // Therefore we need to include all keys but left/right arrow close
        // key
        const arrowOpen = isRtl ? NavigableKeys.ArrowLeft : NavigableKeys.ArrowRight
        if (key === arrowOpen) {
          return true
        }
        return submenuNavKeys.has(key)
      },
      wrapNavigation: () => !this.noNavigationWrap,
    })
    /**
     * The element that was focused before the menu opened.
     */
    this.lastFocusedElement = null
    /**
     * Handles typeahead navigation through the menu.
     */
    this.typeaheadController = new TypeaheadController(() => {
      return {
        getItems: () => this.items,
        typeaheadBufferTime: this.typeaheadDelay,
        active: this.typeaheadActive,
      }
    })
    this.currentAnchorElement = null
    this.internals =
      // Cast needed for closure
      this.attachInternals()
    /**
     * Handles positioning the surface and aligning it to the anchor as well as
     * keeping it in the viewport.
     */
    this.menuPositionController = new SurfacePositionController(this, () => {
      return {
        anchorCorner: this.anchorCorner,
        surfaceCorner: this.menuCorner,
        surfaceEl: this.surfaceEl,
        anchorEl: this.anchorElement,
        positioning: this.positioning === 'popover' ? 'document' : this.positioning,
        isOpen: this.open,
        xOffset: this.xOffset,
        yOffset: this.yOffset,
        onOpen: this.onOpened,
        beforeClose: this.beforeClose,
        onClose: this.onClosed,
        // We can't resize components that have overflow like menus with
        // submenus because the overflow-y will show menu items / content
        // outside the bounds of the menu. Popover API fixes this because each
        // submenu is hoisted to the top-layer and are not considered overflow
        // content.
        repositionStrategy: this.hasOverflow && this.positioning !== 'popover' ? 'move' : 'resize',
      }
    })
    this.onWindowResize = () => {
      if (
        this.isRepositioning ||
        (this.positioning !== 'document' && this.positioning !== 'fixed' && this.positioning !== 'popover')
      ) {
        return
      }
      this.isRepositioning = true
      this.reposition()
      this.isRepositioning = false
    }
    this.handleFocusout = async (event) => {
      const anchorEl = this.anchorElement
      const triggerEl = this.triggerElement
      const menuContainer = triggerEl && this.surfaceEl ? this.surfaceEl : this
      // Do not close if we focused out by clicking on the anchor or trigger element. We
      // can't assume anchor buttons can be the related target because of iOS does
      // not focus buttons.
      if (
        this.stayOpenOnFocusout ||
        !this.open ||
        (anchorEl && this.pointerPath.includes(anchorEl)) ||
        (triggerEl && this.pointerPath.includes(triggerEl))
      ) {
        return
      }
      if (event.relatedTarget) {
        // Don't close the menu if we are switching focus between menu,
        // md-menu-item, and md-list or if the anchor/trigger was click focused,
        // but check if length of pointerPath is 0 because that means something
        // was at least clicked (shift+tab case).
        if (
          isElementInSubtree(event.relatedTarget, menuContainer) ||
          (this.pointerPath.length !== 0 &&
            ((anchorEl && isElementInSubtree(event.relatedTarget, anchorEl)) ||
              (triggerEl && isElementInSubtree(event.relatedTarget, triggerEl))))
        ) {
          return
        }
      } else if (this.pointerPath.includes(menuContainer)) {
        // If menu tabindex == -1 and the user clicks on the menu or a divider, we
        // want to keep the menu open.
        return
      }
      const oldRestoreFocus = this.skipRestoreFocus
      // allow focus to continue to the next focused object rather than returning
      this.skipRestoreFocus = true
      this.close()
      // await for close
      await this.updateComplete
      // return to previous behavior
      this.skipRestoreFocus = oldRestoreFocus
    }
    /**
     * Saves the last focused element focuses the new element based on
     * `defaultFocus`, and animates open.
     */
    this.onOpened = async () => {
      const focusState = this.#pendingTriggerFocus ?? this.defaultFocus
      this.lastFocusedElement = getFocusedElement()
      const items = this.items
      const activeItemRecord = getActiveItem(items)
      if (activeItemRecord && focusState !== FocusState.NONE) {
        activeItemRecord.item.tabIndex = -1
      }
      let animationAborted = !this.quick
      try {
        if (this.quick) {
          this.dispatchEvent(new Event('opening'))
        } else {
          animationAborted = !!(await this.animateOpen())
        }
        // This must come after the opening animation or else it may focus one of
        // the items before the animation has begun and causes the list to slide
        // (block-padding-of-the-menu)px at the end of the animation
        switch (focusState) {
          case FocusState.FIRST_ITEM:
            const first = getFirstActivatableItem(items)
            if (first) {
              first.tabIndex = 0
              first.focus()
              await first.updateComplete
            }
            break
          case FocusState.LAST_ITEM:
            const last = getLastActivatableItem(items)
            if (last) {
              last.tabIndex = 0
              last.focus()
              await last.updateComplete
            }
            break
          case FocusState.LIST_ROOT:
            this.focus()
            break
          default:
          case FocusState.NONE:
            // Do nothing.
            break
        }
      } finally {
        this.#pendingTriggerFocus = null
      }
      if (!animationAborted) {
        this.dispatchEvent(new Event('opened'))
      }
    }
    /**
     * Animates closed.
     */
    this.beforeClose = async () => {
      this.#pendingTriggerFocus = null
      this.open = false
      if (!this.skipRestoreFocus) {
        const restoreTarget =
          this.lastFocusedElement && this.lastFocusedElement !== document.body
            ? this.lastFocusedElement
            : this.triggerElement
        restoreTarget?.focus?.()
      }
      if (!this.quick) {
        await this.animateClose()
      }
    }
    /**
     * Focuses the last focused element.
     */
    this.onClosed = () => {
      if (this.quick) {
        this.dispatchEvent(new Event('closing'))
        this.dispatchEvent(new Event('closed'))
      }
    }
    this.onWindowPointerdown = (event) => {
      this.pointerPath = event.composedPath()
    }
    /**
     * We cannot listen to window click because Safari on iOS will not bubble a
     * click event on window if the item clicked is not a "clickable" item such as
     * <body>
     */
    this.onDocumentClick = (event) => {
      if (!this.open) {
        return
      }
      const path = event.composedPath()
      if (!this.stayOpenOnOutsideClick && !path.includes(this) && !path.includes(this.anchorElement)) {
        this.open = false
      }
    }
    if (!isServer) {
      this.internals.role = 'menu'
      this.addEventListener('keydown', this.handleKeydown)
      // Capture so that we can grab the event before it reaches the menu item
      // istelf. Specifically useful for the case where typeahead encounters a
      // space and we don't want the menu item to close the menu.
      this.addEventListener('keydown', this.captureKeydown, { capture: true })
      this.addEventListener('focusout', this.handleFocusout)
    }
  }
  /**
   * The menu items associated with this menu. The items must be `MenuItem`s and
   * have both the `md-menu-item` and `md-list-item` attributes.
   */
  get items() {
    return this.listController.items
  }
  willUpdate(changed) {
    if (changed.has('baseline')) {
      if (this.baseline) {
        this.variant = 'baseline'
        this.vertical = false
      } else if (changed.get('baseline') === true) {
        this.variant = 'vertical'
      }
    }
    if (changed.has('vertical')) {
      if (this.vertical) {
        this.variant = 'vertical'
        this.baseline = false
      } else if (changed.get('vertical') === true) {
        this.variant = 'baseline'
        this.baseline = true
      }
    }
    if (changed.has('variant')) {
      if (this.variant === 'baseline') {
        this.vertical = false
        this.baseline = true
      } else if (this.variant === 'vertical' || this.variant === 'expressive') {
        this.baseline = false
      }
    }

    if (changed.has('vibrant')) {
      if (this.vibrant) {
        this.colorStyle = 'vibrant'
      } else if (changed.get('vibrant') === true) {
        if (this.colorStyle === 'vibrant') {
          this.colorStyle = 'standard'
        }
      }
    }
    if (changed.has('colorStyle')) {
      if (this.colorStyle === 'vibrant') {
        this.vibrant = true
      } else if (changed.get('colorStyle') !== undefined) {
        this.vibrant = false
      }
    }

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

    if (!changed.has('open')) {
      return
    }
    if (!this.open) {
      this.#pendingTriggerFocus = null
    }
    const hasTrigger = this.#hasTrigger || Boolean(this.triggerElement)
    if (hasTrigger || this.open) {
      this.removeAttribute('aria-hidden')
      return
    }
    this.setAttribute('aria-hidden', 'true')
  }
  update(changed) {
    if (changed.has('open')) {
      if (this.open) {
        this.setUpGlobalEventListeners()
      } else {
        this.cleanUpGlobalEventListeners()
      }
    }
    // Firefox does not support popover. Fall-back to using fixed.
    if (
      changed.has('positioning') &&
      this.positioning === 'popover' &&
      // type required for Google JS conformance
      !this.showPopover
    ) {
      this.positioning = 'fixed'
    }
    super.update(changed)
  }
  connectedCallback() {
    super.connectedCallback()
    if (this.open) {
      this.setUpGlobalEventListeners()
    }
  }
  disconnectedCallback() {
    super.disconnectedCallback()
    this.cleanUpGlobalEventListeners()
  }
  render() {
    return html`${this.renderTrigger()}${this.renderSurface()}`
  }
  /**
   * Renders the declarative trigger slot outside the menu popover surface.
   */
  renderTrigger() {
    return html`<slot
      name="trigger"
      @click=${this.handleTriggerClick}
      @keydown=${this.handleTriggerKeydown}
      @slotchange=${this.handleTriggerSlotChange}></slot>`
  }
  /**
   * Renders the positionable surface element and its contents.
   */
  renderSurface() {
    const hasTrigger = this.#hasTrigger
    return html`
      <div
        class="menu ${classMap(this.getSurfaceClasses())}"
        style=${styleMap(this.menuPositionController.surfaceStyles)}
        popover=${this.positioning === 'popover' ? 'manual' : nothing}
        role=${hasTrigger ? 'menu' : nothing}
        aria-hidden=${hasTrigger && !this.open ? 'true' : nothing}>
        ${this.renderElevation()}
        <div class="items">
          <div class="item-padding">${this.renderMenuItems()}</div>
        </div>
      </div>
    `
  }
  firstUpdated(changedProperties) {
    super.firstUpdated?.(changedProperties)
    this.#syncTriggerState()
    this.updateItemPositions()
    this.syncSelectionItems()
    this.#applyPendingValue()
  }
  updated(changedProperties) {
    super.updated?.(changedProperties)
    if (changedProperties.has('open')) {
      this.#syncTriggerState()
    }
    if (
      changedProperties.has('variant') ||
      changedProperties.has('vertical') ||
      changedProperties.has('baseline') ||
      changedProperties.has('colorStyle') ||
      changedProperties.has('vibrant')
    ) {
      this.updateItemPositions()
    }
    if (
      changedProperties.has('selection') ||
      changedProperties.has('multiselect') ||
      changedProperties.has('noCheckmark')
    ) {
      this.syncSelectionItems()
    }
  }
  handleTriggerSlotChange() {
    this.#syncTriggerState()
    this.requestUpdate('anchorElement')
  }
  #syncTriggerState() {
    const trigger = this.triggerElement
    const hasTrigger = Boolean(trigger)
    const prevHasTrigger = this.#hasTrigger
    this.#hasTrigger = hasTrigger

    if (this.#managedTrigger && this.#managedTrigger !== trigger) {
      this.#managedTrigger.removeAttribute?.('aria-expanded')
      if (this.#managedTriggerHasPopup) {
        this.#managedTrigger.removeAttribute?.('aria-haspopup')
      }
      this.#managedTrigger = null
      this.#managedTriggerHasPopup = false
    }

    if (hasTrigger) {
      this.setAttribute?.('data-has-trigger', '')
      if (!isServer && this.internals) {
        this.internals.role = null
      }
      this.removeAttribute?.('aria-hidden')

      if (this.#managedTrigger !== trigger) {
        const hasAuthorHasPopup = Boolean(trigger.hasAttribute?.('aria-haspopup') || trigger.ariaHasPopup)
        if (!hasAuthorHasPopup) {
          trigger.setAttribute?.('aria-haspopup', 'menu')
        }
        this.#managedTrigger = trigger
        this.#managedTriggerHasPopup = !hasAuthorHasPopup
      }
      trigger.setAttribute?.('aria-expanded', this.open ? 'true' : 'false')
    } else {
      this.removeAttribute?.('data-has-trigger')
      if (!isServer && this.internals) {
        this.internals.role = 'menu'
      }
      if (this.open) {
        this.removeAttribute?.('aria-hidden')
      } else {
        this.setAttribute?.('aria-hidden', 'true')
      }
    }

    if (prevHasTrigger !== hasTrigger) {
      this.requestUpdate()
    }
  }
  #isTriggerDisabled(trigger) {
    if (!trigger) return false
    return Boolean(
      trigger.disabled || trigger.hasAttribute?.('disabled') || trigger.getAttribute?.('aria-disabled') === 'true',
    )
  }
  #isEventFromTrigger(event) {
    const trigger = this.triggerElement
    if (!trigger) return false
    const path = event?.composedPath?.()
    if (path && path.length > 0) {
      return path.includes(trigger)
    }
    return event?.target === trigger || Boolean(trigger.contains?.(event?.target))
  }
  handleTriggerClick(event) {
    if (event?.defaultPrevented) {
      return
    }
    const trigger = this.triggerElement
    if (!trigger || this.#isTriggerDisabled(trigger)) {
      return
    }
    if (this.open) {
      this.close()
    } else {
      this.show()
    }
  }
  handleTriggerKeydown(event) {
    if (event?.defaultPrevented) {
      return
    }
    const trigger = this.triggerElement
    if (!trigger || this.#isTriggerDisabled(trigger)) {
      return
    }
    if (event.key === 'Escape' && this.open) {
      event.preventDefault()
      this.close()
      return
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (this.open) {
        const items = this.items
        const item = event.key === 'ArrowUp' ? getLastActivatableItem(items) : getFirstActivatableItem(items)
        if (item) {
          const activeItemRecord = getActiveItem(items)
          if (activeItemRecord) {
            activeItemRecord.item.tabIndex = -1
          }
          item.tabIndex = 0
          item.focus?.()
        }
        return
      }
      this.#pendingTriggerFocus = event.key === 'ArrowUp' ? FocusState.LAST_ITEM : FocusState.FIRST_ITEM
      this.show()
    }
  }
  handleSlotChange(event) {
    this.updateItemPositions()
    this.syncSelectionItems()
    this.#applyPendingValue()
    this.listController.onSlotchange(event)
  }
  /**
   * Propagates single/multi selection role, keep-open behavior, and checkmark settings to child menu items.
   */
  syncSelectionItems() {
    const mode = this.selectionMode
    const items = this.selectableItems
    for (const item of items) {
      const managed = this.#managedSelectionItems.get(item)
      if (!mode) {
        if (managed) {
          if (item.type === managed.type) {
            item.type = managed.prevType
          }
          if (managed.setKeepOpen && !item.hasAttribute?.('keep-open')) {
            item.keepOpen = managed.prevKeepOpen
          }
          if (managed.setNoCheckmark) {
            item.noCheckmark = managed.prevNoCheckmark
          }
          this.#managedSelectionItems.delete(item)
        }
        continue
      }
      const nextType = mode === 'multi' ? 'menuitemcheckbox' : 'menuitemradio'
      const prevType = managed ? managed.prevType : item.type
      const prevKeepOpen = managed ? managed.prevKeepOpen : item.keepOpen
      const prevNoCheckmark = managed ? managed.prevNoCheckmark : item.noCheckmark
      const explicitKeepOpen = Boolean(item.hasAttribute?.('keep-open'))
      const explicitNoCheckmark = managed ? !managed.setNoCheckmark : Boolean(item.hasAttribute?.('no-checkmark'))

      item.type = nextType
      if (mode === 'multi') {
        item.keepOpen = true
      } else if (!explicitKeepOpen) {
        item.keepOpen = prevKeepOpen
      }
      if (!explicitNoCheckmark) {
        item.noCheckmark = Boolean(this.noCheckmark)
      }
      this.#managedSelectionItems.set(item, {
        type: nextType,
        prevType,
        prevKeepOpen,
        setKeepOpen: mode === 'multi' && !explicitKeepOpen,
        prevNoCheckmark,
        setNoCheckmark: !explicitNoCheckmark,
      })
    }
  }
  /**
   * Handles selection toggling for single-select and multi-select menus.
   */
  onMenuItemSelect(event) {
    const mode = this.selectionMode
    if (!mode) return
    const item = event.detail?.item
    const items = this.selectableItems
    if (!item || item.disabled || !items.includes(item)) return
    event.stopPropagation()
    this.#hasPendingValue = false
    this.#pendingValue = undefined
    for (const menuItem of this.items) {
      menuItem.tabIndex = menuItem === item ? 0 : -1
    }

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

    this.dispatchEvent(
      new CustomEvent('change', {
        detail: {
          item,
          selected: item.selected,
          selectedItems: this.selectedItems,
          value: this.value,
        },
        bubbles: true,
        composed: true,
      }),
    )
  }
  /**
   * Updates positional attributes on menu items when in vertical layout.
   */
  updateItemPositions() {
    const items = (this.slotItems ?? []).filter(
      (el) =>
        el.hasAttribute?.('md-menu-item') ||
        el.tagName?.toLowerCase() === 'md-menu-item' ||
        el.tagName?.toLowerCase() === 'md-sub-menu',
    )
    if (!this.isVertical) {
      items.forEach((item) => item.removeAttribute('menu-position'))
      return
    }
    const count = items.length
    items.forEach((item, index) => {
      if (count === 1) {
        item.setAttribute('menu-position', 'single')
      } else if (index === 0) {
        item.setAttribute('menu-position', 'first')
      } else if (index === count - 1) {
        item.setAttribute('menu-position', 'last')
      } else {
        item.setAttribute('menu-position', 'middle')
      }
    })
  }
  /**
   * Renders the menu items' slot
   */
  renderMenuItems() {
    return html`<slot
      @close-menu=${this.onCloseMenu}
      @menu-item-select=${this.onMenuItemSelect}
      @deactivate-items=${this.onDeactivateItems}
      @request-activation=${this.onRequestActivation}
      @deactivate-typeahead=${this.handleDeactivateTypeahead}
      @activate-typeahead=${this.handleActivateTypeahead}
      @stay-open-on-focusout=${this.handleStayOpenOnFocusout}
      @close-on-focusout=${this.handleCloseOnFocusout}
      @slotchange=${this.handleSlotChange}></slot>`
  }
  /**
   * Renders the elevation component.
   */
  renderElevation() {
    return html`<md-elevation part="elevation"></md-elevation>`
  }
  getSurfaceClasses() {
    return {
      open: this.open,
      fixed: this.positioning === 'fixed',
      'has-overflow': this.hasOverflow,
      vertical: this.isVertical,
      baseline: !this.isVertical,
      vibrant: this.isVibrant,
    }
  }
  captureKeydown(event) {
    if (this.#isEventFromTrigger(event)) {
      return
    }
    if (event.target === this && !event.defaultPrevented && isClosableKey(event.code)) {
      event.preventDefault()
      this.close()
    }
    this.typeaheadController.onKeydown(event)
  }
  /**
   * Performs the opening animation:
   *
   * https://direct.googleplex.com/#/spec/295000003+271060003
   *
   * @return A promise that resolve to `true` if the animation was aborted,
   *     `false` if it was not aborted.
   */
  async animateOpen() {
    const surfaceEl = this.surfaceEl
    const slotEl = this.slotEl
    if (!surfaceEl || !slotEl) return true
    const openDirection = this.openDirection
    this.dispatchEvent(new Event('opening'))
    // needs to be imperative because we don't want to mix animation and Lit
    // render timing
    surfaceEl.classList.toggle('animating', true)
    const signal = this.openCloseAnimationSignal.start()
    const height = surfaceEl.offsetHeight
    const openingUpwards = openDirection === 'UP'
    const children = this.items
    const FULL_DURATION = 500
    const SURFACE_OPACITY_DURATION = 50
    const ITEM_OPACITY_DURATION = 250
    // We want to fit every child fade-in animation within the full duration of
    // the animation.
    const DELAY_BETWEEN_ITEMS = (FULL_DURATION - ITEM_OPACITY_DURATION) / children.length
    const surfaceHeightAnimation = surfaceEl.animate([{ height: '0px' }, { height: `${height}px` }], {
      duration: FULL_DURATION,
      easing: EASING.EMPHASIZED,
    })
    // When we are opening upwards, we want to make sure the last item is always
    // in view, so we need to translate it upwards the opposite direction of the
    // height animation
    const upPositionCorrectionAnimation = slotEl.animate(
      [{ transform: openingUpwards ? `translateY(-${height}px)` : '' }, { transform: '' }],
      { duration: FULL_DURATION, easing: EASING.EMPHASIZED },
    )
    const surfaceOpacityAnimation = surfaceEl.animate([{ opacity: 0 }, { opacity: 1 }], SURFACE_OPACITY_DURATION)
    const childrenAnimations = []
    for (let i = 0; i < children.length; i++) {
      // If we are animating upwards, then reverse the children list.
      const directionalIndex = openingUpwards ? children.length - 1 - i : i
      const child = children[directionalIndex]
      const animation = child.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: ITEM_OPACITY_DURATION,
        delay: DELAY_BETWEEN_ITEMS * i,
      })
      // Make them all initially hidden and then clean up at the end of each
      // animation.
      child.classList.toggle('md-menu-hidden', true)
      animation.addEventListener('finish', () => {
        child.classList.toggle('md-menu-hidden', false)
      })
      childrenAnimations.push([child, animation])
    }
    let resolveAnimation = (value) => {}
    const animationFinished = new Promise((resolve) => {
      resolveAnimation = resolve
    })
    signal.addEventListener('abort', () => {
      surfaceHeightAnimation.cancel()
      upPositionCorrectionAnimation.cancel()
      surfaceOpacityAnimation.cancel()
      childrenAnimations.forEach(([child, animation]) => {
        child.classList.toggle('md-menu-hidden', false)
        animation.cancel()
      })
      resolveAnimation(true)
    })
    surfaceHeightAnimation.addEventListener('finish', () => {
      surfaceEl.classList.toggle('animating', false)
      this.openCloseAnimationSignal.finish()
      resolveAnimation(false)
    })
    return await animationFinished
  }
  /**
   * Performs the closing animation:
   *
   * https://direct.googleplex.com/#/spec/295000003+271060003
   */
  animateClose() {
    let resolve
    let reject
    // This promise blocks the surface position controller from setting
    // display: none on the surface which will interfere with this animation.
    const animationEnded = new Promise((res, rej) => {
      resolve = res
      reject = rej
    })
    const surfaceEl = this.surfaceEl
    const slotEl = this.slotEl
    if (!surfaceEl || !slotEl) {
      reject()
      return animationEnded
    }
    const openDirection = this.openDirection
    const closingDownwards = openDirection === 'UP'
    this.dispatchEvent(new Event('closing'))
    // needs to be imperative because we don't want to mix animation and Lit
    // render timing
    surfaceEl.classList.toggle('animating', true)
    const signal = this.openCloseAnimationSignal.start()
    const height = surfaceEl.offsetHeight
    const children = this.items
    const FULL_DURATION = 150
    const SURFACE_OPACITY_DURATION = 50
    // The surface fades away at the very end
    const SURFACE_OPACITY_DELAY = FULL_DURATION - SURFACE_OPACITY_DURATION
    const ITEM_OPACITY_DURATION = 50
    const ITEM_OPACITY_INITIAL_DELAY = 50
    const END_HEIGHT_PERCENTAGE = 0.35
    // We want to fit every child fade-out animation within the full duration of
    // the animation.
    const DELAY_BETWEEN_ITEMS = (FULL_DURATION - ITEM_OPACITY_INITIAL_DELAY - ITEM_OPACITY_DURATION) / children.length
    // The mock has the animation shrink to 35%
    const surfaceHeightAnimation = surfaceEl.animate(
      [{ height: `${height}px` }, { height: `${height * END_HEIGHT_PERCENTAGE}px` }],
      {
        duration: FULL_DURATION,
        easing: EASING.EMPHASIZED_ACCELERATE,
      },
    )
    // When we are closing downwards, we want to make sure the last item is
    // always in view, so we need to translate it upwards the opposite direction
    // of the height animation
    const downPositionCorrectionAnimation = slotEl.animate(
      [
        { transform: '' },
        {
          transform: closingDownwards ? `translateY(-${height * (1 - END_HEIGHT_PERCENTAGE)}px)` : '',
        },
      ],
      { duration: FULL_DURATION, easing: EASING.EMPHASIZED_ACCELERATE },
    )
    const surfaceOpacityAnimation = surfaceEl.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: SURFACE_OPACITY_DURATION,
      delay: SURFACE_OPACITY_DELAY,
    })
    const childrenAnimations = []
    for (let i = 0; i < children.length; i++) {
      // If the animation is closing upwards, then reverse the list of
      // children so that we animate in the opposite direction.
      const directionalIndex = closingDownwards ? i : children.length - 1 - i
      const child = children[directionalIndex]
      const animation = child.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: ITEM_OPACITY_DURATION,
        delay: ITEM_OPACITY_INITIAL_DELAY + DELAY_BETWEEN_ITEMS * i,
      })
      // Make sure the items stay hidden at the end of each child animation.
      // We clean this up at the end of the overall animation.
      animation.addEventListener('finish', () => {
        child.classList.toggle('md-menu-hidden', true)
      })
      childrenAnimations.push([child, animation])
    }
    signal.addEventListener('abort', () => {
      surfaceHeightAnimation.cancel()
      downPositionCorrectionAnimation.cancel()
      surfaceOpacityAnimation.cancel()
      childrenAnimations.forEach(([child, animation]) => {
        animation.cancel()
        child.classList.toggle('md-menu-hidden', false)
      })
      reject()
    })
    surfaceHeightAnimation.addEventListener('finish', () => {
      surfaceEl.classList.toggle('animating', false)
      childrenAnimations.forEach(([child]) => {
        child.classList.toggle('md-menu-hidden', false)
      })
      this.openCloseAnimationSignal.finish()
      this.dispatchEvent(new Event('closed'))
      resolve(true)
    })
    return animationEnded
  }
  handleKeydown(event) {
    // At any key event, the pointer interaction is done so we need to clear our
    // cached pointerpath. This handles the case where the user clicks on the
    // anchor, and then hits shift+tab
    this.pointerPath = []
    if (this.#isEventFromTrigger(event)) {
      return
    }
    this.listController.handleKeydown(event)
  }
  setUpGlobalEventListeners() {
    document.addEventListener('click', this.onDocumentClick, { capture: true })
    window.addEventListener('pointerdown', this.onWindowPointerdown)
    document.addEventListener('resize', this.onWindowResize, { passive: true })
    window.addEventListener('resize', this.onWindowResize, { passive: true })
  }
  cleanUpGlobalEventListeners() {
    document.removeEventListener('click', this.onDocumentClick, {
      capture: true,
    })
    window.removeEventListener('pointerdown', this.onWindowPointerdown)
    document.removeEventListener('resize', this.onWindowResize)
    window.removeEventListener('resize', this.onWindowResize)
  }
  onCloseMenu() {
    this.close()
  }
  onDeactivateItems(event) {
    event.stopPropagation()
    this.listController.onDeactivateItems()
  }
  onRequestActivation(event) {
    event.stopPropagation()
    this.listController.onRequestActivation(event)
  }
  handleDeactivateTypeahead(event) {
    // stopPropagation so that this does not deactivate any typeaheads in menus
    // nested above it e.g. md-sub-menu
    event.stopPropagation()
    this.typeaheadActive = false
  }
  handleActivateTypeahead(event) {
    // stopPropagation so that this does not activate any typeaheads in menus
    // nested above it e.g. md-sub-menu
    event.stopPropagation()
    this.typeaheadActive = true
  }
  handleStayOpenOnFocusout(event) {
    event.stopPropagation()
    this.stayOpenOnFocusout = true
  }
  handleCloseOnFocusout(event) {
    event.stopPropagation()
    this.stayOpenOnFocusout = false
  }
  close() {
    this.#pendingTriggerFocus = null
    this.open = false
    const maybeSubmenu = this.slotItems
    maybeSubmenu.forEach((item) => {
      item.close?.()
    })
  }
  show() {
    this.open = true
  }
  /**
   * Activates the next item in the menu. If at the end of the menu, the first
   * item will be activated.
   *
   * @return The activated menu item or `null` if there are no items.
   */
  activateNextItem() {
    return this.listController.activateNextItem() ?? null
  }
  /**
   * Activates the previous item in the menu. If at the start of the menu, the
   * last item will be activated.
   *
   * @return The activated menu item or `null` if there are no items.
   */
  activatePreviousItem() {
    return this.listController.activatePreviousItem() ?? null
  }
  /**
   * Repositions the menu if it is open.
   *
   * Useful for the case where document or window-positioned menus have their
   * anchors moved while open.
   */
  reposition() {
    if (this.open) {
      this.menuPositionController.position()
    }
  }

  get slotItems() {
    let slots = this.renderRoot?.querySelector('slot:not([name])')
    return slots?.assignedElements({ flatten: true }) ?? []
  }

  get surfaceEl() {
    return this.renderRoot.querySelector('.menu')
  }
  get slotEl() {
    return this.renderRoot.querySelector('slot:not([name])')
  }
  get triggerSlotEl() {
    return this.renderRoot?.querySelector('slot[name="trigger"]') ?? null
  }

  static styles = [
    css`
      :host {
        --md-elevation-level: var(--md-menu-container-elevation, 2);
        --md-elevation-shadow-color: var(--md-menu-container-shadow-color, var(--md-sys-color-shadow, #000));
        --md-menu-container-shape: var(--md-sys-shape-corner-large, 16px);
        --md-menu-container-color: var(--md-sys-color-surface-container-low, #f7f2fa);
        --md-menu-item-one-line-container-height: 48px;
        --md-menu-item-leading-space: 12px;
        --md-menu-item-trailing-space: 12px;
        --md-menu-item-top-space: 8px;
        --md-menu-item-bottom-space: 8px;
        --md-menu-item-between-space: 8px;
        --md-menu-item-icon-size: 20px;
        --md-menu-item-shape: var(--md-sys-shape-corner-extra-small, 4px);
        --md-menu-item-selected-shape: var(--md-sys-shape-corner-medium, 12px);
        min-width: 112px;
        max-width: var(--md-menu-container-max-width, 280px);
        color: unset;
        display: contents;
      }
      :host([data-has-trigger]) {
        display: inline-block;
        position: relative;
        min-width: auto;
        max-width: none;
      }
      :host([data-has-trigger]) .menu {
        min-width: 112px;
        max-width: var(--md-menu-container-max-width, 280px);
      }
      md-focus-ring {
        --md-focus-ring-shape: var(--md-menu-container-shape, var(--md-sys-shape-corner-large, 16px));
      }
      .menu {
        border-radius: var(--md-menu-container-shape, var(--md-sys-shape-corner-large, 16px));
        display: none;
        inset: auto;
        border: none;
        padding: 0px;
        overflow: visible;
        background-color: rgba(0, 0, 0, 0);
        color: inherit;
        opacity: 0;
        z-index: 20;
        position: absolute;
        user-select: none;
        max-height: inherit;
        height: inherit;
        min-width: inherit;
        max-width: inherit;
      }
      .menu::backdrop {
        display: none;
      }
      .fixed {
        position: fixed;
      }
      .items {
        display: block;
        list-style-type: none;
        margin: 0;
        outline: none;
        box-sizing: border-box;
        background-color: var(--md-menu-container-color, var(--md-sys-color-surface-container-low, #f7f2fa));
        height: inherit;
        max-height: inherit;
        overflow: auto;
        min-width: inherit;
        max-width: inherit;
        border-radius: inherit;
      }
      .item-padding {
        padding: 8px 6px;
      }
      .has-overflow:not([popover]) .items {
        overflow: visible;
      }
      .has-overflow.animating .items,
      .animating .items {
        overflow: hidden;
      }
      .has-overflow.animating .items {
        pointer-events: none;
      }
      .animating ::slotted(.md-menu-hidden) {
        opacity: 0;
      }
      slot:not([name]) {
        display: block;
        height: inherit;
        max-height: inherit;
      }
      ::slotted(:is(md-divider, [role='separator'])) {
        margin: 6px 12px;
      }

      /* Baseline variant overrides */
      :host([variant='baseline']),
      :host([baseline]) {
        --md-menu-container-shape: var(--md-sys-shape-corner-extra-small, 4px);
        --md-menu-container-color: var(--md-sys-color-surface-container, #f3edf7);
        --md-menu-item-one-line-container-height: 48px;
        --md-menu-item-leading-space: 12px;
        --md-menu-item-trailing-space: 12px;
        --md-menu-item-top-space: 8px;
        --md-menu-item-bottom-space: 8px;
        --md-menu-item-between-space: 8px;
        --md-menu-item-icon-size: 20px;
        --md-menu-item-shape: 0px;
        --md-menu-item-selected-shape: 0px;
      }
      .menu.baseline {
        border-radius: var(--md-menu-container-shape, var(--md-sys-shape-corner-extra-small, 4px));
      }
      .menu.baseline md-focus-ring {
        --md-focus-ring-shape: var(--md-menu-container-shape, var(--md-sys-shape-corner-extra-small, 4px));
      }
      .menu.baseline .items {
        background-color: var(--md-menu-container-color, var(--md-sys-color-surface-container, #f3edf7));
      }
      .menu.baseline .item-padding {
        padding-block: 8px;
        padding-inline: 0px;
      }
      :host([variant='baseline']) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item])),
      :host([baseline]) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item])) {
        margin: 0;
        border-radius: 0 !important;
      }
      :host([variant='baseline']) ::slotted([selected]:not([slot='trigger'])),
      :host([baseline]) ::slotted([selected]:not([slot='trigger'])) {
        border-radius: 0 !important;
      }
      :host([variant='baseline']) ::slotted(:is(md-divider, [role='separator'])),
      :host([baseline]) ::slotted(:is(md-divider, [role='separator'])) {
        margin: 8px 0;
      }

      /* ===================================================================
       * Material 3 Expressive Vertical Menu Specifications (Default)
       * =================================================================== */
      :host([variant='vertical']),
      :host([variant='expressive']),
      :host([vertical]) {
        --md-menu-container-shape: var(--md-sys-shape-corner-large, 16px);
        --md-menu-container-color: var(--md-sys-color-surface-container-low, #f7f2fa);
        --md-menu-item-one-line-container-height: 48px;
        --md-menu-item-leading-space: 12px;
        --md-menu-item-trailing-space: 12px;
        --md-menu-item-top-space: 8px;
        --md-menu-item-bottom-space: 8px;
        --md-menu-item-between-space: 8px;
        --md-menu-item-icon-size: 20px;
        --md-menu-item-shape: var(--md-sys-shape-corner-extra-small, 4px);
        --md-menu-item-selected-shape: var(--md-sys-shape-corner-medium, 12px);
      }

      .menu.vertical {
        border-radius: var(--md-menu-container-shape, var(--md-sys-shape-corner-large, 16px));
      }
      .menu.vertical md-focus-ring {
        --md-focus-ring-shape: var(--md-menu-container-shape, var(--md-sys-shape-corner-large, 16px));
      }
      .menu.vertical .items {
        background-color: var(--md-menu-container-color, var(--md-sys-color-surface-container-low, #f7f2fa));
      }
      .menu.vertical .item-padding {
        padding: 8px 6px;
      }

      /* Vibrant theme for vertical menus */
      :host([variant='vertical'][color-style='vibrant']),
      :host([variant='vertical'][vibrant]),
      :host([variant='expressive'][color-style='vibrant']),
      :host([variant='expressive'][vibrant]),
      :host([vertical][color-style='vibrant']),
      :host([vertical][vibrant]),
      :host([vibrant]),
      :host([color-style='vibrant']) {
        --md-menu-container-color: var(--md-sys-color-tertiary-container, #ffd8e4);
        --md-menu-item-container-color: transparent;
        --md-menu-item-label-text-color: var(--md-sys-color-on-tertiary-container, #31111d);
        --md-menu-item-leading-icon-color: var(--md-sys-color-on-tertiary-container, #31111d);
        --md-menu-item-trailing-icon-color: var(--md-sys-color-on-tertiary-container, #31111d);
        --md-menu-item-supporting-text-color: var(--md-sys-color-on-tertiary-container, #31111d);
        --md-menu-item-selected-container-color: var(--md-sys-color-tertiary, #7d5260);
        --md-menu-item-selected-label-text-color: var(--md-sys-color-on-tertiary, #ffffff);
        --md-menu-item-selected-icon-color: var(--md-sys-color-on-tertiary, #ffffff);
        --md-ripple-hover-color: var(--md-sys-color-on-tertiary-container, #31111d);
        --md-ripple-pressed-color: var(--md-sys-color-on-tertiary-container, #31111d);
      }

      .menu.vertical.vibrant .items,
      .menu:not(.baseline).vibrant .items {
        background-color: var(--md-menu-container-color, var(--md-sys-color-tertiary-container, #ffd8e4));
      }

      /* Slotted item margins and shape morphing in vertical menus */
      :host(:not([variant='baseline']):not([baseline])) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item])),
      :host([variant='vertical']) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item])),
      :host([variant='expressive']) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item])),
      :host([vertical]) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item])) {
        margin: 2px 4px;
        border-radius: var(--md-menu-item-shape, 4px);
        transition:
          border-radius 200ms cubic-bezier(0.2, 0, 0, 1),
          background-color 200ms cubic-bezier(0.2, 0, 0, 1);
      }

      /* First child in vertical menu */
      :host(:not([variant='baseline']):not([baseline]))
        ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item])[menu-position='first']),
      :host(:not([variant='baseline']):not([baseline]))
        ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):first-of-type),
      :host([variant='vertical']) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item])[menu-position='first']),
      :host([variant='vertical']) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):first-of-type),
      :host([variant='expressive']) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item])[menu-position='first']),
      :host([variant='expressive']) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):first-of-type),
      :host([vertical]) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item])[menu-position='first']),
      :host([vertical]) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):first-of-type) {
        border-start-start-radius: var(--md-sys-shape-corner-medium, 12px);
        border-start-end-radius: var(--md-sys-shape-corner-medium, 12px);
        border-end-start-radius: var(--md-sys-shape-corner-extra-small, 4px);
        border-end-end-radius: var(--md-sys-shape-corner-extra-small, 4px);
      }

      /* Last child in vertical menu */
      :host(:not([variant='baseline']):not([baseline]))
        ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item])[menu-position='last']),
      :host(:not([variant='baseline']):not([baseline]))
        ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):last-of-type),
      :host([variant='vertical']) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item])[menu-position='last']),
      :host([variant='vertical']) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):last-of-type),
      :host([variant='expressive']) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item])[menu-position='last']),
      :host([variant='expressive']) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):last-of-type),
      :host([vertical]) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item])[menu-position='last']),
      :host([vertical]) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):last-of-type) {
        border-start-start-radius: var(--md-sys-shape-corner-extra-small, 4px);
        border-start-end-radius: var(--md-sys-shape-corner-extra-small, 4px);
        border-end-start-radius: var(--md-sys-shape-corner-medium, 12px);
        border-end-end-radius: var(--md-sys-shape-corner-medium, 12px);
      }

      /* Single child in vertical menu */
      :host(:not([variant='baseline']):not([baseline]))
        ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item])[menu-position='single']),
      :host(:not([variant='baseline']):not([baseline]))
        ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):only-of-type),
      :host([variant='vertical']) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item])[menu-position='single']),
      :host([variant='vertical']) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):only-of-type),
      :host([variant='expressive']) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item])[menu-position='single']),
      :host([variant='expressive']) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):only-of-type),
      :host([vertical]) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item])[menu-position='single']),
      :host([vertical]) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):only-of-type) {
        border-radius: var(--md-sys-shape-corner-medium, 12px);
      }

      /* Hover and focus morphing in vertical menu */
      :host(:not([variant='baseline']):not([baseline])) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):hover),
      :host(:not([variant='baseline']):not([baseline]))
        ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):focus-within),
      :host([variant='vertical']) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):hover),
      :host([variant='vertical']) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):focus-within),
      :host([variant='expressive']) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):hover),
      :host([variant='expressive']) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):focus-within),
      :host([vertical]) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):hover),
      :host([vertical]) ::slotted(:is(md-menu-item, md-sub-menu, [md-menu-item]):focus-within) {
        border-radius: var(--md-sys-shape-corner-medium, 12px);
      }

      /* Selected state pill in vertical menu */
      :host(:not([variant='baseline']):not([baseline])) ::slotted([selected]:not([slot='trigger'])),
      :host([variant='vertical']) ::slotted([selected]:not([slot='trigger'])),
      :host([variant='expressive']) ::slotted([selected]:not([slot='trigger'])),
      :host([vertical]) ::slotted([selected]:not([slot='trigger'])) {
        border-radius: var(--md-sys-shape-corner-medium, 12px) !important;
      }

      /* Inset dividers in vertical menu */
      :host(:not([variant='baseline']):not([baseline])) ::slotted(:is(md-divider, [role='separator'])),
      :host([variant='vertical']) ::slotted(:is(md-divider, [role='separator'])),
      :host([variant='expressive']) ::slotted(:is(md-divider, [role='separator'])),
      :host([vertical]) ::slotted(:is(md-divider, [role='separator'])) {
        margin: 6px 12px;
      }

      /* Vertical menu grouping gap support */
      :host(:not([variant='baseline']):not([baseline])) ::slotted([data-gap]),
      :host([variant='vertical']) ::slotted([data-gap]),
      :host([variant='expressive']) ::slotted([data-gap]),
      :host([vertical]) ::slotted([data-gap]) {
        margin-bottom: 8px;
      }

      @media (forced-colors: active) {
        .menu {
          border-style: solid;
          border-color: CanvasText;
          border-width: 1px;
        }
      }
    `,
  ]
}
customElements.define('md-menu', Menu)
