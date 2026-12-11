/**
 * @license
 * Copyright 2024 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import { LitElement, nothing } from 'lit';
import '../internal/elevation/elevation.js';
import '../internal/focus/focus-ring.js';
import '../internal/ripple/ripple.js';
export type CarouselItemShape = 'small' | 'medium' | 'large' | 'extra-large' | 'full' | '';
export type CarouselItemType = 'filled' | 'elevated' | 'outlined' | '';
/**
 * @typedef {'small' | 'medium' | 'large' | 'extra-large' | 'full' | ''} CarouselItemShape
 * @typedef {'filled' | 'elevated' | 'outlined' | ''} CarouselItemType
 */
/**
 * An item container inside an `<md-carousel>`.
 *
 * https://m3.material.io/components/carousel/overview
 *
 * @slot - Default slot for media content (e.g. `<img>`).
 * @slot scrim - Optional overlay scrim.
 * @slot headline - Optional headline overlay text.
 * @slot subhead - Optional subhead overlay text.
 * @slot action - Optional trailing action inside the item.
 * @cssprop --md-carousel-item-shape - Border radius of the carousel item.
 * @cssprop --md-carousel-item-color - Container background color.
 * @cssprop --md-carousel-item-elevation - Elevation level.
 */
export declare class CarouselItem extends LitElement {
    isCarouselItem: boolean;
    interactive: boolean;
    disabled: boolean;
    active: boolean;
    /** @type {CarouselItemShape} */
    shape: CarouselItemShape;
    /** @type {CarouselItemType} */
    type: CarouselItemType;
    href: string;
    target: string;
    headline: string;
    subhead: string;
    static properties: {
        shape: {
            type: StringConstructor;
            reflect: boolean;
        };
        type: {
            type: StringConstructor;
            reflect: boolean;
        };
        interactive: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        disabled: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        active: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        href: {
            type: StringConstructor;
        };
        target: {
            type: StringConstructor;
        };
        headline: {
            type: StringConstructor;
        };
        subhead: {
            type: StringConstructor;
        };
        isCarouselItem: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
    };
    constructor();
    get isInteractive(): boolean;
    render(): import("lit-html").TemplateResult<1>;
    renderElevation(): typeof nothing | import("lit-html").TemplateResult<1>;
    renderRippleAndFocus(): typeof nothing | import("lit-html").TemplateResult<1>;
    renderTextContent(): import("lit-html").TemplateResult<1>;
    static styles: import("lit").CSSResult[];
}

import type { MdCarouselItemProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-carousel-item': CarouselItem;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-carousel-item': MdCarouselItemProps;
    }
  }
}
