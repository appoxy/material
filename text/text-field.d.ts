import { LitElement, nothing } from 'lit';
import '../internal/field/field.js';
import '../icon/icon.js';
import { createValidator, getValidityAnchor } from '../labs/behaviors/constraint-validation.js';
import { getFormValue } from '../labs/behaviors/form-associated.js';
import { onReportValidity } from '../labs/behaviors/on-report-validity.js';
import { Validator } from '../labs/behaviors/validators/validator.js';
/**
 * A validator that provides constraint validation that emulates `<input>` and
 * `<textarea>` validation.
 */
export declare class TextFieldValidator extends Validator {
    inputControl: any;
    textAreaControl: any;
    computeValidity({ state, renderedControl }: {
        renderedControl: any;
        state: any;
    }): {
        validity: any;
        validationMessage: any;
    };
    equals({ state: prev }: {
        state: any;
    }, { state: next }: {
        state: any;
    }): boolean;
    copy({ state }: {
        state: any;
    }): {
        state: {
            type: any;
            value: any;
            required: any;
            minLength: any;
            maxLength: any;
        };
        renderedControl: any;
    };
    copyInput(state: any): {
        type: any;
        pattern: any;
        min: any;
        max: any;
        step: any;
        value: any;
        required: any;
        minLength: any;
        maxLength: any;
    };
    copyTextArea(state: any): {
        type: any;
        value: any;
        required: any;
        minLength: any;
        maxLength: any;
    };
    copySharedState({ value, required, minLength, maxLength, }: {
        maxLength: any;
        minLength: any;
        required: any;
        value: any;
    }): {
        value: any;
        required: any;
        minLength: any;
        maxLength: any;
    };
}
declare const textFieldBaseClass: import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/on-report-validity.js").OnReportValidity> & import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/constraint-validation.js").ConstraintValidation> & import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/form-associated.js").FormAssociated> & {
    readonly formAssociated: true;
} & import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/element-internals.js").WithElementInternals> & typeof LitElement;
export type TextFieldColor = 'outlined' | 'filled';
export type TextFieldType = 'text' | 'textarea' | 'email' | 'number' | 'password' | 'search' | 'tel' | 'url' | 'color' | 'date' | 'time' | 'datetime-local';
/**
 * @typedef {'outlined' | 'filled'} TextFieldColor
 * @typedef {'text' | 'textarea' | 'email' | 'number' | 'password' | 'search' | 'tel' | 'url' | 'color' | 'date' | 'time' | 'datetime-local'} TextFieldType
 */
/**
 * A text field component.
 *
 * @slot leading-icon - Optional leading icon inside the field.
 * @slot trailing-icon - Optional trailing icon inside the field.
 * @slot error-icon - Optional icon displayed when the field is in an error state.
 * @cssprop --md-outlined-text-field-container-shape - Border radius of the outlined text field.
 * @cssprop --md-filled-text-field-container-color - Container color of the filled text field.
 * @fires select {Event} The native `select` event on
 * [`<input>`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/select_event)
 * --bubbles
 * @fires change {Event} The native `change` event on
 * [`<input>`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/change_event)
 * --bubbles
 * @fires input {InputEvent} The native `input` event on
 * [`<input>`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/input_event)
 * --bubbles --composed
 */
export declare class TextField extends textFieldBaseClass {
    /**
     * Gets or sets whether or not the text field is in a visually invalid state.
     *
     * This error state overrides the error state controlled by
     * `reportValidity()`.
     */
    error: boolean;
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
     * The floating Material label of the textfield component. It informs the user
     * about what information is requested for a text field. It is aligned with
     * the input text, is always visible, and it floats when focused or when text
     * is entered into the textfield. This label also sets accessibilty labels,
     * but the accessible label is overriden by `aria-label`.
     *
     * Learn more about floating labels from the Material Design guidelines:
     * https://m3.material.io/components/text-fields/guidelines
     */
    label: string;
    /**
     * Indicates that the user must specify a value for the input before the
     * owning form can be submitted and will render an error state when
     * `reportValidity()` is invoked when value is empty. Additionally the
     * floating label will render an asterisk `"*"` when true.
     *
     * https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/required
     */
    required: boolean;
    /**
     * The current value of the text field. It is always a string.
     */
    value: string;
    /**
     * An optional prefix to display before the input value.
     */
    prefixText: string;
    /**
     * An optional suffix to display after the input value.
     */
    suffixText: string;
    /**
     * Whether or not the text field has a leading icon. Used for SSR.
     */
    hasLeadingIcon: boolean;
    /**
     * Whether or not the text field has a trailing icon. Used for SSR.
     */
    hasTrailingIcon: boolean;
    /**
     * Conveys additional information below the text field, such as how it should
     * be used.
     */
    supportingText: string;
    /**
     * Override the input text CSS `direction`. Useful for RTL languages that use
     * LTR notation for fractions.
     */
    textDirection: string;
    /**
     * The number of rows to display for a `color="text"area"` text field.
     * Defaults to 2.
     */
    rows: number;
    /**
     * The number of cols to display for a `color="text"area"` text field.
     * Defaults to 20.
     */
    cols: number;
    /**
     * Defines the greatest value in the range of permitted values.
     *
     * https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#max
     */
    max: string;
    /**
     * The maximum number of characters a user can enter into the text field. Set
     * to -1 for none.
     *
     * https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#maxlength
     */
    maxLength: number;
    /**
     * Defines the most negative value in the range of permitted values.
     *
     * https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#min
     */
    min: string;
    /**
     * The minimum number of characters a user can enter into the text field. Set
     * to -1 for none.
     *
     * https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#minlength
     */
    minLength: number;
    /**
     * When true, hide the spinner for `type="number"` text fields.
     */
    noSpinner: boolean;
    /**
     * A regular expression that the text field's value must match to pass
     * constraint validation.
     *
     * https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#pattern
     */
    pattern: string;
    /**
     * Defines the text displayed in the textfield when it has no value. Provides
     * a brief hint to the user as to the expected type of data that should be
     * entered into the control. Unlike `label`, the placeholder is not visible
     * and does not float when the textfield has a value.
     *
     * https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/placeholder
     */
    placeholder: string;
    /**
     * Indicates whether or not a user should be able to edit the text field's
     * value.
     *
     * https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#readonly
     */
    readOnly: boolean;
    /**
     * Indicates that input accepts multiple email addresses.
     *
     * https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/email#multiple
     */
    multiple: boolean;
    /**
     * Returns or sets the element's step attribute, which works with min and max
     * to limit the increments at which a numeric or datetime value can be set.
     *
     * https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#step
     */
    step: string;
    /**
     * The `<input>` type to use, defaults to "text". The type greatly changes how
     * the text field behaves.
     *
     * Text fields support a limited number of `<input>` types:
     *
     * - text
     * - textarea
     * - email
     * - number
     * - password
     * - search
     * - tel
     * - url
     * - color
     *
     * See
     * https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#input_types
     * for more details on each input type.
     * @type {TextFieldType}
     */
    type: TextFieldType;
    /**
     * Describes what, if any, type of autocomplete functionality the input
     * should provide.
     *
     * https://developer.mozilla.org/en-US/docs/Web/HTML/Attributes/autocomplete
     */
    autocomplete: string;
    /**
     * Returns true when the text field has been interacted with. Native
     * validation errors only display in response to user interactions.
     */
    dirty: boolean;
    focused: boolean;
    /**
     * Whether or not a native error has been reported via `reportValidity()`.
     */
    nativeError: boolean;
    /**
     * The validation message displayed from a native error via
     * `reportValidity()`.
     */
    nativeErrorText: string;
    /**
     * Visual variant of the text field (`outlined` or `filled`).
     * @type {TextFieldColor}
     */
    color: TextFieldColor;
    static properties: {
        error: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        errorText: {
            type: StringConstructor;
            attribute: string;
        };
        label: {
            type: StringConstructor;
        };
        required: {
            type: BooleanConstructor;
        };
        value: {
            type: StringConstructor;
        };
        prefixText: {
            type: StringConstructor;
            attribute: string;
        };
        suffixText: {
            type: StringConstructor;
            attribute: string;
        };
        hasLeadingIcon: {
            type: BooleanConstructor;
            attribute: string;
        };
        hasTrailingIcon: {
            type: BooleanConstructor;
            attribute: string;
        };
        supportingText: {
            type: StringConstructor;
            attribute: string;
        };
        textDirection: {
            type: StringConstructor;
            attribute: string;
        };
        rows: {
            type: NumberConstructor;
        };
        cols: {
            type: NumberConstructor;
        };
        inputMode: {
            type: StringConstructor;
        };
        max: {
            type: StringConstructor;
        };
        maxLength: {
            type: NumberConstructor;
        };
        min: {
            type: StringConstructor;
        };
        minLength: {
            type: NumberConstructor;
        };
        noSpinner: {
            type: BooleanConstructor;
            attribute: string;
        };
        pattern: {
            type: StringConstructor;
        };
        placeholder: {
            type: StringConstructor;
            reflect: boolean;
        };
        readOnly: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        multiple: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        step: {
            type: StringConstructor;
        };
        type: {
            type: StringConstructor;
            reflect: boolean;
        };
        autocomplete: {
            type: StringConstructor;
            reflect: boolean;
        };
        focused: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        nativeError: {
            type: BooleanConstructor;
            attribute: string;
        };
        nativeErrorText: {
            type: StringConstructor;
            attribute: string;
        };
        dirty: {
            type: BooleanConstructor;
        };
        color: {
            type: StringConstructor;
            reflect: boolean;
        };
    };
    constructor();
    /**
     * Gets or sets the direction in which selection occurred.
     */
    get selectionDirection(): any;
    set selectionDirection(value: any);
    /**
     * Gets or sets the end position or offset of a text selection.
     */
    get selectionEnd(): any;
    set selectionEnd(value: any);
    /**
     * Gets or sets the starting position or offset of a text selection.
     */
    get selectionStart(): any;
    set selectionStart(value: any);
    /**
     * The text field's value as a number.
     */
    get valueAsNumber(): any;
    set valueAsNumber(value: any);
    /**
     * The text field's value as a Date.
     */
    get valueAsDate(): any;
    set valueAsDate(value: any);
    get hasError(): boolean;
    /**
     * Selects all the text in the text field.
     *
     * https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/select
     */
    select(): void;
    setRangeText(...args: any[]): void;
    /**
     * Sets the start and end positions of a selection in the text field.
     *
     * https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/setSelectionRange
     *
     * @param start The offset into the text field for the start of the selection.
     * @param end The offset into the text field for the end of the selection.
     * @param direction The direction in which the selection is performed.
     */
    setSelectionRange(start: any, end: any, direction: any): void;
    /**
     * Decrements the value of a numeric type text field by `step` or `n` `step`
     * number of times.
     *
     * https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/stepDown
     *
     * @param stepDecrement The number of steps to decrement, defaults to 1.
     */
    stepDown(stepDecrement: any): void;
    /**
     * Increments the value of a numeric type text field by `step` or `n` `step`
     * number of times.
     *
     * https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/stepUp
     *
     * @param stepIncrement The number of steps to increment, defaults to 1.
     */
    stepUp(stepIncrement: any): void;
    /**
     * Shows a picker for the text field, such as a color picker or file picker.
     *
     * https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/showPicker
     */
    showPicker(): void;
    /**
     * Reset the text field to its default value.
     */
    reset(): void;
    connectedCallback(): void;
    attributeChangedCallback(attribute: any, newValue: any, oldValue: any): void;
    render(): import("lit-html").TemplateResult<1>;
    updated(changedProperties: any): void;
    handleClick(e: any): void;
    renderField(): import("lit-html").TemplateResult;
    renderLeadingIcon(): import("lit-html").TemplateResult<1>;
    renderTrailingIcon(): import("lit-html").TemplateResult<1>;
    renderDefaultIcon(): typeof nothing | import("lit-html").TemplateResult<1>;
    renderErrorIcon(): import("lit-html").TemplateResult<1>;
    getPickerTriggerLabel(baseLabel: any): any;
    renderDefaultDateIcon(): import("lit-html").TemplateResult<1>;
    renderDefaultDateTimeIcon(): import("lit-html").TemplateResult<1>;
    renderDefaultTimeIcon(): import("lit-html").TemplateResult<1>;
    renderDialog(): typeof nothing | import("lit-html").TemplateResult<1>;
    handleDatePickerRequest(e: any): void;
    handleDateTimePickerRequest(e: any): void;
    handleTimePickerRequest(e: any): void;
    handlePickerConfirm(e: any): void;
    openPickerDialog(): Promise<void>;
    renderInputOrTextarea(): import("lit-html").TemplateResult<1>;
    renderPrefix(): typeof nothing | import("lit-html").TemplateResult<1>;
    renderSuffix(): typeof nothing | import("lit-html").TemplateResult<1>;
    renderAffix(text: any, isSuffix: any): typeof nothing | import("lit-html").TemplateResult<1>;
    getErrorText(): string;
    handleFocusChange(): void;
    handleInput(event: any): void;
    handleKeydown(event: any): Promise<void>;
    redispatchEvent(event: any): void;
    getInputOrTextarea(): Element;
    getInput(): Element;
    handleIconChange(): void;
    [getFormValue](): string;
    formResetCallback(): void;
    formStateRestoreCallback(state: any): void;
    focus(): void;
    [createValidator](): TextFieldValidator;
    [getValidityAnchor](): Element;
    [onReportValidity](invalidEvent: any): void;
    get inputOrTextarea(): Element;
    get field(): Element;
    get leadingIcons(): any;
    get trailingIcons(): any;
    static styles: import("lit").CSSResult[];
}
export declare namespace TextField {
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

import type { MdTextFieldProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-text-field': TextField;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-text-field': MdTextFieldProps;
    }
  }
}
