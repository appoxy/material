import '../internal/focus/focus-ring.js';
import '../labs/item/item.js';
import '../internal/ripple/ripple.js';
import { LitElement, nothing } from 'lit';
/**
 * Creates a bubbling composed event signaling that a selectable list item was activated.
 */
export declare function createSelectListItemEvent(item: any, originalEvent: any): CustomEvent<{
    item: any;
    originalEvent: any;
}>;
export type ListItemType = 'text' | 'button' | 'link';
export type ListItemSelectionMode = 'single' | 'multi' | 'multiple' | '';
export type ListItemSelectionTrigger = 'item' | 'leading' | 'leading-mode';
/**
 * @typedef {'text' | 'button' | 'link'} ListItemType
 * @typedef {'single' | 'multi' | 'multiple' | ''} ListItemSelectionMode
 * @typedef {'item' | 'leading' | 'leading-mode'} ListItemSelectionTrigger
 */
/**
 * A Material 3 list item component.
 *
 * @slot - Default slot for the primary headline text.
 * @slot headline - Primary headline text.
 * @slot supporting-text - Secondary supporting text below the headline.
 * @slot trailing-supporting-text - Trailing supporting text or metadata.
 * @slot overline - Overline text above the headline.
 * @slot start - Leading icon, avatar, or selection control.
 * @slot end - Trailing icon, badge, or control.
 * @fires request-activation {Event} Requests the list to set `tabindex=0` on
 * the item and focus it. --bubbles --composed
 * @fires list-item-select {CustomEvent<{item: ListItem, originalEvent: Event}>}
 * Fired when a selectable list item is toggled. --bubbles --composed
 * @cssprop --md-list-item-container-color - Container background color.
 * @cssprop --md-list-item-shape - Border radius of the list item.
 * @cssprop --md-list-item-selected-shape - Border radius when selected.
 * @cssprop --md-list-item-label-text-color - Headline text color.
 * @cssprop --md-list-item-supporting-text-color - Supporting text color.
 */
export declare class ListItem extends LitElement {
    /**
     * Disables the item and makes it non-selectable and non-interactive.
     */
    disabled: boolean;
    /**
     * Sets the behavior of the list item, defaults to "text". Change to "link" or
     * "button" for interactive items.
     * @type {ListItemType}
     */
    type: ListItemType;
    /**
     * READONLY. Sets the `md-list-item` attribute on the element.
     */
    isListItem: boolean;
    /**
     * Sets the underlying `HTMLAnchorElement`'s `href` resource attribute.
     */
    href: string;
    /**
     * Sets the underlying `HTMLAnchorElement`'s `target` attribute when `href` is
     * set.
     */
    target: string;
    /**
     * Whether the list item is currently selected.
     */
    selected: boolean;
    /**
     * Optional machine value used by parent `<md-list>` `.value` getter/setter.
     */
    value: string;
    /**
     * Selection mode synced from parent `<md-list>`: '', 'single', or 'multi'.
     */
    selectionMode: string;
    /**
     * Selection trigger synced from parent `<md-list>`: 'item', 'leading', or 'leading-mode'.
     */
    selectionTrigger: string;
    /**
     * Whether the parent list currently has one or more items selected (used in 'leading-mode').
     */
    selectionActive: boolean;
    /**
     * Suppresses the automatic fallback checkmark indicator in selection mode.
     */
    noCheckmark: boolean;
    _hasStartContent: boolean;
    _hasEndContent: boolean;
    _hasSelectionControl: boolean;
    _hasAvatar: boolean;
    static properties: {
        disabled: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        type: {
            type: StringConstructor;
        };
        isListItem: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        href: {
            type: StringConstructor;
        };
        target: {
            type: StringConstructor;
        };
        selected: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        value: {
            type: StringConstructor;
        };
        selectionMode: {
            type: StringConstructor;
            attribute: string;
            reflect: boolean;
        };
        selectionTrigger: {
            type: StringConstructor;
            attribute: string;
            reflect: boolean;
        };
        selectionActive: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        noCheckmark: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        _hasStartContent: {
            state: boolean;
        };
        _hasEndContent: {
            state: boolean;
        };
        _hasSelectionControl: {
            state: boolean;
        };
        _hasAvatar: {
            state: boolean;
        };
    };
    constructor();
    get isDisabled(): boolean;
    get isSelectable(): boolean;
    get isLeadingTrigger(): boolean;
    get headlineText(): any;
    willUpdate(changed: any): void;
    firstUpdated(changed: any): void;
    updated(changed: any): void;
    handleSlotChange(): void;
    handleBodySlotChange(): void;
    syncSlottedContent(): void;
    syncSlottedControls(controls: any): void;
    render(): import("lit-html").TemplateResult;
    /**
     * Renders a whole-item selectable list option (`role="option"`, `aria-selected`).
     */
    renderWholeSelectableItem(): import("lit-html").TemplateResult<1>;
    /**
     * Renders a list item with a leading/avatar selection trigger button alongside an optional row action
     * without nesting interactive elements.
     */
    renderLeadingSelectableItem(): import("lit-html").TemplateResult<1>;
    /**
     * Renders the root list item (non-selectable standard behavior).
     *
     * @param content the child content of the list item.
     */
    renderListItem(content: any): import("lit-html").TemplateResult;
    onSelectClick(event: any): void;
    onSelectKeydown(event: any): void;
    onSelectKeyup(event: any): void;
    onLeadingSelectClick(event: any): void;
    onRowActionClick(event: any): void;
    /**
     * Handles rendering of the ripple element.
     */
    renderRipple(): typeof nothing | import("lit-html").TemplateResult<1>;
    /**
     * Handles rendering of the focus ring.
     */
    renderFocusRing(): typeof nothing | import("lit-html").TemplateResult<1>;
    onFocusRingVisibilityChanged(e: any): void;
    /**
     * Classes applied to the list item root.
     */
    getRenderClasses(): {
        disabled: boolean;
        selected: boolean;
    };
    /**
     * Handles rendering the headline and supporting text.
     */
    renderBody(): import("lit-html").TemplateResult<1>;
    onFocus(): void;
    focus(): void;
    get listItemRoot(): Element;
    static styles: import("lit").CSSResult[];
}
export declare namespace ListItem {
    var shadowRootOptions: {
        clonable?: boolean;
        customElementRegistry?: CustomElementRegistry | null;
        mode: ShadowRootMode;
        serializable?: boolean;
        slotAssignment?: SlotAssignmentMode;
        delegatesFocus: boolean;
    };
}

import type { MdListItemProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-list-item': ListItem;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-list-item': MdListItemProps;
    }
  }
}
