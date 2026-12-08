/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */
import '../internal/elevation/elevation.js';
import '../internal/focus/focus-ring.js';
import '../internal/ripple/ripple.js';
import '../icon/icon.js';
import './fab-menu-item.js';
import { LitElement } from 'lit';
export { FabMenuItem } from './fab-menu-item.js';
export { fabMenuStyles, fabMenuItemStyles } from './fab-menu-styles.js';
/**
 * Material 3 Expressive FAB Menu (`<md-fab-menu>`).
 *
 * Expands from a Floating Action Button into 2–6 related pill-shaped action
 * items (`<md-fab-menu-item>`), morphing the trigger into a circular 56dp
 * close (`×`) toggle button.
 *
 * @fires open {Event} Cancelable event dispatched before the menu opens.
 * @fires opened {Event} Dispatched after the opening transition completes.
 * @fires close {CustomEvent<{reason: string}>} Cancelable event dispatched before the menu closes.
 * @fires closed {CustomEvent<{reason: string}>} Dispatched after the closing transition completes.
 * @fires item-activate {CustomEvent<{item: import('./fab-menu-item.js').FabMenuItem, index: number, value: string, label: string, keepOpen: boolean, originalEvent: Event}>}
 *   Cancelable event bubbling from an activated `<md-fab-menu-item>`.
 * @slot - `<md-fab-menu-item>` menu items.
 * @slot icon - Trigger FAB icon when closed.
 * @slot close-icon - Trigger FAB icon when open.
 * @cssprop --md-fab-menu-gap - Vertical gap between menu items.
 * @cssprop --md-fab-menu-offset - Distance between the trigger FAB and menu items.
 * @cssprop --md-fab-menu-z-index - Z-index of the open FAB menu.
 */
export declare class FabMenu extends LitElement {
    _isOpen: boolean;
    _isClosing: boolean;
    _menuHidden: boolean;
    _syncingAttr: boolean;
    _animId: number;
    _listenerToken: number;
    _clickListenerTimer: number;
    /** @type {'primary' | 'secondary' | 'tertiary' | 'surface'} */
    variant: 'primary' | 'secondary' | 'tertiary' | 'surface';
    /** @type {'primary' | 'secondary' | 'tertiary' | 'surface' | undefined} */
    color: 'primary' | 'secondary' | 'tertiary' | 'surface' | undefined;
    /** @type {'small' | 'medium' | 'large'} */
    size: 'small' | 'medium' | 'large';
    /** @type {'start' | 'end'} */
    align: 'start' | 'end';
    /** @type {'up' | 'down'} */
    direction: 'up' | 'down';
    label: string;
    extended: boolean;
    icon: string;
    closeIcon: string;
    closeLabel: string;
    scrim: boolean;
    lowered: boolean;
    disabled: boolean;
    quick: boolean;
    static shadowRootOptions: {
        clonable?: boolean;
        customElementRegistry?: CustomElementRegistry | null;
        mode: ShadowRootMode;
        serializable?: boolean;
        slotAssignment?: SlotAssignmentMode;
        delegatesFocus: boolean;
    };
    static styles: import("lit").CSSResult[];
    static properties: {
        open: {
            type: BooleanConstructor;
            reflect: boolean;
            noAccessor: boolean;
        };
        variant: {
            type: StringConstructor;
            reflect: boolean;
        };
        color: {
            type: StringConstructor;
            reflect: boolean;
        };
        size: {
            type: StringConstructor;
            reflect: boolean;
        };
        align: {
            type: StringConstructor;
            reflect: boolean;
        };
        direction: {
            type: StringConstructor;
            reflect: boolean;
        };
        label: {
            type: StringConstructor;
        };
        extended: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        icon: {
            type: StringConstructor;
        };
        closeIcon: {
            type: StringConstructor;
            attribute: string;
        };
        closeLabel: {
            type: StringConstructor;
            attribute: string;
        };
        scrim: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        lowered: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        disabled: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        quick: {
            type: BooleanConstructor;
            reflect: boolean;
        };
    };
    constructor();
    get open(): boolean;
    set open(value: boolean);
    /**
     * Returns the resolved tonal color scheme ('primary' | 'secondary' | 'tertiary' | 'surface').
     */
    get resolvedVariant(): "primary" | "secondary" | "surface" | "tertiary";
    /**
     * Returns all non-hidden `<md-fab-menu-item>` children.
     *
     * @return {Array<import('./fab-menu-item.js').FabMenuItem>}
     */
    get items(): Array<import('./fab-menu-item.js').FabMenuItem>;
    /**
     * Returns all enabled `<md-fab-menu-item>` children.
     *
     * @return {Array<import('./fab-menu-item.js').FabMenuItem>}
     */
    get enabledItems(): Array<import('./fab-menu-item.js').FabMenuItem>;
    get triggerElement(): Element;
    get menuElement(): Element;
    get scrimElement(): Element;
    attributeChangedCallback(name: any, old: any, value: any): void;
    connectedCallback(): void;
    disconnectedCallback(): void;
    updated(changed: any): void;
    focus(options: any): void;
    shouldSkipAnimation(): boolean;
    attachGlobalListeners(): void;
    detachGlobalListeners(): void;
    syncStaggerIndices(): void;
    restoreTriggerFocus({ restoreFocus, fromPointer }?: {
        fromPointer?: boolean;
    }): void;
    waitForAnimations(elements: any, timeoutMs?: number): Promise<void>;
    /**
     * Opens the FAB menu, dispatching a cancelable `open` event before opening
     * and an `opened` event once transitions finish.
     *
     * @return {Promise<boolean>} Whether the menu opened.
     */
    show(): Promise<boolean>;
    /**
     * Closes the FAB menu, dispatching a cancelable `close` event before closing
     * and a `closed` event once exit transitions complete.
     *
     * @param {string} [reason=''] Optional reason for closing.
     * @param {{restoreFocus?: boolean, fromPointer?: boolean}} [options]
     * @return {Promise<boolean>} Whether the menu closed.
     */
    close(reason?: string, options?: {
        restoreFocus?: boolean;
        fromPointer?: boolean;
    }): Promise<boolean>;
    /**
     * Toggles the open state of the FAB menu.
     *
     * @return {Promise<boolean>}
     */
    toggle(): Promise<boolean>;
    handleTriggerClick(event: any): void;
    handleScrimClick(event: any): void;
    handleDocumentClick(event: any): void;
    handleDocumentFocusIn(event: any): void;
    handleDocumentKeydown(event: any): void;
    handleKeydown(event: any): Promise<void>;
    handleMenuSlotChange(): void;
    renderDefaultAddSvg(): import("lit-html").TemplateResult<1>;
    renderDefaultCloseSvg(): import("lit-html").TemplateResult<1>;
    render(): import("lit-html").TemplateResult<1>;
}

import type { MdFabMenuProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-fab-menu': FabMenu;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-fab-menu': MdFabMenuProps;
    }
  }
}
