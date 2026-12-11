import { LitElement } from 'lit';
export declare const SUPPORTS_REGISTERED_PROPS: boolean;
export declare const circularStyles: import("lit").CSSResult;
export declare const linearStyles: import("lit").CSSResult;
export type ProgressType = 'circular' | 'linear';
export type ProgressShape = 'flat' | 'wavy';
/**
 * @typedef {'circular' | 'linear'} ProgressType
 * @typedef {'flat' | 'wavy'} ProgressShape
 */
/**
 * Material Design 3 Progress Indicator (`<md-progress>`).
 *
 * Supports `type="circular" | "linear"`, determinate and `indeterminate` states,
 * `four-color` indeterminate palette cycling, and M3 Expressive `shape="flat" | "wavy"`.
 *
 * @cssprop --md-progress-active-indicator-color - Active indicator color.
 * @cssprop --md-progress-track-color - Track color.
 * @cssprop [--md-progress-size=48px] - Circular progress diameter.
 * @cssprop --md-circular-progress-active-indicator-color - Circular active indicator color.
 * @cssprop --md-linear-progress-active-indicator-color - Linear active indicator color.
 * @cssprop --md-linear-progress-track-color - Linear track color.
 */
export declare class Progress extends LitElement {
    /**
     * Progress variant: `'circular'` (default) or `'linear'`.
     * @type {ProgressType}
     */
    type: ProgressType;
    /**
     * Progress to display, a fraction between 0 and `max`.
     */
    value: number;
    /**
     * Maximum progress to display, defaults to 1.
     */
    max: number;
    /**
     * Whether or not to display indeterminate progress, which gives no indication
     * to how long an activity will take.
     */
    indeterminate: boolean;
    /**
     * Whether or not to render indeterminate mode using 4 colors instead of one.
     */
    fourColor: boolean;
    /**
     * Buffer amount to display, a fraction between 0 and `max`.
     * If the value is 0 or negative, the buffer is not displayed.
     */
    buffer: number;
    /**
     * Visual shape style: `'flat'` (default) or `'wavy'` (M3 Expressive).
     * @type {ProgressShape}
     */
    shape: ProgressShape;
    _boxSize: number;
    _strokeWidth: number;
    _trackGap: number;
    _waveAmplitude: number;
    _waveDurationMs: number;
    _wavyAnimationActive: boolean;
    _wavyRafId: number;
    _wavyLastTs: number;
    _wavyPhase: number;
    _wavyElapsedMs: number;
    _wavyPathEl: Element;
    _wavyTrackEl: Element;
    _customTrackAnim: Animation;
    _customTrackKey: string;
    _connected: boolean;
    _listeningContentVisibility: boolean;
    _cvSkipped: boolean;
    _ioOffscreen: boolean;
    _isOffscreen: boolean;
    _onContentVisibilityChange: (e: any) => void;
    static properties: {
        type: {
            type: StringConstructor;
            reflect: boolean;
        };
        value: {
            type: NumberConstructor;
        };
        max: {
            type: NumberConstructor;
        };
        indeterminate: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        fourColor: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        buffer: {
            type: NumberConstructor;
        };
        shape: {
            type: StringConstructor;
            reflect: boolean;
        };
        _boxSize: {
            state: boolean;
        };
        _strokeWidth: {
            state: boolean;
        };
        _trackGap: {
            state: boolean;
        };
        _waveAmplitude: {
            state: boolean;
        };
        _waveDurationMs: {
            state: boolean;
        };
    };
    static styles: import("lit").CSSResult[];
    constructor();
    get clampedFraction(): number;
    get clampedBufferFraction(): number;
    connectedCallback(): void;
    firstUpdated(): void;
    updated(changedProperties: any): void;
    disconnectedCallback(): void;
    _onIntersection(isIntersecting: any): void;
    _needsVisibilityObserver(): boolean;
    _syncVisibilityObserver(): void;
    _setupVisibilityObserver(): void;
    _teardownVisibilityObserver(): void;
    _stopCustomCircularTrackAnimation(): void;
    _syncCustomCircularTrackAnimation(): void;
    _setupResizeObserver(): void;
    _teardownResizeObserver(): void;
    _syncCircularMetrics(): void;
    _getCircularGeometry(): {
        size: number;
        cx: number;
        cy: number;
        r: number;
        stroke: number;
        gap: number;
        amp: number;
        frequency: number;
        circumference: number;
    };
    _prefersReducedMotion(): boolean;
    _updateWavyAnimationState(): void;
    _stepWavyFrame(ts: any, reduced?: boolean): void;
    _startWavyAnimation(): void;
    _renderWavyCircularFrame(reduced?: boolean): void;
    _stopWavyAnimation(): void;
    render(): import("lit-html").TemplateResult<1>;
    getRenderClasses(): {
        indeterminate: boolean;
        'four-color': boolean;
        circular: boolean;
        linear: boolean;
        wavy: boolean;
        'registered-props': boolean;
    };
    renderCircularIndicator(): import("lit-html").TemplateResult<1>;
    renderLinearIndicator(): import("lit-html").TemplateResult<1>;
}
export declare function parseTimeMs(value: any, fallbackMs?: number): number;
/**
 * Computes M3 Expressive circular wavy indeterminate arc startAngle and sweepAngle
 * over the 6000ms cycle (3000ms expand 10% -> 87%, 3000ms contract 87% -> 10%,
 * 1080deg linear rotation + four 90deg stepped bursts).
 */
export declare function getCircularWavyIndeterminateState(elapsedMs: any, reduced?: boolean): {
    startAngle: number;
    sweepAngle: number;
};
export declare function getWavyCirclePath(cx: any, cy: any, r: any, amplitude: any, frequency: any, phase: any, startAngle?: number, sweepAngle?: number): string;

import type { MdProgressProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-progress': Progress;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-progress': MdProgressProps;
    }
  }
}
