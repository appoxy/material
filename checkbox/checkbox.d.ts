import '../internal/focus/focus-ring.js';
import '../internal/ripple/ripple.js';
import { LitElement } from 'lit';
import { createValidator, getValidityAnchor } from '../labs/behaviors/constraint-validation.js';
import { getFormState, getFormValue } from '../labs/behaviors/form-associated.js';
import { CheckboxValidator } from '../labs/behaviors/validators/checkbox-validator.js';
declare const checkboxBaseClass: import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/constraint-validation.js").ConstraintValidation> & import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/form-associated.js").FormAssociated> & {
    readonly formAssociated: true;
} & import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/element-internals.js").WithElementInternals> & typeof LitElement;
/**
 * A checkbox component.
 *
 *
 * @fires change {Event} The native `change` event on
 * [`<input>`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/change_event)
 * --bubbles
 * @fires input {InputEvent} The native `input` event on
 * [`<input>`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/input_event)
 * --bubbles --composed
 * @cssprop --md-checkbox-container-shape - Border radius of the checkbox container.
 * @cssprop --md-checkbox-container-size - Width and height of the checkbox container.
 * @cssprop --md-checkbox-outline-color - Outline color when unselected.
 * @cssprop --md-checkbox-selected-container-color - Container color when checked.
 * @cssprop --md-checkbox-selected-icon-color - Checkmark icon color when checked.
 */
export declare class Checkbox extends checkboxBaseClass {
    /**
     * Whether or not the checkbox is selected.
     */
    checked: boolean;
    /**
     * Whether or not the checkbox is indeterminate.
     *
     * https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/checkbox#indeterminate_state_checkboxes
     */
    indeterminate: boolean;
    /**
     * When true, require the checkbox to be selected when participating in
     * form submission.
     *
     * https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/checkbox#validation
     */
    required: boolean;
    /**
     * The value of the checkbox that is submitted with a form when selected.
     *
     * https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/checkbox#value
     */
    value: string;
    prevChecked: boolean;
    prevDisabled: boolean;
    prevIndeterminate: boolean;
    static properties: {
        checked: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        indeterminate: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        required: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        value: {
            type: StringConstructor;
        };
        prevChecked: {
            type: BooleanConstructor;
        };
        prevDisabled: {
            type: BooleanConstructor;
        };
        prevIndeterminate: {
            type: BooleanConstructor;
        };
    };
    constructor();
    update(changed: any): void;
    render(): import("lit-html").TemplateResult<1>;
    handleInput(event: any): void;
    handleChange(event: any): void;
    [getFormValue](): string;
    [getFormState](): string;
    formResetCallback(): void;
    formStateRestoreCallback(state: any): void;
    [createValidator](): CheckboxValidator;
    get input(): Element;
    [getValidityAnchor](): Element;
    static styles: import("lit").CSSResult[];
}
export declare namespace Checkbox {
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

import type { MdCheckboxProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-checkbox': Checkbox;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-checkbox': MdCheckboxProps;
    }
  }
}
