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
const privateLastLabelText = Symbol('privateLastLabelText');
const privateLabelCacheValid = Symbol('privateLabelCacheValid');
const privateRootEntry = Symbol('privateRootEntry');
const privateSyncLabelObserver = Symbol('privateSyncLabelObserver');
const privateTrackAssociatedLabels = Symbol('privateTrackAssociatedLabels');
const privateIndexedId = Symbol('privateIndexedId');
const rootLabelObservers = new WeakMap();
const STRUCTURAL_OBSERVER_OPTIONS = {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['for', 'id'],
    attributeOldValue: true,
};
const LABEL_CONTENT_OBSERVER_OPTIONS = {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['hidden', 'aria-hidden'],
};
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
function extractLabelsText(labels, control) {
    if (!labels || !labels.length) {
        return '';
    }
    const parts = [];
    for (let i = 0; i < labels.length; i++) {
        const text = extractLabelNodeText(labels[i], control).replace(/\s+/g, ' ').trim();
        if (text) {
            parts.push(text);
        }
    }
    return parts.join(' ');
}
function readLabelsArray(control) {
    let labels;
    try {
        labels = control.labels;
    }
    catch {
        return [];
    }
    if (!labels || !labels.length) {
        return [];
    }
    return Array.from(labels);
}
function getElementId(el) {
    if (!el) {
        return '';
    }
    if (typeof el.getAttribute === 'function') {
        const attr = el.getAttribute('id');
        if (typeof attr === 'string') {
            return attr;
        }
    }
    return typeof el.id === 'string' ? el.id : '';
}
function nodeContainsTarget(root, target) {
    if (!root || !target) {
        return false;
    }
    if (root === target) {
        return true;
    }
    if (typeof root.contains === 'function') {
        return root.contains(target);
    }
    const children = root.childNodes;
    if (!children) {
        return false;
    }
    for (let i = 0; i < children.length; i++) {
        if (nodeContainsTarget(children[i], target)) {
            return true;
        }
    }
    return false;
}
function collectRegisteredDescendants(node, elements, out) {
    if (!node || elements.size === 0) {
        return;
    }
    if (elements.has(node)) {
        out.add(node);
    }
    if (node.firstElementChild !== undefined) {
        let child = node.firstElementChild;
        while (child) {
            collectRegisteredDescendants(child, elements, out);
            child = child.nextElementSibling;
        }
        return;
    }
    const children = node.childNodes;
    if (children) {
        for (let i = 0; i < children.length; i++) {
            const child = children[i];
            if (child && child.nodeType === 1) {
                collectRegisteredDescendants(child, elements, out);
            }
        }
        return;
    }
    if (typeof node.contains === 'function') {
        for (const el of elements) {
            if (node.contains(el)) {
                out.add(el);
            }
        }
    }
}
function hasElementChildren(node) {
    if (!node) {
        return false;
    }
    if (node.firstElementChild !== undefined) {
        return Boolean(node.firstElementChild);
    }
    return Boolean(node.childNodes && node.childNodes.length > 0);
}
function findEnclosingLabel(node, root) {
    let cur = node;
    while (cur && cur !== root) {
        if (cur.nodeType === 1 && cur.localName === 'label') {
            return cur;
        }
        cur = cur.parentNode;
    }
    return null;
}
class RootLabelRegistry {
    constructor(root) {
        this.root = root;
        this.elements = new Set();
        this.controlsById = new Map();
        this.labelToControls = new Map();
        this.controlToLabels = new Map();
        this.observedLabels = new Set();
        this.compactionScheduled = false;
        this.disposed = false;
        this.labelContentObserver = null;
        this.structuralObserver = new MutationObserver((mutations) => {
            this.handleStructuralMutations(mutations);
        });
        this.structuralObserver.observe(root, STRUCTURAL_OBSERVER_OPTIONS);
    }
    addControl(element) {
        this.elements.add(element);
        this.reindexControlId(element);
    }
    removeControl(element) {
        this.elements.delete(element);
        const prevId = element[privateIndexedId];
        if (prevId) {
            const set = this.controlsById.get(prevId);
            if (set) {
                set.delete(element);
                if (set.size === 0) {
                    this.controlsById.delete(prevId);
                }
            }
            element[privateIndexedId] = '';
        }
        const prevLabels = this.controlToLabels.get(element);
        if (prevLabels) {
            this.controlToLabels.delete(element);
            for (const label of prevLabels) {
                const dependents = this.labelToControls.get(label);
                if (dependents) {
                    dependents.delete(element);
                    if (dependents.size === 0) {
                        this.labelToControls.delete(label);
                        this.scheduleCompaction();
                    }
                }
            }
        }
        if (this.elements.size === 0) {
            this.destroy();
            rootLabelObservers.delete(this.root);
        }
    }
    reindexControlId(element) {
        const prevId = element[privateIndexedId] || '';
        const nextId = getElementId(element);
        if (prevId === nextId) {
            return;
        }
        if (prevId) {
            const prevSet = this.controlsById.get(prevId);
            if (prevSet) {
                prevSet.delete(element);
                if (prevSet.size === 0) {
                    this.controlsById.delete(prevId);
                }
            }
        }
        if (nextId) {
            let nextSet = this.controlsById.get(nextId);
            if (!nextSet) {
                nextSet = new Set();
                this.controlsById.set(nextId, nextSet);
            }
            nextSet.add(element);
        }
        element[privateIndexedId] = nextId;
    }
    updateControlLabels(element, newLabels) {
        const prevLabels = this.controlToLabels.get(element);
        const sameLabels = Boolean(prevLabels &&
            prevLabels.length === newLabels.length &&
            newLabels.every((label, index) => label === prevLabels[index]));
        if (sameLabels) {
            return;
        }
        if (prevLabels && prevLabels.length > 0) {
            const nextSet = new Set(newLabels);
            for (const oldLabel of prevLabels) {
                if (!nextSet.has(oldLabel)) {
                    const dependents = this.labelToControls.get(oldLabel);
                    if (dependents) {
                        dependents.delete(element);
                        if (dependents.size === 0) {
                            this.labelToControls.delete(oldLabel);
                            this.scheduleCompaction();
                        }
                    }
                }
            }
        }
        for (const label of newLabels) {
            if (!label) {
                continue;
            }
            let dependents = this.labelToControls.get(label);
            if (!dependents) {
                dependents = new Set();
                this.labelToControls.set(label, dependents);
            }
            dependents.add(element);
            if (typeof label.nodeType === 'number' && !this.observedLabels.has(label)) {
                if (!this.labelContentObserver) {
                    this.labelContentObserver = new MutationObserver((mutations) => {
                        this.handleLabelContentMutations(mutations);
                    });
                }
                this.labelContentObserver.observe(label, LABEL_CONTENT_OBSERVER_OPTIONS);
                this.observedLabels.add(label);
            }
        }
        this.controlToLabels.set(element, newLabels);
    }
    scheduleCompaction() {
        if (this.compactionScheduled || this.disposed) {
            return;
        }
        this.compactionScheduled = true;
        queueMicrotask(() => {
            this.compactionScheduled = false;
            if (this.disposed || !this.labelContentObserver) {
                return;
            }
            let needsCompact = false;
            for (const label of this.observedLabels) {
                if (!this.labelToControls.has(label)) {
                    needsCompact = true;
                    break;
                }
            }
            if (!needsCompact) {
                return;
            }
            const pendingRecords = typeof this.labelContentObserver.takeRecords === 'function'
                ? this.labelContentObserver.takeRecords()
                : [];
            this.labelContentObserver.disconnect();
            this.observedLabels.clear();
            for (const label of this.labelToControls.keys()) {
                if (label && typeof label.nodeType === 'number') {
                    this.labelContentObserver.observe(label, LABEL_CONTENT_OBSERVER_OPTIONS);
                    this.observedLabels.add(label);
                }
            }
            if (pendingRecords.length > 0) {
                this.handleLabelContentMutations(pendingRecords);
            }
        });
    }
    collectControlsById(id, out) {
        if (!id) {
            return;
        }
        const set = this.controlsById.get(id);
        if (set) {
            for (const el of set) {
                out.add(el);
            }
        }
    }
    collectControlsForLabel(label, out) {
        if (!label) {
            return;
        }
        const forId = label.getAttribute?.('for');
        if (forId) {
            this.collectControlsById(forId, out);
        }
        const tracked = this.labelToControls.get(label);
        if (tracked) {
            for (const el of tracked) {
                out.add(el);
            }
        }
        if (hasElementChildren(label)) {
            collectRegisteredDescendants(label, this.elements, out);
        }
    }
    collectChildListNodes(nodes, enclosingLabel, out) {
        for (let i = 0; i < nodes.length; i++) {
            const node = nodes[i];
            if (!node || node.nodeType !== 1) {
                continue;
            }
            if (node.localName === 'label') {
                this.collectControlsForLabel(node, out);
                continue;
            }
            if (this.elements.has(node)) {
                out.add(node);
            }
            if (!hasElementChildren(node)) {
                continue;
            }
            if (this.controlsById.size > 0) {
                const nestedLabels = typeof node.getElementsByTagName === 'function'
                    ? node.getElementsByTagName('label')
                    : node.querySelectorAll?.('label');
                if (nestedLabels) {
                    for (let j = 0; j < nestedLabels.length; j++) {
                        this.collectControlsForLabel(nestedLabels[j], out);
                    }
                }
            }
            if (enclosingLabel) {
                collectRegisteredDescendants(node, this.elements, out);
            }
        }
    }
    handleStructuralMutations(mutations) {
        const affected = new Set();
        for (let i = 0; i < mutations.length; i++) {
            const mutation = mutations[i];
            if (mutation.type === 'attributes') {
                const target = mutation.target;
                if (mutation.attributeName === 'for' || (mutation.attributeName === undefined && target?.localName === 'label')) {
                    if (target?.localName === 'label') {
                        if (mutation.oldValue) {
                            this.collectControlsById(mutation.oldValue, affected);
                        }
                        this.collectControlsForLabel(target, affected);
                    }
                }
                else if (mutation.attributeName === 'id') {
                    if (mutation.oldValue) {
                        this.collectControlsById(mutation.oldValue, affected);
                    }
                    if (this.elements.has(target)) {
                        this.reindexControlId(target);
                        affected.add(target);
                    }
                    if (this.controlsById.size > 0) {
                        const nextId = getElementId(target);
                        if (nextId) {
                            this.collectControlsById(nextId, affected);
                        }
                    }
                }
                continue;
            }
            if (mutation.type === 'childList') {
                const added = mutation.addedNodes;
                const removed = mutation.removedNodes;
                const hasAdded = added && added.length > 0;
                const hasRemoved = removed && removed.length > 0;
                if (!hasAdded && !hasRemoved) {
                    continue;
                }
                const enclosingLabel = findEnclosingLabel(mutation.target, this.root);
                if (enclosingLabel && !enclosingLabel.getAttribute?.('for')) {
                    const tracked = this.observedLabels.has(enclosingLabel)
                        ? this.labelToControls.get(enclosingLabel)
                        : null;
                    if (!tracked) {
                        collectRegisteredDescendants(enclosingLabel, this.elements, affected);
                    }
                    else {
                        const descendants = new Set();
                        collectRegisteredDescendants(enclosingLabel, this.elements, descendants);
                        for (const el of descendants) {
                            if (!tracked.has(el)) {
                                affected.add(el);
                            }
                        }
                    }
                }
                if (hasAdded) {
                    this.collectChildListNodes(added, enclosingLabel, affected);
                }
                if (hasRemoved) {
                    this.collectChildListNodes(removed, enclosingLabel, affected);
                }
            }
        }
        for (const el of affected) {
            el[privateSyncLabelObserver](true);
        }
    }
    handleLabelContentMutations(mutations) {
        const affected = new Set();
        for (let i = 0; i < mutations.length; i++) {
            const mutation = mutations[i];
            const target = mutation.target;
            let cur = target;
            let matched = false;
            while (cur && cur !== this.root) {
                const dependents = this.labelToControls.get(cur);
                if (dependents) {
                    for (const el of dependents) {
                        affected.add(el);
                    }
                    matched = true;
                }
                cur = cur.parentNode;
            }
            if (!matched && target && !target.parentNode) {
                for (const [label, dependents] of this.labelToControls) {
                    if (nodeContainsTarget(label, target)) {
                        for (const el of dependents) {
                            affected.add(el);
                        }
                    }
                }
            }
        }
        for (const el of affected) {
            el[privateSyncLabelObserver](true);
        }
    }
    destroy() {
        this.disposed = true;
        this.structuralObserver.disconnect();
        this.labelContentObserver?.disconnect();
        this.labelContentObserver = null;
        this.observedLabels.clear();
        this.controlsById.clear();
        this.labelToControls.clear();
        this.controlToLabels.clear();
        this.elements.clear();
    }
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
        element[privateRootEntry].reindexControlId(element);
        return element[privateRootEntry];
    }
    if (element[privateRootEntry]) {
        unregisterRootLabelObserver(element);
    }
    let entry = rootLabelObservers.get(root);
    if (!entry) {
        entry = new RootLabelRegistry(root);
        rootLabelObservers.set(root, entry);
    }
    entry.addControl(element);
    return entry;
}
function unregisterRootLabelObserver(element) {
    const entry = element[privateRootEntry];
    if (!entry) {
        return;
    }
    entry.removeControl(element);
    element[privateRootEntry] = null;
}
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
        getAssociatedLabelText() {
            if (this.isConnected) {
                if (this[privateTrackAssociatedLabels] && this[privateLabelCacheValid]) {
                    return this[privateLastLabelText];
                }
                this[privateTrackAssociatedLabels] = true;
                this[privateRootEntry] = registerRootLabelObserver(this);
                return this[privateSyncLabelObserver](false);
            }
            return extractLabelsText(readLabelsArray(this), this);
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
            this[privateLabelCacheValid] = false;
            unregisterRootLabelObserver(this);
        }
        [privateSyncLabelObserver](notifyOnChange) {
            const labels = readLabelsArray(this);
            const currentText = extractLabelsText(labels, this);
            const prevText = this[privateLastLabelText];
            this[privateLastLabelText] = currentText;
            if (this.isConnected) {
                const entry = this[privateRootEntry] ?? registerRootLabelObserver(this);
                this[privateRootEntry] = entry;
                if (entry) {
                    entry.updateControlLabels(this, labels);
                    this[privateLabelCacheValid] = true;
                }
                else {
                    this[privateLabelCacheValid] = false;
                }
            }
            else {
                this[privateLabelCacheValid] = false;
            }
            if (notifyOnChange && prevText !== undefined && currentText !== prevText) {
                this.requestUpdate();
            }
            return currentText;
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