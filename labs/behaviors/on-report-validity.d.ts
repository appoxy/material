/**
 * A symbol property used for a callback when validity has been reported.
 */
export declare const onReportValidity: unique symbol;
/**
 * A symbol property used to clear tracked reported-invalid state (e.g., on
 * programmatic `reset()`).
 */
export declare const resetReportedValidity: unique symbol;
export type OnReportValidity = {
    /**
     * Called when validity should be styled and reported to the user.
     */
    onReportValidity?: (invalidEvent: Event | null) => void;
    /**
     * Clears tracked reported-invalid state.
     */
    resetReportedValidity?: () => void;
};
/**
 * @typedef {Object} OnReportValidity
 * @property {(invalidEvent: Event | null) => void} [onReportValidity] Called when validity should be styled and reported to the user.
 * @property {() => void} [resetReportedValidity] Clears tracked reported-invalid state.
 */
/**
 * Mixes in a callback for constraint validation when validity should be
 * styled and reported to the user.
 *
 * This is commonly used in text-field-like controls that display error styles
 * and error messages.
 *
 * @template {import('./element-internals.js').MixinConstructor<import('lit').LitElement & import('./element-internals.js').WithElementInternals & import('./constraint-validation.js').ConstraintValidation>} T
 * @param {T} base The class to mix functionality into.
 * @returns {import('./element-internals.js').MixinConstructor<OnReportValidity> & T} The provided class with `OnReportValidity` mixed in.
 */
export declare function mixinOnReportValidity<T extends import('./element-internals.js').MixinConstructor<import('lit').LitElement & import('./element-internals.js').WithElementInternals & import('./constraint-validation.js').ConstraintValidation>>(base: T): import('./element-internals.js').MixinConstructor<OnReportValidity> & T;
