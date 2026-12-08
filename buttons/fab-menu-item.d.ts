/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */
import '../internal/elevation/elevation.js';
import '../internal/focus/focus-ring.js';
import '../internal/ripple/ripple.js';
import '../icon/icon.js';
import { LitElement } from 'lit';
/**
 * Material 3 Expressive FAB Menu Item (`<md-fab-menu-item>`).
 *
 * Represents a 56dp pill-shaped speed-dial action inside `<md-fab-menu>`.
 * Renders a native `<button role="menuitem">` for actions or `<a role="menuitem">`
 * when `href` is set.
 *
 * @fires item-activate {CustomEvent<{item: FabMenuItem, index: number, value: string, label: string, keepOpen: boolean, originalEvent: Event}>}
 *   Cancelable event dispatched when the menu item is activated.
 * @slot - Label text for the FAB menu item.
 * @slot icon - Optional icon displayed before the label.
 * @cssprop --md-fab-menu-item-container-color - Item pill container color.
 * @cssprop --md-fab-menu-item-label-text-color - Item label text color.
 */
export declare class FabMenuItem extends LitElement {
    label: string;
    icon: string;
    value: string;
    href: string;
    target: string;
    disabled: boolean;
    keepOpen: boolean;
    hasIconSlot: boolean;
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
        label: {
            type: StringConstructor;
        };
        icon: {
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
        disabled: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        keepOpen: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
    };
    constructor();
    connectedCallback(): void;
    disconnectedCallback(): void;
    get itemElement(): Element;
    get resolvedLabel(): string;
    focus(options: any): void;
    click(): void;
    handleHostClickCapture(event: any): void;
    handleIconSlotChange(event: any): void;
    handleLinkKeydown(event: any): void;
    handleLinkKeyup(event: any): void;
    handleItemClick(event: any): void;
    renderContent(hasIcon: any): import("lit-html").TemplateResult<1>;
    render(): import("lit-html").TemplateResult<1>;
}

import type { MdFabMenuItemProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-fab-menu-item': FabMenuItem;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-fab-menu-item': MdFabMenuItemProps;
    }
  }
}
