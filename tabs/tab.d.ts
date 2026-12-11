/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../badge/badge.js';
import '../internal/elevation/elevation.js';
import '../internal/focus/focus-ring.js';
import '../internal/ripple/ripple.js';
import { LitElement } from 'lit';
/**
 * Symbol for tabs to use to animate their indicators based off another tab's
 * indicator.
 */
declare const INDICATOR: unique symbol;
/**
 * Symbol used by the tab bar to request a tab to animate its indicator from a
 * previously selected tab.
 */
export declare const ANIMATE_INDICATOR: unique symbol;
export type TabType = 'primary' | 'secondary';
/**
 * @typedef {'primary' | 'secondary'} TabType
 */
/**
 * Material Design 3 Tab component (`<md-tab>`).
 *
 * @slot - Default slot for the tab label text.
 * @slot icon - Optional icon displayed above or inline with the label.
 * @slot badge - Optional `<md-badge>` displayed on the tab.
 * @cssprop --md-primary-tab-active-indicator-color - Active indicator color for primary tabs.
 * @cssprop --md-primary-tab-container-color - Container background color for primary tabs.
 * @cssprop --md-secondary-tab-active-indicator-color - Active indicator color for secondary tabs.
 * @cssprop --md-secondary-tab-container-color - Container background color for secondary tabs.
 */
export declare class Tab extends LitElement {
    active: boolean;
    /** @type {TabType} */
    type: TabType;
    /**
     * The attribute `md-tab` indicates that the element is a tab for the parent
     * element, `<md-tabs>`. Make sure if you're implementing your own `md-tab`
     * component that you have an `md-tab` attribute set.
     */
    isTab: boolean;
    /**
     * In SSR, set this to true when an icon is present.
     */
    hasIcon: boolean;
    /**
     * In SSR, set this to true when there is no label and only an icon.
     */
    iconOnly: boolean;
    /**
     * Whether or not the icon renders inline with label or stacked vertically.
     */
    inlineIcon: boolean;
    /**
     * Whether to render a notification badge on the tab.
     */
    showBadge: boolean;
    /**
     * Optional badge count/text value (up to 4 characters, e.g. "3" or "99+").
     */
    badgeValue: string;
    hasBadge: boolean;
    href: string;
    target: string;
    internals: ElementInternals;
    static properties: {
        type: {
            type: StringConstructor;
            reflect: boolean;
        };
        isTab: {
            type: BooleanConstructor;
            reflect: boolean;
            attribute: string;
        };
        active: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        selected: {
            type: BooleanConstructor;
            noAccessor: boolean;
        };
        hasIcon: {
            type: BooleanConstructor;
            attribute: string;
        };
        iconOnly: {
            type: BooleanConstructor;
            attribute: string;
        };
        inlineIcon: {
            type: BooleanConstructor;
            attribute: string;
        };
        showBadge: {
            type: BooleanConstructor;
            attribute: string;
        };
        badgeValue: {
            type: StringConstructor;
            attribute: string;
        };
        hasBadge: {
            type: BooleanConstructor;
            state: boolean;
        };
        href: {
            type: StringConstructor;
        };
        target: {
            type: StringConstructor;
        };
    };
    /**
     * @deprecated use `active`
     */
    get selected(): boolean;
    set selected(active: boolean);
    constructor();
    connectedCallback(): void;
    get fullWidthIndicator(): boolean;
    get isAnchoredBadge(): boolean;
    get [INDICATOR](): Element;
    render(): import("lit-html").TemplateResult<1>;
    renderBadge(inline: any): import("lit-html").TemplateResult<1>;
    renderLink(): import("lit-html").TemplateResult<1>;
    getContentClasses(): {
        'has-icon': boolean;
        'has-label': boolean;
    };
    getContentClassesPrimary(): {
        stacked: boolean;
    };
    updated(): void;
    syncSlottedBadges(): void;
    handleKeydown(event: any): Promise<void>;
    handleContentClick(event: any): void;
    [ANIMATE_INDICATOR](previousTab: any): void;
    getKeyframes(previousTab: any): ({
        opacity: number;
        transform?: undefined;
    } | {
        opacity?: undefined;
        transform: string;
    })[] | ({
        transform: string;
        opacity: number;
    } | {
        transform: string;
    })[];
    handleSlotChange(): void;
    handleIconSlotChange(): void;
    handleBadgeSlotChange(): void;
    get assignedIcons(): any;
    get assignedBadges(): any;
    get assignedDefaultNodes(): any;
    static styles: import("lit").CSSResult[];
}
export {};

import type { MdTabProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-tab': Tab;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-tab': MdTabProps;
    }
  }
}
