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
import '../internal/focus/focus-ring.js';
import '../labs/item/item.js';
import '../internal/ripple/ripple.js';
import { LitElement } from 'lit';
import { MenuItemController } from './controllers/menuItemController.js';
export declare const menuItemStyles: import("lit").CSSResult;
export type MenuItemType = 'menuitem' | 'menuitemcheckbox' | 'menuitemradio' | 'option' | 'button' | 'link';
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
export declare class MenuItem extends LitElement {
    /**
     * Disables the item and makes it non-selectable and non-interactive.
     */
    disabled: boolean;
    /**
     * Sets the behavior and role of the menu item, defaults to "menuitem".
     * Supported values: "menuitem", "menuitemcheckbox", "menuitemradio", "option", "button", "link".
     * @type {MenuItemType}
     */
    type: MenuItemType;
    /**
     * Optional value associated with this item when used in selectable menus.
     */
    value: string;
    /**
     * Sets the underlying `HTMLAnchorElement`'s `href` resource attribute.
     */
    href: string;
    /**
     * Sets the underlying `HTMLAnchorElement`'s `target` attribute when `href` is
     * set.
     */
    target: string;
    /**
     * Keeps the menu open if clicked or keyboard selected.
     */
    keepOpen: boolean;
    /**
     * Sets the item in the selected state.
     */
    selected: boolean;
    /**
     * Suppresses the automatic checkmark indicator in checkable (`menuitemcheckbox`/`menuitemradio`) mode.
     */
    noCheckmark: boolean;
    _hasStartContent: boolean;
    _hasEndContent: boolean;
    _hasSelectionControl: boolean;
    menuItemController: MenuItemController;
    static properties: {
        disabled: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        type: {
            type: StringConstructor;
        };
        value: {
            type: StringConstructor;
        };
        href: {
            type: StringConstructor;
        };
        target: {
            type: StringConstructor;
        };
        keepOpen: {
            type: BooleanConstructor;
            attribute: string;
        };
        selected: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        noCheckmark: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        menuItemController: {
            type: typeof MenuItemController;
        };
        typeaheadText: {
            type: StringConstructor;
            attribute: string;
        };
        _hasStartContent: {
            state: boolean;
        };
        _hasEndContent: {
            state: boolean;
        };
        _hasSelectionControl: {
            state: boolean;
        };
    };
    constructor();
    /**
     * Creates the MenuItemController instance for this item. Subclasses can
     * override this hook to supply a specialized controller without creating
     * and removing a throwaway base controller.
     */
    createMenuItemController(config: any): MenuItemController;
    /**
     * The text that is selectable via typeahead. If not set, defaults to the
     * innerText of the item slotted into the `"headline"` slot.
     */
    get typeaheadText(): any;
    set typeaheadText(text: any);
    get listItemRoot(): Element;
    get headlineElements(): any;
    get supportingTextElements(): any;
    get defaultElements(): any;
    firstUpdated(changed: any): void;
    updated(changed: any): void;
    handleSlotChange(): void;
    syncSlottedContent(): void;
    syncSlottedControls(controls: any): void;
    render(): import("lit-html").TemplateResult;
    /**
     * Renders the root list item.
     *
     * @param content the child content of the list item.
     */
    renderListItem(content: any): import("lit-html").TemplateResult;
    /**
     * Handles rendering of the ripple element.
     */
    renderRipple(): import("lit-html").TemplateResult<1>;
    /**
     * Handles rendering of the focus ring.
     */
    renderFocusRing(): import("lit-html").TemplateResult<1>;
    /**
     * Classes applied to the list item root.
     */
    getRenderClasses(): {
        disabled: boolean;
        selected: boolean;
        checkable: boolean;
    };
    /**
     * Handles rendering the headline and supporting text.
     */
    renderBody(): import("lit-html").TemplateResult<1>;
    focus(): void;
    static styles: import("lit").CSSResult[];
}
export declare namespace MenuItem {
    var shadowRootOptions: {
        clonable?: boolean;
        customElementRegistry?: CustomElementRegistry | null;
        mode: ShadowRootMode;
        serializable?: boolean;
        slotAssignment?: SlotAssignmentMode;
        delegatesFocus: boolean;
    };
}

import type { MdMenuItemProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-menu-item': MenuItem;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-menu-item': MdMenuItemProps;
    }
  }
}
