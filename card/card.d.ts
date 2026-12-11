import '../internal/elevation/elevation.js';
import { LitElement } from 'lit';
export type CardType = 'elevated' | 'filled' | 'outlined';
/**
 * @typedef {'elevated' | 'filled' | 'outlined'} CardType
 */
/**
 * A Material 3 card component.
 *
 * @slot - Default slot for card content.
 * @cssprop --md-elevated-card-container-color - Container color for elevated cards.
 * @cssprop --md-filled-card-container-color - Container color for filled cards.
 * @cssprop --md-outlined-card-container-color - Container color for outlined cards.
 * @cssprop --md-outlined-card-outline-color - Outline border color for outlined cards.
 * @cssprop --md-elevated-card-container-shape - Border radius for elevated cards.
 */
export declare class Card extends LitElement {
    /** @type {CardType} */
    type: CardType;
    static properties: {
        type: {
            type: StringConstructor;
            reflect: boolean;
        };
    };
    constructor();
    render(): import("lit-html").TemplateResult<1>;
    static styles: import("lit").CSSResult[];
}

import type { MdCardProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-card': Card;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-card': MdCardProps;
    }
  }
}
