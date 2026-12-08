import '../internal/elevation/elevation.js';
import '../internal/focus/focus-ring.js';
import '../internal/ripple/ripple.js';
import { LitElement } from 'lit';
export type FabSize = 'small' | 'medium' | 'large';
export type FabVariant = 'surface' | 'primary' | 'secondary' | 'tertiary';
/**
 * @typedef {'small' | 'medium' | 'large'} FabSize
 * @typedef {'surface' | 'primary' | 'secondary' | 'tertiary'} FabVariant
 */
/**
 * @summary Floating action buttons (FABs) help people take primary actions.
 * They’re used to represent the most important action on a screen, such as
 * Create or Reply.
 *
 * @slot icon - The icon to display inside the FAB.
 * @cssprop --md-fab-container-color - Container background color.
 * @cssprop --md-fab-container-elevation - Container elevation level.
 * @cssprop --md-fab-container-height - Container height.
 * @cssprop --md-fab-container-width - Container width.
 * @cssprop --md-fab-container-shape - Container border radius.
 * @cssprop --md-fab-icon-color - Icon color.
 * @cssprop --md-fab-icon-size - Icon width and height.
 * @final
 * @suppress {visibility}
 */
export declare class Fab extends LitElement {
    /**
     * The size of the FAB.
     * @type {FabSize}
     */
    size: FabSize;
    /**
     * The text to display on the FAB.
     */
    label: string;
    /**
     * Lowers the FAB's elevation.
     */
    lowered: boolean;
    /**
     * Sets the underlying `HTMLAnchorElement`'s `href` resource attribute.
     */
    href: string;
    /**
     * Sets target if href is set.
     */
    target: string;
    /**
     * This will allow the fab to expand and use the label
     */
    extended: boolean;
    /**
     * The FAB color variant to render.
     * @type {FabVariant}
     */
    variant: FabVariant;
    static properties: {
        size: {
            type: StringConstructor;
            reflect: boolean;
        };
        label: {
            type: StringConstructor;
        };
        lowered: {
            type: BooleanConstructor;
        };
        href: {
            type: StringConstructor;
        };
        target: {
            type: StringConstructor;
        };
        extended: {
            type: BooleanConstructor;
        };
        variant: {
            type: StringConstructor;
            reflect: boolean;
        };
    };
    constructor();
    render(): import("lit-html").TemplateResult;
    getRenderClassesExtended(): {
        primary: boolean;
        secondary: boolean;
        tertiary: boolean;
        small: boolean;
        lowered: boolean;
        medium: boolean;
        large: boolean;
        extended: boolean;
    };
    getRenderClassesRegular(): {
        primary: boolean;
        secondary: boolean;
        tertiary: boolean;
        lowered: boolean;
        small: boolean;
        medium: boolean;
        large: boolean;
        extended: boolean;
    };
    getRenderClasses(): {
        lowered: boolean;
        small: boolean;
        medium: boolean;
        large: boolean;
        extended: boolean;
    };
    renderTouchTarget(): import("lit-html").TemplateResult<1>;
    renderLabel(): "" | import("lit-html").TemplateResult<1>;
    renderIcon(): import("lit-html").TemplateResult<1>;
    renderLink(): import("lit-html").TemplateResult<1>;
    static styles: import("lit").CSSResult[];
}

import type { MdFabProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-fab': Fab;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-fab': MdFabProps;
    }
  }
}
