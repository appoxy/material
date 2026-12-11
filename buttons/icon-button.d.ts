import '../internal/focus/focus-ring.js';
import '../internal/ripple/ripple.js';
import { LitElement, nothing } from 'lit';
export declare const iconButtonStyles: import("lit").CSSResult[];
declare const iconButtonBaseClass: import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/element-internals.js").WithElementInternals> & typeof LitElement;
export type IconButtonColor = 'standard' | 'filled' | 'tonal' | 'outlined';
export type IconButtonSize = 'extra-small' | 'small' | 'medium' | 'large' | 'extra-large';
export type IconButtonShape = 'round' | 'square';
export type IconButtonType = 'button' | 'reset' | 'submit';
/**
 * @typedef {'standard' | 'filled' | 'tonal' | 'outlined'} IconButtonColor
 * @typedef {'extra-small' | 'small' | 'medium' | 'large' | 'extra-large'} IconButtonSize
 * @typedef {'round' | 'square'} IconButtonShape
 * @typedef {'button' | 'reset' | 'submit'} IconButtonType
 */
/**
 * A button for rendering icons.
 *
 * @slot - Default slot for the icon.
 * @slot selected - Icon displayed when `toggle` and `selected` are true.
 * @slot badge - Optional `<md-badge>` displayed on the icon button.
 * @fires input {InputEvent} Dispatched when a toggle button toggles --bubbles --composed
 * @fires change {Event} Dispatched when a toggle button toggles --bubbles
 * @cssprop --md-icon-button-container-height - Height of the icon button container.
 * @cssprop --md-icon-button-container-width - Width of the icon button container.
 * @cssprop --md-icon-button-container-shape - Border radius of the icon button container.
 * @cssprop --md-icon-button-icon-size - Icon width and height.
 * @cssprop --md-icon-button-icon-color - Icon color.
 */
export declare class IconButton extends iconButtonBaseClass {
    #private;
    /**
     * Flips the icon if it is in an RTL context at startup.
     */
    flipIconInRtl: boolean;
    /**
     * Sets the underlying `HTMLAnchorElement`'s `href` resource attribute.
     */
    href: string;
    /**
     * Sets the underlying `HTMLAnchorElement`'s `target` attribute.
     */
    target: string;
    /**
     * The `aria-label` of the button when the button is toggleable and selected.
     */
    ariaLabelSelected: string;
    /**
     * When true, the button will toggle between selected and unselected
     * states
     */
    toggle: boolean;
    /**
     * Sets the selected state. When false, displays the default icon. When true,
     * displays the selected icon, or the default icon If no `slot="selected"`
     * icon is provided.
     */
    selected: boolean;
    pressed: boolean;
    /**
     * Accepted values are 'round' (default), 'square'.
     * @type {IconButtonShape}
     */
    shape: IconButtonShape;
    /**
     * The default behavior of the button. May be "button", "reset", or "submit"
     * (default).
     * @type {IconButtonType}
     */
    type: IconButtonType;
    /**
     * The value added to a form with the button's name when the button submits a
     * form.
     */
    value: string;
    flipIcon: boolean;
    /**
     * filled, tonal, outlined, standard
     * @type {IconButtonColor}
     */
    color: IconButtonColor;
    static properties: {
        disabled: {
            type: BooleanConstructor;
            noAccessor: boolean;
        };
        flipIconInRtl: {
            type: BooleanConstructor;
            attribute: string;
        };
        href: {
            type: StringConstructor;
        };
        target: {
            type: StringConstructor;
        };
        ariaLabelSelected: {
            type: StringConstructor;
            attribute: string;
        };
        toggle: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        selected: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        pressed: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        shape: {
            type: StringConstructor;
            reflect: boolean;
        };
        type: {
            type: StringConstructor;
        };
        value: {
            type: StringConstructor;
        };
        flipIcon: {
            type: BooleanConstructor;
        };
        color: {
            type: StringConstructor;
            reflect: boolean;
        };
        size: {
            type: StringConstructor;
            noAccessor: boolean;
        };
    };
    constructor();
    get name(): string;
    set name(name: string);
    get form(): HTMLFormElement;
    get labels(): NodeList;
    get disabled(): boolean;
    set disabled(disabled: boolean);
    formDisabledCallback(disabled: any): void;
    /**
     * extra-small, small, medium, large, extra-large
     * @returns {IconButtonSize}
     */
    get size(): IconButtonSize;
    /**
     * @param {IconButtonSize | ''} size
     */
    set size(size: IconButtonSize | '');
    attributeChangedCallback(name: any, old: any, value: any): void;
    get buttonElement(): Element;
    willUpdate(): void;
    connectedCallback(): void;
    disconnectedCallback(): void;
    handlePress(event: any): void;
    handleRelease(event: any): void;
    render(): import("lit-html").TemplateResult<1>;
    renderOutline(): typeof nothing | import("lit-html").TemplateResult<1>;
    renderButton(ariaLabelValue: any, ariaPressedValue: any): import("lit-html").TemplateResult<1>;
    renderLink(): import("lit-html").TemplateResult<1>;
    getRenderClasses(): {
        'flip-icon': boolean;
    };
    renderIcon(): import("lit-html").TemplateResult<1>;
    renderSelectedIcon(): import("lit-html").TemplateResult<1>;
    renderTouchTarget(): symbol;
    handleClick(event: any): Promise<void>;
    static styles: import("lit").CSSResult[];
}
export declare namespace IconButton {
    var formAssociated: boolean;
    var shadowRootOptions: {
        mode: string;
        delegatesFocus: boolean;
    };
}
export {};

import type { MdIconButtonProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-icon-button': IconButton;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-icon-button': MdIconButtonProps;
    }
  }
}
