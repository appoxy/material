/**
 * @license
 * Copyright 2022 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import { LitElement } from 'lit';
/**
 * Material Design 3 Badge (`<md-badge>`).
 *
 * @cssprop --md-badge-color - Background color of the small badge dot.
 * @cssprop --md-badge-large-color - Background color of the large badge with value.
 * @cssprop --md-badge-large-label-text-color - Label text color for the large badge.
 * @cssprop --md-badge-size - Size of the small badge dot.
 * @cssprop --md-badge-large-size - Height of the large badge.
 */
export declare class Badge extends LitElement {
    #private;
    value: string;
    inline: boolean;
    static properties: {
        value: {
            type: StringConstructor;
            reflect: boolean;
            converter: {
                fromAttribute(value: any): any;
                toAttribute(value: any): string;
            };
        };
        inline: {
            type: BooleanConstructor;
            reflect: boolean;
        };
    };
    constructor();
    willUpdate(): void;
    render(): import("lit-html").TemplateResult<1>;
    static styles: import("lit").CSSResult[];
}

import type { MdBadgeProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-badge': Badge;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-badge': MdBadgeProps;
    }
  }
}
