import { LitElement } from 'lit';
import '../icon/icon.js';
import '../buttons/icon-button.js';
/**
 * Material Design 3 Date Picker component (`<md-date-picker>`).
 *
 * @slot actions - Optional custom footer action buttons.
 * @fires input {Event} Dispatched when the selected date changes.
 * @fires change {Event} Dispatched when the selected date is committed.
 */
export declare class DatePicker extends LitElement {
    value: string;
    displayDate: Date;
    view: string;
    hideHeader: boolean;
    _focusedDate: any;
    _focusedMonth: any;
    _focusedYear: any;
    static properties: {
        value: {
            type: StringConstructor;
            reflect: boolean;
        };
        min: {
            type: StringConstructor;
        };
        max: {
            type: StringConstructor;
        };
        open: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        displayDate: {
            state: boolean;
        };
        view: {
            state: boolean;
        };
        hideHeader: {
            type: BooleanConstructor;
            attribute: string;
        };
        _focusedDate: {
            state: boolean;
        };
        _focusedMonth: {
            state: boolean;
        };
        _focusedYear: {
            state: boolean;
        };
    };
    constructor();
    updated(changedProperties: any): void;
    get _displayDate(): Date;
    _parseDate(value: any): Date;
    resetView(value?: string): void;
    _scrollSelectedYearIntoView(): void;
    _scrollYearElementIntoView(targetEl: any): void;
    _focusActiveCell(): void;
    render(): import("lit-html").TemplateResult<1>;
    renderHeader(): import("lit-html").TemplateResult<1>;
    renderContent(): import("lit-html").TemplateResult<1>;
    renderControls(): import("lit-html").TemplateResult<1>;
    _getActiveDayOfMonth(year: any, month: any, totalDays: any): any;
    renderCalendar(): import("lit-html").TemplateResult<1>;
    _getActiveMonth(year: any): any;
    renderMonthList(): import("lit-html").TemplateResult<1>;
    _getYearRange(): {
        startYear: number;
        endYear: number;
    };
    _getActiveYear(startYear: any, endYear: any): number;
    renderYearList(): import("lit-html").TemplateResult<1>;
    renderActions(): import("lit-html").TemplateResult<1>;
    _clampDateToBounds(date: any): any;
    _shiftMonthClamped(date: any, deltaMonths: any): Date;
    _handleCalendarKeydown(e: any): Promise<void>;
    _handleMonthKeydown(e: any): Promise<void>;
    _handleYearKeydown(e: any): Promise<void>;
    toggleView(): Promise<void>;
    toggleYearView(): Promise<void>;
    toggleMonthView(): Promise<void>;
    prevMonth(): void;
    nextMonth(): void;
    selectDate(date: any): void;
    _syncFocusedDateToMonth(year: any, month: any): void;
    selectMonth(month: any): Promise<void>;
    selectYear(year: any): Promise<void>;
    formatDate(date: any): string;
    isToday(date: any): boolean;
    isMonthDisabled(year: any, month: any): boolean;
    isDateDisabled(date: any): boolean;
    static styles: import("lit").CSSResult;
}

import type { MdDatePickerProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-date-picker': DatePicker;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-date-picker': MdDatePickerProps;
    }
  }
}
