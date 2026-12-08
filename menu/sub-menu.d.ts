/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
/**
 * @summary Menus display a list of choices on a temporary surface.
 *
 * @description
 * Menu items are the selectable choices within the menu. Menu items must
 * implement the `Menu` interface and also have the `md-menu`
 * attribute. Additionally menu items are list items so they must also have the
 * `md-list-item` attribute.
 *
 * Menu items can control a menu by selectively firing the `close-menu` and
 * `deselect-items` events.
 *
 * This menu item will open a sub-menu that is slotted in the `submenu` slot.
 * Additionally, the containing menu must either have `has-overflow` or
 * `positioning=fixed` set to `true` in order to display the containing menu
 * properly.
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
 *     menu's contents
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
import { LitElement } from 'lit';
/**
 * A Material 3 sub-menu container pairing a trigger item with a nested `<md-menu>`.
 *
 * @slot item - The `<md-menu-item>` that triggers the nested submenu.
 * @slot menu - The nested `<md-menu>` to open.
 * @fires deactivate-items {Event} Requests the parent menu to deselect other
 * items when a submenu opens. --bubbles --composed
 * @fires request-activation {Event} Requests the parent to make the slotted item
 * focusable and focus the item. --bubbles --composed
 * @fires deactivate-typeahead {Event} Requests the parent menu to deactivate
 * the typeahead functionality when a submenu opens. --bubbles --composed
 * @fires activate-typeahead {Event} Requests the parent menu to activate the
 * typeahead functionality when a submenu closes. --bubbles --composed
 */
export declare class SubMenu extends LitElement {
    /**
     * The anchorCorner to set on the submenu.
     */
    anchorCorner: string;
    /**
     * The menuCorner to set on the submenu.
     */
    menuCorner: string;
    /**
     * The delay between mouseenter and submenu opening.
     */
    hoverOpenDelay: number;
    /**
     * The delay between ponterleave and the submenu closing.
     */
    hoverCloseDelay: number;
    /**
     * READONLY: self-identifies as a menu item and sets its identifying attribute
     */
    isSubMenu: boolean;
    previousOpenTimeout: number;
    previousCloseTimeout: number;
    /**
     * Starts the default 400ms countdown to open the submenu.
     *
     * NOTE: We explicitly use mouse events and not pointer events because
     * pointer events apply to touch events. And if a user were to tap a
     * sub-menu, it would fire the "pointerenter", "pointerleave", "click" events
     * which would open the menu on click, and then set the timeout to close the
     * menu due to pointerleave.
     */
    onMouseenter: () => void;
    /**
     * Starts the default 400ms countdown to close the submenu.
     *
     * NOTE: We explicitly use mouse events and not pointer events because
     * pointer events apply to touch events. And if a user were to tap a
     * sub-menu, it would fire the "pointerenter", "pointerleave", "click" events
     * which would open the menu on click, and then set the timeout to close the
     * menu due to pointerleave.
     */
    onMouseleave: () => void;
    static properties: {
        anchorCorner: {
            type: StringConstructor;
        };
        menuCorner: {
            type: StringConstructor;
        };
        hoverOpenDelay: {
            type: NumberConstructor;
        };
        hoverCloseDelay: {
            type: NumberConstructor;
        };
        isSubMenu: {
            type: BooleanConstructor;
            reflect: boolean;
        };
    };
    get items(): any;
    get menus(): any;
    get item(): any;
    get menu(): any;
    constructor();
    render(): import("lit-html").TemplateResult<1>;
    firstUpdated(): void;
    /**
     * Shows the submenu.
     */
    show(): Promise<void>;
    /**
     * Closes the submenu.
     */
    close(): Promise<void>;
    onSlotchange(): void;
    /**
     * Propagates variant, vertical, and color styling from the parent menu to the nested submenu.
     */
    syncParentMenuStyles(menu?: any): void;
    onClick(): void;
    /**
     * On item keydown handles opening the submenu.
     */
    onKeydown(event: any): Promise<void>;
    onCloseSubmenu(event: any): void;
    onSubMenuKeydown(event: any): Promise<void>;
    /**
     * Determines whether the given KeyboardEvent code is one that should open
     * the submenu. This is RTL-aware. By default, left, right, space, or enter.
     *
     * @param code The native KeyboardEvent code.
     * @return Whether or not the key code should open the submenu.
     */
    isSubmenuOpenKey(code: any): boolean;
    /**
     * Determines whether the given KeyboardEvent code is one that should close
     * the submenu. This is RTL-aware. By default right, left, or escape.
     *
     * @param code The native KeyboardEvent code.
     * @return Whether or not the key code should close the submenu.
     */
    isSubmenuCloseKey(code: any): {
        close: boolean;
        keyCode: any;
    } | {
        keyCode?: undefined;
        close: boolean;
    };
    static styles: import("lit").CSSResult[];
}

import type { MdSubMenuProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-sub-menu': SubMenu;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-sub-menu': MdSubMenuProps;
    }
  }
}
