/**
 * @license
 * Copyright 2023 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import { internals } from './element-internals.js';
/**
 * A symbol property to retrieve the form value for an element.
 */
export const getFormValue = Symbol('getFormValue');
/**
 * A symbol property to retrieve the form state for an element.
 */
export const getFormState = Symbol('getFormState');
/**
 * Mixes in form-associated behavior for a class. This allows an element to add
 * values to `<form>` elements.
 *
 * Implementing classes should provide a `[formValue]` to return the current
 * value of the element, as well as reset and restore callbacks.
 *
 * @example
 * ```ts
 * const base = mixinFormAssociated(mixinElementInternals(LitElement));
 *
 * class MyControl extends base {
 *   \@property()
 *   value = '';
 *
 *   override [getFormValue]() {
 *     return this.value;
 *   }
 *
 *   override formResetCallback() {
 *     const defaultValue = this.getAttribute('value');
 *     this.value = defaultValue;
 *   }
 *
 *   override formStateRestoreCallback(state: string) {
 *     this.value = state;
 *   }
 * }
 * ```
 *
 * Elements may optionally provide a `[formState]` if their values do not
 * represent the state of the component.
 *
 * @example
 * ```ts
 * const base = mixinFormAssociated(mixinElementInternals(LitElement));
 *
 * class MyCheckbox extends base {
 *   \@property()
 *   value = 'on';
 *
 *   \@property({type: Boolean})
 *   checked = false;
 *
 *   override [getFormValue]() {
 *     return this.checked ? this.value : null;
 *   }
 *
 *   override [getFormState]() {
 *     return String(this.checked);
 *   }
 *
 *   override formResetCallback() {
 *     const defaultValue = this.hasAttribute('checked');
 *     this.checked = defaultValue;
 *   }
 *
 *   override formStateRestoreCallback(state: string) {
 *     this.checked = Boolean(state);
 *   }
 * }
 * ```
 *
 * IMPORTANT: Requires declares for lit-analyzer
 * @example
 * ```ts
 * const base = mixinFormAssociated(mixinElementInternals(LitElement));
 * class MyControl extends base {
 *   // Writable mixin properties for lit-html binding, needed for lit-analyzer
 *   declare disabled: boolean;
 *   declare name: string;
 * }
 * ```
 *
 * @param base The class to mix functionality into. The base class must use
 *     `mixinElementInternals()`.
 * @return The provided class with `FormAssociated` mixed in.
 */
const privateLabelObserver = Symbol('privateLabelObserver');
const privateObservedLabels = Symbol('privateObservedLabels');
const privateLastLabelText = Symbol('privateLastLabelText');
const privateRootEntry = Symbol('privateRootEntry');
const privateSyncLabelObserver = Symbol('privateSyncLabelObserver');
const privateReadAssociatedLabelText = Symbol('privateReadAssociatedLabelText');
const privateTrackAssociatedLabels = Symbol('privateTrackAssociatedLabels');
const rootLabelObservers = new WeakMap();
function extractLabelNodeText(node, control) {
    if (!node || node === control) {
        return '';
    }
    if (node.nodeType === 3) {
        return node.data ?? node.textContent ?? '';
    }
    if (node.hidden || node.hasAttribute?.('hidden') || node.getAttribute?.('aria-hidden') === 'true') {
        return '';
    }
    const children = node.childNodes;
    if (!children) {
        return typeof node.textContent === 'string' ? node.textContent : '';
    }
    let text = '';
    for (let i = 0; i < children.length; i++) {
        text += extractLabelNodeText(children[i], control);
    }
    return text;
}
function mutationTouchesLabel(mutations) {
    for (const mutation of mutations) {
        if (mutation.type === 'attributes') {
            if (mutation.target?.localName === 'label') {
                return true;
            }
            continue;
        }
        for (const node of mutation.addedNodes) {
            if (node.nodeType === 1 && (node.localName === 'label' || (node.firstElementChild && node.querySelector?.('label')))) {
                return true;
            }
        }
        for (const node of mutation.removedNodes) {
            if (node.nodeType === 1 && (node.localName === 'label' || (node.firstElementChild && node.querySelector?.('label')))) {
                return true;
            }
        }
    }
    return false;
}
function registerRootLabelObserver(element) {
    if (typeof MutationObserver === 'undefined' || !element.isConnected || typeof element.getRootNode !== 'function') {
        return null;
    }
    const root = element.getRootNode();
    if (!root || root === element || (root.nodeType !== 9 && root.nodeType !== 11)) {
        return null;
    }
    if (element[privateRootEntry]?.root === root) {
        return element[privateRootEntry];
    }
    if (element[privateRootEntry]) {
        unregisterRootLabelObserver(element);
    }
    let entry = rootLabelObservers.get(root);
    if (!entry) {
        const elements = new Set();
        const observer = new MutationObserver((mutations) => {
            if (!mutationTouchesLabel(mutations)) {
                return;
            }
            for (const el of elements) {
                el[privateSyncLabelObserver](true);
            }
        });
        observer.observe(root, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['for'],
        });
        entry = { root, observer, elements };
        rootLabelObservers.set(root, entry);
    }
    entry.elements.add(element);
    return entry;
}
function unregisterRootLabelObserver(element) {
    const entry = element[privateRootEntry];
    if (!entry) {
        return;
    }
    entry.elements.delete(element);
    if (entry.elements.size === 0) {
        entry.observer.disconnect();
        rootLabelObservers.delete(entry.root);
    }
    element[privateRootEntry] = null;
}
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
export function mixinFormAssociated(base) {
    class FormAssociatedElement extends base {
        static properties = {
            disabled: { type: Boolean, reflect: true },
            name: { type: String },
        };
        
        get form() {
            return this[internals].form;
        }
        get labels() {
            return this[internals].labels;
        }
        [privateReadAssociatedLabelText]() {
            let labels;
            try {
                labels = this.labels;
            }
            catch {
                return '';
            }
            if (!labels || !labels.length) {
                return '';
            }
            const parts = [];
            for (let i = 0; i < labels.length; i++) {
                const text = extractLabelNodeText(labels[i], this).replace(/\s+/g, ' ').trim();
                if (text) {
                    parts.push(text);
                }
            }
            return parts.join(' ');
        }
        getAssociatedLabelText() {
            const text = this[privateReadAssociatedLabelText]();
            if (this.isConnected) {
                this[privateTrackAssociatedLabels] = true;
                this[privateRootEntry] = registerRootLabelObserver(this);
                if (!this[privateLabelObserver]) {
                    this[privateSyncLabelObserver](false, text);
                }
                else {
                    this[privateLastLabelText] = text;
                }
            }
            return text;
        }
        connectedCallback() {
            super.connectedCallback?.();
            if (this[privateTrackAssociatedLabels]) {
                this[privateRootEntry] = registerRootLabelObserver(this);
                this[privateSyncLabelObserver](true);
            }
        }
        disconnectedCallback() {
            super.disconnectedCallback?.();
            this[privateLabelObserver]?.disconnect();
            this[privateLabelObserver] = null;
            this[privateObservedLabels] = null;
            unregisterRootLabelObserver(this);
        }
        updated(changed) {
            super.updated?.(changed);
            if (this[privateTrackAssociatedLabels]) {
                this[privateSyncLabelObserver](false);
            }
        }
        [privateSyncLabelObserver](notifyOnChange, precomputedText) {
            const currentText = precomputedText !== undefined ? precomputedText : this[privateReadAssociatedLabelText]();
            const prevText = this[privateLastLabelText];
            this[privateLastLabelText] = currentText;
            if (typeof MutationObserver !== 'undefined' && this.isConnected) {
                let labels;
                try {
                    labels = Array.from(this.labels ?? []);
                }
                catch {
                    labels = [];
                }
                const prevLabels = this[privateObservedLabels];
                const sameLabels = Boolean(prevLabels &&
                    prevLabels.length === labels.length &&
                    labels.every((label, index) => label === prevLabels[index]));
                if (!this[privateLabelObserver] || !sameLabels) {
                    if (!this[privateLabelObserver]) {
                        this[privateLabelObserver] = new MutationObserver(() => {
                            this[privateSyncLabelObserver](true);
                        });
                    }
                    else {
                        this[privateLabelObserver].disconnect();
                    }
                    if (typeof this.nodeType === 'number') {
                        this[privateLabelObserver].observe(this, {
                            attributes: true,
                            attributeFilter: ['id'],
                        });
                    }
                    for (const label of labels) {
                        if (label && typeof label.nodeType === 'number') {
                            this[privateLabelObserver].observe(label, {
                                childList: true,
                                subtree: true,
                                characterData: true,
                                attributes: true,
                                attributeFilter: ['hidden', 'aria-hidden'],
                            });
                        }
                    }
                    this[privateObservedLabels] = labels;
                }
            }
            if (notifyOnChange && prevText !== undefined && currentText !== prevText) {
                this.requestUpdate();
            }
        }
        // Use @property for the `name` and `disabled` properties to add them to the
        // `observedAttributes` array and trigger `attributeChangedCallback()`.
        //
        // We don't use Lit's default getter/setter (`noAccessor: true`) because
        // the attributes need to be updated synchronously to work with synchronous
        // form APIs, and Lit updates attributes async by default.
        get name() {
            return this.getAttribute('name') ?? '';
        }
        set name(name) {
            // Note: setting name to null or empty does not remove the attribute.
            this.setAttribute('name', name);
            // We don't need to call `requestUpdate()` since it's called synchronously
            // in `attributeChangedCallback()`.
        }
        get disabled() {
            return this.hasAttribute('disabled');
        }
        set disabled(disabled) {
            this.toggleAttribute('disabled', disabled);
            // We don't need to call `requestUpdate()` since it's called synchronously
            // in `attributeChangedCallback()`.
        }
        attributeChangedCallback(name, old, value) {
            // Manually `requestUpdate()` for `name` and `disabled` when their
            // attribute or property changes.
            // The properties update their attributes, so this callback is invoked
            // immediately when the properties are set. We call `requestUpdate()` here
            // instead of letting Lit set the properties from the attribute change.
            // That would cause the properties to re-set the attribute and invoke this
            // callback again in a loop. This leads to stale state when Lit tries to
            // determine if a property changed or not.
            if (name === 'name' || name === 'disabled') {
                // Disabled's value is only false if the attribute is missing and null.
                const oldValue = name === 'disabled' ? old !== null : old;
                // Trigger a lit update when the attribute changes.
                this.requestUpdate(name, oldValue);
                return;
            }
            super.attributeChangedCallback(name, old, value);
        }
        requestUpdate(name, oldValue, options) {
            super.requestUpdate(name, oldValue, options);
            // If any properties change, update the form value, which may have changed
            // as well.
            // Update the form value synchronously in `requestUpdate()` rather than
            // `update()` or `updated()`, which are async. This is necessary to ensure
            // that form data is updated in time for synchronous event listeners.
            this[internals].setFormValue(this[getFormValue](), this[getFormState]());
        }
        [getFormValue]() {
            // Closure does not allow abstract symbol members, so a default
            // implementation is needed.
            throw new Error('Implement [getFormValue]');
        }
        [getFormState]() {
            return this[getFormValue]();
        }
        formDisabledCallback(disabled) {
            this.disabled = disabled;
        }
    }
    /** @nocollapse */
    FormAssociatedElement.formAssociated = true;
    return FormAssociatedElement;
}