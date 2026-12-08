import '../internal/focus/focus-ring.js';
import '../internal/ripple/ripple.js';
import { LitElement, nothing } from 'lit';
export type ChipType = 'assist' | 'filter' | 'input' | 'suggestion';
/**
 * @typedef {'assist' | 'filter' | 'input' | 'suggestion'} ChipType
 */
/**
 * A chip component.
 *
 * @slot icon - Leading icon for the chip.
 * @slot selected-icon - Icon shown when a filter chip is selected.
 * @slot remove-trailing-icon - Custom icon for the trailing remove button.
 * @fires update-focus {Event} Dispatched when `disabled` is toggled. --bubbles
 * @fires remove {Event} Dispatched when the remove button is clicked on a removable chip.
 * @cssprop --md-assist-chip-container-shape - Border radius for assist chips.
 * @cssprop --md-filter-chip-selected-container-color - Container color for selected filter chips.
 * @cssprop --md-input-chip-avatar-size - Avatar size for input chips.
 */
export declare class Chip extends LitElement {
    /**
     * Whether or not the chip is disabled.
     *
     * Disabled chips are not focusable, unless `always-focusable` is set.
     */
    disabled: boolean;
    /**
     * When true, allow disabled chips to be focused with arrow keys.
     *
     * Add this when a chip needs increased visibility when disabled. See
     * https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#kbd_disabled_controls
     * for more guidance on when this is needed.
     */
    alwaysFocusable: boolean;
    /**
     * The label of the chip.
     */
    label: string;
    /**
     * Only needed for SSR.
     *
     * Add this attribute when a chip has a `slot="icon"` to avoid a Flash Of
     * Unstyled Content.
     */
    hasIcon: boolean;
    /**
     * The type of chip.
     *
     * assist, filter, input, suggestion
     * @type {ChipType}
     */
    type: ChipType;
    elevated: boolean;
    href: string;
    target: string;
    removable: boolean;
    selected: boolean;
    /**
     * Only needed for SSR.
     *
     * Add this attribute when a filter chip has a `slot="selected-icon"` to avoid
     * a Flash Of Unstyled Content.
     */
    hasSelectedIcon: boolean;
    value: string;
    avatar: boolean;
    removeOnly: boolean;
    static properties: {
        disabled: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        alwaysFocusable: {
            type: BooleanConstructor;
            attribute: string;
        };
        label: {
            type: StringConstructor;
        };
        hasIcon: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        type: {
            type: StringConstructor;
        };
        elevated: {
            type: BooleanConstructor;
        };
        href: {
            type: StringConstructor;
        };
        target: {
            type: StringConstructor;
        };
        removable: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        selected: {
            type: BooleanConstructor;
            reflect: boolean;
        };
        hasSelectedIcon: {
            type: BooleanConstructor;
            reflect: boolean;
            attribute: string;
        };
        value: {
            type: StringConstructor;
        };
        avatar: {
            type: BooleanConstructor;
        };
        removeOnly: {
            type: BooleanConstructor;
            attribute: string;
        };
    };
    constructor();
    connectedCallback(): void;
    render(): import("lit-html").TemplateResult<1>;
    updated(changed: any): void;
    getContainerClasses(): {
        disabled: boolean;
        'has-icon': boolean;
        avatar: boolean;
    };
    renderPrimaryContent(): import("lit-html").TemplateResult<1>;
    handleIconChange(event: any): void;
    /**
     * Whether or not the primary ripple is disabled (defaults to `disabled`).
     * Some chip actions such as links cannot be disabled.
     */
    get rippleDisabled(): boolean;
    getContainerClassesAssist(): {
        disabled: boolean;
        elevated: boolean;
        link: boolean;
    };
    renderOutline(): import("lit-html").TemplateResult<1>;
    getContainerClassesFilter(): {
        elevated: boolean;
        selected: boolean;
        'has-trailing': boolean;
        'has-icon': boolean;
    };
    renderLeadingIcon(): import("lit-html").TemplateResult<1>;
    renderTrailingAction(focusListener: any): typeof nothing | import("lit-html").TemplateResult<1>;
    handleClick(event: any): void;
    get ariaLabelRemove(): string;
    set ariaLabelRemove(ariaLabel: string);
    focus(options: any): void;
    renderContainerContent(): import("lit-html").TemplateResult<1>;
    handleKeyDown(event: any): void;
    handleTrailingActionFocus(): void;
    get primaryId(): "" | "button" | "link";
    get primaryAction(): Element;
    getContainerClassesInput(): {
        disabled: boolean;
        link: boolean;
        selected: boolean;
        'has-trailing': boolean;
    };
    renderPrimaryAction(content: any): import("lit-html").TemplateResult<1>;
    static styles: import("lit").CSSResult[];
}
export declare namespace Chip {
    var shadowRootOptions: {
        clonable?: boolean;
        customElementRegistry?: CustomElementRegistry | null;
        mode: ShadowRootMode;
        serializable?: boolean;
        slotAssignment?: SlotAssignmentMode;
        delegatesFocus: boolean;
    };
}
export declare function renderRemoveButton({ ariaLabel, disabled, focusListener, tabbable }: {
    ariaLabel: any;
    disabled: any;
    focusListener: any;
    tabbable?: boolean;
}): import("lit-html").TemplateResult<1>;

import type { MdChipProps } from '../jsx.d.ts';

declare global {
  interface HTMLElementTagNameMap {
    'md-chip': Chip;
  }
  namespace JSX {
    interface IntrinsicElements {
      'md-chip': MdChipProps;
    }
  }
}
