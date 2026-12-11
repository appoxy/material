/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../internal/focus/focus-ring.js';
import '../internal/ripple/ripple.js';
import { LitElement } from 'lit';
import { createValidator, getValidityAnchor } from '../labs/behaviors/constraint-validation.js';
import { getFormState, getFormValue } from '../labs/behaviors/form-associated.js';
import { CheckboxValidator } from '../labs/behaviors/validators/checkbox-validator.js';
declare const switchBaseClass: import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/constraint-validation.js").ConstraintValidation> & import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/form-associated.js").FormAssociated> & {
    readonly formAssociated: true;
} & import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/element-internals.js").WithElementInternals> & typeof LitElement;
/**
 * Material Design 3 Switch component (`<md-switch>`).
 *
 * @slot on-icon - Custom icon displayed inside the handle when selected.
 * @slot off-icon - Custom icon displayed inside the handle when unselected.
 * @fires input {InputEvent} Fired whenever `selected` changes due to user
 * interaction (bubbles and composed).
 * @fires change {Event} Fired whenever `selected` changes due to user
 * interaction (bubbles).
 * @cssprop --md-switch-track-width - Width of the switch track.
 * @cssprop --md-switch-track-height - Height of the switch track.
 * @cssprop --md-switch-track-shape - Border radius of the switch track.
 * @cssprop --md-switch-selected-track-color - Track background color when selected.
 * @cssprop --md-switch-selected-handle-color - Handle color when selected.
 */
export declare class Switch extends switchBaseClass {
    /**
     * Puts the switch in the selected state and sets the form submission value to
     * the `value` property.
     */
    selected: boolean;
    /**
     * Shows both the selected and deselected icons.
     */
    icons: boolean;
    /**
     * Shows only the selected icon, and not the deselected icon. If `true`,
     * overrides the behavior of the `icons` property.
     */
    showOnlySelectedIcon: boolean;
    /**
     * When true, require the switch to be selected when participating in
     * form submission.
     *
     * https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/checkbox#validation
     */
    required: boolean;
    /**
     * The value associated with this switch on form submission. `null` is
     * submitted when `selected` is `false`.
     */
    value: string;
    static properties: {
        selected: {
            type: BooleanConstructor;
        };
        icons: {
            type: BooleanConstructor;
        };
        showOnlySelectedIcon: {
            type: BooleanConstructor;
            attribute: string;
        };
        required: {
            type: BooleanConstructor;
        };
        value: {
            type: StringConstructor;
        };
    };
    constructor();
    render(): import("lit-html").TemplateResult<1>;
    getRenderClasses(): {
        selected: boolean;
        unselected: boolean;
        disabled: boolean;
    };
    renderHandle(): import("lit-html").TemplateResult<1>;
    renderIcons(): import("lit-html").TemplateResult<1>;
    /**
     * https://fonts.google.com/icons?selected=Material%20Symbols%20Outlined%3Acheck%3AFILL%400%3Bwght%40500%3BGRAD%400%3Bopsz%4024
     */
    renderOnIcon(): import("lit-html").TemplateResult<1>;
    /**
     * https://fonts.google.com/icons?selected=Material%20Symbols%20Outlined%3Aclose%3AFILL%400%3Bwght%40500%3BGRAD%400%3Bopsz%4024
     */
    renderOffIcon(): import("lit-html").TemplateResult<1>;
    renderTouchTarget(): import("lit-html").TemplateResult<1>;
    shouldShowIcons(): boolean;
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
export declare namespace Switch {
    var shadowRootOptions: {
        mode: string;
        delegatesFocus: boolean;
    };
}
export {};

import type { MdSwitchProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-switch': Switch;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-switch': MdSwitchProps;
    }
  }
}
