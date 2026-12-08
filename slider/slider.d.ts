/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../internal/elevation/elevation.js';
import '../internal/focus/focus-ring.js';
import '../internal/ripple/ripple.js';
import { LitElement } from 'lit';
import { getFormValue } from '../labs/behaviors/form-associated.js';
declare const sliderBaseClass: import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/form-associated.js").FormAssociated> & {
    readonly formAssociated: true;
} & import("../labs/behaviors/element-internals.js").MixinConstructor<import("../labs/behaviors/element-internals.js").WithElementInternals> & typeof LitElement;
/**
 * Slider component.
 *
 *
 * @fires change {Event} The native `change` event on
 * [`<input>`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/change_event)
 * --bubbles
 * @fires input {InputEvent} The native `input` event on
 * [`<input>`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/input_event)
 * --bubbles --composed
 * @cssprop --md-slider-active-track-color - Color of the active slider track.
 * @cssprop --md-slider-inactive-track-color - Color of the inactive slider track.
 * @cssprop --md-slider-handle-color - Color of the slider handle.
 * @cssprop --md-slider-label-container-color - Background color of the value label tooltip.
 */
export declare class Slider extends sliderBaseClass {
    /**
     * The slider minimum value
     */
    min: number;
    /**
     * The slider maximum value
     */
    max: number;
    /**
     * An optional label for the slider's value displayed when range is
     * false; if not set, the label is the value itself.
     */
    valueLabel: string;
    /**
     * An optional label for the slider's start value displayed when
     * range is true; if not set, the label is the valueStart itself.
     */
    valueLabelStart: string;
    /**
     * An optional label for the slider's end value displayed when
     * range is true; if not set, the label is the valueEnd itself.
     */
    valueLabelEnd: string;
    /**
     * Aria label for the slider's start handle displayed when
     * range is true.
     */
    ariaLabelStart: string;
    /**
     * Aria value text for the slider's start value displayed when
     * range is true.
     */
    ariaValueTextStart: string;
    /**
     * Aria label for the slider's end handle displayed when
     * range is true.
     */
    ariaLabelEnd: string;
    /**
     * Aria value text for the slider's end value displayed when
     * range is true.
     */
    ariaValueTextEnd: string;
    /**
     * The step between values.
     */
    step: number;
    /**
     * Whether or not to show tick marks.
     */
    ticks: boolean;
    /**
     * Whether or not to show a value label when activated.
     */
    labeled: boolean;
    /**
     * Whether or not to show a value range. When false, the slider displays
     * a slideable handle for the value property; when true, it displays
     * slideable handles for the valueStart and valueEnd properties.
     */
    range: boolean;
    handleStartHover: boolean;
    handleEndHover: boolean;
    startOnTop: boolean;
    handlesOverlapping: boolean;
    ripplePointerId: number;
    isRedispatchingEvent: boolean;
    renderValueStart: any;
    renderValueEnd: any;
    valueStart: any;
    valueEnd: any;
    value: any;
    action: {
        canFlip: boolean;
        flipped: boolean;
        target: any;
        fixed: Element;
        values: Map<any, any>;
    };
    static properties: {
        /**
         * The slider minimum value
         */
        min: {
            type: NumberConstructor;
        };
        /**
         * The slider maximum value
         */
        max: {
            type: NumberConstructor;
        };
        value: {
            type: NumberConstructor;
        };
        valueStart: {
            type: NumberConstructor;
            attribute: string;
        };
        valueEnd: {
            type: NumberConstructor;
            attribute: string;
        };
        valueLabel: {
            type: StringConstructor;
            attribute: string;
        };
        valueLabelStart: {
            type: StringConstructor;
            attribute: string;
        };
        valueLabelEnd: {
            type: StringConstructor;
            attribute: string;
        };
        ariaLabelStart: {
            type: StringConstructor;
            attribute: string;
        };
        ariaValueTextStart: {
            type: StringConstructor;
            attribute: string;
        };
        ariaLabelEnd: {
            type: StringConstructor;
            attribute: string;
        };
        ariaValueTextEnd: {
            type: StringConstructor;
            attribute: string;
        };
        step: {
            type: NumberConstructor;
        };
        ticks: {
            type: BooleanConstructor;
        };
        labeled: {
            type: BooleanConstructor;
        };
        range: {
            type: BooleanConstructor;
        };
        handleStartHover: {
            state: boolean;
        };
        handleEndHover: {
            state: boolean;
        };
    };
    /**
     * The HTML name to use in form submission for a range slider's starting
     * value. Use `name` instead if both the start and end values should use the
     * same name.
     */
    get nameStart(): string;
    set nameStart(name: string);
    /**
     * The HTML name to use in form submission for a range slider's ending value.
     * Use `name` instead if both the start and end values should use the same
     * name.
     */
    get nameEnd(): string;
    set nameEnd(name: string);
    get inputStart(): Element;
    get handleStart(): Element;
    get inputEnd(): Element;
    get handleEnd(): Element;
    get rippleStart(): Promise<Element>;
    get rippleEnd(): Promise<Element>;
    get renderAriaLabelStart(): string;
    get renderAriaValueTextStart(): string;
    get renderAriaLabelEnd(): string;
    get renderAriaValueTextEnd(): string;
    constructor();
    focus(): void;
    willUpdate(changed: any): void;
    updated(changed: any): void;
    render(): import("lit-html").TemplateResult<1>;
    renderTrack(): import("lit-html").TemplateResult<1>;
    renderLabel(value: any): import("lit-html").TemplateResult<1>;
    renderHandle({ start, hover, label }: {
        hover: any;
        label: any;
        start: any;
    }): import("lit-html").TemplateResult<1>;
    renderInput({ start, value, ariaLabel, ariaValueText, ariaMin, ariaMax }: {
        ariaLabel: any;
        ariaMax: any;
        ariaMin: any;
        ariaValueText: any;
        start: any;
        value: any;
    }): import("lit-html").TemplateResult<1>;
    toggleRippleHover(ripple: any, hovering: any): Promise<void>;
    handleFocus(event: any): void;
    startAction(event: any): void;
    finishAction(event: any): void;
    handleKeydown(event: any): void;
    handleKeyup(event: any): void;
    handleDown(event: any): void;
    handleUp(event: any): Promise<void>;
    /**
     * The move handler tracks handle hovering to facilitate proper ripple
     * behavior on the slider handle. This is needed because user interaction with
     * the native input is leveraged to position the handle. Because the separate
     * displayed handle element has pointer events disabled (to allow interaction
     * with the input) and the input's handle is a pseudo-element, neither can be
     * the ripple's interactive element. Therefore the input is the ripple's
     * interactive element and has a `ripple` directive; however the ripple
     * is gated on the handle being hovered. In addition, because the ripple
     * hover state is being specially handled, it must be triggered independent
     * of the directive. This is done based on the hover state when the
     * slider is updated.
     */
    handleMove(event: any): void;
    handleEnter(event: any): void;
    handleLeave(): void;
    updateOnTop(input: any): void;
    needsClamping(): boolean;
    isActionFlipped(): boolean;
    flipAction(): boolean;
    clampAction(): boolean;
    handleInput(event: any): void;
    handleChange(event: any): void;
    [getFormValue](): string | FormData;
    formResetCallback(): void;
    formStateRestoreCallback(state: any): void;
    static styles: import("lit").CSSResult[];
}
export declare namespace Slider {
    var shadowRootOptions: {
        clonable?: boolean;
        customElementRegistry?: CustomElementRegistry | null;
        mode: ShadowRootMode;
        serializable?: boolean;
        slotAssignment?: SlotAssignmentMode;
        delegatesFocus: boolean;
    };
}
export {};

import type { MdSliderProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-slider': Slider;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-slider': MdSliderProps;
    }
  }
}
