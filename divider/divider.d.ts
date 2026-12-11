/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import { LitElement } from 'lit';
/**
 * A divider component.
 *
 * @cssprop --md-divider-color - Color of the divider line.
 * @cssprop [--md-divider-thickness=1px] - Thickness of the divider line.
 */
export declare class Divider extends LitElement {
    /**
     * Indents the divider with equal padding on both sides.
     */
    inset: boolean;
    /**
     * Indents the divider with padding on the leading side.
     */
    insetStart: boolean;
    /**
     * Indents the divider with padding on the trailing side.
     */
    insetEnd: boolean;
    static properties: {
        inset: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        insetStart: {
            type: BooleanConstructor;
            reflect: boolean;
            attribute: string;
        };
        insetEnd: {
            type: BooleanConstructor;
            reflect: boolean;
            attribute: string;
        };
    };
    constructor();
    static styles: import("lit").CSSResult[];
}

import type { MdDividerProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-divider': Divider;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-divider': MdDividerProps;
    }
  }
}
