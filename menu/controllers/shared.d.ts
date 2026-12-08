/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
/**
 * Creates an event that closes any parent menus.
 */
export declare function createCloseMenuEvent(initiator: any, reason: any): CustomEvent<{
    initiator: any;
    reason: any;
    itemPath: any[];
}>;
/**
 * Creates an event that signals to the menu that it should stay open on the
 * focusout event.
 */
export declare function createStayOpenOnFocusoutEvent(): Event;
/**
 * Creates an event that signals to the menu that it should close open on the
 * focusout event.
 */
export declare function createCloseOnFocusoutEvent(): Event;
/**
 * Creates a default close menu event used by md-menu.
 */
export declare const createDefaultCloseMenuEvent: typeof createCloseMenuEvent;
/**
 * Creates an event that requests the given item be selected.
 */
export declare function createDeactivateTypeaheadEvent(): Event;
/**
 * Creates an event that requests the typeahead functionality of containing menu
 * be activated.
 */
export declare function createActivateTypeaheadEvent(): Event;
/**
 * Keys that are used to navigate menus.
 */
export declare const NavigableKey: {
    UP: string;
    DOWN: string;
    RIGHT: string;
    LEFT: string;
};
/**
 * Keys that are used for selection in menus.
 */
export declare const SelectionKey: {
    SPACE: string;
    ENTER: string;
};
/**
 * Default close `Reason` kind values.
 */
export declare const CloseReason: {
    CLICK_SELECTION: string;
    KEYDOWN: string;
};
/**
 * Keys that can close menus.
 */
export declare const KeydownCloseKey: {
    ESCAPE: string;
    SPACE: string;
    ENTER: string;
};
/**
 * Determines whether the given key code is a key code that should close the
 * menu.
 *
 * @param code The KeyboardEvent code to check.
 * @return Whether or not the key code is in the predetermined list to close the
 * menu.
 */
export declare function isClosableKey(code: any): boolean;
/**
 * Determines whether the given key code is a key code that should select a menu
 * item.
 *
 * @param code They KeyboardEvent code to check.
 * @return Whether or not the key code is in the predetermined list to select a
 * menu item.
 */
export declare function isSelectableKey(code: any): boolean;
/**
 * Determines whether a target element is contained inside another element's
 * composed tree.
 *
 * @param target The potential contained element.
 * @param container The potential containing element of the target.
 * @returns Whether the target element is contained inside the container's
 * composed subtree
 */
export declare function isElementInSubtree(target: any, container: any): boolean;
/**
 * Element to focus on when menu is first opened.
 */
export declare const FocusState: {
    NONE: string;
    LIST_ROOT: string;
    FIRST_ITEM: string;
    LAST_ITEM: string;
};
