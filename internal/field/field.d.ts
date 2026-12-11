import { LitElement, nothing } from 'lit';
/**
 * A field component.
 *
 * @slot - Default slot for the input control.
 * @slot start - Leading content slot.
 * @slot end - Trailing content slot.
 * @slot aria-describedby - Hidden slot for screen-reader supporting text.
 * @cssprop --md-outlined-field-container-shape - Corner radius of the outlined field.
 * @cssprop --md-filled-field-container-color - Container color of the filled field.
 */
export declare class Field extends LitElement {
    /** @type {'outlined' | 'filled'} */
    color: 'outlined' | 'filled';
    disabled: boolean;
    error: boolean;
    focused: boolean;
    label: string;
    populated: boolean;
    required: boolean;
    resizable: boolean;
    supportingText: string;
    errorText: string;
    count: number;
    max: number;
    /**
     * Whether or not the field has leading content.
     */
    hasStart: boolean;
    /**
     * Whether or not the field has trailing content.
     */
    hasEnd: boolean;
    isAnimating: boolean;
    /**
     * When set to true, the error text's `role="alert"` will be removed, then
     * re-added after an animation frame. This will re-announce an error message
     * to screen readers.
     */
    refreshErrorAlert: boolean;
    disableTransitions: boolean;
    labelAnimation: Animation;
    static properties: {
        color: {
            type: StringConstructor;
        };
        disabled: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        error: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        focused: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        label: {
            type: StringConstructor;
        };
        populated: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        required: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        resizable: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        supportingText: {
            type: StringConstructor;
            attribute: string;
        };
        errorText: {
            type: StringConstructor;
            attribute: string;
        };
        count: {
            type: NumberConstructor;
        };
        max: {
            type: NumberConstructor;
        };
        hasStart: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        hasEnd: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        isAnimating: {
            type: BooleanConstructor;
        };
        refreshErrorAlert: {
            type: BooleanConstructor;
        };
        disableTransitions: {
            type: BooleanConstructor;
        };
    };
    constructor();
    get counterText(): string;
    get supportingOrErrorText(): string;
    /**
     * Re-announces the field's error supporting text to screen readers.
     *
     * Error text announces to screen readers anytime it is visible and changes.
     * Use the method to re-announce the message when the text has not changed,
     * but announcement is still needed (such as for `reportValidity()`).
     */
    reannounceError(): void;
    update(props: any): void;
    render(): import("lit-html").TemplateResult<1>;
    renderOutline(floatingLabel: any): import("lit-html").TemplateResult<1>;
    renderBackground(): import("lit-html").TemplateResult<1>;
    renderIndicator(): import("lit-html").TemplateResult<1>;
    updated(changed: any): void;
    renderSupportingText(): typeof nothing | import("lit-html").TemplateResult<1>;
    updateSlottedAriaDescribedBy(): void;
    renderLabel(isFloating: any): typeof nothing | import("lit-html").TemplateResult<1>;
    animateLabelIfNeeded({ wasFocused, wasPopulated }: {
        wasFocused: any;
        wasPopulated: any;
    }): void;
    getLabelKeyframes(): {
        transform: string;
        width: string;
    }[];
    getSurfacePositionClientRect(): DOMRect;
    get slottedAriaDescribedBy(): any;
    get floatingLabelEl(): Element;
    get restingLabelEl(): Element;
    get containerEl(): Element;
    static styles: import("lit").CSSResult[];
}

import type { MdFieldProps } from '../../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-field': Field;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-field': MdFieldProps;
    }
  }
}
