/**
 * @license
 * Copyright 2024 Google LLC / Material ESM Authors
 * SPDX-License-Identifier: Apache-2.0
 */
import { LitElement } from 'lit';
import '../internal/elevation/elevation.js';
export type AppBarType = 'small' | 'center-aligned' | 'medium-flexible' | 'large-flexible' | 'search';
export type AppBarScrollBehavior = 'none' | 'scroll' | 'collapse';
/**
 * @typedef {'small' | 'center-aligned' | 'medium-flexible' | 'large-flexible' | 'search'} AppBarType
 * @typedef {'none' | 'scroll' | 'collapse'} AppBarScrollBehavior
 */
/**
 * Material Design 3 Top App Bar component.
 *
 * Implements the Material Design 3 App Bar specification:
 * https://m3.material.io/components/app-bars/overview
 *
 * Variants supported:
 * - `small`: Standard 64px single-row top app bar with left-aligned title.
 * - `center-aligned`: 64px single-row top app bar with centered title.
 * - `medium-flexible`: 112px–136px two-row flexible bar, collapses to 64px on scroll.
 * - `large-flexible`: 120px–152px two-row flexible bar, collapses to 64px on scroll.
 * - `search`: 64px search app bar with embedded M3 search bar.
 *
 * @slot - Default slot for action items or content.
 * @slot navigation-icon - Leading navigation icon button (e.g. menu or back button).
 * @slot leading-icon - Alias for leading navigation icon.
 * @slot headline - Custom headline markup.
 * @slot title - Alias for headline slot.
 * @slot subtitle - Custom subtitle markup.
 * @slot action-items - Trailing action icon buttons.
 * @slot trailing-icon - Trailing icon button or avatar.
 * @slot search-field - Custom search field override for `type="search"`.
 * @slot suggestions - Search suggestion items when `type="search"`.
 * @fires search {CustomEvent<{value: string}>} Dispatched when search is submitted.
 * @fires input {Event} Dispatched when search input value changes.
 * @fires change {Event} Dispatched when search input commits value.
 * @cssprop --md-app-bar-container-color - Container background color.
 * @cssprop --md-app-bar-scrolled-container-color - Container background color when scrolled.
 * @cssprop --md-app-bar-headline-color - Headline text color.
 * @cssprop --md-app-bar-subtitle-color - Subtitle text color.
 * @cssprop --md-app-bar-leading-icon-color - Leading icon color.
 * @cssprop --md-app-bar-trailing-icon-color - Trailing icon color.
 */
export declare class AppBar extends LitElement {
    /** @type {AppBarType} */
    type: AppBarType;
    /** @type {AppBarType | ''} */
    variant: AppBarType | '';
    headline: string;
    label: string;
    subtitle: string;
    centerAligned: boolean;
    scrolled: boolean;
    collapsed: boolean;
    /** @type {AppBarScrollBehavior} */
    scrollBehavior: AppBarScrollBehavior;
    scrollTarget: string;
    placeholder: string;
    value: string;
    _hasSearchValue: boolean;
    _hasSlottedSubtitle: boolean;
    _hasLeading: boolean;
    _hasTrailing: boolean;
    _onScroll: any;
    _currentTarget: any;
    static properties: {
        /** App bar variant: 'small' | 'center-aligned' | 'medium-flexible' | 'large-flexible' | 'search' */
        type: {
            type: StringConstructor;
            reflect: boolean;
        };
        /** Alias for `type` */
        variant: {
            type: StringConstructor;
        };
        /** Main headline / title text */
        headline: {
            type: StringConstructor;
        };
        /** Alias for `headline` */
        title: {
            type: StringConstructor;
        };
        /** Backwards-compatible label property (used as title or search field label) */
        label: {
            type: StringConstructor;
        };
        /** Optional subtitle text */
        subtitle: {
            type: StringConstructor;
        };
        /** Shorthand boolean attribute to center-align the headline or search hint text */
        centerAligned: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        /** Whether the app bar has elevation and surface-container color applied from scrolling */
        scrolled: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        /** Whether a flexible (medium/large) app bar is collapsed down to 64px */
        collapsed: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        /** Automatic scroll response: 'none' | 'scroll' | 'collapse' */
        scrollBehavior: {
            type: StringConstructor;
            attribute: string;
        };
        /** CSS selector of scroll target or 'window' */
        scrollTarget: {
            type: StringConstructor;
            attribute: string;
        };
        /** Placeholder for search variant text field */
        placeholder: {
            type: StringConstructor;
        };
        /** Value for search variant text field */
        value: {
            type: StringConstructor;
        };
        /** Internal state indicating whether search field has text */
        _hasSearchValue: {
            state: boolean;
        };
        /** Internal state indicating whether custom subtitle markup is slotted */
        _hasSlottedSubtitle: {
            state: boolean;
        };
        /** Internal state indicating whether leading navigation icon is slotted */
        _hasLeading: {
            state: boolean;
        };
        /** Internal state indicating whether trailing action items are slotted */
        _hasTrailing: {
            state: boolean;
        };
    };
    constructor();
    connectedCallback(): void;
    disconnectedCallback(): void;
    willUpdate(changedProperties: any): void;
    updated(changedProperties: any): void;
    /**
     * Returns current effective variant type.
     */
    get _effectiveType(): "center-aligned" | "large-flexible" | "medium-flexible" | "search" | "small";
    get _isSearch(): boolean;
    get _isFlexible(): boolean;
    get _isCenterAligned(): boolean;
    get _headlineText(): string;
    get _hasSubtitle(): boolean;
    _hasAssignedContent(slot: any): any;
    _handleLeadingSlotChange(): void;
    _handleTrailingSlotChange(): void;
    _handleSubtitleSlotChange(e: any): void;
    _getScrollTargetElement(): any;
    _attachScrollListener(): void;
    _detachScrollListener(): void;
    _handleScroll(): void;
    _handleSearchInput(e: any): void;
    _handleSearchChange(e: any): void;
    _handleSearchClear(): void;
    firstUpdated(changedProperties: any): void;
    render(): import("lit-html").TemplateResult<1>;
    _renderSearchAppBar(): import("lit-html").TemplateResult<1>;
    static styles: import("lit").CSSResult;
}

import type { MdAppBarProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-app-bar': AppBar;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-app-bar': MdAppBarProps;
    }
  }
}
