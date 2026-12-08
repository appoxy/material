/**
 * @license
 * Copyright 2024 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import { LitElement } from 'lit';
import '../icon/icon.js';
import '../internal/elevation/elevation.js';
import '../internal/focus/focus-ring.js';
import '../internal/ripple/ripple.js';
import './carousel-item.js';
export type CarouselLayout = 'multi-browse' | 'uncontained' | 'hero' | 'centered-hero' | 'full-screen';
export type CarouselNavigation = 'auto' | 'always' | 'none';
/**
 * @typedef {'multi-browse' | 'uncontained' | 'hero' | 'centered-hero' | 'full-screen'} CarouselLayout
 * @typedef {'auto' | 'always' | 'none'} CarouselNavigation
 */
/**
 * A Material 3 Carousel component supporting multi-browse, uncontained, hero,
 * centered-hero, and full-screen layout strategies.
 *
 * https://m3.material.io/components/carousel/overview
 *
 * @slot - Default slot for `<md-carousel-item>` children.
 * @fires change {CustomEvent<{index: number, item: import('./carousel-item.js').CarouselItem}>} Dispatched when the active item changes.
 * @fires scroll {Event} Dispatched when the carousel is scrolled.
 * @cssprop --md-carousel-shape - Border radius for carousel items.
 */
export declare class Carousel extends LitElement {
    /** @type {CarouselLayout} */
    layout: CarouselLayout;
    itemWidth: string;
    itemSpacing: number;
    /** @type {CarouselNavigation} */
    navigation: CarouselNavigation;
    indicators: boolean;
    autoplay: number;
    loop: boolean;
    activeIndex: number;
    scrollSnap: boolean;
    hideScrollbar: boolean;
    _canScrollPrev: boolean;
    _canScrollNext: boolean;
    _resizeObserver: ResizeObserver;
    _autoplayTimer: number;
    _programmaticScrollTimer: number;
    _minTransitionTimer: number;
    _instantScrollRaf: number;
    _scrollEndHandler: () => void;
    _isPointerDown: boolean;
    _startX: number;
    _startScrollLeft: number;
    _hasDragged: boolean;
    _pointerId: any;
    _isScrollingProgrammatically: boolean;
    _dragDeltaX: number;
    static properties: {
        layout: {
            type: StringConstructor;
            reflect: boolean;
        };
        itemWidth: {
            type: StringConstructor;
            attribute: string;
            reflect: boolean;
        };
        itemSpacing: {
            type: NumberConstructor;
            attribute: string;
            reflect: boolean;
        };
        navigation: {
            type: StringConstructor;
            reflect: boolean;
        };
        indicators: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        autoplay: {
            type: NumberConstructor;
        };
        loop: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        activeIndex: {
            type: NumberConstructor;
            attribute: string;
            reflect: boolean;
        };
        scrollSnap: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        hideScrollbar: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        ariaLabel: {
            type: StringConstructor;
            attribute: string;
        };
        _canScrollPrev: {
            state: boolean;
        };
        _canScrollNext: {
            state: boolean;
        };
    };
    constructor();
    get items(): any;
    get scrollerElement(): Element;
    get activeItem(): any;
    get canScrollPrev(): boolean;
    get canScrollNext(): boolean;
    connectedCallback(): void;
    disconnectedCallback(): void;
    firstUpdated(): void;
    updated(changedProperties: any): void;
    render(): import("lit-html").TemplateResult<1>;
    /**
     * Navigates to the next slide.
     */
    next(): Promise<void>;
    /**
     * Navigates to the previous slide.
     */
    previous(): Promise<void>;
    /**
     * Scrolls smoothly to the specified slide index.
     *
     * @param {number} index Target item index.
     * @param {'smooth' | 'auto' | 'instant'} behavior Scroll behavior.
     */
    scrollToIndex(index: number, behavior?: 'smooth' | 'auto' | 'instant'): Promise<void>;
    _getTargetScrollWidth(): number;
    _updateLayout(): void;
    _applyItemSizes(): void;
    _updateScrollState(): void;
    _getClosestIndex(): number;
    _handleScroll(): void;
    _syncActiveItem(): void;
    _handleSlotChange(): void;
    _handleKeyDown(event: any): void;
    _getEventPath(event: any): any;
    _getEventItem(event: any): any;
    _isNestedInteractiveTarget(event: any, item: any): boolean;
    _isFocalLayout(): boolean;
    _handleItemClick(e: any): void;
    _handleClickCapture(e: any): void;
    _onPointerDown(e: any): void;
    _onPointerMove(e: any): void;
    _onPointerUp(): void;
    _onPointerCancel(): void;
    _snapToNearest(): void;
    _startAutoplay(): void;
    _stopAutoplay(): void;
    _pauseAutoplay(): void;
    _resumeAutoplay(): void;
    static styles: import("lit").CSSResult[];
}

import type { MdCarouselProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-carousel': Carousel;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-carousel': MdCarouselProps;
    }
  }
}
