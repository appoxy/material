/**
 * A symbol property to retrieve the form value for an element.
 */
export declare const getFormValue: unique symbol;
/**
 * A symbol property to retrieve the form state for an element.
 */
export declare const getFormState: unique symbol;
export type FormValue = string | File | FormData | null;
export type FormAssociated = {
    /**
     * The associated form element.
     */
    form: HTMLFormElement | null;
    /**
     * The labels associated with this element.
     */
    labels: NodeList;
    /**
     * Whether the element is disabled.
     */
    disabled: boolean;
    /**
     * The HTML name to use in form submission.
     */
    name: string;
    /**
     * Returns concatenated text from associated `<label>` elements.
     */
    getAssociatedLabelText: () => string;
    /**
     * Returns the current form submission value.
     */
    getFormValue?: () => FormValue;
    /**
     * Returns the current form state.
     */
    getFormState?: () => FormValue;
    /**
     * Called when the form disabled state changes.
     */
    formDisabledCallback: (disabled: boolean) => void;
    /**
     * Called when associated form changes.
     */
    formAssociatedCallback?: (form: HTMLFormElement | null) => void;
    /**
     * Called when the form is reset.
     */
    formResetCallback?: () => void;
    /**
     * Called when form state is restored.
     */
    formStateRestoreCallback?: (state: string | File | FormData | null, mode: 'restore' | 'autocomplete') => void;
};
/**
 * @typedef {string | File | FormData | null} FormValue
 */
/**
 * @typedef {Object} FormAssociated
 * @property {HTMLFormElement | null} form The associated form element.
 * @property {NodeList} labels The labels associated with this element.
 * @property {boolean} disabled Whether the element is disabled.
 * @property {string} name The HTML name to use in form submission.
 * @property {() => string} getAssociatedLabelText Returns concatenated text from associated `<label>` elements.
 * @property {() => FormValue} [getFormValue] Returns the current form submission value.
 * @property {() => FormValue} [getFormState] Returns the current form state.
 * @property {(disabled: boolean) => void} formDisabledCallback Called when the form disabled state changes.
 * @property {(form: HTMLFormElement | null) => void} [formAssociatedCallback] Called when associated form changes.
 * @property {() => void} [formResetCallback] Called when the form is reset.
 * @property {(state: string | File | FormData | null, mode: 'restore' | 'autocomplete') => void} [formStateRestoreCallback] Called when form state is restored.
 */
/**
 * Mixes in form-associated behavior for a class.
 *
 * @template {import('./element-internals.js').MixinConstructor<import('lit').LitElement & import('./element-internals.js').WithElementInternals>} T
 * @param {T} base The class to mix functionality into. The base class must use `mixinElementInternals()`.
 * @returns {import('./element-internals.js').MixinConstructor<FormAssociated> & { readonly formAssociated: true } & T} The provided class with `FormAssociated` mixed in.
 */
export declare function mixinFormAssociated<T extends import('./element-internals.js').MixinConstructor<import('lit').LitElement & import('./element-internals.js').WithElementInternals>>(base: T): import('./element-internals.js').MixinConstructor<FormAssociated> & {
    readonly formAssociated: true;
} & T;
