import '../menu/menu.js';
import { LitElement } from 'lit';
import { createValidator, getValidityAnchor } from '../labs/behaviors/constraint-validation.js';
import { getFormValue } from '../labs/behaviors/form-associated.js';
import { Validator } from '../labs/behaviors/validators/validator.js';
import '../internal/field/field.js';
/**
 * A validator that provides constraint validation that emulates `<select>`
 * validation.
 */
export declare class SelectValidator extends Validator {
    selectControl: HTMLSelectElement;
    computeValidity(state: any): {
        validity: ValidityState;
        validationMessage: string;
    };
    equals(prev: any, next: any): boolean;
    copy({ value, required }: {
        required: any;
        value: any;
    }): {
        value: any;
        required: any;
    };
}
declare const selectBaseClass: import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/on-report-validity.js").OnReportValidity> & import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/constraint-validation.js").ConstraintValidation> & import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/form-associated.js").FormAssociated> & {
    readonly formAssociated: true;
} & import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/element-internals.js").WithElementInternals> & typeof LitElement;
/**
 * Given a list of select options, this function will return an array of
 * SelectOptionRecords that are selected.
 *
 * @return An array of SelectOptionRecords describing the options that are
 * selected.
 */
export declare function getSelectedItems(items: any): any[];
/**
 * @fires change {Event} The native `change` event on
 * [`<input>`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/change_event)
 * --bubbles
 * @fires input {InputEvent} The native `input` event on
 * [`<input>`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/input_event)
 * --bubbles --composed
 * @fires opening {Event} Fired when the select's menu is about to open.
 * @fires opened {Event} Fired when the select's menu has finished animations
 * and opened.
 * @slot - Default slot for `<md-select-option>` items.
 * @slot leading-icon - Optional leading icon inside the select field.
 * @slot trailing-icon - Optional trailing icon override inside the select field.
 * @fires closing {Event} Fired when the select's menu is about to close.
 * @fires closed {Event} Fired when the select's menu has finished animations
 * and closed.
 * @cssprop --md-outlined-select-text-field-container-shape - Border radius for outlined select.
 * @cssprop --md-filled-select-text-field-container-color - Container color for filled select.
 */
export declare class Select extends selectBaseClass {
    lastUserSetValue: any;
    lastUserSetSelectedIndex: any;
    /**
     * outlined or filled
     * @type {'outlined' | 'filled'}
     */
    color: 'outlined' | 'filled';
    /**
     * Opens the menu synchronously with no animation.
     */
    quick: boolean;
    /**
     * Whether or not the select is required.
     */
    required: boolean;
    /**
     * The error message that replaces supporting text when `error` is true. If
     * `errorText` is an empty string, then the supporting text will continue to
     * show.
     *
     * This error message overrides the error message displayed by
     * `reportValidity()`.
     */
    errorText: string;
    /**
     * The floating label for the field.
     */
    label: string;
    /**
     * Conveys additional information below the select, such as how it should
     * be used.
     */
    supportingText: string;
    /**
     * Gets or sets whether or not the select is in a visually invalid state.
     *
     * This error state overrides the error state controlled by
     * `reportValidity()`.
     */
    error: boolean;
    /**
     * Whether or not the underlying md-menu should be position: fixed to display
     * in a top-level manner, or position: absolute.
     *
     * position:fixed is useful for cases where select is inside of another
     * element with stacking context and hidden overflows such as `md-dialog`.
     * @type {'absolute' | 'fixed' | 'popover'}
     */
    menuPositioning: 'absolute' | 'fixed' | 'popover';
    /**
     * Clamps the menu-width to the width of the select.
     */
    clampMenuWidth: boolean;
    /**
     * The max time between the keystrokes of the typeahead select / menu behavior
     * before it clears the typeahead buffer.
     */
    typeaheadDelay: number;
    /**
     * Whether or not the text field has a leading icon. Used for SSR.
     */
    hasLeadingIcon: boolean;
    /**
     * Text to display in the field. Only set for SSR.
     */
    displayText: string;
    /**
     * Whether the menu should be aligned to the start or the end of the select's
     * textbox.
     */
    menuAlign: string;
    /**
     * Used for `input` and `change` event change detection.
     */
    lastSelectedOption: any;
    lastSelectedOptionRecords: any[];
    /**
     * Whether or not a native error has been reported via `reportValidity()`.
     */
    nativeError: boolean;
    /**
     * The validation message displayed from a native error via
     * `reportValidity()`.
     */
    nativeErrorText: string;
    focused: boolean;
    open: boolean;
    defaultFocus: string;
    prevOpen: boolean;
    selectWidth: number;
    static properties: {
        color: {
            type: StringConstructor;
        };
        quick: {
            type: BooleanConstructor;
        };
        required: {
            type: BooleanConstructor;
        };
        errorText: {
            type: StringConstructor;
            attribute: string;
        };
        label: {
            type: StringConstructor;
        };
        supportingText: {
            type: StringConstructor;
            attribute: string;
        };
        error: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        menuPositioning: {
            type: StringConstructor;
            attribute: string;
        };
        clampMenuWidth: {
            type: BooleanConstructor;
            attribute: string;
        };
        typeaheadDelay: {
            type: NumberConstructor;
            attribute: string;
        };
        hasLeadingIcon: {
            type: BooleanConstructor;
            attribute: string;
        };
        displayText: {
            type: StringConstructor;
            attribute: string;
        };
        menuAlign: {
            type: StringConstructor;
            attribute: string;
        };
        value: {
            type: StringConstructor;
        };
        selectedIndex: {
            type: NumberConstructor;
            attribute: string;
        };
        disabled: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        isMenuItem: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        selected: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        typeaheadText: {
            type: StringConstructor;
            attribute: string;
        };
        nativeError: {
            type: ObjectConstructor;
        };
        nativeErrorText: {
            type: StringConstructor;
        };
        focused: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        open: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        defaultFocus: {
            type: NumberConstructor;
            attribute: string;
        };
        selectWidth: {
            type: NumberConstructor;
            attribute: string;
        };
        lastUserSetValue: {
            type: StringConstructor;
            attribute: string;
        };
        lastUserSetSelectedIndex: {
            type: NumberConstructor;
            attribute: string;
        };
        lastSelectedOption: {
            type: ObjectConstructor;
            attribute: string;
        };
        lastSelectedOptionRecords: {
            type: ArrayConstructor;
            attribute: string;
        };
    };
    /**
     * The value of the currently selected option.
     *
     * Note: For SSR, set `[selected]` on the requested option and `displayText`
     * rather than setting `value` setting `value` will incur a DOM query.
     */
    get value(): any;
    set value(value: any);
    get options(): any;
    /**
     * The index of the currently selected option.
     *
     * Note: For SSR, set `[selected]` on the requested option and `displayText`
     * rather than setting `selectedIndex` setting `selectedIndex` will incur a
     * DOM query.
     */
    get selectedIndex(): any;
    set selectedIndex(index: any);
    /**
     * Returns an array of selected options.
     *
     * NOTE: md-select only suppoprts single selection.
     */
    get selectedOptions(): any[];
    get hasError(): boolean;
    constructor();
    /**
     * Selects an option given the value of the option, and updates MdSelect's
     * value.
     */
    select(value: any): void;
    /**
     * Selects an option given the index of the option, and updates MdSelect's
     * value.
     */
    selectIndex(index: any): void;
    /**
     * Reset the select to its default value.
     */
    reset(): void;
    update(changed: any): void;
    render(): import("lit-html").TemplateResult<1>;
    firstUpdated(changed: any): Promise<void>;
    getRenderClasses(): {
        disabled: boolean;
        error: boolean;
        open: boolean;
    };
    renderField(): import("lit-html").TemplateResult;
    renderFieldContent(): import("lit-html").TemplateResult<1>[];
    renderLeadingIcon(): import("lit-html").TemplateResult<1>;
    renderTrailingIcon(): import("lit-html").TemplateResult<1>;
    renderLabel(): import("lit-html").TemplateResult<1>;
    renderMenu(): import("lit-html").TemplateResult<1>;
    renderMenuContent(): import("lit-html").TemplateResult<1>;
    /**
     * Handles opening the select on keydown and typahead selection when the menu
     * is closed.
     */
    handleKeydown(event: any): void;
    handleClick(): void;
    handleFocus(): void;
    handleBlur(): void;
    /**
     * Handles closing the menu when the focus leaves the select's subtree.
     */
    handleFocusout(event: any): void;
    /**
     * Gets a list of all selected select options as a list item record array.
     *
     * @return An array of selected list option records.
     */
    getSelectedOptions(): any[];
    getUpdateComplete(): Promise<boolean>;
    /**
     * Gets the selected options from the DOM, and updates the value and display
     * text to the first selected option's value and headline respectively.
     *
     * @return Whether or not the selected option has changed since last update.
     */
    updateValueAndDisplayText(): boolean;
    /**
     * Focuses and activates the last selected item upon opening, and resets other
     * active items.
     */
    handleOpening(e: any): Promise<void>;
    redispatchEvent(e: any): void;
    handleClosed(e: any): void;
    /**
     * Determines the reason for closing, and updates the UI accordingly.
     */
    handleCloseMenu(event: any): void;
    /**
     * Selects a given option, deselects other options, and updates the UI.
     *
     * @return Whether the last selected option has changed.
     */
    selectItem(item: any): boolean;
    /**
     * Handles updating selection when an option element requests selection via
     * property / attribute change.
     */
    handleRequestSelection(event: any): void;
    /**
     * Handles updating selection when an option element requests deselection via
     * property / attribute change.
     */
    handleRequestDeselection(event: any): void;
    /**
     * Attempts to initialize the selected option from user-settable values like
     * SSR, setting `value`, or `selectedIndex` at startup.
     */
    initUserSelection(): void;
    handleIconChange(): void;
    /**
     * Dispatches the `input` and `change` events.
     */
    dispatchInteractionEvents(): void;
    getErrorText(): string;
    [getFormValue](): any;
    formResetCallback(): void;
    formStateRestoreCallback(state: any): void;
    focus(options: any): void;
    click(): void;
    [createValidator](): SelectValidator;
    [getValidityAnchor](): Element;
    get listItemRoot(): Element;
    get headlineElements(): any;
    get supportingTextElements(): any;
    get defaultElements(): any;
    get field(): Element;
    get menu(): Element;
    get labelEl(): Element;
    get leadingIcons(): any;
    get trailingIcons(): any;
    static styles: import("lit").CSSResult[];
}
export declare namespace Select {
    var shadowRootOptions: {
        clonable?: boolean;
        customElementRegistry?: CustomElementRegistry | null;
        mode: ShadowRootMode;
        serializable?: boolean;
        slotAssignment?: SlotAssignmentMode;
        delegatesFocus: boolean;
    };
}
export {};

import type { MdSelectProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-select': Select;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-select': MdSelectProps;
    }
  }
}
