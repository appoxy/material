import '../internal/focus/focus-ring.js';
import '../internal/ripple/ripple.js';
import { LitElement } from 'lit';
import { createValidator, getValidityAnchor } from '../labs/behaviors/constraint-validation.js';
import { getFormState } from '../labs/behaviors/form-associated.js';
import { Validator } from '../labs/behaviors/validators/validator.js';
/**
 * A validator that provides constraint validation that emulates
 * `<input type="radio">` validation.
 */
export declare class RadioValidator extends Validator {
    radioElement: HTMLInputElement;
    computeValidity(states: any): {
        validity: {
            valueMissing: boolean;
        };
        validationMessage: string;
    };
    equals(prevGroup: any, nextGroup: any): boolean;
    copy(states: any): any;
}
declare const radioBaseClass: import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/constraint-validation.js").ConstraintValidation> & import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/form-associated.js").FormAssociated> & {
    readonly formAssociated: true;
} & import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/element-internals.js").WithElementInternals> & typeof LitElement;
/**
 * A `ReactiveController` that provides root node-scoped single selection for
 * elements, similar to native `<input type="radio">` selection.
 *
 * To use, elements should add the controller and call
 * `selectionController.handleCheckedChange()` in a getter/setter. This must
 * be synchronous to match native behavior.
 *
 * @example
 * const CHECKED = Symbol('checked');
 *
 * class MyToggle extends LitElement {
 *   get checked() { return this[CHECKED]; }
 *   set checked(checked: boolean) {
 *     const oldValue = this.checked;
 *     if (oldValue === checked) {
 *       return;
 *     }
 *
 *     this[CHECKED] = checked;
 *     this.selectionController.handleCheckedChange();
 *     this.requestUpdate('checked', oldValue);
 *   }
 *
 *   [CHECKED] = false;
 *
 *   private selectionController = new SingleSelectionController(this);
 *
 *   constructor() {
 *     super();
 *     this.addController(this.selectionController);
 *   }
 * }
 */
export declare class SingleSelectionController {
    host: any;
    focused: boolean;
    root: any;
    handleFocusIn: () => void;
    handleFocusOut: () => void;
    /**
     * Handles arrow key events from the host. Using the arrow keys will
     * select and check the next or previous sibling with the host's
     * `name` attribute.
     */
    handleKeyDown: (event: any) => void;
    /**
     * All single selection elements in the host element's root with the same
     * `name` attribute, including the host element.
     */
    get controls(): any[];
    constructor(host: any);
    hostConnected(): void;
    hostDisconnected(): void;
    /**
     * Should be called whenever the host's `checked` property changes
     * synchronously.
     */
    handleCheckedChange(): void;
    uncheckSiblings(): void;
    /**
     * Updates the `tabindex` of the host and its siblings.
     */
    updateTabIndices(): void;
}
/**
 * A radio component.
 *
 * @fires input {InputEvent} Dispatched when the value changes from user
 * interaction. --bubbles
 * @fires change {Event} Dispatched when the value changes from user
 * interaction. --bubbles --composed
 * @cssprop --md-radio-icon-size - Width and height of the radio icon.
 * @cssprop --md-radio-icon-color - Unselected radio outline color.
 * @cssprop --md-radio-selected-icon-color - Selected radio icon color.
 */
export declare class Radio extends radioBaseClass {
    maskId: string;
    /**
     * Whether or not the radio is required. If any radio is required in a group,
     * all radios are implicitly required.
     */
    required: boolean;
    /**
     * The element value to use in form submission when checked.
     */
    value: string;
    selectionController: SingleSelectionController;
    static properties: {
        checked: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        required: {
            type: BooleanConstructor;
        };
        value: {
            type: StringConstructor;
        };
    };
    /**
     * Whether or not the radio is selected.
     */
    get checked(): any;
    set checked(checked: any);
    constructor();
    attributeChangedCallback(name: any, old: any, value: any): void;
    render(): import("lit-html").TemplateResult<1>;
    updated(changed: any): void;
    handleClick(event: any): Promise<void>;
    handleKeydown(event: any): Promise<void>;
    [getFormState](): string;
    formResetCallback(): void;
    formStateRestoreCallback(state: any): void;
    [createValidator](): RadioValidator;
    get container(): Element;
    [getValidityAnchor](): Element;
    static styles: import("lit").CSSResult[];
}
export {};

import type { MdRadioProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-radio': Radio;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-radio': MdRadioProps;
    }
  }
}
