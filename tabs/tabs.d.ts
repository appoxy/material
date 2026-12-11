/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import { LitElement } from 'lit';
import '../divider/divider.js';
/**
 * @fires change {Event} Fired when the selected tab changes. The target's `activeTabIndex`
 * or `activeTab` provide information about the selection change. The change event is fired
 * when a user interaction like a space/enter key or click cause a selection change. The tab
 * selection based on these actions can be cancelled by calling preventDefault on the
 * triggering `keydown` or `click` event. --bubbles
 *
 * @example
 * // perform an action if a tab is clicked
 * tabs.addEventListener('change', (event) => {
 *   if (event.target.activeTabIndex === 2) {
 *     takeAction();
 *   }
 * });
 *
 * // prevent a click from triggering tab selection under some condition
 * tabs.addEventListener('click', (event) => {
 *   if (notReady) {
 *     event.preventDefault();
 *   }
 * });
 *
 * @slot - Default slot for `<md-tab>` children.
 * @fires change {Event} Dispatched when the active tab changes.
 * @cssprop --md-tabs-scrollable-offset - Leading inline padding offset for scrollable tabs.
 */
export declare class Tabs extends LitElement {
    _pendingActiveTabIndex: any;
    /**
     * Whether or not to automatically select a tab when it is focused.
     */
    autoActivate: boolean;
    /**
     * Whether tabs size to their content and scroll horizontally with M3's 52dp leading offset.
     */
    scrollable: boolean;
    internals: ElementInternals;
    static properties: {
        activeTabIndex: {
            type: NumberConstructor;
            attribute: string;
            noAccessor: boolean;
        };
        autoActivate: {
            type: BooleanConstructor;
            attribute: string;
        };
        scrollable: {
            type: BooleanConstructor;
            reflect: boolean;
        };
    };
    get tabs(): any;
    get slotElement(): HTMLSlotElement;
    get tabsScrollerElement(): Element;
    /**
     * The currently selected tab, `null` only when there are no tab children.
     *
     * @export
     */
    get activeTab(): any;
    set activeTab(tab: any);
    /**
     * The index of the currently selected tab.
     *
     * @export
     */
    get activeTabIndex(): any;
    set activeTabIndex(index: any);
    get focusedTab(): any;
    constructor();
    /**
     * Scrolls the toolbar, if overflowing, to the active tab, or the provided
     * tab.
     *
     * @param tabToScrollTo The tab that should be scrolled to. Defaults to the
     *     active tab.
     * @return A Promise that resolves after the tab has been scrolled to.
     */
    scrollToTab(tabToScrollTo: any): Promise<void>;
    render(): import("lit-html").TemplateResult<1>;
    handleTabClick(event: any): Promise<void>;
    activateTab(activeTab: any): void;
    updateFocusableTab(focusableTab: any): void;
    handleKeydown(event: any): Promise<void>;
    handleKeyup(): void;
    handleFocusout(): void;
    handleSlotChange(): Promise<void>;
    static styles: import("lit").CSSResult[];
}

import type { MdTabsProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-tabs': Tabs;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-tabs': MdTabsProps;
    }
  }
}
