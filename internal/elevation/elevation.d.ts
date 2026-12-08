import { LitElement } from 'lit';
/**
 * A component for elevation.
 *
 * @cssprop --md-elevation-level - Elevation level from 0 to 5.
 * @cssprop --md-elevation-shadow-color - Color of the elevation shadow.
 */
export declare class Elevation extends LitElement {
    connectedCallback(): void;
    render(): import("lit-html").TemplateResult<1>;
    static styles: import("lit").CSSResult[];
}

import type { MdElevationProps } from '../../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-elevation': Elevation;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-elevation': MdElevationProps;
    }
  }
}
