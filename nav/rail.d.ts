import '../icon/icon.js';
import '../buttons/icon-button.js';
import { NavigationBar } from './bar.js';
/**
 * Material Design 3 expandable Navigation Rail component (`<md-nav-rail>`).
 *
 * https://m3.material.io/components/navigation-rail/specs
 *
 * @slot - Default slot for `<md-nav-item>` destinations.
 * @slot menu - Optional custom menu toggle button at the top of the rail.
 * @slot fab - Optional `<md-fab>` displayed below the menu button.
 * @fires expanded-change {CustomEvent<{expanded: boolean}>} Dispatched when the rail expands or collapses.
 */
export declare class Rail extends NavigationBar {
    expanded: boolean;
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
        expanded: {
            type: BooleanConstructor;
            reflect: boolean;
        };
    };
    constructor();
    connectedCallback(): void;
    render(): import("lit-html").TemplateResult<1>;
    toggleExpanded(): void;
    updated(changedProperties: any): void;
    _updateChildren(): void;
    static styles: import("lit").CSSResult[];
}

import type { MdNavRailProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-nav-rail': Rail;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-nav-rail': MdNavRailProps;
    }
  }
}
