import { LitElement } from 'lit';
import '../internal/elevation/elevation.js';
import '../buttons/button.js';
import '../buttons/icon-button.js';
import '../icon/icon.js';
/**
 * Programmatic helper to display a Material 3 snackbar.
 *
 * @param {string} message - Message text to display.
 * @param {object} [options]
 * @param {number} [options.duration] - Duration in ms before auto-dismissing (non-actionable only, default 5000ms).
 * @param {object} [options.action] - Optional action button { label, onClick, href }.
 * @param {boolean} [options.showCloseIcon] - Whether to show a close icon button.
 * @param {boolean} [options.stacked] - Whether to stack action below the supporting text.
 * @returns {SnackBar} The created snackbar element.
 */
export declare function snack(message: string, { duration, action, showCloseIcon, stacked }?: {
    duration?: number;
    action?: object;
    showCloseIcon?: boolean;
    stacked?: boolean;
}): SnackBar;
/**
 * Material Design 3 Snackbar component (`<md-snackbar>`).
 *
 * @slot - Default slot for supporting message text.
 * @slot action - Optional action `<md-button>`.
 * @slot icon - Optional close `<md-icon-button>`.
 * @fires open {Event} Dispatched when the snackbar begins opening.
 * @fires opened {Event} Dispatched after the opening transition completes.
 * @fires close {Event} Dispatched when the snackbar begins closing.
 * @fires closed {Event} Dispatched after the closing transition completes.
 * @cssprop [--md-snackbar-bottom=24px] - Distance from the bottom of the viewport.
 * @cssprop --md-snackbar-container-color - Container background color.
 * @cssprop --md-snackbar-supporting-text-color - Message text color.
 * @cssprop --md-snackbar-container-shape - Border radius of the snackbar container.
 */
export declare class SnackBar extends LitElement {
    message: string;
    action: any;
    showCloseIcon: boolean;
    stacked: boolean;
    duration: number;
    _open: boolean;
    _closing: boolean;
    _dismissTimerId: number;
    _openedTimerId: number;
    _closedTimerId: number;
    static styles: import("lit").CSSResult;
    static properties: {
        message: {
            type: StringConstructor;
        };
        action: {
            type: ObjectConstructor;
        };
        showCloseIcon: {
            type: BooleanConstructor;
            attribute: string;
        };
        stacked: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        duration: {
            type: NumberConstructor;
        };
        open: {
            type: BooleanConstructor;
            reflect: boolean;
        };
    };
    constructor();
    get open(): boolean;
    set open(value: boolean);
    get showing(): boolean;
    set showing(val: boolean);
    get hasAction(): boolean;
    get hasCloseIcon(): boolean;
    connectedCallback(): void;
    disconnectedCallback(): void;
    clearTimers(): void;
    render(): import("lit-html").TemplateResult<1>;
    show(): Promise<void>;
    close(): void;
}

import type { MdSnackbarProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-snackbar': SnackBar;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-snackbar': MdSnackbarProps;
    }
  }
}
