/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */
import '../internal/elevation/elevation.js';
import '../internal/focus/focus-ring.js';
import '../divider/divider.js';
import '../buttons/icon-button.js';
import '../icon/icon.js';
import { LitElement } from 'lit';
/**
 * Material 3 Sheet component supporting both Bottom Sheets and Side Sheets.
 *
 * - **Bottom sheets** (`position="bottom"`, default) anchor secondary content to the bottom of the screen.
 * - **Side sheets** (`position="end" | "start" | "right" | "left"`) anchor supplementary content to the vertical edge of the screen.
 * - Supports **modal** sheets (with a backdrop scrim) and **standard** sheets (`modal="false"`, coplanar with primary content).
 *
 * @slot - Default slot for sheet body content.
 * @slot drag-handle - Custom drag handle override for bottom sheets.
 * @slot back-button - Custom back button in the sheet header.
 * @slot headline - Sheet header title.
 * @slot close-button - Custom close button in the sheet header.
 * @slot actions - Footer action buttons.
 * @fires open {Event} Cancelable event dispatched when the sheet begins opening before animations.
 * @fires opened {Event} Dispatched when the sheet has finished opening.
 * @fires close {CustomEvent<{returnValue: string}>} Cancelable event dispatched when the sheet begins closing.
 * @fires closed {CustomEvent<{returnValue: string}>} Dispatched when the sheet has finished closing.
 * @fires cancel {Event} Cancelable event dispatched when dismissed via scrim click, swipe gesture, or Escape.
 * @fires back {CustomEvent} Dispatched when the optional header back button is clicked.
 * @cssprop --md-sheet-container-color - Container background color.
 * @cssprop --md-sheet-container-shape - Border radius of the sheet container.
 * @cssprop --md-sheet-scrim-color - Backdrop scrim color for modal sheets.
 * @cssprop --md-sheet-scrim-opacity - Backdrop scrim opacity.
 * @cssprop --md-sheet-z-index - Z-index of the sheet overlay.
 */
export declare class Sheet extends LitElement {
    _hasDragHandle: any;
    _hasCloseButton: any;
    isOpen: boolean;
    isOpening: boolean;
    isClosing: boolean;
    /** @type {'bottom' | 'end' | 'start' | 'side' | 'right' | 'left'} */
    position: 'bottom' | 'end' | 'start' | 'side' | 'right' | 'left';
    /** @type {'' | 'modal' | 'standard'} */
    type: '' | 'modal' | 'standard';
    modal: boolean;
    inline: boolean;
    detached: boolean;
    divider: boolean;
    hasBackButton: boolean;
    closeLabel: string;
    backLabel: string;
    headline: string;
    returnValue: string;
    preventScrimClose: boolean;
    fullWidth: boolean;
    quick: boolean;
    hasHeadlineSlot: boolean;
    hasActionsSlot: boolean;
    hasBackSlot: boolean;
    hasCloseSlot: boolean;
    prevActiveElement: Element;
    _modalInertRoot: any;
    _animId: number;
    _springTimeout: number;
    isDragging: boolean;
    dragPending: boolean;
    dragStartX: number;
    dragStartY: number;
    dragCurrentX: number;
    dragCurrentY: number;
    dragStartTime: number;
    _maxDragDistance: number;
    _suppressHandleClick: boolean;
    _suppressHandleClickUntil: number;
    static styles: import("lit").CSSResult[];
    static properties: {
        open: {
            type: BooleanConstructor;
            reflect: boolean;
            noAccessor: boolean;
        };
        position: {
            type: StringConstructor;
            reflect: boolean;
        };
        type: {
            type: StringConstructor;
            reflect: boolean;
        };
        modal: {
            type: BooleanConstructor;
            reflect: boolean;
            converter: {
                fromAttribute: (value: any) => boolean;
                toAttribute: (value: any) => "" | "false";
            };
        };
        inline: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        detached: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        divider: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        hasDragHandle: {
            attribute: string;
            noAccessor: boolean;
            converter: {
                fromAttribute: (value: any) => boolean;
            };
        };
        hasCloseButton: {
            attribute: string;
            noAccessor: boolean;
            converter: {
                fromAttribute: (value: any) => boolean;
            };
        };
        hasBackButton: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        closeLabel: {
            type: StringConstructor;
            attribute: string;
        };
        backLabel: {
            type: StringConstructor;
            attribute: string;
        };
        headline: {
            type: StringConstructor;
            reflect: boolean;
        };
        returnValue: {
            type: StringConstructor;
        };
        preventScrimClose: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        fullWidth: {
            type: BooleanConstructor;
            attribute: string;
            reflect: boolean;
        };
        quick: {
            type: BooleanConstructor;
            reflect: boolean;
        };
    };
    get isSideSheet(): boolean;
    get isModal(): boolean;
    get hasDragHandle(): any;
    set hasDragHandle(value: any);
    get hasCloseButton(): any;
    set hasCloseButton(value: any);
    get open(): boolean;
    set open(value: boolean);
    constructor();
    get sheet(): Element;
    get scrim(): Element;
    get scroller(): Element;
    /**
     * Resolves the physical edge ('bottom' | 'left' | 'right') accounting for RTL direction.
     */
    getResolvedSide(): "bottom" | "left" | "right";
    getClosedTransform(resolvedSide?: string): "translateX(-100%)" | "translateX(100%)" | "translateY(100%)";
    shouldSkipAnimation(): boolean;
    connectedCallback(): void;
    disconnectedCallback(): void;
    updated(changed: any): void;
    /**
     * Opens the sheet and fires a cancelable `open` event.
     * After the entrance animation finishes, an `opened` event is fired.
     *
     * @return {Promise<void>}
     */
    show(): Promise<void>;
    /**
     * Closes the sheet and fires a cancelable `close` event.
     * After the exit animation finishes, a `closed` event is fired.
     *
     * @param {string} [returnValue] Optional return value or reason for closing.
     * @return {Promise<void>}
     */
    close(returnValue?: string): Promise<void>;
    cleanupListeners(): void;
    getTabbableElements(): any[];
    isNodeInsideSheet(node: any): boolean;
    isFocusInsideSheet(active?: Element): boolean;
    isEventOrFocusInsideSheet(e: any): boolean;
    focusContent(): void;
    handleSubmit(event: any): void;
    hasOpenTopLayerDialog(e: any, active: any, doc: any): boolean;
    handleKeydown(e: any): void;
    handleScrimClick(e: any): void;
    handleCloseButtonClick(): void;
    handleBackClick(): void;
    handleHandlePointerDown(e: any): void;
    handleHandleClick(e: any): void;
    handleHeaderPointerDown(e: any): void;
    beginPointerTracking(e: any, waitThreshold: any): void;
    handlePointerMove(e: any): void;
    cleanupPointerTarget(target: any, pointerId: any): void;
    handlePointerUp(e: any): Promise<void>;
    handleHeadlineChange(e: any): void;
    handleActionsChange(e: any): void;
    handleBackSlotChange(e: any): void;
    handleCloseSlotChange(e: any): void;
    render(): import("lit-html").TemplateResult<1>;
}

import type { MdSheetProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-sheet': Sheet;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-sheet': MdSheetProps;
    }
  }
}
