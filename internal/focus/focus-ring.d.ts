import { LitElement } from 'lit';
import { AttachableController } from '../controller/attachable-controller.js';
/**
 * A focus ring component.
 *
 * @cssprop --md-focus-ring-color - Color of the focus ring.
 * @cssprop --md-focus-ring-shape - Corner radius of the focus ring.
 * @cssprop --md-focus-ring-duration - Animation duration of the focus ring.
 * @cssprop --md-focus-ring-outward-offset - Outward offset of the focus ring.
 * @cssprop --md-focus-ring-inward-offset - Inward offset of the focus ring.
 * @cssprop --md-focus-ring-width - Resting width of the focus ring.
 * @cssprop --md-focus-ring-active-width - Active animated width of the focus ring.
 * @fires visibility-changed {Event} Fired whenever `visible` changes.
 */
export declare class FocusRing extends LitElement {
    /**
     * Makes the focus ring visible.
     */
    visible: boolean;
    /**
     * Makes the focus ring animate inwards instead of outwards.
     */
    inward: boolean;
    attachableController: AttachableController;
    static properties: {
        visible: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        inward: {
            type: BooleanConstructor;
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
    /** @private */
    private handleEvent;
    onControlChange(prev: any, next: any): void;
    update(changed: any): void;
    static styles: import("lit").CSSResult[];
}

import type { MdFocusRingProps } from '../../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-focus-ring': FocusRing;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-focus-ring': MdFocusRingProps;
    }
  }
}
