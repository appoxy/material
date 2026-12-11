import { LitElement } from 'lit';
import '../dialog/dialog.js';
import '../buttons/button.js';
import './date-picker.js';
import './time-picker.js';
export type DateTimePickerType = 'date' | 'time' | 'datetime-local';
/**
 * @typedef {'date' | 'time' | 'datetime-local'} DateTimePickerType
 */
/**
 * Material Design 3 modal dialog hosting date and/or time pickers (`<md-datetime-picker-dialog>`).
 *
 * @fires change {CustomEvent<{value: string}>} Dispatched when the user confirms a new value.
 * @fires confirm {CustomEvent<{value: string}>} Dispatched when the confirm action is activated.
 * @fires cancel {Event} Dispatched when the dialog is canceled.
 * @fires close {Event} Dispatched when the dialog closes.
 */
export declare class DateTimePickerDialog extends LitElement {
    open: boolean;
    value: string;
    /** @type {DateTimePickerType} */
    type: DateTimePickerType;
    min: string;
    max: string;
    format: number;
    _date: string;
    _time: string;
    _valueOnOpen: string;
    _hasOpenSnapshot: boolean;
    _returnFocusEl: Element;
    static properties: {
        open: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        value: {
            type: StringConstructor;
            reflect: boolean;
        };
        type: {
            type: StringConstructor;
            reflect: boolean;
        };
        min: {
            type: StringConstructor;
        };
        max: {
            type: StringConstructor;
        };
        format: {
            type: NumberConstructor;
        };
        _date: {
            state: boolean;
        };
        _time: {
            state: boolean;
        };
    };
    constructor();
    willUpdate(changedProperties: any): void;
    updated(changedProperties: any): void;
    _captureReturnFocus(): void;
    syncInternalState(): void;
    render(): import("lit-html").TemplateResult<1>;
    getHeadline(): "Select Date" | "Select Date and Time" | "Select Time";
    renderPickers(): import("lit-html").TemplateResult<1>;
    handleDateChange(e: any): void;
    handleTimeChange(e: any): void;
    updateValue(): void;
    confirm(): void;
    _revertUncommittedValue(): void;
    handleDialogCancel(e: any): void;
    cancel(): void;
    handleClose(): void;
    handleDialogClosed(): void;
    show(): void;
    close(): void;
    static styles: import("lit").CSSResult;
}

import type { MdDatetimePickerDialogProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-datetime-picker-dialog': DateTimePickerDialog;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-datetime-picker-dialog': MdDatetimePickerDialogProps;
    }
  }
}
