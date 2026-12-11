import { LitElement } from 'lit';
import '../internal/elevation/elevation.js';
import '../internal/focus/focus-ring.js';
import '../internal/ripple/ripple.js';
declare const buttonBaseClass: import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/element-internals.js").WithElementInternals> & typeof LitElement;
export type ButtonSize = 'extra-small' | 'small' | 'medium' | 'large' | 'extra-large';
export type ButtonShape = 'round' | 'square';
export type ButtonColor = 'outlined' | 'filled' | 'elevated' | 'tonal' | 'text';
export type ButtonType = 'button' | 'reset' | 'submit';
/**
 * @typedef {'extra-small' | 'small' | 'medium' | 'large' | 'extra-large'} ButtonSize
 * @typedef {'round' | 'square'} ButtonShape
 * @typedef {'outlined' | 'filled' | 'elevated' | 'tonal' | 'text'} ButtonColor
 * @typedef {'button' | 'reset' | 'submit'} ButtonType
 */
/**
 * A material 3 expressive button component.
 *
 * https://m3.material.io/components/buttons/overview
 *
 * @slot - Default slot for the button label text.
 * @slot icon - Optional icon displayed before or after the label.
 * @fires {Event} change - Fired when a toggle button's `selected` state changes.
 * @cssprop --md-button-container-color - Container background color.
 * @cssprop --md-button-container-height - Height of the button container.
 * @cssprop --md-button-container-shape - Border radius of the button container.
 * @cssprop --md-button-label-text-color - Label text color.
 * @cssprop --md-button-icon-color - Icon color.
 * @cssprop --md-button-icon-size - Icon width and height.
 */
export declare class Button extends buttonBaseClass {
    #private;
    /**
     * Accepted values are 'round' (default), 'square'.
     * @type {ButtonShape}
     */
    shape: ButtonShape;
    /**
     * Accepted values are 'outlined', 'filled' (default), 'elevated', 'tonal', 'text'
     * @type {ButtonColor}
     */
    color: ButtonColor;
    pressed: boolean;
    /**
     * The URL that the link button points to.
     * @type {string}
     */
    href: string;
    /**
     * Where to display the linked `href` URL for a link button. Common options
     * include `_blank` to open in a new tab.
     * @type {string}
     */
    target: string;
    /**
     * Whether to render the icon at the inline end of the label rather than the
     * inline start.
     *
     * _Note:_ Link buttons cannot have trailing icons.
     * @type {boolean}
     */
    trailingIcon: boolean;
    /**
     * Whether to display the icon or not.
     * @type {boolean}
     */
    hasIcon: boolean;
    /**
     * The default behavior of the button. May be "button", "reset", or "submit"
     * (default).
     * @type {ButtonType}
     */
    type: ButtonType;
    /**
     * The value added to a form with the button's name when the button submits a
     * form.
     */
    value: string;
    /**
     * Whether or not the toggle button is selected.
     */
    selected: boolean;
    /**
     * Set to turn this into a toggle button.
     */
    toggle: boolean;
    /**
     * Whether to show a checkmark icon when selected.
     */
    checkmark: boolean;
    handleActivationClick: (event: any) => void;
    static formAssociated: boolean;
    static shadowRootOptions: {
        clonable?: boolean;
        customElementRegistry?: CustomElementRegistry | null;
        mode: ShadowRootMode;
        serializable?: boolean;
        slotAssignment?: SlotAssignmentMode;
        delegatesFocus: boolean;
    };
    renderElevationOrOutline(): import("lit-html").TemplateResult<1>;
    static properties: {
        size: {
            type: StringConstructor;
            noAccessor: boolean;
        };
        shape: {
            type: StringConstructor;
            reflect: boolean;
        };
        color: {
            type: StringConstructor;
            reflect: boolean;
        };
        pressed: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        disabled: {
            type: BooleanConstructor;
            noAccessor: boolean;
        };
        href: {
            type: StringConstructor;
        };
        target: {
            type: StringConstructor;
        };
        trailingIcon: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        hasIcon: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        type: {
            type: StringConstructor;
        };
        value: {
            type: StringConstructor;
        };
        selected: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        toggle: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        checkmark: {
            type: BooleanConstructor;
            reflect: boolean;
        };
    };
    get name(): string;
    set name(name: string);
    get form(): HTMLFormElement;
    get labels(): NodeList;
    get disabled(): boolean;
    set disabled(disabled: boolean);
    formDisabledCallback(disabled: any): void;
    /**
     * Accepted values are 'small' (default), 'extra-small', 'medium', 'large', 'extra-large'.
     * @returns {ButtonSize}
     */
    get size(): ButtonSize;
    /**
     * @param {ButtonSize | ''} size
     */
    set size(size: ButtonSize | '');
    attributeChangedCallback(name: any, old: any, value: any): void;
    get buttonElement(): Element;
    constructor();
    connectedCallback(): void;
    disconnectedCallback(): void;
    focus(): void;
    blur(): void;
    get classes(): {
        pressed: boolean;
        disabled: boolean;
    };
    render(): import("lit-html").TemplateResult<1>;
    handlePress(event: any): void;
    handleRelease(event: any): void;
    handleClick(): void;
    renderButton(): import("lit-html").TemplateResult<1>;
    renderLink(): import("lit-html").TemplateResult<1>;
    renderContent(): import("lit-html").TemplateResult<1>;
    handleSlotChange(): void;
    static styles: import("lit").CSSResult[];
}
export declare const buttonStyles: import("lit").CSSResult[];
export {};

import type { MdButtonProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-button': Button;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-button': MdButtonProps;
    }
  }
}
