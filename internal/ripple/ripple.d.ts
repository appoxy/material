import { LitElement } from 'lit';
import { AttachableController } from '../controller/attachable-controller.js';
/**
 * @summary Ripples, also known as state layers, are visual indicators used to
 * communicate the status of a component or interactive element.
 *
 * @description A state layer is a semi-transparent covering on an element that
 * indicates its state. State layers provide a systematic approach to
 * visualizing states by using opacity. A layer can be applied to an entire
 * element or in a circular shape and only one state layer can be applied at a
 * given time.
 *
 * @cssprop --md-ripple-hover-color - Color of the hover state layer.
 * @cssprop --md-ripple-pressed-color - Color of the pressed state layer.
 * @cssprop --md-ripple-hover-opacity - Opacity of the hover state layer.
 * @cssprop --md-ripple-pressed-opacity - Opacity of the pressed state layer.
 * @final
 * @suppress {visibility}
 */
export declare class Ripple extends LitElement {
    /**
     * Disables the ripple.
     */
    disabled: boolean;
    hovered: boolean;
    pressed: boolean;
    rippleSize: string;
    rippleScale: string;
    initialSize: number;
    state: any;
    checkBoundsAfterContextMenu: boolean;
    attachableController: AttachableController;
    rippleStartEvent: any;
    mdRoot: Element;
    growAnimation: Animation;
    static properties: {
        disabled: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        hovered: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        pressed: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        rippleSize: {
            type: StringConstructor;
            reflect: boolean;
        };
        rippleScale: {
            type: StringConstructor;
            reflect: boolean;
        };
    };
    constructor();
    get htmlFor(): any;
    set htmlFor(htmlFor: any);
    get control(): any;
    set control(control: any);
    attach(control: any): void;
    detach(): void;
    connectedCallback(): void;
    render(): import("lit-html").TemplateResult<1>;
    update(changedProps: any): void;
    /**
     * TODO(b/269799771): make private
     * @private only public for slider
     */
    private handlePointerenter;
    /**
     * TODO(b/269799771): make private
     * @private only public for slider
     */
    private handlePointerleave;
    handlePointerup(event: any): void;
    handlePointerdown(event: any): Promise<void>;
    handleClick(): void;
    handlePointercancel(event: any): void;
    handleContextmenu(): void;
    determineRippleSize(): void;
    getNormalizedPointerEventCoords(pointerEvent: any): {
        x: number;
        y: number;
    };
    getTranslationCoordinates(positionEvent: any): {
        startPoint: any;
        endPoint: {
            x: number;
            y: number;
        };
    };
    startPressAnimation(positionEvent: any): void;
    endPressAnimation(): Promise<void>;
    /**
     * Returns `true` if
     *  - the ripple element is enabled
     *  - the pointer is primary for the input type
     *  - the pointer is the pointer that started the interaction, or will start
     * the interaction
     *  - the pointer is a touch, or the pointer state has the primary button
     * held, or the pointer is hovering
     */
    shouldReactToEvent(event: any): boolean;
    /**
     * Check if the event is within the bounds of the element.
     *
     * This is only needed for the "stuck" contextmenu longpress on Chrome.
     */
    inBounds({ x, y }: {
        x: any;
        y: any;
    }): boolean;
    isTouch({ pointerType }: {
        pointerType: any;
    }): boolean;
    /** @private */
    private handleEvent;
    onControlChange(prev: any, next: any): void;
    static styles: import("lit").CSSResult[];
}

import type { MdRippleProps } from '../../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-ripple': Ripple;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-ripple': MdRippleProps;
    }
  }
}
