import { LitElement, nothing } from 'lit';
import '../icon/icon.js';
import '../buttons/icon-button.js';
export declare function ensureTextFieldDep(): any;
export type TimePickerInputMode = 'dial' | 'input';
/**
 * @typedef {'dial' | 'input'} TimePickerInputMode
 */
/**
 * Material Design 3 Time Picker component (`<md-time-picker>`).
 *
 * @slot actions - Optional custom footer action buttons.
 * @fires input {Event} Dispatched when the selected time changes.
 * @fires change {Event} Dispatched when the selected time is committed.
 */
export declare class TimePicker extends LitElement {
    value: string;
    /** @type {12 | 24} */
    format: 12 | 24;
    /** @type {TimePickerInputMode} */
    inputMode: TimePickerInputMode;
    view: string;
    period: string;
    _hourInput: string;
    _minuteInput: string;
    _hourError: boolean;
    _minuteError: boolean;
    _suppressInputSync: boolean;
    _isDragging: boolean;
    static properties: {
        value: {
            type: StringConstructor;
            reflect: boolean;
        };
        format: {
            type: NumberConstructor;
        };
        inputMode: {
            type: StringConstructor;
            attribute: string;
        };
        view: {
            state: boolean;
        };
        period: {
            state: boolean;
        };
        _hourInput: {
            state: boolean;
        };
        _minuteInput: {
            state: boolean;
        };
        _hourError: {
            state: boolean;
        };
        _minuteError: {
            state: boolean;
        };
    };
    constructor();
    get _is24Hour(): boolean;
    updated(changedProperties: any): void;
    resetView(value?: string): void;
    validateInputs(): boolean;
    syncFromValue(): void;
    _getDisplayHour(h: any): any;
    get _parsedTime(): {
        h: number;
        m: number;
    };
    render(): import("lit-html").TemplateResult<1>;
    renderPeriodSelector(): typeof nothing | import("lit-html").TemplateResult<1>;
    renderHeader(): import("lit-html").TemplateResult<1>;
    renderInputMode(): import("lit-html").TemplateResult<1>;
    renderClock(): import("lit-html").TemplateResult<1>;
    getHourNumbers(): any[];
    getMinuteNumbers(): any[];
    getHandRadius(): 64 | 100;
    getHandRotation(): number;
    renderActions(): import("lit-html").TemplateResult<1>;
    toggleInputMode(): Promise<void>;
    _hour12To24(hour12: any, period?: string): any;
    _parseHourString(rawValue: any): any;
    _parseMinuteString(rawValue: any): number;
    handleHourInput(e: any): void;
    handleHourChange(e: any): void;
    handleHourBlur(): void;
    handleMinuteInput(e: any): void;
    handleMinuteChange(e: any): void;
    handleMinuteBlur(): void;
    handleTimePartKeydown(e: any, part: any): void;
    handleClockKeydown(e: any): void;
    _stepTime(part: any, delta: any): void;
    setPeriod(p: any): void;
    updateValue(h: any, m: any): void;
    handlePointerDown(e: any): void;
    handlePointerMove(e: any): void;
    handlePointerUp(e: any): void;
    setClockTimeFromEvent(e: any): void;
    static styles: import("lit").CSSResult;
}

import type { MdTimePickerProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-time-picker': TimePicker;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-time-picker': MdTimePickerProps;
    }
  }
}
