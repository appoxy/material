/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import { Validator } from './validator.js';
/**
 * A validator that provides constraint validation that emulates
 * `<input type="checkbox">` validation.
 */
export declare class CheckboxValidator extends Validator {
    checkboxControl: HTMLInputElement;
    computeValidity(state: any): {
        validity: ValidityState;
        validationMessage: string;
    };
    equals(prev: any, next: any): boolean;
    copy({ checked, required }: {
        checked: any;
        required: any;
    }): {
        checked: any;
        required: any;
    };
}
