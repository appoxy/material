import { LitElement } from 'lit';
export type ButtonGroupSize = 'extra-small' | 'small' | 'medium' | 'large' | 'extra-large' | '';
/**
 * @typedef {'extra-small' | 'small' | 'medium' | 'large' | 'extra-large' | ''} ButtonGroupSize
 */
/**
 * A Material 3 Button Group layout component.
 *
 * Supports standard (8px gap) and connected (2px gap, merged inner radii, single/multi-select) variants.
 *
 * https://m3.material.io/components/button-groups/overview
 *
 * @slot - Default slot for `<md-button>` or `<md-icon-button>` children.
 * @fires change {CustomEvent<{button: import('./button.js').Button, selected: boolean, value: string|string[], selectedIndex: number}>}
 * Dispatched when the selection changes within the button group.
 * @cssprop [--md-button-group-connected-gap=2px] - Gap between buttons in a connected button group.
 */
export declare class ButtonGroup extends LitElement {
    #private;
    connected: boolean;
    multiselect: boolean;
    selectionRequired: boolean;
    checkmark: boolean;
    /** @type {ButtonGroupSize} */
    size: ButtonGroupSize;
    static styles: import("lit").CSSResult;
    static properties: {
        connected: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        multiselect: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        selectionRequired: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        checkmark: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        size: {
            type: StringConstructor;
            reflect: boolean;
        };
    };
    constructor();
    connectedCallback(): void;
    disconnectedCallback(): void;
    firstUpdated(changedProperties: any): void;
    updated(changedProperties: any): void;
    handleSlotChange(): void;
    get buttons(): Element[];
    get selectedButtons(): Element[];
    get selectedIndex(): number;
    set selectedIndex(index: number);
    get value(): any;
    set value(val: any);
    updateConnectedPositions(): void;
    handleClick(event: any): void;
    render(): import("lit-html").TemplateResult<1>;
}

import type { MdButtonGroupProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-button-group': ButtonGroup;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-button-group': MdButtonGroupProps;
    }
  }
}
