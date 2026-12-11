import { LitElement } from 'lit';
import '../buttons/button.js';
import '../buttons/icon-button.js';
import '../menu/menu.js';
import '../menu/menu-item.js';
/**
 * Material 3 Split Button component combining a primary action button and a menu trigger button.
 *
 * @slot - Label and optional icon for the leading primary action button.
 * @slot menu - `<md-menu-item>` items rendered in the dropdown menu.
 */
export declare class SplitButton extends LitElement {
    /** @type {'filled' | 'outlined' | 'elevated' | 'tonal'} */
    separatorType: 'filled' | 'outlined' | 'elevated' | 'tonal';
    /** @type {'outlined' | 'filled' | 'elevated' | 'tonal' | 'text'} */
    color: 'outlined' | 'filled' | 'elevated' | 'tonal' | 'text';
    /** @type {'extra-small' | 'small' | 'medium' | 'large' | 'extra-large'} */
    size: 'extra-small' | 'small' | 'medium' | 'large' | 'extra-large';
    disabled: boolean;
    static styles: import("lit").CSSResult;
    static properties: {
        separatorType: {
            type: StringConstructor;
            reflect: boolean;
            attribute: string;
        };
        color: {
            type: StringConstructor;
        };
        size: {
            type: StringConstructor;
        };
        disabled: {
            type: BooleanConstructor;
            reflect: boolean;
        };
    };
    constructor();
    connectedCallback(): void;
    disconnectedCallback(): void;
    handleEvent(event: any): void;
    render(): import("lit-html").TemplateResult<1>;
    toggleMenu(e: any): void;
}

import type { MdSplitButtonProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-split-button': SplitButton;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-split-button': MdSplitButtonProps;
    }
  }
}
