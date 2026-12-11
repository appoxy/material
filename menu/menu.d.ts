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
export { FocusState } from './controllers/shared.js';
import '../internal/elevation/elevation.js';
import '../internal/focus/focus-ring.js';
import { LitElement } from 'lit';
import { ListController } from '../list/internal/list-controller.js';
import { TypeaheadController } from './controllers/typeaheadController.js';
/**
 * An enum of supported Menu corners
 */
export declare const Corner: {
    END_START: string;
    END_END: string;
    START_START: string;
    START_END: string;
};
/**
 * Given a surface, an anchor, corners, and some options, this surface will
 * calculate the position of a surface to align the two given corners and keep
 * the surface inside the window viewport. It also provides a StyleInfo map that
 * can be applied to the surface to handle visiblility and position.
 */
export declare class SurfacePositionController {
    host: any;
    getProperties: any;
    surfaceStylesInternal: {
        display: string;
    };
    lastValues: {
        isOpen: boolean;
    };
    /**
     * @param host The host to connect the controller to.
     * @param getProperties A function that returns the properties for the
     * controller.
     */
    constructor(host: any, getProperties: any);
    /**
     * The StyleInfo map to apply to the surface via Lit's stylemap
     */
    get surfaceStyles(): {
        display: string;
    };
    /**
     * Calculates the surface's new position required so that the surface's
     * `surfaceCorner` aligns to the anchor's `anchorCorner` while keeping the
     * surface inside the window viewport. This positioning also respects RTL by
     * checking `getComputedStyle()` on the surface element.
     */
    position(): Promise<void>;
    /**
     * Calculates the css property, the inset, and the out of bounds correction
     * for the surface in the block direction.
     */
    calculateBlock(config: any): {
        blockInset: any;
        blockOutOfBoundsCorrection: number;
        surfaceBlockProperty: string;
    };
    /**
     * Calculates the css property, the inset, and the out of bounds correction
     * for the surface in the inline direction.
     */
    calculateInline(config: any): {
        inlineInset: any;
        inlineOutOfBoundsCorrection: number;
        surfaceInlineProperty: string;
    };
    hostUpdate(): void;
    hostUpdated(): void;
    /**
     * Checks whether the properties passed into the controller have changed since
     * the last positioning. If so, it will reposition if the surface is open or
     * close it if the surface should close.
     */
    onUpdate(): Promise<void>;
    /**
     * Hides the surface.
     */
    close(): void;
}
/**
 * The default value for the typeahead buffer time in Milliseconds.
 */
export declare const DEFAULT_TYPEAHEAD_BUFFER_TIME = 200;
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
export declare class Menu extends LitElement {
    #private;
    currentAnchorElement: any;
    /**
     * The ID of the element in the same root node in which the menu should align
     * to. Overrides setting `anchorElement = elementReference`.
     *
     * __NOTE__: anchor or anchorElement must either be an HTMLElement or resolve
     * to an HTMLElement in order for menu to open.
     */
    anchor: string;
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
    positioning: 'absolute' | 'fixed' | 'document' | 'popover';
    /**
     * Skips the opening and closing animations.
     */
    quick: boolean;
    /**
     * Displays overflow content like a submenu. Not required in most cases when
     * using `positioning="popover"`.
     *
     * __NOTE__: This may cause adverse effects if you set
     * `md-menu {max-height:...}`
     * and have items overflowing items in the "y" direction.
     */
    hasOverflow: boolean;
    /**
     * Opens the menu and makes it visible. Alternative to the `.show()` and
     * `.close()` methods
     */
    open: boolean;
    /**
     * Offsets the menu's inline alignment from the anchor by the given number in
     * pixels. This value is direction aware and will follow the LTR / RTL
     * direction.
     *
     * e.g. LTR: positive -> right, negative -> left
     *      RTL: positive -> left, negative -> right
     */
    xOffset: number;
    /**
     * Offsets the menu's block alignment from the anchor by the given number in
     * pixels.
     *
     * e.g. positive -> down, negative -> up
     */
    yOffset: number;
    /**
     * The max time between the keystrokes of the typeahead menu behavior before
     * it clears the typeahead buffer.
     */
    typeaheadDelay: number;
    /**
     * The corner of the anchor which to align the menu in the standard logical
     * property style of <block>-<inline> e.g. `'end-start'`.
     *
     * NOTE: This value may not be respected by the menu positioning algorithm
     * if the menu would render outisde the viewport.
     */
    anchorCorner: string;
    /**
     * The corner of the menu which to align the anchor in the standard logical
     * property style of <block>-<inline> e.g. `'start-start'`.
     *
     * NOTE: This value may not be respected by the menu positioning algorithm
     * if the menu would render outisde the viewport.
     */
    menuCorner: string;
    /**
     * Keeps the user clicks outside the menu.
     *
     * NOTE: clicking outside may still cause focusout to close the menu so see
     * `stayOpenOnFocusout`.
     */
    stayOpenOnOutsideClick: boolean;
    /**
     * Keeps the menu open when focus leaves the menu's composed subtree.
     *
     * NOTE: Focusout behavior will stop propagation of the focusout event. Set
     * this property to true to opt-out of menu's focusout handling altogether.
     */
    stayOpenOnFocusout: boolean;
    /**
     * After closing, does not restore focus to the last focused element before
     * the menu was opened.
     */
    skipRestoreFocus: boolean;
    /**
     * The element that should be focused by default once opened.
     *
     * NOTE: When setting default focus to 'LIST_ROOT', remember to change
     * `tabindex` to `0` and change md-menu's display to something other than
     * `display: contents` when necessary.
     */
    defaultFocus: string;
    /**
     * Turns off navigation wrapping. By default, navigating past the end of the
     * menu items will wrap focus back to the beginning and vice versa. Use this
     * for ARIA patterns that do not wrap focus, like combobox.
     */
    noNavigationWrap: boolean;
    typeaheadActive: boolean;
    /**
     * Whether or not the current menu is a submenu and should not handle specific
     * navigation keys.
     *
     * @export
     */
    isSubmenu: boolean;
    /**
     * The event path of the last window pointerdown event.
     */
    pointerPath: any[];
    /**
     * The menu design variant: 'vertical' (default, Material 3 Expressive) or 'baseline'.
     */
    variant: string;
    /**
     * Shorthand boolean to enable the Material 3 Expressive vertical menu variant.
     */
    vertical: boolean;
    /**
     * Shorthand boolean to opt into the classic Material 3 baseline menu variant.
     */
    baseline: boolean;
    /**
     * The color style for vertical menus: 'standard' (default) or 'vibrant'.
     */
    colorStyle: string;
    /**
     * Shorthand boolean to enable vibrant tertiary color style.
     */
    vibrant: boolean;
    /**
     * Selection mode: '' (default action menu), 'single', or 'multi' (alias 'multiple').
     */
    selection: string;
    /**
     * Shorthand boolean for selection="multi".
     */
    multiselect: boolean;
    /**
     * When true in multi-select mode, prevents deselecting the last remaining selected item.
     */
    selectionRequired: boolean;
    /**
     * Suppresses automatic checkmark indicators on selectable items.
     */
    noCheckmark: boolean;
    /**
     * Whether or not the menu is repositoining due to window / document resize
     */
    isRepositioning: boolean;
    openCloseAnimationSignal: {
        start(): any;
        finish(): void;
    };
    listController: ListController;
    /**
     * The element that was focused before the menu opened.
     */
    lastFocusedElement: Element;
    /**
     * Handles typeahead navigation through the menu.
     */
    typeaheadController: TypeaheadController;
    internals: ElementInternals;
    /**
     * Handles positioning the surface and aligning it to the anchor as well as
     * keeping it in the viewport.
     */
    menuPositionController: SurfacePositionController;
    onWindowResize: () => void;
    handleFocusout: (event: any) => Promise<void>;
    /**
     * Saves the last focused element focuses the new element based on
     * `defaultFocus`, and animates open.
     */
    onOpened: () => Promise<void>;
    /**
     * Animates closed.
     */
    beforeClose: () => Promise<void>;
    /**
     * Focuses the last focused element.
     */
    onClosed: () => void;
    onWindowPointerdown: (event: any) => void;
    /**
     * We cannot listen to window click because Safari on iOS will not bubble a
     * click event on window if the item clicked is not a "clickable" item such as
     * <body>
     */
    onDocumentClick: (event: any) => void;
    static properties: {
        anchor: {
            type: StringConstructor;
        };
        positioning: {
            type: StringConstructor;
        };
        quick: {
            type: BooleanConstructor;
        };
        hasOverflow: {
            type: BooleanConstructor;
            attribute: string;
        };
        open: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        xOffset: {
            type: NumberConstructor;
        };
        yOffset: {
            type: NumberConstructor;
        };
        typeaheadDelay: {
            type: NumberConstructor;
            attribute: string;
        };
        anchorCorner: {
            type: StringConstructor;
            attribute: string;
        };
        menuCorner: {
            type: StringConstructor;
            attribute: string;
        };
        stayOpenOnOutsideClick: {
            type: BooleanConstructor;
            attribute: string;
        };
        stayOpenOnFocusout: {
            type: BooleanConstructor;
            attribute: string;
        };
        skipRestoreFocus: {
            type: BooleanConstructor;
            attribute: string;
        };
        defaultFocus: {
            type: StringConstructor;
            attribute: string;
        };
        noNavigationWrap: {
            type: BooleanConstructor;
            attribute: string;
        };
        variant: {
            type: StringConstructor;
            reflect: boolean;
        };
        vertical: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        baseline: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        colorStyle: {
            type: StringConstructor;
            attribute: string;
            reflect: boolean;
        };
        vibrant: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        selection: {
            type: StringConstructor;
            reflect: boolean;
        };
        multiselect: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        selectionRequired: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        noCheckmark: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
    };
    /**
     * Normalized selection mode: '', 'single', or 'multi'.
     */
    get selectionMode(): "" | "multi" | "single";
    /**
     * Direct selectable menu items (excludes submenu triggers and link items).
     */
    get selectableItems(): Element[];
    /**
     * Currently selected menu items.
     */
    get selectedItems(): Element[];
    /**
     * Value of the selected item (string in single-select) or values (string[] in multi-select).
     */
    get value(): any;
    set value(val: any);
    /**
     * Selects all non-disabled selectable items when in multi-select mode.
     */
    selectAll(): void;
    /**
     * Clears selection on all selectable items.
     */
    clearSelection(): void;
    /**
     * Whether the menu is animating upwards or downwards when opening. This is
     * helpful for calculating some animation calculations.
     */
    get openDirection(): "DOWN" | "UP";
    /**
     * The element which the menu should align to. If `anchor` is set to a
     * non-empty idref string, then `anchorEl` will resolve to the element with
     * the given id in the same root node. Otherwise, `null`.
     */
    get anchorElement(): any;
    set anchorElement(element: any);
    /**
     * Whether the menu is rendered in the Material 3 Expressive vertical menu variant (default).
     */
    get isVertical(): boolean;
    /**
     * Whether the menu is rendered in the classic Material 3 baseline menu variant.
     */
    get isBaseline(): boolean;
    /**
     * Whether the menu uses the vibrant color style.
     */
    get isVibrant(): boolean;
    constructor();
    /**
     * The menu items associated with this menu. The items must be `MenuItem`s and
     * have both the `md-menu-item` and `md-list-item` attributes.
     */
    get items(): any[];
    willUpdate(changed: any): void;
    update(changed: any): void;
    connectedCallback(): void;
    disconnectedCallback(): void;
    render(): import("lit-html").TemplateResult<1>;
    /**
     * Renders the positionable surface element and its contents.
     */
    renderSurface(): import("lit-html").TemplateResult<1>;
    firstUpdated(changedProperties: any): void;
    updated(changedProperties: any): void;
    handleSlotChange(event: any): void;
    /**
     * Propagates single/multi selection role, keep-open behavior, and checkmark settings to child menu items.
     */
    syncSelectionItems(): void;
    /**
     * Handles selection toggling for single-select and multi-select menus.
     */
    onMenuItemSelect(event: any): void;
    /**
     * Updates positional attributes on menu items when in vertical layout.
     */
    updateItemPositions(): void;
    /**
     * Renders the menu items' slot
     */
    renderMenuItems(): import("lit-html").TemplateResult<1>;
    /**
     * Renders the elevation component.
     */
    renderElevation(): import("lit-html").TemplateResult<1>;
    getSurfaceClasses(): {
        open: boolean;
        fixed: boolean;
        'has-overflow': boolean;
        vertical: boolean;
        baseline: boolean;
        vibrant: boolean;
    };
    captureKeydown(event: any): void;
    /**
     * Performs the opening animation:
     *
     * https://direct.googleplex.com/#/spec/295000003+271060003
     *
     * @return A promise that resolve to `true` if the animation was aborted,
     *     `false` if it was not aborted.
     */
    animateOpen(): Promise<any>;
    /**
     * Performs the closing animation:
     *
     * https://direct.googleplex.com/#/spec/295000003+271060003
     */
    animateClose(): Promise<any>;
    handleKeydown(event: any): void;
    setUpGlobalEventListeners(): void;
    cleanUpGlobalEventListeners(): void;
    onCloseMenu(): void;
    onDeactivateItems(event: any): void;
    onRequestActivation(event: any): void;
    handleDeactivateTypeahead(event: any): void;
    handleActivateTypeahead(event: any): void;
    handleStayOpenOnFocusout(event: any): void;
    handleCloseOnFocusout(event: any): void;
    close(): void;
    show(): void;
    /**
     * Activates the next item in the menu. If at the end of the menu, the first
     * item will be activated.
     *
     * @return The activated menu item or `null` if there are no items.
     */
    activateNextItem(): any;
    /**
     * Activates the previous item in the menu. If at the start of the menu, the
     * last item will be activated.
     *
     * @return The activated menu item or `null` if there are no items.
     */
    activatePreviousItem(): any;
    /**
     * Repositions the menu if it is open.
     *
     * Useful for the case where document or window-positioned menus have their
     * anchors moved while open.
     */
    reposition(): void;
    get slotItems(): Element[];
    get surfaceEl(): Element;
    get slotEl(): HTMLSlotElement;
    static styles: import("lit").CSSResult[];
}

import type { MdMenuProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-menu': Menu;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-menu': MdMenuProps;
    }
  }
}
