/**
 * @license
 * Copyright 2022 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import { LitElement } from 'lit';
/**
 * A Material Symbols icon component.
 *
 * @slot - Default slot for Material Symbols ligature text or an inline SVG icon.
 * @cssprop [--md-icon-size=24px] - Icon width, height, and font-size.
 * @cssprop [--md-icon-font=Material Symbols Outlined] - Font family used for icon ligatures.
 */
export declare class Icon extends LitElement {
    render(): import("lit-html").TemplateResult<1>;
    connectedCallback(): void;
    static styles: import("lit").CSSResult[];
}

import type { MdIconProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-icon': Icon;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-icon': MdIconProps;
    }
  }
}
