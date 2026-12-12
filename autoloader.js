/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Canonical registry mapping all 47 public `md-*` custom element tag names
 * to their `material/...` ESM module paths.
 */
export const TAG_TO_MODULE = Object.freeze({
  'md-app-bar': 'material/app/bar.js',
  'md-badge': 'material/badge/badge.js',
  'md-button': 'material/buttons/button.js',
  'md-button-group': 'material/buttons/button-group.js',
  'md-fab': 'material/buttons/fab.js',
  'md-fab-menu': 'material/buttons/fab-menu.js',
  'md-fab-menu-item': 'material/buttons/fab-menu-item.js',
  'md-icon-button': 'material/buttons/icon-button.js',
  'md-split-button': 'material/buttons/split-button.js',
  'md-card': 'material/card/card.js',
  'md-carousel': 'material/carousel/carousel.js',
  'md-carousel-item': 'material/carousel/carousel-item.js',
  'md-checkbox': 'material/checkbox/checkbox.js',
  'md-chip': 'material/chips/chip.js',
  'md-chip-set': 'material/chips/chip-set.js',
  'md-dialog': 'material/dialog/dialog.js',
  'md-divider': 'material/divider/divider.js',
  'md-icon': 'material/icon/icon.js',
  'md-loading': 'material/indicators/loading.js',
  'md-progress': 'material/indicators/progress.js',
  'md-item': 'material/labs/item/item.js',
  'md-list': 'material/list/list.js',
  'md-list-item': 'material/list/list-item.js',
  'md-menu': 'material/menu/menu.js',
  'md-menu-item': 'material/menu/menu-item.js',
  'md-sub-menu': 'material/menu/sub-menu.js',
  'md-nav-bar': 'material/nav/bar.js',
  'md-nav-item': 'material/nav/item.js',
  'md-nav-rail': 'material/nav/rail.js',
  'md-date-picker': 'material/pickers/date-picker.js',
  'md-datetime-picker-dialog': 'material/pickers/datetime-picker-dialog.js',
  'md-time-picker': 'material/pickers/time-picker.js',
  'md-radio': 'material/radio/radio.js',
  'md-search': 'material/search/search.js',
  'md-select': 'material/select/select.js',
  'md-select-option': 'material/select/select-option.js',
  'md-sheet': 'material/sheet/sheet.js',
  'md-slider': 'material/slider/slider.js',
  'md-snackbar': 'material/snackbar/snackbar.js',
  'md-switch': 'material/switch/switch.js',
  'md-tab': 'material/tabs/tab.js',
  'md-tabs': 'material/tabs/tabs.js',
  'md-scroll-field': 'material/text/scroll-field.js',
  'md-scroll-field-group': 'material/text/scroll-field-group.js',
  'md-text-field': 'material/text/text-field.js',
  'md-toolbar': 'material/toolbar/toolbar.js',
  'md-tooltip': 'material/tooltip/tooltip.js',
})

const defaultImporter = (url) => import(url)

/**
 * Resolves a canonical `material/...` module specifier relative to `autoloader.js`.
 * @param {string} mod
 * @returns {string}
 */
export function resolveModuleUrl(mod) {
  const relPath = mod.startsWith('material/') ? `./${mod.slice('material/'.length)}` : mod
  return new URL(relPath, import.meta.url).href
}

/**
 * Creates an isolated autoloader instance with deduplicated dynamic imports.
 * Useful for custom registries or deterministic unit testing.
 * @param {{ importer?: (url: string, tag: string) => Promise<unknown>, registry?: Record<string, string>, customElementsRegistry?: CustomElementRegistry }} [options]
 */
export function createAutoloader({
  importer = defaultImporter,
  registry = TAG_TO_MODULE,
  customElementsRegistry,
} = {}) {
  /** @type {Map<string, Promise<unknown>>} */
  const modulePromises = new Map()

  const getCustomElements = () =>
    customElementsRegistry ?? (typeof customElements !== 'undefined' ? customElements : null)

  function loadTag(tag) {
    if (!Object.hasOwn(registry, tag)) {
      return null
    }
    const ce = getCustomElements()
    if (ce?.get?.(tag)) {
      return null
    }

    let promise = modulePromises.get(tag)
    if (!promise) {
      const url = resolveModuleUrl(registry[tag])
      let rawPromise
      try {
        rawPromise = Promise.resolve(importer(url, tag))
      } catch (err) {
        rawPromise = Promise.reject(err)
      }
      promise = rawPromise.catch((err) => {
        modulePromises.delete(tag)
        throw err
      })
      modulePromises.set(tag, promise)
    }
    return promise
  }

  /**
   * Discovers unregistered `md-*` elements within `root` (a Document, Element, or ShadowRoot)
   * and dynamically imports each matching module once.
   * @param {Document | Element | ShadowRoot | null} [root]
   * @returns {Promise<PromiseSettledResult<unknown>[]>}
   */
  function discover(root = typeof document !== 'undefined' ? document : null) {
    if (!root) {
      return Promise.resolve([])
    }

    const tagsToLoad = new Set()

    if (typeof root.tagName === 'string') {
      const rootTag = root.tagName.toLowerCase()
      const isUndefined =
        typeof root.matches === 'function' ? root.matches(':not(:defined)') : !getCustomElements()?.get?.(rootTag)
      if (isUndefined && Object.hasOwn(registry, rootTag)) {
        tagsToLoad.add(rootTag)
      }
    }

    if (typeof root.querySelectorAll === 'function') {
      for (const el of root.querySelectorAll(':not(:defined)')) {
        if (typeof el?.tagName === 'string') {
          const tag = el.tagName.toLowerCase()
          if (Object.hasOwn(registry, tag)) {
            tagsToLoad.add(tag)
          }
        }
      }
    }

    const pending = []
    for (const tag of tagsToLoad) {
      const promise = loadTag(tag)
      if (promise) {
        pending.push(promise)
      }
    }

    return Promise.allSettled(pending)
  }

  return { discover, loadTag }
}

const defaultAutoloader = createAutoloader()

/**
 * Discovers unregistered `md-*` elements within `root` (a Document, Element, or ShadowRoot)
 * and dynamically imports each matching module once.
 * @param {Document | Element | ShadowRoot | null} [root]
 * @returns {Promise<PromiseSettledResult<unknown>[]>}
 */
export const discover = defaultAutoloader.discover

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
}
