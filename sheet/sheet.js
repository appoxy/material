/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */

import '../internal/elevation/elevation.js'
import '../internal/focus/focus-ring.js'
import '../divider/divider.js'
import '../buttons/icon-button.js'
import '../icon/icon.js'
import { css, html, isServer, LitElement, nothing } from 'lit'
import { classMap } from 'lit/directives/class-map.js'
import { requestUpdateOnAriaChange } from '../internal/aria/delegate.js'
import { isRtl } from '../internal/controller/is-rtl.js'
const styles = css`
  :host {
    --_z-index: var(--md-sheet-z-index, 1000);
    --_scrim-color: var(--md-sheet-scrim-color, var(--md-sys-color-scrim, #000));
    --_scrim-opacity: var(--md-sheet-scrim-opacity, 0.32);
    --_outline-color: var(--md-sheet-outline-color, var(--md-sys-color-outline-variant, #cac4d0));
    --_drag-handle-color: var(--md-sheet-drag-handle-color, var(--md-sys-color-on-surface-variant, #49454f));
    --_icon-color: var(--md-sheet-icon-color, var(--md-sys-color-on-surface-variant, #49454f));
    --_content-color: var(--md-sheet-content-color, var(--md-sys-color-on-surface, #1d1b20));
    --_bottom-shape: var(--md-sheet-container-shape, var(--md-sys-shape-corner-extra-large, 28px));
    --_side-shape: var(--md-sheet-container-shape, var(--md-sys-shape-corner-large, 16px));
    --_bottom-max-width: var(--md-sheet-max-width, 640px);
    --_side-max-width: var(--md-sheet-max-width, 400px);

    display: none;
    position: fixed;
    inset: 0;
    z-index: var(--_z-index);
    pointer-events: none;
    box-sizing: border-box;
    overscroll-behavior: contain;
    align-items: flex-end;
    justify-content: center;
  }

  :host([open]) {
    display: flex;
  }

  /* Side sheet host alignments */
  :host([position='end']),
  :host([position='side']) {
    align-items: stretch;
    justify-content: flex-end;
  }

  :host([position='start']) {
    align-items: stretch;
    justify-content: flex-start;
  }

  :host([position='right']),
  :host([position='left']) {
    align-items: stretch;
  }

  /* Standard (non-modal) viewport-docked host bounds */
  :host(:not([inline])[type='standard']),
  :host(:not([inline])[modal='false']) {
    inset: auto 0 0 0;
    pointer-events: none;
  }

  :host(:not([inline])[position='end'][type='standard']),
  :host(:not([inline])[position='end'][modal='false']),
  :host(:not([inline])[position='side'][type='standard']),
  :host(:not([inline])[position='side'][modal='false']) {
    inset-block: 0;
    inset-inline-start: auto;
    inset-inline-end: 0;
  }

  :host(:not([inline])[position='start'][type='standard']),
  :host(:not([inline])[position='start'][modal='false']) {
    inset-block: 0;
    inset-inline-start: 0;
    inset-inline-end: auto;
  }

  :host(:not([inline])[position='right'][type='standard']),
  :host(:not([inline])[position='right'][modal='false']) {
    inset: 0 0 0 auto;
  }

  :host(:not([inline])[position='left'][type='standard']),
  :host(:not([inline])[position='left'][modal='false']) {
    inset: 0 auto 0 0;
  }

  /* Coplanar inline layout mode for standard side sheets inside flex/grid shells */
  :host([inline]) {
    position: sticky;
    inset: auto;
    top: 0;
    height: 100vh;
    height: 100svh;
    z-index: auto;
    pointer-events: auto;
    flex-shrink: 0;
    overflow: hidden;
  }

  .scrim {
    position: fixed;
    inset: 0;
    background-color: var(--_scrim-color);
    opacity: var(--_scrim-opacity);
    z-index: 1;
    pointer-events: auto;
    overflow: hidden;
    overscroll-behavior: contain;
  }

  /* Base Sheet Surface */
  .sheet {
    position: relative;
    z-index: 2;
    pointer-events: auto;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    color: var(--_content-color);
    outline: none;
    overflow: visible;
    overscroll-behavior: contain;
  }

  .surface {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
    width: 100%;
    border-radius: inherit;
    overflow: hidden;
  }

  /* Bottom Sheet Surface (M3 Bottom Sheets spec) */
  .sheet.bottom-sheet {
    --md-elevation-level: 1;
    --_actions-justify: var(--md-sheet-actions-justify, flex-end);
    --_headline-color: var(--md-sheet-headline-color, var(--md-sys-color-on-surface, #1d1b20));
    width: var(--md-sheet-width, 100%);
    max-width: var(--_bottom-max-width);
    max-height: var(--md-sheet-max-height, calc(100vh - 72px));
    max-height: var(--md-sheet-max-height, calc(100svh - 72px));
    margin: 0 auto;
    background-color: var(--md-sheet-container-color, var(--md-sys-color-surface-container-low, #f7f2fa));
    border-top-left-radius: var(--_bottom-shape);
    border-top-right-radius: var(--_bottom-shape);
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
  }

  :host([full-width]) .sheet.bottom-sheet {
    max-width: 100%;
    margin: 0;
  }

  :host([detached]) .sheet.bottom-sheet {
    margin: 16px auto;
    width: calc(100% - 32px);
    max-width: min(var(--_bottom-max-width), calc(100% - 32px));
    border-radius: var(--_bottom-shape);
  }

  /* Side Sheet Surface (M3 Side Sheets spec: max-width 400dp, full height) */
  .sheet.side-sheet {
    --_actions-justify: var(--md-sheet-actions-justify, flex-start);
    --_headline-color: var(--md-sheet-headline-color, var(--md-sys-color-on-surface-variant, #49454f));
    width: var(--md-sheet-width, 100%);
    max-width: var(--_side-max-width);
    height: 100%;
    max-height: var(--md-sheet-max-height, 100%);
  }

  :host([position='right']) .sheet.side-sheet {
    margin-left: auto;
    margin-right: 0;
  }

  :host([position='left']) .sheet.side-sheet {
    margin-right: auto;
    margin-left: 0;
  }

  :host([inline]) .sheet.side-sheet {
    width: var(--md-sheet-width, 360px);
    max-width: min(var(--_side-max-width), 100vw);
  }

  /* Modal Side Sheet: Surface container low, 16dp inner corners, level 1 elevation */
  .sheet.side-sheet.modal {
    --md-elevation-level: 1;
    background-color: var(--md-sheet-container-color, var(--md-sys-color-surface-container-low, #f7f2fa));
  }

  .sheet.side-sheet.modal.resolved-right {
    border-top-left-radius: var(--_side-shape);
    border-bottom-left-radius: var(--_side-shape);
    border-top-right-radius: 0;
    border-bottom-right-radius: 0;
  }

  .sheet.side-sheet.modal.resolved-left {
    border-top-right-radius: var(--_side-shape);
    border-bottom-right-radius: var(--_side-shape);
    border-top-left-radius: 0;
    border-bottom-left-radius: 0;
  }

  /* Standard Side Sheet: Surface container, 0dp corners, 1px outline-variant inner divider */
  .sheet.side-sheet.standard {
    --md-elevation-level: 0;
    width: var(--md-sheet-width, min(400px, 100vw));
    background-color: var(--md-sheet-container-color, var(--md-sys-color-surface, #fef7ff));
    border-radius: 0;
  }

  .sheet.side-sheet.standard.resolved-right {
    border-left: 1px solid var(--_outline-color);
  }

  .sheet.side-sheet.standard.resolved-left {
    border-right: 1px solid var(--_outline-color);
  }

  /* Detached Side Sheet: 16dp margins and 16dp radius on all four corners */
  :host([detached]) .sheet.side-sheet {
    margin: 16px;
    height: calc(100% - 32px);
    max-height: calc(100% - 32px);
    width: calc(100% - 32px);
    max-width: min(var(--_side-max-width), calc(100vw - 32px));
    border-radius: var(--_side-shape);
  }

  :host([position='right'][detached]) .sheet.side-sheet {
    margin-left: auto;
    margin-right: 16px;
  }

  :host([position='left'][detached]) .sheet.side-sheet {
    margin-right: auto;
    margin-left: 16px;
  }

  :host([detached]) .sheet.side-sheet.standard {
    width: var(--md-sheet-width, min(400px, calc(100vw - 32px)));
    border: 1px solid var(--_outline-color);
  }

  :host([full-width]) .sheet.side-sheet {
    max-width: 100%;
    width: 100%;
  }

  md-elevation {
    border-radius: inherit;
    pointer-events: none;
  }

  .sheet > md-focus-ring {
    z-index: 2;
    border-radius: inherit;
  }

  /* Drag Handle (32dp x 4dp pill in centered pill button inside full-width 48dp drag band) */
  .drag-handle-bar {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 48px;
    min-height: 48px;
    flex-shrink: 0;
    cursor: grab;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
  }

  .drag-handle-bar:active {
    cursor: grabbing;
  }

  .drag-handle-container {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    align-self: center;
    appearance: none;
    background: transparent;
    border: none;
    padding: 0;
    width: 64px;
    height: 28px;
    min-height: 28px;
    border-radius: 9999px;
    flex-shrink: 0;
    color: inherit;
    font: inherit;
    outline: none;
    cursor: grab;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 150ms linear;
  }

  .drag-handle-container::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: max(64px, 100%);
    height: 48px;
    transform: translate(-50%, -50%);
  }

  .drag-handle-container md-focus-ring {
    --md-focus-ring-shape: 9999px;
  }

  .drag-handle-container:hover {
    background-color: color-mix(in srgb, var(--_drag-handle-color) 8%, transparent);
  }

  .drag-handle-container:focus-visible {
    background-color: color-mix(in srgb, var(--_drag-handle-color) 12%, transparent);
  }

  .drag-handle-container:active {
    cursor: grabbing;
    background-color: color-mix(in srgb, var(--_drag-handle-color) 12%, transparent);
  }

  .drag-handle-container:hover .drag-handle,
  .drag-handle-container:focus-visible .drag-handle {
    opacity: 0.6;
  }

  .drag-handle {
    width: 32px;
    height: 4px;
    border-radius: 2px;
    background-color: var(--_drag-handle-color);
    opacity: 0.4;
    pointer-events: none;
  }

  /* Header (Back button, Headline, Close button) */
  .header {
    display: flex;
    align-items: center;
    gap: 12px;
    box-sizing: border-box;
    flex-shrink: 0;
    color: var(--_icon-color);
  }

  .sheet:not(.with-header) .header {
    display: none;
  }

  /* Side Sheet header spacing (24dp outer text padding, 12dp icon button inset) */
  .sheet.side-sheet .header {
    min-height: 64px;
    padding: 12px 24px;
  }

  .sheet.side-sheet.with-back .header {
    padding-inline-start: 12px;
  }

  .sheet.side-sheet.with-close .header {
    padding-inline-end: 12px;
  }

  /* Bottom Sheet header spacing */
  .sheet.bottom-sheet .header {
    padding: 0 24px 16px 24px;
  }

  .sheet.bottom-sheet:not(.with-drag-handle) .header {
    padding-top: 24px;
  }

  .sheet.bottom-sheet.with-back .header {
    padding-inline-start: 12px;
    padding-top: 12px;
  }

  .sheet.bottom-sheet.with-close .header {
    padding-inline-end: 12px;
    padding-top: 12px;
  }

  .sheet.bottom-sheet.with-drag-handle.with-back .header,
  .sheet.bottom-sheet.with-drag-handle.with-close .header {
    padding-top: 0;
  }

  .back-button-wrapper,
  .close-button-wrapper {
    display: none;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    color: var(--_icon-color);
  }

  .back-button-wrapper.visible,
  .close-button-wrapper.visible {
    display: inline-flex;
  }

  .back-icon:dir(rtl) {
    transform: scaleX(-1);
  }

  .headline {
    flex: 1 1 auto;
    min-width: 0;
    margin: 0;
    font-family: var(
      --md-sheet-headline-font,
      var(--md-sys-typescale-title-large-font, var(--md-ref-typeface-brand, Roboto))
    );
    font-size: var(--md-sheet-headline-size, var(--md-sys-typescale-title-large-size, 1.375rem));
    line-height: var(--md-sheet-headline-line-height, var(--md-sys-typescale-title-large-line-height, 1.75rem));
    font-weight: var(--md-sheet-headline-weight, var(--md-sys-typescale-title-large-weight, 400));
    color: var(--_headline-color);
  }

  /* Optional Header & Footer Dividers */
  .header-divider,
  .actions-divider {
    display: none;
    flex-shrink: 0;
  }

  .sheet.with-divider.with-header .header-divider {
    display: flex;
  }

  .sheet.with-divider.with-actions .actions-divider {
    display: flex;
  }

  /* Scrollable Body Content */
  .content-scroller {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    box-sizing: border-box;
    padding: 0 24px 16px 24px;
  }

  .sheet.bottom-sheet:not(.with-drag-handle):not(.with-header) .content-scroller,
  .sheet.side-sheet:not(.with-drag-handle):not(.with-header) .content-scroller {
    padding-top: 24px;
  }

  .sheet.with-divider.with-header .content-scroller {
    padding-top: 16px;
  }

  .content {
    font-family: var(
      --md-sheet-content-font,
      var(--md-sys-typescale-body-medium-font, var(--md-ref-typeface-plain, Roboto))
    );
    font-size: var(--md-sheet-content-size, var(--md-sys-typescale-body-medium-size, 0.875rem));
    line-height: var(--md-sheet-content-line-height, var(--md-sys-typescale-body-medium-line-height, 1.25rem));
    font-weight: var(--md-sheet-content-weight, var(--md-sys-typescale-body-medium-weight, 400));
    color: var(--_content-color);
  }

  ::slotted(md-list) {
    --md-list-container-color: transparent;
    background: transparent;
    margin: 0 -24px;
  }

  /* Bottom Actions Area (M3 Side Sheets: 72dp min-height, 16dp top / 24dp bottom, start-aligned) */
  .actions {
    display: none;
    position: relative;
    flex-shrink: 0;
    box-sizing: border-box;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    min-height: 72px;
    padding: 16px 24px 24px 24px;
    justify-content: var(--_actions-justify);
  }

  .sheet.with-actions .actions {
    display: flex;
  }

  slot[name='actions']::slotted(div) {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    width: 100%;
    justify-content: var(--_actions-justify);
  }

  @media (forced-colors: active) {
    .sheet {
      outline: 2px solid WindowText;
    }

    .drag-handle-container:focus-visible {
      outline: 2px solid ButtonText;
      outline-offset: 2px;
    }
  }
`

const SIDE_POSITIONS = new Set(['end', 'side', 'start', 'right', 'left'])
const DRAG_CLICK_SUPPRESS_PX = 6
const INERT_EXEMPT_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'TEMPLATE',
  'LINK',
  'META',
  'NOSCRIPT',
  'MD-SNACKBAR',
  'MD-DIALOG',
])
const NATIVE_FOCUSABLE_TAGS = new Set(['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'SUMMARY'])
const DEFAULT_MODAL_ROOT = {}
const MODAL_INERT_STATES = new WeakMap()

function getModalRoot(sheet) {
  if (sheet.ownerDocument && typeof sheet.ownerDocument === 'object') {
    return sheet.ownerDocument
  }
  const rootNode = typeof sheet.getRootNode === 'function' ? sheet.getRootNode() : null
  if (rootNode && rootNode !== sheet && typeof rootNode === 'object') {
    return rootNode
  }
  if (typeof document !== 'undefined' && document && typeof document === 'object') {
    return document
  }
  let top = sheet
  while (top?.parentNode || top?.parentElement) {
    top = top.parentNode ?? top.parentElement
  }
  return top && top !== sheet && typeof top === 'object' ? top : DEFAULT_MODAL_ROOT
}

function getModalInertState(root) {
  let state = MODAL_INERT_STATES.get(root)
  if (!state) {
    state = { stack: [], managed: new Map() }
    MODAL_INERT_STATES.set(root, state)
  }
  return state
}

function isExemptFromInert(el) {
  const tag = typeof el?.tagName === 'string' ? el.tagName.toUpperCase() : ''
  if (INERT_EXEMPT_TAGS.has(tag)) return true
  if (tag === 'DIALOG') {
    if (!el.open && !el.hasAttribute?.('open')) return true
    try {
      if (typeof el.matches === 'function' && el.matches(':modal')) return true
    } catch {}
  }
  return false
}

function collectShadowSlotSiblings(node, siblings, visitedSlots = new Set()) {
  let slot = node?.assignedSlot ?? null
  while (slot && !visitedSlots.has(slot)) {
    visitedSlots.add(slot)
    let current = slot
    while (current) {
      const parent = current.parentNode ?? current.parentElement
      if (!parent) break
      const children = parent.children
      if (children) {
        for (let i = 0; i < children.length; i++) {
          const sibling = children[i]
          if (sibling && sibling !== current && !isExemptFromInert(sibling)) {
            siblings.add(sibling)
          }
        }
      }
      const isShadow =
        (typeof ShadowRoot !== 'undefined' && parent instanceof ShadowRoot) ||
        Boolean(parent.host && parent.nodeType === 11)
      if (isShadow) {
        break
      }
      if (parent.assignedSlot) {
        collectShadowSlotSiblings(parent, siblings, visitedSlots)
      }
      current = parent
    }
    slot = slot.assignedSlot ?? null
  }
}

function collectOutsideSiblings(sheet) {
  const siblings = new Set()
  const doc = sheet.ownerDocument ?? (typeof document !== 'undefined' ? document : null)
  const stopBody = doc?.body ?? null
  const stopDocEl = doc?.documentElement ?? null

  let current = sheet
  while (current && current !== stopBody && current !== stopDocEl) {
    if (current.assignedSlot) {
      collectShadowSlotSiblings(current, siblings)
    }
    const parent = current.parentNode ?? current.parentElement
    if (!parent) break
    const children = parent.children
    if (children) {
      for (let i = 0; i < children.length; i++) {
        const sibling = children[i]
        if (sibling && sibling !== current && !isExemptFromInert(sibling)) {
          siblings.add(sibling)
        }
      }
    }
    const isShadow =
      (typeof ShadowRoot !== 'undefined' && parent instanceof ShadowRoot) ||
      Boolean(parent.host && parent.nodeType === 11)
    if (isShadow) {
      current = parent.host
    } else if (parent === stopBody || parent === stopDocEl) {
      break
    } else {
      current = parent
    }
  }
  return siblings
}

function syncModalInert(state) {
  for (let i = state.stack.length - 1; i >= 0; i--) {
    const candidate = state.stack[i]
    if ((!candidate.isOpen && !candidate.isOpening) || !candidate.isModal || candidate.isConnected === false) {
      state.stack.splice(i, 1)
    }
  }

  const topSheet = state.stack[state.stack.length - 1]
  const nextInert = topSheet ? collectOutsideSiblings(topSheet) : new Set()

  for (const [el, wasInert] of state.managed.entries()) {
    if (!nextInert.has(el)) {
      if (!wasInert) {
        el.inert = false
        el.removeAttribute?.('inert')
      }
      state.managed.delete(el)
    }
  }

  for (const el of nextInert) {
    if (!state.managed.has(el)) {
      const wasInert = Boolean(el.inert || el.hasAttribute?.('inert'))
      state.managed.set(el, wasInert)
    }
    el.inert = true
    el.setAttribute?.('inert', '')
  }
}

function activateModalInert(sheet) {
  const root = getModalRoot(sheet)
  sheet._modalInertRoot = root
  const state = getModalInertState(root)
  const existingIdx = state.stack.indexOf(sheet)
  if (existingIdx !== -1) {
    state.stack.splice(existingIdx, 1)
  }
  state.stack.push(sheet)
  syncModalInert(state)
}

function deactivateModalInert(sheet) {
  const root = sheet._modalInertRoot ?? getModalRoot(sheet)
  sheet._modalInertRoot = null
  const state = MODAL_INERT_STATES.get(root)
  if (!state) return
  const idx = state.stack.indexOf(sheet)
  if (idx !== -1) {
    state.stack.splice(idx, 1)
  }
  syncModalInert(state)
}

function isTopmostModalSheet(sheet) {
  const root = sheet._modalInertRoot ?? getModalRoot(sheet)
  const state = MODAL_INERT_STATES.get(root)
  if (!state || state.stack.length === 0) return true
  return state.stack[state.stack.length - 1] === sheet
}

function getDeepActiveElement(root = typeof document !== 'undefined' ? document : null) {
  let active = root?.activeElement ?? null
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement
  }
  return active
}

function isNodeDisabledOrHidden(el) {
  if (!el) return true
  if (el.hidden === true || el.hasAttribute?.('hidden')) return true
  if (el.inert === true || el.hasAttribute?.('inert')) return true
  if (el.getAttribute?.('aria-hidden') === 'true') return true
  if (el.disabled === true || el.hasAttribute?.('disabled')) return true
  if (el.style?.display === 'none' || el.style?.visibility === 'hidden') return true
  if (
    typeof window !== 'undefined' &&
    typeof window.getComputedStyle === 'function' &&
    typeof Element !== 'undefined' &&
    el instanceof Element
  ) {
    const cs = window.getComputedStyle(el)
    if (cs.display === 'none' || cs.visibility === 'hidden') return true
  }
  return false
}

function isElementInteractableWithin(el, boundary) {
  if (!el) return false
  let current = el
  while (current && current !== boundary) {
    if (isNodeDisabledOrHidden(current)) return false
    current = current.parentElement ?? current.parentNode ?? null
  }
  return true
}

function getExplicitTabIndex(el) {
  const raw = el.getAttribute?.('tabindex')
  if (raw !== null && raw !== undefined && raw !== '') {
    const parsed = Number(raw)
    if (!Number.isNaN(parsed)) return parsed
  }
  return null
}

function isElementTabbable(el) {
  const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : ''
  if (tag === 'SLOT') return false
  if (tag === 'INPUT') {
    const inputType = (el.type || el.getAttribute?.('type') || '').toLowerCase()
    if (inputType === 'hidden') return false
    if (inputType === 'radio' && !el.checked && el.name) {
      const scope = el.form ?? (typeof el.getRootNode === 'function' ? el.getRootNode() : null)
      if (typeof scope?.querySelectorAll === 'function') {
        const radios = scope.querySelectorAll('input[type="radio"]:checked')
        for (let i = 0; i < radios.length; i++) {
          if (radios[i] !== el && radios[i].name === el.name && (radios[i].form ?? null) === (el.form ?? null)) {
            return false
          }
        }
      }
    }
  }
  const explicit = getExplicitTabIndex(el)
  if (explicit !== null) {
    return explicit >= 0
  }
  if (typeof el.tabIndex === 'number') {
    return el.tabIndex >= 0
  }
  if (NATIVE_FOCUSABLE_TAGS.has(tag)) {
    return typeof el.focus === 'function'
  }
  if (tag === 'A' || tag === 'AREA') {
    return Boolean(el.href || el.hasAttribute?.('href')) && typeof el.focus === 'function'
  }
  return false
}

function collectTabbablesFromNode(node, out, seen) {
  if (!node || seen.has(node) || isNodeDisabledOrHidden(node)) return
  seen.add(node)

  const tag = typeof node.tagName === 'string' ? node.tagName.toUpperCase() : ''
  if (tag === 'SLOT' || typeof node.assignedElements === 'function') {
    const assigned = typeof node.assignedElements === 'function' ? node.assignedElements() : []
    const slotItems = assigned.length > 0 ? assigned : (node.children ?? [])
    for (let i = 0; i < slotItems.length; i++) {
      collectTabbablesFromNode(slotItems[i], out, seen)
    }
    return
  }

  if (node.shadowRoot) {
    const explicit = getExplicitTabIndex(node)
    const propNegative =
      explicit === null &&
      typeof node.tabIndex === 'number' &&
      node.tabIndex < 0 &&
      Boolean(node.hasAttribute?.('tabindex'))
    if ((explicit !== null && explicit < 0) || propNegative) {
      return
    }
    if (!node.shadowRoot.delegatesFocus && isElementTabbable(node)) {
      out.push(node)
    }
    const shadowChildren = node.shadowRoot.children ?? []
    for (let i = 0; i < shadowChildren.length; i++) {
      collectTabbablesFromNode(shadowChildren[i], out, seen)
    }
    return
  }

  if (isElementTabbable(node)) {
    out.push(node)
    if (NATIVE_FOCUSABLE_TAGS.has(tag)) {
      return
    }
  }

  const children = node.children ?? []
  for (let i = 0; i < children.length; i++) {
    collectTabbablesFromNode(children[i], out, seen)
  }
}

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
export class Sheet extends LitElement {
  static styles = [styles]

  static properties = {
    open: { type: Boolean, reflect: true, noAccessor: true },
    position: { type: String, reflect: true },
    type: { type: String, reflect: true },
    modal: {
      type: Boolean,
      reflect: true,
      converter: {
        fromAttribute: (value) => (value === null ? true : value !== 'false'),
        toAttribute: (value) => (value ? '' : 'false'),
      },
    },
    inline: { type: Boolean, reflect: true },
    detached: { type: Boolean, reflect: true },
    divider: { type: Boolean, reflect: true },
    hasDragHandle: {
      attribute: 'has-drag-handle',
      noAccessor: true,
      converter: {
        fromAttribute: (value) => (value === null ? undefined : value !== 'false'),
      },
    },
    hasCloseButton: {
      attribute: 'has-close-button',
      noAccessor: true,
      converter: {
        fromAttribute: (value) => (value === null ? undefined : value !== 'false'),
      },
    },
    hasBackButton: { type: Boolean, attribute: 'has-back-button', reflect: true },
    closeLabel: { type: String, attribute: 'close-label' },
    backLabel: { type: String, attribute: 'back-label' },
    headline: { type: String, reflect: true },
    returnValue: { type: String },
    preventScrimClose: { type: Boolean, attribute: 'prevent-scrim-close', reflect: true },
    fullWidth: { type: Boolean, attribute: 'full-width', reflect: true },
    quick: { type: Boolean, reflect: true },
  }

  get isSideSheet() {
    return SIDE_POSITIONS.has(this.position)
  }

  get isModal() {
    if (this.inline) return false
    return this.type !== 'standard' && this.modal !== false
  }

  get hasDragHandle() {
    return this._hasDragHandle ?? !this.isSideSheet
  }

  set hasDragHandle(value) {
    const oldValue = this.hasDragHandle
    this._hasDragHandle = value === undefined || value === null ? undefined : Boolean(value)
    this.requestUpdate('hasDragHandle', oldValue)
  }

  get hasCloseButton() {
    return this._hasCloseButton ?? this.isSideSheet
  }

  set hasCloseButton(value) {
    const oldValue = this.hasCloseButton
    this._hasCloseButton = value === undefined || value === null ? undefined : Boolean(value)
    this.requestUpdate('hasCloseButton', oldValue)
  }

  get open() {
    return this.isOpen
  }

  set open(value) {
    const boolValue = Boolean(value)
    if (boolValue) {
      if (this.isOpen && !this.isClosing && !this.hasAttribute('open')) {
        this.setAttribute('open', '')
      }
      this.show()
    } else {
      this.close()
    }
  }

  constructor() {
    super()
    this.isOpen = false
    this.isOpening = false
    this.isClosing = false
    /** @type {'bottom' | 'end' | 'start' | 'side' | 'right' | 'left'} */
    this.position = 'bottom'
    /** @type {'' | 'modal' | 'standard'} */
    this.type = ''
    this.modal = true
    this.inline = false
    this.detached = false
    this.divider = false
    this._hasDragHandle = undefined
    this._hasCloseButton = undefined
    this.hasBackButton = false
    this.closeLabel = 'Close'
    this.backLabel = 'Back'
    this.headline = ''
    this.returnValue = ''
    this.preventScrimClose = false
    this.fullWidth = false
    this.quick = false

    this.hasHeadlineSlot = false
    this.hasActionsSlot = false
    this.hasBackSlot = false
    this.hasCloseSlot = false

    this.prevActiveElement = null
    this._modalInertRoot = null
    this._animId = 0
    this._springTimeout = null

    // Gesture tracking state
    this.isDragging = false
    this.dragPending = false
    this.dragStartX = 0
    this.dragStartY = 0
    this.dragCurrentX = 0
    this.dragCurrentY = 0
    this.dragStartTime = 0
    this._maxDragDistance = 0
    this._suppressHandleClick = false
    this._suppressHandleClickUntil = 0

    this.handleKeydown = this.handleKeydown.bind(this)
    this.handleSubmit = this.handleSubmit.bind(this)
    this.handleHandlePointerDown = this.handleHandlePointerDown.bind(this)
    this.handleHandleClick = this.handleHandleClick.bind(this)
    this.handleHeaderPointerDown = this.handleHeaderPointerDown.bind(this)
    this.handlePointerMove = this.handlePointerMove.bind(this)
    this.handlePointerUp = this.handlePointerUp.bind(this)

    if (!isServer) {
      this.addEventListener('submit', this.handleSubmit)
    }
  }

  get sheet() {
    return this.renderRoot.querySelector('.sheet')
  }

  get scrim() {
    return this.renderRoot.querySelector('.scrim')
  }

  get scroller() {
    return this.renderRoot.querySelector('.content-scroller')
  }

  /**
   * Resolves the physical edge ('bottom' | 'left' | 'right') accounting for RTL direction.
   */
  getResolvedSide() {
    if (!this.isSideSheet) return 'bottom'
    if (this.position === 'right') return 'right'
    if (this.position === 'left') return 'left'
    const rtl = !isServer && this.isConnected ? isRtl(this) : false
    if (this.position === 'start') {
      return rtl ? 'right' : 'left'
    }
    // 'end' or 'side'
    return rtl ? 'left' : 'right'
  }

  getClosedTransform(resolvedSide = this.getResolvedSide()) {
    if (resolvedSide === 'left') return 'translateX(-100%)'
    if (resolvedSide === 'right') return 'translateX(100%)'
    return 'translateY(100%)'
  }

  shouldSkipAnimation() {
    if (this.quick || isServer) return true
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  }

  connectedCallback() {
    super.connectedCallback()
    if (this.hasAttribute('open') && !this.isOpen && !this.isOpening) {
      this.show()
    } else if (this.isOpen && !this.isClosing) {
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.removeEventListener('keydown', this.handleKeydown)
        window.addEventListener('keydown', this.handleKeydown)
      }
      if (this.isModal) {
        activateModalInert(this)
      }
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.cleanupListeners()
  }

  updated(changed) {
    super.updated(changed)
    if (this.isOpen && !this.isClosing && (changed.has('modal') || changed.has('type') || changed.has('inline'))) {
      if (this.isModal) {
        const focusInside = this.isFocusInsideSheet()
        if (!focusInside && typeof document !== 'undefined') {
          this.prevActiveElement = getDeepActiveElement(this.ownerDocument ?? document)
        }
        activateModalInert(this)
        if (!focusInside) {
          this.focusContent()
        }
      } else {
        deactivateModalInert(this)
      }
    }
  }

  /**
   * Opens the sheet and fires a cancelable `open` event.
   * After the entrance animation finishes, an `opened` event is fired.
   *
   * @return {Promise<void>}
   */
  async show() {
    if (this.isOpening || (this.isOpen && !this.isClosing)) return
    const animId = ++this._animId
    this.isOpening = true
    this.isClosing = false

    await this.updateComplete
    if (animId !== this._animId) return

    const preventOpen = !this.dispatchEvent(new Event('open', { cancelable: true }))
    if (preventOpen) {
      this.isOpening = false
      this.isOpen = false
      this.removeAttribute('open')
      this.cleanupListeners()
      return
    }

    this.isOpen = true
    this.setAttribute('open', '')
    await this.updateComplete
    if (animId !== this._animId) return

    if (typeof document !== 'undefined') {
      this.prevActiveElement = getDeepActiveElement(this.ownerDocument ?? document)
    }
    if (this.isConnected !== false) {
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.removeEventListener('keydown', this.handleKeydown)
        window.addEventListener('keydown', this.handleKeydown)
      }
      if (this.isModal) {
        activateModalInert(this)
        this.focusContent()
      }
    }

    if (this.scroller) {
      this.scroller.scrollTop = 0
    }

    const sheet = this.sheet
    const scrim = this.scrim

    if (this.shouldSkipAnimation() || !sheet) {
      if (sheet) {
        sheet.style.transition = ''
        sheet.style.transform = ''
      }
      if (scrim) {
        scrim.style.transition = ''
        scrim.style.opacity = ''
      }
      this.isOpening = false
      this.dispatchEvent(new Event('opened'))
      if (this.isConnected !== false && this.isModal && !this.isFocusInsideSheet()) {
        this.focusContent()
      }
      return
    }

    const closedTransform = this.getClosedTransform()

    sheet.style.transition = 'none'
    sheet.style.transform = closedTransform
    if (scrim) {
      scrim.style.transition = 'none'
      scrim.style.opacity = '0'
    }

    // Force reflow before starting transition
    void sheet.offsetHeight

    const duration = 300
    const easing = 'cubic-bezier(0.2, 0, 0, 1)'

    sheet.style.transition = `transform ${duration}ms ${easing}`
    sheet.style.transform = 'translate3d(0, 0, 0)'

    if (scrim) {
      scrim.style.transition = `opacity ${duration}ms linear`
      scrim.style.opacity = ''
    }

    await new Promise((resolve) => {
      const onEnd = (e) => {
        if (e.target === sheet && e.propertyName === 'transform') {
          sheet.removeEventListener('transitionend', onEnd)
          resolve()
        }
      }
      sheet.addEventListener('transitionend', onEnd)
      setTimeout(() => {
        sheet.removeEventListener('transitionend', onEnd)
        resolve()
      }, duration + 50)
    })

    if (animId !== this._animId) return

    sheet.style.transition = ''
    sheet.style.transform = ''
    if (scrim) {
      scrim.style.transition = ''
    }

    this.isOpening = false
    this.dispatchEvent(new Event('opened'))
    if (this.isConnected !== false && this.isModal && !this.isFocusInsideSheet()) {
      this.focusContent()
    }
  }

  /**
   * Closes the sheet and fires a cancelable `close` event.
   * After the exit animation finishes, a `closed` event is fired.
   *
   * @param {string} [returnValue] Optional return value or reason for closing.
   * @return {Promise<void>}
   */
  async close(returnValue = this.returnValue) {
    if (this.isClosing || (!this.isOpen && !this.isOpening)) return
    if (!this.isOpen && this.isOpening) {
      this._animId++
      this.isOpening = false
      this.removeAttribute('open')
      this.cleanupListeners()
      return
    }
    const resolvedReturnValue = returnValue ?? ''
    const closeEvent = new CustomEvent('close', {
      cancelable: true,
      detail: { returnValue: resolvedReturnValue },
    })
    const preventClose = !this.dispatchEvent(closeEvent)
    if (preventClose) {
      if (this.isOpen) {
        this.setAttribute('open', '')
      }
      return
    }

    const animId = ++this._animId
    this.isClosing = true
    this.isOpening = false
    this.returnValue = resolvedReturnValue

    const wasModal = this.isModal
    const sheet = this.sheet
    const scrim = this.scrim

    if (!this.shouldSkipAnimation() && sheet) {
      const duration = 200
      const easing = 'cubic-bezier(0.3, 0, 1, 1)'
      const closedTransform = this.getClosedTransform()

      sheet.style.transition = `transform ${duration}ms ${easing}`
      sheet.style.transform = closedTransform

      if (scrim) {
        scrim.style.transition = `opacity ${duration}ms linear`
        scrim.style.opacity = '0'
      }

      await new Promise((resolve) => {
        const onEnd = (e) => {
          if (e.target === sheet && e.propertyName === 'transform') {
            sheet.removeEventListener('transitionend', onEnd)
            resolve()
          }
        }
        sheet.addEventListener('transitionend', onEnd)
        setTimeout(() => {
          sheet.removeEventListener('transitionend', onEnd)
          resolve()
        }, duration + 50)
      })

      if (animId !== this._animId) return
    }

    if (sheet) {
      sheet.style.transition = ''
      sheet.style.transform = ''
    }
    if (scrim) {
      scrim.style.transition = ''
      scrim.style.opacity = ''
    }

    const shouldRestoreFocus = wasModal || this.isFocusInsideSheet()
    this.isOpen = false
    this.isClosing = false
    this.removeAttribute('open')
    this.cleanupListeners()

    if (shouldRestoreFocus && this.prevActiveElement && typeof this.prevActiveElement.focus === 'function') {
      try {
        this.prevActiveElement.focus({ preventScroll: true })
      } catch {}
    }
    this.prevActiveElement = null

    this.dispatchEvent(
      new CustomEvent('closed', {
        detail: { returnValue: resolvedReturnValue },
      }),
    )
  }

  cleanupListeners() {
    if (this._springTimeout) {
      clearTimeout(this._springTimeout)
      this._springTimeout = null
    }
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('keydown', this.handleKeydown)
    }
    deactivateModalInert(this)
  }

  getTabbableElements() {
    const out = []
    const seen = new Set()
    const rootContainer = this.sheet ?? this.renderRoot
    const shadowChildren = rootContainer?.children ?? []
    for (let i = 0; i < shadowChildren.length; i++) {
      collectTabbablesFromNode(shadowChildren[i], out, seen)
    }
    // Fallback for test environments where renderRoot does not expose a full shadow DOM tree
    if (out.length === 0 && this.children) {
      for (let i = 0; i < this.children.length; i++) {
        collectTabbablesFromNode(this.children[i], out, seen)
      }
    }
    return out
  }

  isNodeInsideSheet(node) {
    if (!node) return false
    if (node === this || node === this.sheet || node === this.renderRoot) return true
    if (typeof this.contains === 'function' && this.contains(node)) return true
    if (typeof this.renderRoot?.contains === 'function' && this.renderRoot.contains(node)) return true
    let current = node
    while (current) {
      if (current === this || current === this.sheet || current === this.renderRoot) {
        return true
      }
      current = current.parentNode ?? current.parentElement ?? current.host ?? null
    }
    return false
  }

  isFocusInsideSheet(
    active = getDeepActiveElement(this.ownerDocument ?? (typeof document !== 'undefined' ? document : null)),
  ) {
    if (!active) return false
    if (this.isNodeInsideSheet(active)) return true
    const doc = this.ownerDocument ?? (typeof document !== 'undefined' ? document : null)
    const docActive = doc?.activeElement ?? null
    return active === getDeepActiveElement(doc) && this.isNodeInsideSheet(docActive)
  }

  isEventOrFocusInsideSheet(e) {
    if (typeof e?.composedPath === 'function') {
      const path = e.composedPath()
      if (
        path.includes(this) ||
        (this.sheet && path.includes(this.sheet)) ||
        (this.renderRoot && path.includes(this.renderRoot))
      ) {
        return true
      }
    }
    if (this.isNodeInsideSheet(e?.target)) return true
    return this.isFocusInsideSheet()
  }

  focusContent() {
    const autofocusCandidates =
      typeof this.querySelectorAll === 'function'
        ? this.querySelectorAll('[autofocus]')
        : this.querySelector?.('[autofocus]')
          ? [this.querySelector('[autofocus]')]
          : []
    for (let i = 0; i < autofocusCandidates.length; i++) {
      const candidate = autofocusCandidates[i]
      if (isElementInteractableWithin(candidate, this) && typeof candidate.focus === 'function') {
        candidate.focus({ preventScroll: true })
        return
      }
    }

    const closeSlot = this.renderRoot?.querySelector?.('.close-button-wrapper.visible slot[name="close-button"]')
    const assignedCloseEls = typeof closeSlot?.assignedElements === 'function' ? closeSlot.assignedElements() : []
    if (this.hasCloseSlot || assignedCloseEls.length > 0) {
      const slotTabbables = []
      const seen = new Set()
      for (let i = 0; i < assignedCloseEls.length; i++) {
        collectTabbablesFromNode(assignedCloseEls[i], slotTabbables, seen)
      }
      if (slotTabbables.length > 0 && typeof slotTabbables[0].focus === 'function') {
        slotTabbables[0].focus({ preventScroll: true })
        return
      }
    } else {
      const closeBtn =
        this.renderRoot?.querySelector?.('.close-button-wrapper.visible .close-btn') ??
        this.renderRoot?.querySelector?.('.close-button-wrapper.visible md-icon-button')
      if (closeBtn && !isNodeDisabledOrHidden(closeBtn) && typeof closeBtn.focus === 'function') {
        closeBtn.focus({ preventScroll: true })
        return
      }
    }
    const dragHandle = this.renderRoot?.querySelector?.('.drag-handle-container')
    if (dragHandle && !isNodeDisabledOrHidden(dragHandle) && typeof dragHandle.focus === 'function') {
      dragHandle.focus({ preventScroll: true })
      return
    }
    const firstTabbable = this.getTabbableElements()[0]
    if (firstTabbable && typeof firstTabbable.focus === 'function') {
      firstTabbable.focus({ preventScroll: true })
      return
    }
    const focusable = this.sheet
    if (focusable && typeof focusable.focus === 'function') {
      focusable.focus({ preventScroll: true })
    }
  }

  handleSubmit(event) {
    const form = event.target
    if (!form || form.method !== 'dialog') return
    event.preventDefault()
    const submitter = event.submitter
    this.close(submitter?.getAttribute('value') ?? this.returnValue)
  }

  hasOpenTopLayerDialog(e, active, doc) {
    const isModalDialog = (node) => {
      if (!node || typeof node !== 'object') return false
      const tag = typeof node.tagName === 'string' ? node.tagName.toUpperCase() : ''
      if (tag === 'MD-DIALOG' && (node.open || node.hasAttribute?.('open'))) return true
      if (tag === 'DIALOG' && node.open) {
        try {
          if (typeof node.matches === 'function') return node.matches(':modal')
        } catch {}
        return true
      }
      return false
    }
    if (typeof e?.composedPath === 'function' && e.composedPath().some(isModalDialog)) {
      return true
    }
    let current = active
    while (current) {
      if (isModalDialog(current)) return true
      current = current.parentNode ?? current.parentElement ?? current.host ?? null
    }
    if (typeof doc?.querySelector === 'function') {
      try {
        if (doc.querySelector('dialog:modal, md-dialog[open]')) return true
      } catch {
        try {
          if (doc.querySelector('md-dialog[open]')) return true
        } catch {}
      }
    }
    return false
  }

  handleKeydown(e) {
    if (e.defaultPrevented || !this.isOpen || this.isClosing || this.inert || this.hasAttribute?.('inert')) return
    if (e.key !== 'Escape' && e.key !== 'Tab') return
    const doc = this.ownerDocument ?? (typeof document !== 'undefined' ? document : null)
    const active = getDeepActiveElement(doc)
    if (this.hasOpenTopLayerDialog(e, active, doc)) return

    if (this.isModal) {
      if (!isTopmostModalSheet(this)) return

      if (e.key === 'Escape') {
        const cancelEvent = new Event('cancel', { cancelable: true })
        this.dispatchEvent(cancelEvent)
        if (!cancelEvent.defaultPrevented) {
          e.preventDefault?.()
          e.stopPropagation?.()
          this.close('escape')
        }
        return
      }

      if (e.key === 'Tab' && !e.altKey && !e.ctrlKey && !e.metaKey) {
        const tabbables = this.getTabbableElements()
        if (tabbables.length === 0) {
          e.preventDefault?.()
          this.sheet?.focus?.({ preventScroll: true })
          return
        }

        const first = tabbables[0]
        const last = tabbables[tabbables.length - 1]
        const inside = this.isFocusInsideSheet(active)
        const idx = tabbables.indexOf(active)

        if (e.shiftKey) {
          if (!inside || active === this.sheet || idx === 0 || active === first) {
            e.preventDefault?.()
            last.focus({ preventScroll: true })
          }
        } else if (!inside || active === this.sheet || idx === tabbables.length - 1 || active === last) {
          e.preventDefault?.()
          first.focus({ preventScroll: true })
        }
      }
      return
    }

    // Standard (non-modal) sheet: dismiss on Escape only when focus is inside the sheet
    if (e.key === 'Escape' && this.isEventOrFocusInsideSheet(e)) {
      const cancelEvent = new Event('cancel', { cancelable: true })
      this.dispatchEvent(cancelEvent)
      if (!cancelEvent.defaultPrevented) {
        e.preventDefault?.()
        e.stopPropagation?.()
        this.close('escape')
      }
    }
  }

  handleScrimClick(e) {
    if (e.target !== this.scrim || this.preventScrimClose) return
    const cancelEvent = new Event('cancel', { cancelable: true })
    this.dispatchEvent(cancelEvent)
    if (!cancelEvent.defaultPrevented) {
      this.close('scrim')
    }
  }

  handleCloseButtonClick() {
    this.close('close')
  }

  handleBackClick() {
    this.dispatchEvent(
      new CustomEvent('back', {
        bubbles: true,
        composed: true,
      }),
    )
  }

  // Drag handle gesture (immediate drag start across full 48dp handle band)
  handleHandlePointerDown(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    if (e.currentTarget?.classList?.contains?.('drag-handle-bar')) {
      const path = typeof e.composedPath === 'function' ? e.composedPath() : null
      const fromHandleButton = path
        ? path.some((node) => node?.classList?.contains?.('drag-handle-container'))
        : Boolean(typeof e.target?.closest === 'function' && e.target.closest('.drag-handle-container'))
      if (fromHandleButton) {
        return
      }
    }
    this.beginPointerTracking(e, false)
  }

  handleHandleClick(e) {
    if (this._suppressHandleClick && e?.detail !== 0 && performance.now() <= this._suppressHandleClickUntil) {
      this._suppressHandleClick = false
      this._suppressHandleClickUntil = 0
      e?.preventDefault?.()
      e?.stopPropagation?.()
      return
    }
    this._suppressHandleClick = false
    this._suppressHandleClickUntil = 0
    this.close('close')
  }

  // Side sheet header touch-swipe gesture (threshold-gated so buttons/selection work normally)
  handleHeaderPointerDown(e) {
    if (e.pointerType === 'mouse') return
    const target = e.target
    if (
      target instanceof Element &&
      target.closest('md-icon-button, button, a, input, [slot="close-button"], [slot="back-button"]')
    ) {
      return
    }
    this.beginPointerTracking(e, true)
  }

  beginPointerTracking(e, waitThreshold) {
    const sheet = this.sheet
    if (!sheet) return

    if (this._springTimeout) {
      clearTimeout(this._springTimeout)
      this._springTimeout = null
    }

    this.dragStartX = e.clientX
    this.dragStartY = e.clientY
    this.dragCurrentX = e.clientX
    this.dragCurrentY = e.clientY
    this.dragStartTime = performance.now()
    this._maxDragDistance = 0
    this._suppressHandleClick = false
    this._suppressHandleClickUntil = 0
    this.dragPending = waitThreshold
    this.isDragging = !waitThreshold

    const target = e.currentTarget
    if (!waitThreshold) {
      try {
        target.setPointerCapture(e.pointerId)
      } catch {}
      sheet.style.transition = 'none'
      if (this.scrim) {
        this.scrim.style.transition = 'none'
      }
    }

    target.addEventListener('pointermove', this.handlePointerMove)
    target.addEventListener('pointerup', this.handlePointerUp)
    target.addEventListener('pointercancel', this.handlePointerUp)
  }

  handlePointerMove(e) {
    if (!this.isDragging && !this.dragPending) return
    const sheet = this.sheet
    if (!sheet) return

    this.dragCurrentX = e.clientX
    this.dragCurrentY = e.clientY
    const rawDx = this.dragCurrentX - this.dragStartX
    const rawDy = this.dragCurrentY - this.dragStartY
    const moveDistance = Math.hypot(rawDx, rawDy)
    if (moveDistance > this._maxDragDistance) {
      this._maxDragDistance = moveDistance
    }
    const resolvedSide = this.getResolvedSide()

    if (this.dragPending) {
      const primaryDelta = resolvedSide === 'bottom' ? rawDy : resolvedSide === 'right' ? rawDx : -rawDx
      const crossDelta = resolvedSide === 'bottom' ? Math.abs(rawDx) : Math.abs(rawDy)
      if (crossDelta > 12 && crossDelta > primaryDelta) {
        this.cleanupPointerTarget(e.currentTarget, e.pointerId)
        return
      }
      if (primaryDelta < 8) return
      this.dragPending = false
      this.isDragging = true
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {}
      sheet.style.transition = 'none'
      if (this.scrim) {
        this.scrim.style.transition = 'none'
      }
    }

    if (resolvedSide === 'bottom') {
      const dy = Math.max(0, rawDy)
      sheet.style.transform = `translateY(${dy}px)`
      if (this.scrim) {
        const height = sheet.offsetHeight || 300
        const ratio = Math.max(0, 1 - dy / height)
        this.scrim.style.opacity = (0.32 * ratio).toFixed(3)
      }
    } else if (resolvedSide === 'right') {
      const dx = Math.max(0, rawDx)
      sheet.style.transform = `translateX(${dx}px)`
      if (this.scrim) {
        const width = sheet.offsetWidth || 360
        const ratio = Math.max(0, 1 - dx / width)
        this.scrim.style.opacity = (0.32 * ratio).toFixed(3)
      }
    } else {
      const dx = Math.min(0, rawDx)
      sheet.style.transform = `translateX(${dx}px)`
      if (this.scrim) {
        const width = sheet.offsetWidth || 360
        const ratio = Math.max(0, 1 - Math.abs(dx) / width)
        this.scrim.style.opacity = (0.32 * ratio).toFixed(3)
      }
    }
  }

  cleanupPointerTarget(target, pointerId) {
    this.isDragging = false
    this.dragPending = false
    target.removeEventListener('pointermove', this.handlePointerMove)
    target.removeEventListener('pointerup', this.handlePointerUp)
    target.removeEventListener('pointercancel', this.handlePointerUp)
    try {
      target.releasePointerCapture(pointerId)
    } catch {}
  }

  async handlePointerUp(e) {
    const wasDragging = this.isDragging
    const endX = typeof e?.clientX === 'number' ? e.clientX : this.dragCurrentX
    const endY = typeof e?.clientY === 'number' ? e.clientY : this.dragCurrentY
    const rawDx = endX - this.dragStartX
    const rawDy = endY - this.dragStartY
    const totalMove = Math.max(this._maxDragDistance, Math.hypot(rawDx, rawDy))
    if (e?.type === 'pointercancel' || totalMove >= DRAG_CLICK_SUPPRESS_PX) {
      this._suppressHandleClick = true
      this._suppressHandleClickUntil = performance.now() + 400
    }
    this.cleanupPointerTarget(e.currentTarget, e.pointerId)
    if (!wasDragging) return

    const sheet = this.sheet
    if (!sheet) return

    const resolvedSide = this.getResolvedSide()
    const distance =
      resolvedSide === 'bottom'
        ? Math.max(0, rawDy)
        : resolvedSide === 'right'
          ? Math.max(0, rawDx)
          : Math.max(0, -rawDx)

    const dt = performance.now() - this.dragStartTime
    const velocity = dt > 0 ? distance / dt : 0

    if (distance > 96 || (velocity > 0.4 && distance > 20)) {
      const cancelEvent = new Event('cancel', { cancelable: true })
      this.dispatchEvent(cancelEvent)
      if (!cancelEvent.defaultPrevented) {
        await this.close('drag')
        return
      }
    }

    if (distance === 0 || totalMove < DRAG_CLICK_SUPPRESS_PX) {
      sheet.style.transition = ''
      sheet.style.transform = ''
      if (this.scrim) {
        this.scrim.style.transition = ''
        this.scrim.style.opacity = ''
      }
      return
    }

    // Spring back to open position
    sheet.style.transition = 'transform 200ms cubic-bezier(0.2, 0, 0, 1)'
    sheet.style.transform = 'translate3d(0, 0, 0)'

    if (this.scrim) {
      this.scrim.style.transition = 'opacity 200ms linear'
      this.scrim.style.opacity = ''
    }

    if (this._springTimeout) {
      clearTimeout(this._springTimeout)
    }
    this._springTimeout = setTimeout(() => {
      this._springTimeout = null
      if (!this.isClosing && !this.isOpening && !this.isDragging && !this.dragPending) {
        if (this.sheet) {
          this.sheet.style.transition = ''
          this.sheet.style.transform = ''
        }
        if (this.scrim) {
          this.scrim.style.transition = ''
        }
      }
    }, 220)
  }

  handleHeadlineChange(e) {
    const slot = e.target
    this.hasHeadlineSlot = slot.assignedNodes().some((node) => {
      return node.nodeType === Node.ELEMENT_NODE || (node.textContent && node.textContent.trim().length > 0)
    })
    this.requestUpdate()
  }

  handleActionsChange(e) {
    const slot = e.target
    this.hasActionsSlot = slot.assignedElements().length > 0
    this.requestUpdate()
  }

  handleBackSlotChange(e) {
    const slot = e.target
    this.hasBackSlot = slot.assignedElements().length > 0
    this.requestUpdate()
  }

  handleCloseSlotChange(e) {
    const slot = e.target
    this.hasCloseSlot = slot.assignedElements().length > 0
    this.requestUpdate()
  }

  render() {
    const isSide = this.isSideSheet
    const isModal = this.isModal
    const resolvedSide = this.getResolvedSide()
    const showDragHandle = this.hasDragHandle
    const showBackButton = Boolean(this.hasBackButton || this.hasBackSlot)
    const showCloseButton = Boolean(this.hasCloseButton || this.hasCloseSlot)
    const hasHeadlineText = Boolean(this.headline || this.hasHeadlineSlot)
    const hasHeader = hasHeadlineText || showBackButton || showCloseButton

    const sheetClasses = {
      sheet: true,
      'side-sheet': isSide,
      'bottom-sheet': !isSide,
      'resolved-left': resolvedSide === 'left',
      'resolved-right': resolvedSide === 'right',
      modal: isModal,
      standard: !isModal,
      'with-drag-handle': showDragHandle,
      'with-header': hasHeader,
      'with-back': showBackButton,
      'with-close': showCloseButton,
      'with-actions': this.hasActionsSlot,
      'with-divider': this.divider,
    }

    const { ariaLabel } = this

    return html`
      ${isModal ? html`<div class="scrim" part="scrim" @click=${this.handleScrimClick} aria-hidden="true"></div>` : nothing}
      <div
        part="sheet"
        class=${classMap(sheetClasses)}
        role=${isModal ? 'dialog' : 'region'}
        aria-modal=${isModal ? 'true' : nothing}
        aria-labelledby=${hasHeadlineText && !ariaLabel ? 'headline' : nothing}
        aria-label=${ariaLabel || (!hasHeadlineText ? 'Sheet' : nothing)}
        tabindex="-1">
        <md-elevation part="elevation"></md-elevation>
        <md-focus-ring part="focus-ring" inward></md-focus-ring>
        <div class="surface">
          ${
            showDragHandle
              ? html`
                  <div class="drag-handle-bar" @pointerdown=${this.handleHandlePointerDown}>
                    <button
                      type="button"
                      class="drag-handle-container"
                      part="drag-handle"
                      aria-label=${this.closeLabel || 'Close sheet'}
                      @pointerdown=${this.handleHandlePointerDown}
                      @click=${this.handleHandleClick}>
                      <md-focus-ring></md-focus-ring>
                      <slot name="drag-handle">
                        <div class="drag-handle"></div>
                      </slot>
                    </button>
                  </div>
                `
              : nothing
          }
          <div class="header" part="header" @pointerdown=${isSide ? this.handleHeaderPointerDown : nothing}>
            <div class="back-button-wrapper ${showBackButton ? 'visible' : ''}">
              <slot name="back-button" @slotchange=${this.handleBackSlotChange}>
                ${
                  this.hasBackButton
                    ? html`
                        <md-icon-button
                          class="back-btn"
                          aria-label=${this.backLabel || 'Back'}
                          @click=${this.handleBackClick}>
                          <md-icon class="back-icon">arrow_back</md-icon>
                        </md-icon-button>
                      `
                    : nothing
                }
              </slot>
            </div>
            <div class="headline" id="headline" part="headline">
              <slot name="headline" @slotchange=${this.handleHeadlineChange}>${this.headline}</slot>
            </div>
            <div class="close-button-wrapper ${showCloseButton ? 'visible' : ''}">
              <slot name="close-button" @slotchange=${this.handleCloseSlotChange}>
                ${
                  this.hasCloseButton
                    ? html`
                        <md-icon-button
                          class="close-btn"
                          aria-label=${this.closeLabel || 'Close'}
                          @click=${this.handleCloseButtonClick}>
                          <md-icon>close</md-icon>
                        </md-icon-button>
                      `
                    : nothing
                }
              </slot>
            </div>
          </div>
          <md-divider class="header-divider"></md-divider>
          <div class="content-scroller" part="content">
            <div class="content">
              <slot></slot>
            </div>
          </div>
          <md-divider class="actions-divider"></md-divider>
          <div class="actions" part="actions">
            <slot name="actions" @slotchange=${this.handleActionsChange}></slot>
          </div>
        </div>
      </div>
    `
  }
}

;(() => {
  requestUpdateOnAriaChange(Sheet)
})()

customElements.define('md-sheet', Sheet)
