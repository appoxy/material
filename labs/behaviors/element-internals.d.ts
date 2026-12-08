/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
/**
 * A unique symbol used for protected access to an instance's
 * `ElementInternals`.
 *
 * @example
 * ```ts
 * class MyElement extends mixinElementInternals(LitElement) {
 *   constructor() {
 *     super();
 *     this[internals].role = 'button';
 *   }
 * }
 * ```
 */
export declare const internals: unique symbol;
export type MixinConstructor<T = object> = new (...args: any[]) => T;
export type WithElementInternals = {
    readonly [internals]: ElementInternals;
};
/**
 * @template [T=object]
 * @typedef {new (...args: any[]) => T} MixinConstructor
 */
/**
 * @typedef {{ readonly [internals]: ElementInternals }} WithElementInternals
 */
/**
 * Mixes in an attached `ElementInternals` instance.
 *
 * This mixin is only needed when other shared code needs access to a
 * component's `ElementInternals`, such as form-associated mixins.
 *
 * @template {MixinConstructor<HTMLElement>} T
 * @param {T} base The class to mix functionality into.
 * @returns {MixinConstructor<WithElementInternals> & T} The provided class with `WithElementInternals` mixed in.
 */
export declare function mixinElementInternals<T extends MixinConstructor<HTMLElement>>(base: T): MixinConstructor<WithElementInternals> & T;
