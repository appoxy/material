/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Auto-starting native ESM autoloader entrypoint for browsers.
 *
 * Importing this module in a browser discovers unregistered `md-*` elements in
 * `document` and observes `document.documentElement` for newly added elements.
 * For side-effect-free access to `TAG_TO_MODULE`, `resolveModuleUrl`, or an
 * isolated `createAutoloader()` instance, import from `material/autoloader-core.js`.
 */
import { TAG_TO_MODULE, resolveModuleUrl, createAutoloader } from './autoloader-core.js'

export { TAG_TO_MODULE, resolveModuleUrl, createAutoloader }

const defaultAutoloader = createAutoloader()

/**
 * Discovers unregistered `md-*` elements within `root` (a Document, Element, or ShadowRoot)
 * and dynamically imports each matching module once.
 * @param {Document | Element | ShadowRoot | null} [root]
 * @returns {Promise<PromiseSettledResult<unknown>[]>}
 */
export const discover = defaultAutoloader.discover

let stopAutoloader = () => {}

// Auto-start DOM observation only in browser environments (Node imports stay side-effect free).
if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
  const observer = new MutationObserver((mutations) => {
    for (const { addedNodes } of mutations) {
      for (const node of addedNodes) {
        if (node?.nodeType === 1) {
          discover(node)
        }
      }
    }
  })

  const start = () => {
    if (!document.documentElement) return
    discover(document)
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    })
  }

  if (document.documentElement) {
    start()
  } else {
    document.addEventListener('DOMContentLoaded', start, { once: true })
  }

  stopAutoloader = () => {
    observer.disconnect()
    document.removeEventListener?.('DOMContentLoaded', start)
  }
}

/**
 * Disconnects the global `MutationObserver` started by `autoloader.js`
 * and removes any pending `DOMContentLoaded` startup listener.
 */
export function stop() {
  stopAutoloader()
}
