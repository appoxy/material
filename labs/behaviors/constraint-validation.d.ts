/**
 * A symbol property used to create a constraint validation `Validator`.
 * Required for all `mixinConstraintValidation()` elements.
 */
export declare const createValidator: unique symbol;
/**
 * A symbol property used to return an anchor for constraint validation popups.
 * Required for all `mixinConstraintValidation()` elements.
 */
export declare const getValidityAnchor: unique symbol;
export type ConstraintValidation = {
    /**
     * Returns a `ValidityState` object that represents the validity states of the element.
     */
    validity: ValidityState;
    /**
     * Returns a localized message that describes the validation constraints that the control does not satisfy.
     */
    validationMessage: string;
    /**
     * Returns whether an element will successfully validate based on forms validation rules and constraints.
     */
    willValidate: boolean;
    /**
     * Checks the element's native validation and returns whether or not the element is valid.
     */
    checkValidity: () => boolean;
    /**
     * Checks the element's native validation and reports any invalidities to the user.
     */
    reportValidity: () => boolean;
    /**
     * Sets the element's constraint validation error message.
     */
    setCustomValidity: (error: string) => void;
    /**
     * Creates a validator instance for this element.
     */
    createValidator?: () => import('./validators/validator.js').Validator<any>;
    /**
     * Returns the anchor element for constraint validation popups.
     */
    getValidityAnchor?: () => HTMLElement | null;
};
/**
 * @typedef {Object} ConstraintValidation
 * @property {ValidityState} validity Returns a `ValidityState` object that represents the validity states of the element.
 * @property {string} validationMessage Returns a localized message that describes the validation constraints that the control does not satisfy.
 * @property {boolean} willValidate Returns whether an element will successfully validate based on forms validation rules and constraints.
 * @property {() => boolean} checkValidity Checks the element's native validation and returns whether or not the element is valid.
 * @property {() => boolean} reportValidity Checks the element's native validation and reports any invalidities to the user.
 * @property {(error: string) => void} setCustomValidity Sets the element's constraint validation error message.
 * @property {() => import('./validators/validator.js').Validator<any>} [createValidator] Creates a validator instance for this element.
 * @property {() => HTMLElement | null} [getValidityAnchor] Returns the anchor element for constraint validation popups.
 */
/**
 * Mixes in constraint validation APIs for an element.
 *
 * See https://developer.mozilla.org/en-US/docs/Web/HTML/Constraint_validation
 * for more details.
 *
 * @template {import('./element-internals.js').MixinConstructor<import('lit').LitElement & import('./element-internals.js').WithElementInternals>} T
 * @param {T} base The class to mix functionality into.
 * @returns {import('./element-internals.js').MixinConstructor<ConstraintValidation> & T} The provided class with `ConstraintValidation` mixed in.
 */
export declare function mixinConstraintValidation<T extends import('./element-internals.js').MixinConstructor<import('lit').LitElement & import('./element-internals.js').WithElementInternals>>(base: T): import('./element-internals.js').MixinConstructor<ConstraintValidation> & T;
