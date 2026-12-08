import { LitElement } from 'lit';
import { ListController } from './internal/list-controller.js';
export type ListSelection = '' | 'single' | 'multi' | 'multiple';
export type ListSelectionTrigger = 'item' | 'leading' | 'leading-mode';
/**
 * @typedef {'' | 'single' | 'multi' | 'multiple'} ListSelection
 * @typedef {'item' | 'leading' | 'leading-mode'} ListSelectionTrigger
 */
/**
 * Material Design 3 List component.
 *
 * Supports standard and M3 Expressive segmented layouts, single-select and multi-select modes,
 * whole-item selection, and leading/avatar selection shortcuts.
 *
 * @slot - Default slot for `<md-list-item>` and `<md-divider>` children.
 * @fires change {CustomEvent<{item: import('./list-item.js').ListItem, selected: boolean, selectedItems: import('./list-item.js').ListItem[], value: string|string[], selectionActive: boolean}>}
 * Dispatched when item selection changes.
 * @cssprop --md-list-container-color - Background color of the list container.
 * @cssprop --md-list-segmented-container-color - Container color for segmented list items.
 * @cssprop --md-list-segmented-gap - Gap between segmented list items.
 */
export declare class List extends LitElement {
    #private;
    /**
     * Selection mode: '' (default), 'single', or 'multi' (alias 'multiple').
     * @type {ListSelection}
     */
    selection: ListSelection;
    /**
     * Shorthand boolean for selection="multi".
     */
    multiselect: boolean;
    /**
     * Controls what triggers selection:
     * - 'item' (default): clicking anywhere on the list item toggles selection.
     * - 'leading': clicking the leading slot (e.g. avatar) toggles selection while row body keeps its primary action.
     * - 'leading-mode': clicking the leading slot enters selection mode; while items are selected, clicking anywhere toggles selection.
     * @type {ListSelectionTrigger}
     */
    selectionTrigger: ListSelectionTrigger;
    /**
     * When true in multi-select mode, prevents deselecting the last remaining selected item.
     */
    selectionRequired: boolean;
    /**
     * Enables Material 3 Expressive segmented list styling with 2px gaps and shape-morphing corners.
     */
    segmented: boolean;
    /**
     * Suppresses automatic fallback checkmark indicators on selectable items.
     */
    noCheckmark: boolean;
    /**
     * Reflected state indicating one or more items are currently selected.
     */
    selectionActive: boolean;
    listController: ListController;
    internals: ElementInternals;
    static properties: {
        selection: {
            type: StringConstructor;
            reflect: boolean;
        };
        multiselect: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        selectionTrigger: {
            type: StringConstructor;
            attribute: string;
            reflect: boolean;
        };
        selectionRequired: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        segmented: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        noCheckmark: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        selectionActive: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
    };
    /** @export */
    get items(): any[];
    /**
     * Normalized selection mode: '', 'single', or 'multi'.
     */
    get selectionMode(): "" | "multi" | "single";
    /**
     * Normalized selection trigger: 'item', 'leading', or 'leading-mode'.
     */
    get normalizedTrigger(): any;
    /**
     * Currently selected list items.
     */
    get selectedItems(): any[];
    /**
     * Selected item value (string in single-select) or values (string[] in multi-select).
     */
    get value(): any;
    set value(val: any);
    constructor();
    willUpdate(changed: any): void;
    firstUpdated(changed: any): void;
    updated(changed: any): void;
    render(): import("lit-html").TemplateResult<1>;
    handleSlotChange(): void;
    syncRovingTabIndex(): void;
    syncListAria(): void;
    syncSelectionState(): void;
    syncSelectionItems(): void;
    syncItemPositions(): void;
    onListItemSelect(event: any): void;
    /**
     * Selects all non-disabled items when in multi-select mode.
     */
    selectAll(): void;
    /**
     * Clears selection on all items.
     */
    clearSelection(): void;
    /**
     * Activates the next item in the list. If at the end of the list, the first
     * item will be activated.
     *
     * @return The activated list item or `null` if there are no items.
     */
    activateNextItem(): any;
    /**
     * Activates the previous item in the list. If at the start of the list, the
     * last item will be activated.
     *
     * @return The activated list item or `null` if there are no items.
     */
    activatePreviousItem(): any;
    get slotItems(): Element[];
    static styles: import("lit").CSSResult[];
}

import type { MdListProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-list': List;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-list': MdListProps;
    }
  }
}
