/**
 * @license
 * Copyright 2024 Google LLC / Material ESM Authors
 * SPDX-License-Identifier: Apache-2.0
 */
import { LitElement } from 'lit';
import '../icon/icon.js';
import '../buttons/icon-button.js';
import '../internal/elevation/elevation.js';
import '../internal/focus/focus-ring.js';
import { getFormValue } from '../labs/behaviors/form-associated.js';
declare const searchBaseClass: import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/form-associated.js").FormAssociated> & {
    readonly formAssociated: true;
} & import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/element-internals.js").WithElementInternals> & typeof LitElement;
export type SearchViewMode = 'auto' | 'docked' | 'fullscreen';
/**
 * Material Design 3 Search Bar & Search View component.
 *
 * Implements the Material Design 3 Search specification:
 * https://m3.material.io/components/search/overview
 *
 * Supports adaptive Search View suggestions/results slotted into the default
 * slot (or `slot="suggestions"`):
 * - Docked vertical-menu surface below the search bar in medium/expanded windows (`>= 600px`).
 * - Full-screen modal search view in compact windows (`< 600px`).
 *
/**
 * @typedef {'auto' | 'docked' | 'fullscreen'} SearchViewMode
 */
/**
 * Material Design 3 Search bar and search view component (`<md-search>`).
 *
 * @slot - Default slot for suggestion items.
 * @slot leading-icon - Custom leading icon button.
 * @slot trailing-icon - Custom trailing icon button.
 * @slot avatar - Optional trailing avatar element.
 * @slot suggestions - Suggestion items shown in the search view.
 * @fires input {InputEvent} Dispatched when the search input value changes.
 * @fires change {Event} Dispatched when the search input value is committed.
 * @fires search {CustomEvent<{value: string}>} Dispatched when Enter is pressed or a suggestion is selected.
 * @fires clear {CustomEvent} Dispatched when the clear button is activated.
 * @fires open {CustomEvent} Dispatched when the search suggestions view opens.
 * @fires close {CustomEvent} Dispatched when the search suggestions view closes.
 * @cssprop --md-search-container-color - Container background color.
 * @cssprop --md-search-container-height - Height of the search bar container.
 * @cssprop --md-search-container-shape - Border radius of the search bar container.
 * @cssprop --md-search-min-width - Minimum width of the search bar.
 * @cssprop --md-search-max-width - Maximum width of the search bar.
 */
export declare class Search extends searchBaseClass {
    label: string;
    placeholder: string;
    value: string;
    centerAligned: boolean;
    elevated: boolean;
    noClear: boolean;
    noFilter: boolean;
    open: boolean;
    /** @type {SearchViewMode} */
    view: SearchViewMode;
    _hasSlottedLeading: boolean;
    _hasSlottedTrailing: boolean;
    _hasSlottedAvatar: boolean;
    _hasSlottedSuggestions: boolean;
    _onDocumentPointerDown: any;
    static shadowRootOptions: {
        clonable?: boolean;
        customElementRegistry?: CustomElementRegistry | null;
        mode: ShadowRootMode;
        serializable?: boolean;
        slotAssignment?: SlotAssignmentMode;
        delegatesFocus: boolean;
    };
    static properties: {
        /** Accessible label for the search input (sets aria-label). */
        label: {
            type: StringConstructor;
        };
        /** Supporting / hint text shown when the search input is empty. */
        placeholder: {
            type: StringConstructor;
        };
        /** Current search query value. */
        value: {
            type: StringConstructor;
        };
        /** Center-aligns the supporting/hint text. */
        centerAligned: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        /** Applies resting elevation (level 3) to the search bar container. */
        elevated: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        /** Hides the automatic clear ('close') button when text is present. */
        noClear: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        /** Disables automatic filtering of slotted suggestion items on input. */
        noFilter: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        /** Whether the search suggestions/results view is open. */
        open: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        /** Search view layout mode: 'auto' (fullscreen <600px, docked >=600px) | 'docked' | 'fullscreen'. */
        view: {
            type: StringConstructor;
            reflect: boolean;
        };
        /** Internal state tracking whether custom leading content is slotted. */
        _hasSlottedLeading: {
            state: boolean;
        };
        /** Internal state tracking whether custom trailing content is slotted. */
        _hasSlottedTrailing: {
            state: boolean;
        };
        /** Internal state tracking whether a trailing avatar is slotted. */
        _hasSlottedAvatar: {
            state: boolean;
        };
        /** Internal state tracking whether visible suggestions/results are slotted. */
        _hasSlottedSuggestions: {
            state: boolean;
        };
    };
    constructor();
    connectedCallback(): void;
    disconnectedCallback(): void;
    updated(changedProperties: any): void;
    [getFormValue](): string;
    formResetCallback(): void;
    formStateRestoreCallback(state: any): void;
    get _hasValue(): boolean;
    /** Focuses the inner search input. */
    focus(options: any): void;
    /** Blurs the inner search input. */
    blur(): void;
    /** Selects the text inside the search input. */
    select(): void;
    /** Clears the current search value and dispatches input/change/clear events. */
    clear(): void;
    /** Closes the search suggestions view. */
    close(): void;
    _handleDocumentPointerDown(e: any): void;
    _handleFocusout(e: any): void;
    _handleContainerClick(e: any): void;
    _handleFocus(): void;
    _handleInput(e: any): void;
    _handleChange(e: any): void;
    _handleKeyDown(e: any): void;
    _handleBackClick(e: any): void;
    _getItemText(el: any): any;
    _getSlottedSuggestionElements(): any[];
    _filterSuggestions(query: any): void;
    _updateItemPositions(visibleItems: any): void;
    _handleViewItemClick(e: any): void;
    _handleCloseMenuEvent(e: any): void;
    _hasNodes(slot: any): any;
    _syncSuggestionsState(): void;
    _handleLeadingSlotChange(e: any): void;
    _handleTrailingSlotChange(e: any): void;
    _handleAvatarSlotChange(e: any): void;
    _handleSuggestionsSlotChange(): void;
    firstUpdated(changedProperties: any): void;
    _clear(e: any): void;
    render(): import("lit-html").TemplateResult<1>;
    static styles: import("lit").CSSResult;
}
export {};

import type { MdSearchProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-search': Search;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-search': MdSearchProps;
    }
  }
}
