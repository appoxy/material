/**
 * @summary
 * Select menus display a list of choices on temporary surfaces and display the
 * currently selected menu item above the menu.
 *
 * @description
 * The select component allows users to choose a value from a fixed list of
 * available options. Composed of an interactive anchor button and a menu, it is
 * analogous to the native HTML `<select>` element. This is the option that
 * can be placed inside of an md-select.
 *
 * This component is a subclass of `md-menu-item` and can accept the same slots,
 * properties, and events as `md-menu-item`.
 *
 * @example
 * ```html
 * <md-outlined-select label="fruits">
 *   <!-- An empty selected option will give select an "un-filled" state -->
 *   <md-select-option selected></md-select-option>
 *   <md-select-option value="apple" headline="Apple"></md-select-option>
 *   <md-select-option value="banana" headline="Banana"></md-select-option>
 *   <md-select-option value="kiwi" headline="Kiwi"></md-select-option>
 *   <md-select-option value="orange" headline="Orange"></md-select-option>
 *   <md-select-option value="tomato" headline="Tomato"></md-select-option>
 * </md-outlined-select>
 * ```
 *
 * @final
 * @suppress {visibility}
 */
import { MenuItemController } from '../menu/controllers/menuItemController.js';
import { MenuItem } from '../menu/menu-item.js';
/**
 * An option item inside `<md-select>`.
 *
 * @slot - Default slot for the option text.
 * @slot headline - Primary option text.
 * @slot supporting-text - Secondary supporting text.
 * @slot start - Leading icon or content.
 * @slot end - Trailing icon or content.
 * @fires close-menu {CustomEvent<{initiator: SelectOption, reason: object, itemPath: SelectOption[]}>}
 * Closes the encapsulating menu on closable interaction. --bubbles --composed
 * @fires request-selection {Event} Requests the parent md-select to select this
 * element (and deselect others if single-selection) when `selected` changed to
 * `true`. --bubbles --composed
 * @fires request-deselection {Event} Requests the parent md-select to deselect
 * this element when `selected` changed to `false`. --bubbles --composed
 */
export declare class SelectOption extends MenuItem {
    /**
     * READONLY: self-identifies as a menu item and sets its identifying attribute
     */
    isMenuItem: boolean;
    type: string;
    selectOptionController: MenuItemController;
    static properties: {
        isMenuItem: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        selected: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        displayText: {
            attribute: string;
        };
    };
    constructor();
    createMenuItemController(config: any): SelectOptionController;
    /**
     * The text that is displayed in the select field when selected. If not set,
     * defaults to the textContent of the item slotted into the `"headline"` slot.
     */
    get displayText(): any;
    set displayText(text: any);
}
/**
 * Creates an event fired by a SelectOption to request selection from md-select.
 * Typically fired after `selected` changes from `false` to `true`.
 */
export declare function createRequestSelectionEvent(): Event;
/**
 * Creates an event fired by a SelectOption to request deselection from
 * md-select. Typically fired after `selected` changes from `true` to `false`.
 */
export declare function createRequestDeselectionEvent(): Event;
/**
 * A controller that provides most functionality and md-select compatibility for
 * an element that implements the SelectOption interface.
 */
export declare class SelectOptionController extends MenuItemController {
    internalDisplayText: any;
    lastSelected: any;
    firstUpdate: boolean;
    /**
     * The text that is displayed in the select field when selected. If not set,
     * defaults to the textContent of the item slotted into the `"headline"` slot,
     * and if there are no slotted elements into headline, then it checks the
     * _default_ slot, and then the `"supporting-text"` slot if nothing is in
     * _default_.
     */
    get displayText(): any;
    setDisplayText(text: any): void;
    /**
     * @param host The SelectOption in which to attach this controller to.
     * @param config The object that configures this controller's behavior.
     */
    constructor(host: any, config: any);
    hostUpdated(): void;
}

import type { MdSelectOptionProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-select-option': SelectOption;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-select-option': MdSelectOptionProps;
    }
  }
}
