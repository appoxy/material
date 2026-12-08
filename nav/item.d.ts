import '../internal/focus/focus-ring.js';
import '../internal/ripple/ripple.js';
import '../badge/badge.js';
import { LitElement, nothing } from 'lit';
import '../buttons/button.js';
/**
 * Navigation destination item used inside `<md-nav-bar>` and `<md-nav-rail>`.
 *
 * @slot active-icon - Icon displayed when the item is active.
 * @slot inactive-icon - Icon displayed when the item is inactive.
 * @slot badge - Optional `<md-badge>` displayed on the icon.
 * @fires navigation-tab-interaction {CustomEvent<{state: NavigationItem}>} Dispatched when the user activates the navigation item.
 * @fires navigation-tab-rendered {CustomEvent} Dispatched when the navigation item finishes initial render.
 * @cssprop --md-navigation-bar-active-icon-color - Icon color when active.
 * @cssprop --md-navigation-bar-active-indicator-color - Active indicator background color.
 * @cssprop --md-navigation-bar-active-label-text-color - Label text color when active.
 */
export declare class NavigationItem extends LitElement {
    disabled: boolean;
    active: boolean;
    hideInactiveLabel: boolean;
    label: string;
    badgeValue: string;
    showBadge: boolean;
    href: string;
    expanded: boolean;
    static properties: {
        disabled: {
            type: BooleanConstructor;
        };
        active: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        hideInactiveLabel: {
            type: BooleanConstructor;
            attribute: string;
        };
        label: {
            type: StringConstructor;
        };
        badgeValue: {
            type: StringConstructor;
            attribute: string;
        };
        showBadge: {
            type: BooleanConstructor;
            attribute: string;
        };
        href: {
            type: StringConstructor;
        };
        /**
         * This will the label horizontally instead of vertically.
         */
        expanded: {
            type: BooleanConstructor;
        };
    };
    constructor();
    render(): import("lit-html").TemplateResult;
    getRenderClasses(): {
        wrapper: boolean;
        expanded: boolean;
        'md3-navigation-tab--hide-inactive-label': boolean;
        'md3-navigation-tab--active': boolean;
    };
    renderTab(): import("lit-html").TemplateResult<1>;
    renderButton(): import("lit-html").TemplateResult<1>;
    renderBadge(inline?: boolean): import("lit-html").TemplateResult<1>;
    updated(changedProperties: any): void;
    syncSlottedBadges(): void;
    renderLabel(): typeof nothing | import("lit-html").TemplateResult<1>;
    renderLink(): import("lit-html").TemplateResult<1>;
    firstUpdated(changedProperties: any): void;
    focus(): void;
    blur(): void;
    handleClick(): void;
    static styles: import("lit").CSSResult;
}

import type { MdNavItemProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-nav-item': NavigationItem;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-nav-item': MdNavItemProps;
    }
  }
}
