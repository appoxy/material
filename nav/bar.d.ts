import { LitElement } from 'lit';
import '../internal/elevation/elevation.js';
/**
 * Material Design 3 Navigation Bar component (`<md-nav-bar>`).
 *
 * @slot - Default slot for `<md-nav-item>` destinations.
 * @fires navigation-bar-activated {CustomEvent<{tab: import('./item.js').NavigationItem, activeIndex: number}>} Dispatched when the active navigation item changes.
 * @cssprop --md-navigation-bar-container-color - Container background color.
 * @cssprop --md-navigation-bar-container-height - Container height.
 * @cssprop --md-navigation-bar-active-indicator-color - Active indicator pill background color.
 * @cssprop --md-navigation-bar-active-icon-color - Icon color for the active item.
 * @cssprop --md-navigation-bar-inactive-icon-color - Icon color for inactive items.
 */
export declare class NavigationBar extends LitElement {
    activeIndex: number;
    hideInactiveLabels: boolean;
    tabs: any[];
    static properties: {
        activeIndex: {
            type: NumberConstructor;
            attribute: string;
            converter: {
                fromAttribute(value: any): number;
            };
        };
        hideInactiveLabels: {
            type: BooleanConstructor;
            attribute: string;
        };
        tabs: {
            state: boolean;
        };
    };
    constructor();
    render(): import("lit-html").TemplateResult<1>;
    updated(changedProperties: any): void;
    firstUpdated(changedProperties: any): void;
    layout(): void;
    handleNavigationTabConnected(event: any): void;
    handleNavigationTabInteraction(event: any): void;
    handleKeydown(event: any): void;
    onActiveIndexChange(value: any): void;
    onHideInactiveLabelsChange(value: any): void;
    get tabsElement(): any;
    static styles: import("lit").CSSResult[];
}

import type { MdNavBarProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-nav-bar': NavigationBar;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-nav-bar': MdNavBarProps;
    }
  }
}
