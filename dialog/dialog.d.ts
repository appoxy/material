/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../divider/divider.js';
import '../internal/elevation/elevation.js';
import { LitElement } from 'lit';
/**
 * The default dialog open animation.
 */
export declare const DIALOG_DEFAULT_OPEN_ANIMATION: {
    dialog: ({
        transform: string;
    }[] | {
        duration: number;
        easing: string;
    })[][];
    scrim: ({
        opacity: number;
    }[] | {
        duration: number;
        easing: string;
    })[][];
    container: (({
        opacity: number;
    }[] | {
        duration: number;
        easing: string;
        pseudoElement: string;
    })[] | ({
        height: string;
    }[] | {
        duration: number;
        easing: string;
        pseudoElement: string;
    })[])[];
    headline: (({
        opacity: number;
        offset?: undefined;
    } | {
        opacity: number;
        offset: number;
    })[] | {
        duration: number;
        easing: string;
        fill: string;
    })[][];
    content: (({
        offset?: undefined;
        opacity: number;
    } | {
        opacity: number;
        offset: number;
    })[] | {
        duration: number;
        easing: string;
        fill: string;
    })[][];
    actions: (({
        offset?: undefined;
        opacity: number;
    } | {
        opacity: number;
        offset: number;
    })[] | {
        duration: number;
        easing: string;
        fill: string;
    })[][];
    elevation: (({
        offset?: undefined;
        opacity: number;
    } | {
        opacity: number;
        offset: number;
    })[] | {
        duration: number;
        easing: string;
        fill: string;
    })[][];
};
/**
 * The default dialog close animation.
 */
export declare const DIALOG_DEFAULT_CLOSE_ANIMATION: {
    dialog: ({
        transform: string;
    }[] | {
        duration: number;
        easing: string;
    })[][];
    scrim: ({
        opacity: number;
    }[] | {
        duration: number;
        easing: string;
    })[][];
    container: (({
        height: string;
    }[] | {
        duration: number;
        easing: string;
        pseudoElement: string;
    })[] | ({
        opacity: string;
    }[] | {
        delay: number;
        duration: number;
        easing: string;
        pseudoElement: string;
    })[])[];
    headline: ({
        opacity: number;
    }[] | {
        duration: number;
        easing: string;
        fill: string;
    })[][];
    content: ({
        opacity: number;
    }[] | {
        duration: number;
        easing: string;
        fill: string;
    })[][];
    actions: ({
        opacity: number;
    }[] | {
        duration: number;
        easing: string;
        fill: string;
    })[][];
    elevation: ({
        opacity: number;
    }[] | {
        duration: number;
        easing: string;
        fill: string;
    })[][];
};
export type DialogType = 'alert' | '';
/**
 * @typedef {'alert' | ''} DialogType
 */
/**
 * A dialog component.
 *
 * @slot icon - Optional icon displayed above the headline.
 * @slot headline - Dialog title text.
 * @slot content - Main scrollable dialog content.
 * @slot actions - Footer action buttons.
 * @fires open {Event} Dispatched when the dialog is opening before any animations.
 * @fires opened {Event} Dispatched when the dialog has opened after any animations.
 * @fires close {Event} Dispatched when the dialog is closing before any animations.
 * @fires closed {Event} Dispatched when the dialog has closed after any animations.
 * @fires cancel {Event} Dispatched when the dialog has been canceled by clicking
 * on the scrim or pressing Escape.
 * @cssprop --md-dialog-container-color - Container background color.
 * @cssprop --md-dialog-container-shape - Border radius of the dialog container.
 * @cssprop --md-dialog-container-max-width - Maximum width of the dialog container.
 * @cssprop --md-dialog-container-max-height - Maximum height of the dialog container.
 * @cssprop --md-dialog-headline-color - Headline text color.
 * @cssprop --md-dialog-supporting-text-color - Content text color.
 */
export declare class Dialog extends LitElement {
    isOpen: boolean;
    /**
     * Skips the opening and closing animations.
     */
    quick: boolean;
    /**
     * Gets or sets the dialog's return value, usually to indicate which button
     * a user pressed to close it.
     *
     * https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/returnValue
     */
    returnValue: string;
    /** @type {DialogType} */
    type: DialogType;
    stacked: boolean;
    preventScrimClose: boolean;
    fullscreen: boolean;
    /**
     * Gets the opening animation for a dialog. Set to a new function to customize
     * the animation.
     */
    getOpenAnimation: () => {
        dialog: ({
            transform: string;
        }[] | {
            duration: number;
            easing: string;
        })[][];
        scrim: ({
            opacity: number;
        }[] | {
            duration: number;
            easing: string;
        })[][];
        container: (({
            opacity: number;
        }[] | {
            duration: number;
            easing: string;
            pseudoElement: string;
        })[] | ({
            height: string;
        }[] | {
            duration: number;
            easing: string;
            pseudoElement: string;
        })[])[];
        headline: (({
            opacity: number;
            offset?: undefined;
        } | {
            opacity: number;
            offset: number;
        })[] | {
            duration: number;
            easing: string;
            fill: string;
        })[][];
        content: (({
            offset?: undefined;
            opacity: number;
        } | {
            opacity: number;
            offset: number;
        })[] | {
            duration: number;
            easing: string;
            fill: string;
        })[][];
        actions: (({
            offset?: undefined;
            opacity: number;
        } | {
            opacity: number;
            offset: number;
        })[] | {
            duration: number;
            easing: string;
            fill: string;
        })[][];
        elevation: (({
            offset?: undefined;
            opacity: number;
        } | {
            opacity: number;
            offset: number;
        })[] | {
            duration: number;
            easing: string;
            fill: string;
        })[][];
    };
    /**
     * Gets the closing animation for a dialog. Set to a new function to customize
     * the animation.
     */
    getCloseAnimation: () => {
        dialog: ({
            transform: string;
        }[] | {
            duration: number;
            easing: string;
        })[][];
        scrim: ({
            opacity: number;
        }[] | {
            duration: number;
            easing: string;
        })[][];
        container: (({
            height: string;
        }[] | {
            duration: number;
            easing: string;
            pseudoElement: string;
        })[] | ({
            opacity: string;
        }[] | {
            delay: number;
            duration: number;
            easing: string;
            pseudoElement: string;
        })[])[];
        headline: ({
            opacity: number;
        }[] | {
            duration: number;
            easing: string;
            fill: string;
        })[][];
        content: ({
            opacity: number;
        }[] | {
            duration: number;
            easing: string;
            fill: string;
        })[][];
        actions: ({
            opacity: number;
        }[] | {
            duration: number;
            easing: string;
            fill: string;
        })[][];
        elevation: ({
            opacity: number;
        }[] | {
            duration: number;
            easing: string;
            fill: string;
        })[][];
    };
    isOpening: boolean;
    isConnectedPromise: Promise<any>;
    isAtScrollTop: boolean;
    isAtScrollBottom: boolean;
    nextClickIsFromContent: boolean;
    hasHeadline: boolean;
    hasActions: boolean;
    hasIcon: boolean;
    escapePressedWithoutCancel: boolean;
    intersectionObserver: IntersectionObserver;
    cancelAnimations: AbortController;
    isConnectedPromiseResolve: (value: any) => void;
    static properties: {
        open: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        quick: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        returnValue: {
            type: StringConstructor;
        };
        type: {
            type: StringConstructor;
        };
        stacked: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        preventScrimClose: {
            type: BooleanConstructor;
            reflect: boolean;
            attribute: string;
        };
        fullscreen: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        isAtScrollTop: {
            state: boolean;
        };
        isAtScrollBottom: {
            state: boolean;
        };
        hasHeadline: {
            state: boolean;
        };
        hasActions: {
            state: boolean;
        };
        hasIcon: {
            state: boolean;
        };
    };
    /**
     * Opens the dialog when set to `true` and closes it when set to `false`.
     */
    get open(): boolean;
    set open(open: boolean);
    constructor();
    /**
     * Opens the dialog and fires a cancelable `open` event. After a dialog's
     * animation, an `opened` event is fired.
     *
     * Add an `autofocus` attribute to a child of the dialog that should
     * receive focus after opening.
     *
     * @return A Promise that resolves after the animation is finished and the
     *     `opened` event was fired.
     */
    show(): Promise<void>;
    /**
     * Closes the dialog and fires a cancelable `close` event. After a dialog's
     * animation, a `closed` event is fired.
     *
     * @param returnValue A return value usually indicating which button was used
     *     to close a dialog. If a dialog is canceled by clicking the scrim or
     *     pressing Escape, it will not change the return value after closing.
     * @return A Promise that resolves after the animation is finished and the
     *     `closed` event was fired.
     */
    close(returnValue?: string): Promise<void>;
    connectedCallback(): void;
    disconnectedCallback(): void;
    render(): import("lit-html").TemplateResult<1>;
    firstUpdated(): void;
    handleDialogClick(): void;
    handleContentClick(): void;
    handleSubmit(event: any): void;
    handleCancel(event: any): void;
    handleClose(): void;
    handleKeydown(event: any): void;
    animateDialog(animation: any): Promise<void>;
    handleHeadlineChange(event: any): void;
    handleActionsChange(event: any): void;
    handleIconChange(event: any): void;
    handleAnchorIntersection(entry: any): void;
    getIsConnectedPromise(): Promise<any>;
    get topAnchor(): Element;
    get bottomAnchor(): Element;
    get dialog(): HTMLDialogElement;
    get scrim(): Element;
    get container(): Element;
    get scroller(): Element;
    get headline(): Element;
    get content(): Element;
    get actions(): Element;
    get elevation(): Element;
    static styles: import("lit").CSSResult[];
}

import type { MdDialogProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-dialog': Dialog;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-dialog': MdDialogProps;
    }
  }
}
