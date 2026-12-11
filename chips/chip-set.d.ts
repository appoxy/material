/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import { LitElement } from 'lit';
import { Chip } from './chip.js';
/**
 * A chip set component.
 *
 * @slot - Default slot for `<md-chip>` children.
 */
export declare class ChipSet extends LitElement {
    internals: ElementInternals;
    get chips(): Chip[];
    constructor();
    render(): import("lit-html").TemplateResult<1>;
    handleKeyDown(event: any): void;
    updateTabIndices(): void;
    get childElements(): Element[];
    static styles: import("lit").CSSResult[];
}

import type { MdChipSetProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-chip-set': ChipSet;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-chip-set': MdChipSetProps;
    }
  }
}
