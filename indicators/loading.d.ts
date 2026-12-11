import { LitElement } from 'lit';
declare class Spring {
    k: any;
    c: number;
    pos: number;
    vel: number;
    target: number;
    constructor(stiffness: any, dampingRatio: any);
    step(dt: any): void;
    reset(): void;
}
declare class M3Animator {
    morphTarget: number;
    fraction: number;
    elapsed: number;
    lastTs: number;
    prevCycle: number;
    speed: number;
    paused: boolean;
    rotation: number;
    morph: number;
    spring: Spring;
    constructor(stiffness?: number, damping?: number);
    update(ts: any): void;
    reset(): void;
}
/**
 * Material Design 3 Expressive morphing shape loading indicator (`<md-loading>`).
 *
 * @cssprop [--md-loading-size=48px] - Width and height of the loading indicator.
 * @cssprop --md-loading-indicator-color - Shape indicator color.
 * @cssprop --md-loading-contained-indicator-color - Indicator color when `contained` is true.
 * @cssprop --md-loading-container-color - Circular background container color when `contained` is true.
 */
export declare class Loading extends LitElement {
    _explicitSize: any;
    _cssSize: number;
    color: string;
    contained: boolean;
    containerColor: string;
    speed: number;
    paused: boolean;
    sizeRatio: number;
    rafId: number;
    ctx: any;
    animator: M3Animator;
    resolvedColor: string;
    resolvedContainerColor: string;
    frameCount: number;
    _connected: boolean;
    _listeningContentVisibility: boolean;
    _cvSkipped: boolean;
    _ioOffscreen: boolean;
    _isOffscreen: boolean;
    _onContentVisibilityChange: (e: any) => void;
    static styles: import("lit").CSSResult;
    static properties: {
        size: {
            type: NumberConstructor;
            noAccessor: boolean;
        };
        color: {
            type: StringConstructor;
        };
        contained: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        containerColor: {
            type: StringConstructor;
            attribute: string;
        };
        speed: {
            type: NumberConstructor;
        };
        paused: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        sizeRatio: {
            type: NumberConstructor;
            attribute: string;
        };
    };
    constructor();
    get size(): any;
    set size(value: any);
    render(): import("lit-html").TemplateResult<1>;
    _defaultIndicatorColor(): "var(--md-loading-contained-indicator-color, var(--md-loading-indicator-color, var(--md-sys-color-on-primary-container, #21005d)))" | "var(--md-loading-indicator-color, var(--md-sys-color-primary, #6750a4))";
    _defaultContainerColor(): string;
    updateResolvedColors(): void;
    _drawCurrentFrame(): void;
    _syncCanvasSize(): void;
    _onIntersection(isIntersecting: any): void;
    _stepFrame(ts: any, reduced: any): void;
    startAnimation(): void;
    stopAnimation(): void;
    _syncResizeObserver(): void;
    connectedCallback(): void;
    disconnectedCallback(): void;
    firstUpdated(): void;
    updated(changedProperties: any): void;
    _resolveColor(colorString: any, cs?: any, depth?: number): any;
}
export {};

import type { MdLoadingProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-loading': Loading;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-loading': MdLoadingProps;
    }
  }
}
