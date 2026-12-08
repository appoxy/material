import { LitElement } from 'lit';
export type TooltipType = 'plain' | 'rich';
/**
 * @typedef {'plain' | 'rich'} TooltipType
 */
/**
 * Material Design 3 Tooltip component (`<md-tooltip>`).
 *
 * @slot - Trigger element that shows the tooltip on hover or focus.
 * @slot headline - Optional headline for `type="rich"` tooltips.
 * @slot text - Supporting tooltip body text.
 * @slot actions - Optional action buttons for `type="rich"` tooltips.
 */
export declare class Tooltip extends LitElement {
    headline: string;
    text: string;
    /** @type {TooltipType} */
    type: TooltipType;
    open: boolean;
    showTimeout: number;
    hideTimeout: number;
    static properties: {
        type: {
            type: StringConstructor;
        };
        headline: {
            type: StringConstructor;
        };
        text: {
            type: StringConstructor;
        };
        open: {
            type: BooleanConstructor;
            reflect: boolean;
        };
    };
    constructor();
    connectedCallback(): void;
    disconnectedCallback(): void;
    handleMouseEnter: () => void;
    handleMouseLeave: () => void;
    handleFocus: () => void;
    handleBlur: () => void;
    clearTimeouts(): void;
    render(): import("lit-html").TemplateResult<1>;
    static styles: import("lit").CSSResult[];
}

import type { MdTooltipProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-tooltip': Tooltip;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-tooltip': MdTooltipProps;
    }
  }
}
