/**
 * @license
 * Copyright 2026 Material ESM Authors
 * SPDX-License-Identifier: Apache-2.0
 */
import { LitElement, html, css, nothing } from 'lit'
import { unsafeHTML } from 'lit/directives/unsafe-html.js'

/**
 * Canonical 26 component directories in appoxy/material.
 */
export const COMPONENTS = [
  { slug: 'app', title: 'App Bar', defaultImports: ["import 'material/app/bar.js'"] },
  { slug: 'badge', title: 'Badge', defaultImports: ["import 'material/badge/badge.js'"] },
  {
    slug: 'buttons',
    title: 'Buttons',
    defaultImports: [
      "import 'material/buttons/button.js'",
      "import 'material/buttons/button-group.js'",
      "import 'material/buttons/icon-button.js'",
      "import 'material/buttons/fab.js'",
      "import 'material/buttons/fab-menu.js'",
      "import 'material/buttons/fab-menu-item.js'",
      "import 'material/buttons/split-button.js'",
    ],
  },
  { slug: 'card', title: 'Card', defaultImports: ["import 'material/card/card.js'"] },
  {
    slug: 'carousel',
    title: 'Carousel',
    defaultImports: ["import 'material/carousel/carousel.js'", "import 'material/carousel/carousel-item.js'"],
  },
  { slug: 'checkbox', title: 'Checkbox', defaultImports: ["import 'material/checkbox/checkbox.js'"] },
  {
    slug: 'chips',
    title: 'Chips',
    defaultImports: ["import 'material/chips/chip-set.js'", "import 'material/chips/chip.js'"],
  },
  { slug: 'dialog', title: 'Dialog', defaultImports: ["import 'material/dialog/dialog.js'"] },
  { slug: 'divider', title: 'Divider', defaultImports: ["import 'material/divider/divider.js'"] },
  { slug: 'icon', title: 'Icon', defaultImports: ["import 'material/icon/icon.js'"] },
  {
    slug: 'indicators',
    title: 'Indicators',
    defaultImports: ["import 'material/indicators/progress.js'", "import 'material/indicators/loading.js'"],
  },
  {
    slug: 'list',
    title: 'List',
    defaultImports: ["import 'material/list/list.js'", "import 'material/list/list-item.js'"],
  },
  {
    slug: 'menu',
    title: 'Menu',
    defaultImports: [
      "import 'material/menu/menu.js'",
      "import 'material/menu/menu-item.js'",
      "import 'material/menu/sub-menu.js'",
    ],
  },
  {
    slug: 'nav',
    title: 'Navigation',
    defaultImports: ["import 'material/nav/rail.js'", "import 'material/nav/bar.js'", "import 'material/nav/item.js'"],
  },
  {
    slug: 'pickers',
    title: 'Pickers',
    defaultImports: [
      "import 'material/pickers/date-picker.js'",
      "import 'material/pickers/time-picker.js'",
      "import 'material/pickers/datetime-picker-dialog.js'",
    ],
  },
  { slug: 'radio', title: 'Radio', defaultImports: ["import 'material/radio/radio.js'"] },
  { slug: 'search', title: 'Search', defaultImports: ["import 'material/search/search.js'"] },
  {
    slug: 'select',
    title: 'Select',
    defaultImports: ["import 'material/select/select.js'", "import 'material/select/select-option.js'"],
  },
  { slug: 'sheet', title: 'Sheet', defaultImports: ["import 'material/sheet/sheet.js'"] },
  { slug: 'slider', title: 'Slider', defaultImports: ["import 'material/slider/slider.js'"] },
  {
    slug: 'snackbar',
    title: 'Snackbar',
    defaultImports: ["import { snack } from 'material/snackbar/snackbar.js'"],
  },
  { slug: 'switch', title: 'Switch', defaultImports: ["import 'material/switch/switch.js'"] },
  {
    slug: 'tabs',
    title: 'Tabs',
    defaultImports: ["import 'material/tabs/tabs.js'", "import 'material/tabs/tab.js'"],
  },
  {
    slug: 'text',
    title: 'Text & Scroll Fields',
    defaultImports: ["import 'material/text/text-field.js'", "import 'material/text/scroll-field.js'"],
  },
  { slug: 'toolbar', title: 'Toolbar', defaultImports: ["import 'material/toolbar/toolbar.js'"] },
  { slug: 'tooltip', title: 'Tooltip', defaultImports: ["import 'material/tooltip/tooltip.js'"] },
]

export const COMPONENT_BY_SLUG = new Map(COMPONENTS.map((item) => [item.slug, item]))

/**
 * Custom element tag to canonical `material/...` module path mapping.
 */
export const TAG_TO_MODULE = {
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
}

export const CDN_IMPORTMAP = `{
  "imports": {
    "lit": "https://cdn.jsdelivr.net/npm/lit@3/index.js",
    "lit/": "https://cdn.jsdelivr.net/npm/lit@3/",
    "@lit/localize": "https://cdn.jsdelivr.net/npm/@lit/localize/lit-localize.js",
    "@lit/reactive-element": "https://cdn.jsdelivr.net/npm/@lit/reactive-element@2/reactive-element.js",
    "@lit/reactive-element/": "https://cdn.jsdelivr.net/npm/@lit/reactive-element@2/",
    "lit-element/lit-element.js": "https://cdn.jsdelivr.net/npm/lit-element@4/lit-element.js",
    "lit-html": "https://cdn.jsdelivr.net/npm/lit-html@3/lit-html.js",
    "lit-html/": "https://cdn.jsdelivr.net/npm/lit-html@3/",
    "material/": "https://cdn.jsdelivr.net/gh/appoxy/material@3/"
  }
}`

const PREVIEW_PLACEHOLDER_IMAGES = {
  'photo1.jpg': '../demo/images/img1.jpg',
  'photo2.jpg': '../demo/images/img2.jpg',
  'photo3.jpg': '../demo/images/img3.jpg',
  'photo.jpg': '../demo/images/img1.jpg',
  'hero1.jpg': '../demo/images/img1.jpg',
  'hero2.jpg': '../demo/images/img2.jpg',
  'poster1.jpg': '../demo/images/img2.jpg',
  'poster2.jpg': '../demo/images/img3.jpg',
  'poster3.jpg': '../demo/images/img4.jpg',
  'slide1.jpg': '../demo/images/img1.jpg',
  'slide2.jpg': '../demo/images/img3.jpg',
  './avatar.png': '../demo/images/avatar2.png',
  'avatar.png': '../demo/images/avatar2.png',
  '/images/avatar.png': '../demo/images/avatar2.png',
}

const CODEPEN_IMAGE_BASE = 'https://appoxy.github.io/material/demo/images/'

const FORBIDDEN_TAGS = new Set([
  'script',
  'iframe',
  'object',
  'embed',
  'applet',
  'base',
  'meta',
  'link',
  'style',
  'noscript',
  'frame',
  'frameset',
  'form',
  'template',
  'foreignobject',
  'animate',
  'set',
  'animatemotion',
  'animatetransform',
  'use',
])

const URL_ATTRS = new Set(['href', 'src', 'xlink:href', 'action', 'formaction', 'poster'])

const SAFE_SHOW_CLOSE_RE =
  /^\s*document\.(?:getElementById|querySelector)\(\s*['"]#?([\w-]+)['"]\s*\)\.(show|close)\(\s*(?:['"]([\w-]*)['"]\s*)?\)\s*;?\s*$/

const SAFE_TOGGLE_OPEN_RE =
  /^\s*const\s+(\w+)\s*=\s*document\.(?:getElementById|querySelector)\(\s*['"]#?([\w-]+)['"]\s*\)\s*;\s*\1\.open\s*=\s*!\s*\1\.open\s*;?\s*$/

/**
 * Resolves a query string (`?component=buttons` or `?guide=getting-started`) against the strict repo allowlist.
 */
export function resolveRoute(searchString = '') {
  const params = new URLSearchParams(searchString || '')
  if (params.has('component')) {
    const raw = (params.get('component') || '').trim().toLowerCase()
    const entry = COMPONENT_BY_SLUG.get(raw)
    if (!entry) {
      return {
        type: 'not-found',
        slug: raw,
        title: 'Component Not Found',
        mdPath: null,
      }
    }
    return {
      type: 'component',
      slug: entry.slug,
      title: entry.title,
      mdPath: `${entry.slug}/README.md`,
    }
  }

  if (params.has('guide')) {
    const raw = (params.get('guide') || '').trim().toLowerCase()
    if (raw === 'getting-started') {
      return {
        type: 'guide',
        slug: 'getting-started',
        title: 'Getting Started',
        mdPath: 'README.md',
      }
    }
    return {
      type: 'not-found',
      slug: raw,
      title: 'Guide Not Found',
      mdPath: null,
    }
  }

  return {
    type: 'guide',
    slug: 'getting-started',
    title: 'Getting Started',
    mdPath: 'README.md',
  }
}

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function slugifyHeading(text = '') {
  return (
    String(text)
      .toLowerCase()
      .replace(/<[^>]+>/g, '')
      .replace(/`+/g, '')
      .replace(/&[a-z0-9#]+;/gi, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  )
}

function isSafeUrlValue(rawVal = '') {
  const cleaned = String(rawVal)
    .replace(/[\u0000-\u0020\u007f]+/g, '')
    .toLowerCase()
  if (cleaned.startsWith('javascript:') || cleaned.startsWith('vbscript:')) {
    return false
  }
  if (cleaned.startsWith('data:')) {
    return /^data:image\/(png|jpeg|jpg|gif|webp);base64,/i.test(cleaned)
  }
  return true
}

function rewritePreviewImgSrc(src = '', forCodePen = false) {
  const trimmed = src.trim()
  const mapped = PREVIEW_PLACEHOLDER_IMAGES[trimmed] || trimmed
  if (forCodePen) {
    if (mapped.startsWith('../demo/images/')) {
      return CODEPEN_IMAGE_BASE + mapped.slice('../demo/images/'.length)
    }
    if (mapped.startsWith('./demo/images/')) {
      return CODEPEN_IMAGE_BASE + mapped.slice('./demo/images/'.length)
    }
  }
  return mapped
}

function sanitizeDomFragment(rawHtml, { isPreview = false, scopePrefix = '' }) {
  const tpl = document.createElement('template')
  tpl.innerHTML = String(rawHtml)

  const stripUnsafeNodes = (parent) => {
    for (const node of [...parent.childNodes]) {
      if (node.nodeType === 8) {
        node.remove()
        continue
      }
      if (node.nodeType !== 1) continue
      const lowerTag = node.tagName.toLowerCase()
      if (lowerTag === 'form') {
        if (isPreview && (node.getAttribute('method') || '').trim().toLowerCase() === 'dialog') {
          stripUnsafeNodes(node)
        } else if (isPreview) {
          stripUnsafeNodes(node)
          node.replaceWith(...node.childNodes)
        } else {
          node.remove()
        }
        continue
      }
      if (FORBIDDEN_TAGS.has(lowerTag)) {
        node.remove()
        continue
      }
      stripUnsafeNodes(node)
    }
  }
  stripUnsafeNodes(tpl.content)

  const idSet = new Set()
  if (isPreview && scopePrefix) {
    for (const el of tpl.content.querySelectorAll('[id]')) {
      const idVal = el.getAttribute('id')
      if (idVal) idSet.add(idVal)
    }
  }
  const mapScopedId = (idVal) => (isPreview && scopePrefix && idSet.has(idVal) ? `${scopePrefix}-${idVal}` : idVal)

  for (const el of tpl.content.querySelectorAll('*')) {
    const lowerTag = el.tagName.toLowerCase()
    for (const attr of [...el.attributes]) {
      const rawName = attr.name
      const lowerName = rawName.toLowerCase()
      let val = attr.value

      // Strip Lit template event/property bindings (@change, .value) from live HTML DOM
      if (lowerName.startsWith('@') || lowerName.startsWith('.')) {
        el.removeAttribute(rawName)
        continue
      }

      // Always strip inline on* event handlers; optionally convert safe modal/menu triggers in repo previews
      if (lowerName.startsWith('on')) {
        if (isPreview && lowerName === 'onclick') {
          const normalized = val.replace(/\s+/g, ' ').trim()
          const showCloseMatch = normalized.match(SAFE_SHOW_CLOSE_RE)
          if (showCloseMatch) {
            el.setAttribute('data-docs-target', mapScopedId(showCloseMatch[1]))
            el.setAttribute('data-docs-action', showCloseMatch[2])
            if (showCloseMatch[3]) {
              el.setAttribute('data-docs-arg', showCloseMatch[3])
            }
          } else {
            const toggleMatch = normalized.match(SAFE_TOGGLE_OPEN_RE)
            if (toggleMatch) {
              el.setAttribute('data-docs-target', mapScopedId(toggleMatch[2]))
              el.setAttribute('data-docs-action', 'toggle-open')
            }
          }
        }
        el.removeAttribute(rawName)
        continue
      }

      if (lowerName === 'srcdoc' || lowerName === 'formaction') {
        el.removeAttribute(rawName)
        continue
      }

      if (lowerTag === 'form' && (lowerName === 'action' || lowerName === 'target' || lowerName === 'enctype')) {
        el.removeAttribute(rawName)
        continue
      }

      if (URL_ATTRS.has(lowerName)) {
        if (!isSafeUrlValue(val)) {
          el.removeAttribute(rawName)
          continue
        }
        if (lowerTag === 'img' && lowerName === 'src') {
          if (isPreview) {
            val = rewritePreviewImgSrc(val, false)
          } else if (val.startsWith('./docs/')) {
            val = './' + val.slice('./docs/'.length)
          } else if (val.startsWith('docs/')) {
            val = './' + val.slice('docs/'.length)
          }
          el.setAttribute(rawName, val)
        }
        if (isPreview && lowerName === 'href' && val === '#') {
          el.setAttribute('data-docs-prevent-nav', 'true')
        }
      }

      if (
        isPreview &&
        scopePrefix &&
        (lowerName === 'id' || lowerName === 'anchor' || lowerName === 'aria-controls' || lowerName === 'form')
      ) {
        const scoped = mapScopedId(val)
        if (scoped !== val) {
          el.setAttribute(rawName, scoped)
        }
      }

      if (isPreview && lowerName === 'style') {
        const nextStyle = val.replace(/100s?vh/g, '340px')
        if (nextStyle !== val) {
          el.setAttribute(rawName, nextStyle)
        }
      }
    }
  }

  return tpl.innerHTML
}

/**
 * Sanitizes an HTML string by removing executable elements, inline event attributes,
 * and dangerous URL schemes. Uses the native browser HTML5 parser via `<template>` in DOM
 * environments and a hardened fixed-point fallback parser in Node.js test environments.
 */
export function sanitizeHtmlFragment(rawHtml = '', options = {}) {
  const { isPreview = false, scopePrefix = '' } = options
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    return sanitizeDomFragment(rawHtml, { isPreview, scopePrefix })
  }

  let htmlStr = String(rawHtml)

  // Iteratively remove HTML comments and forbidden tags to a fixed point
  let prev = ''
  while (htmlStr !== prev) {
    prev = htmlStr
    htmlStr = htmlStr.replace(/<!--[\s\S]*?-->/g, '')
    for (const tag of FORBIDDEN_TAGS) {
      if (isPreview && tag === 'form') continue
      const pairedRe = new RegExp(`<${tag}(?=[\\s/>])(?:[^<>"']|"[^"]*"|'[^']*')*>[\\s\\S]*?<\\/${tag}\\s*>`, 'gi')
      const selfRe = new RegExp(`<${tag}(?=[\\s/>])(?:[^<>"']|"[^"]*"|'[^']*')*>`, 'gi')
      const closeRe = new RegExp(`<\\/${tag}\\s*>`, 'gi')
      htmlStr = htmlStr.replace(pairedRe, '')
      htmlStr = htmlStr.replace(selfRe, '')
      htmlStr = htmlStr.replace(closeRe, '')
    }
  }

  // First pass in preview mode: collect element IDs so we can scope duplicate IDs per preview card
  const idSet = new Set()
  if (isPreview && scopePrefix) {
    for (const m of htmlStr.matchAll(/\bid\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s/"'=<>`]+))/gi)) {
      const idVal = m[1] || m[2] || m[3]
      if (idVal) idSet.add(idVal)
    }
  }
  const mapScopedId = (idVal) => (isPreview && scopePrefix && idSet.has(idVal) ? `${scopePrefix}-${idVal}` : idVal)

  // Sanitize opening, closing, and self-closing tags (handling HTML5 slash-separated attrs and quoted `>`)
  const formStack = []
  htmlStr = htmlStr.replace(
    /<(\/?)([a-zA-Z][\w:-]*)((?:[\s/](?:[^<>"']|"[^"]*"|'[^']*')*)?)>/g,
    (_full, closeSlash, tagName, attrPart = '') => {
      const lowerTag = tagName.toLowerCase()
      if (closeSlash) {
        if (lowerTag === 'form' && isPreview) {
          return formStack.pop() ? '</form>' : ''
        }
        if (FORBIDDEN_TAGS.has(lowerTag)) {
          return ''
        }
        return `</${tagName}>`
      }

      if (FORBIDDEN_TAGS.has(lowerTag) && !(isPreview && lowerTag === 'form')) {
        return ''
      }

      let selfClose = ''
      let attrClean = attrPart
      if (/\/\s*$/.test(attrClean)) {
        selfClose = '/'
        attrClean = attrClean.replace(/\/\s*$/, '')
      }

      const parsedAttrs = []
      const attrRegex = /([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s/"'=<>`]+)))?/g
      let match
      while ((match = attrRegex.exec(attrClean)) !== null) {
        const rawName = match[1]
        const lowerName = rawName.toLowerCase()
        const hasVal = match[2] !== undefined || match[3] !== undefined || match[4] !== undefined
        const val = match[2] ?? match[3] ?? match[4] ?? ''
        parsedAttrs.push({ rawName, lowerName, hasVal, val })
      }

      if (lowerTag === 'form' && isPreview) {
        const isDialogForm = parsedAttrs.some(
          (a) => a.lowerName === 'method' && a.val.trim().toLowerCase() === 'dialog',
        )
        if (!isDialogForm) {
          if (!selfClose) formStack.push(false)
          return ''
        }
        if (!selfClose) formStack.push(true)
      }

      const safeAttrs = []
      for (const { rawName, lowerName, hasVal, val: initialVal } of parsedAttrs) {
        let val = initialVal

        // Strip Lit template event/property bindings (@change, .value) from live HTML DOM
        if (lowerName.startsWith('@') || lowerName.startsWith('.')) {
          continue
        }

        // Always strip inline on* event handlers; optionally convert safe modal/menu triggers in repo previews
        if (lowerName.startsWith('on')) {
          if (isPreview && lowerName === 'onclick') {
            const normalized = val.replace(/\s+/g, ' ').trim()
            const showCloseMatch = normalized.match(SAFE_SHOW_CLOSE_RE)
            if (showCloseMatch) {
              const targetId = mapScopedId(showCloseMatch[1])
              const action = showCloseMatch[2]
              const arg = showCloseMatch[3] || ''
              safeAttrs.push(`data-docs-target="${escapeHtml(targetId)}"`)
              safeAttrs.push(`data-docs-action="${escapeHtml(action)}"`)
              if (arg) {
                safeAttrs.push(`data-docs-arg="${escapeHtml(arg)}"`)
              }
            } else {
              const toggleMatch = normalized.match(SAFE_TOGGLE_OPEN_RE)
              if (toggleMatch) {
                const targetId = mapScopedId(toggleMatch[2])
                safeAttrs.push(`data-docs-target="${escapeHtml(targetId)}"`)
                safeAttrs.push(`data-docs-action="toggle-open"`)
              }
            }
          }
          continue
        }

        if (lowerName === 'srcdoc' || lowerName === 'formaction') {
          continue
        }

        if (lowerTag === 'form' && (lowerName === 'action' || lowerName === 'target' || lowerName === 'enctype')) {
          continue
        }

        if (URL_ATTRS.has(lowerName)) {
          if (!isSafeUrlValue(val)) {
            continue
          }
          if (lowerTag === 'img' && lowerName === 'src') {
            if (isPreview) {
              val = rewritePreviewImgSrc(val, false)
            } else if (val.startsWith('./docs/')) {
              val = './' + val.slice('./docs/'.length)
            } else if (val.startsWith('docs/')) {
              val = './' + val.slice('docs/'.length)
            }
          }
          if (isPreview && lowerName === 'href' && val === '#') {
            // Prevent jumping to top when clicking demo FAB links
            safeAttrs.push('data-docs-prevent-nav="true"')
          }
        }

        if (
          isPreview &&
          scopePrefix &&
          (lowerName === 'id' || lowerName === 'anchor' || lowerName === 'aria-controls' || lowerName === 'form')
        ) {
          val = mapScopedId(val)
        }

        if (isPreview && lowerName === 'style') {
          // Keep inline 100vh demo layouts contained inside their preview card
          val = val.replace(/100s?vh/g, '340px')
        }

        if (!hasVal) {
          safeAttrs.push(rawName)
        } else {
          safeAttrs.push(`${rawName}="${escapeHtml(val)}"`)
        }
      }

      const attrOut = safeAttrs.length > 0 ? ' ' + safeAttrs.join(' ') : ''
      return `<${tagName}${attrOut}${selfClose}>`
    },
  )

  return htmlStr
}

/**
 * Extracts custom element tags (`md-*`) and their canonical `material/...` import statements from HTML code.
 */
export function extractImportsForMarkup(markup = '', fallbackImports = []) {
  const tags = []
  const seenTags = new Set()
  for (const m of String(markup).matchAll(/<(md-[\w-]+)\b/gi)) {
    const tag = m[1].toLowerCase()
    if (!seenTags.has(tag)) {
      seenTags.add(tag)
      tags.push(tag)
    }
  }

  const imports = []
  const seenModules = new Set()
  for (const tag of tags) {
    const mod = TAG_TO_MODULE[tag]
    if (mod && !seenModules.has(mod)) {
      seenModules.add(mod)
      imports.push(`import '${mod}'`)
    }
  }

  if (imports.length === 0 && Array.isArray(fallbackImports)) {
    for (const imp of fallbackImports) {
      if (!imports.includes(imp)) {
        imports.push(imp)
      }
    }
  }

  return { tags, imports }
}

/**
 * Builds runnable copyable code with `material/...` ESM imports prepended for HTML component snippets.
 */
export function buildRunnableSnippet(code = '', lang = 'html', fallbackImports = []) {
  const trimmed = String(code).trim()
  const lowerLang = (lang || '').toLowerCase()
  if (lowerLang === 'html' || lowerLang === '') {
    const hasScriptImport =
      /import\s+[^'"]*['"]material\//.test(trimmed) || /<script\s+type=["']importmap["']/i.test(trimmed)
    const { tags, imports } = extractImportsForMarkup(trimmed, fallbackImports)
    if (!hasScriptImport && tags.length > 0 && imports.length > 0) {
      return `<script type="module">\n  ${imports.join('\n  ')}\n</script>\n\n${trimmed}`
    }
  }
  return trimmed
}

/**
 * Builds the CodePen Prefill API JSON object (`https://codepen.io/pen/define`) with CDN importmap and M3 styling.
 */
export function buildCodePenPayload({
  title = 'Material ESM Demo',
  htmlCode = '',
  jsCode = '',
  fallbackImports = [],
} = {}) {
  const { imports } = extractImportsForMarkup(htmlCode, fallbackImports)
  let cleanMarkup = String(htmlCode).trim()
  // Rewrite placeholder images to hosted demo images so CodePen previews render real images
  cleanMarkup = cleanMarkup.replace(/(<img\b[^>]*?\bsrc\s*=\s*["'])([^"']+)(["'])/gi, (_m, pre, src, post) => {
    return `${pre}${rewritePreviewImgSrc(src, true)}${post}`
  })

  const hasImportMap = /<script\s+type=["']importmap["']/i.test(cleanMarkup)
  const moduleBlock =
    imports.length > 0 && !/import\s+[^'"]*['"]material\//.test(cleanMarkup)
      ? `<script type="module">\n  ${imports.join('\n  ')}\n</script>\n`
      : ''

  const headBlock = hasImportMap
    ? ''
    : `<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&family=Google+Sans+Flex:wght@400;500;600;700&display=swap" />
<script type="importmap">
${CDN_IMPORTMAP}
</script>
`

  const cssBlock = `:root {
  --md-ref-typeface-brand: 'Google Sans Flex', system-ui, sans-serif;
  --md-ref-typeface-plain: 'Google Sans Flex', system-ui, sans-serif;
  --md-sys-color-primary: rgb(78 91 146);
  --md-sys-color-on-primary: rgb(255 255 255);
  --md-sys-color-primary-container: rgb(221 225 255);
  --md-sys-color-on-primary-container: rgb(5 22 75);
  --md-sys-color-secondary: rgb(104 95 18);
  --md-sys-color-secondary-container: rgb(242 228 138);
  --md-sys-color-on-secondary-container: rgb(32 28 0);
  --md-sys-color-surface: #ffffff;
  --md-sys-color-on-surface: #1a1c29;
  font-family: var(--md-ref-typeface-plain);
}
body {
  margin: 0;
  padding: 28px;
  background: var(--md-sys-color-surface);
  color: var(--md-sys-color-on-surface);
  font-family: var(--md-ref-typeface-plain);
}
.flex { display: flex; flex-wrap: wrap; }
.col { flex-direction: column; }
.aic { align-items: center; }
.jcc { justify-content: center; }
.g8 { gap: 8px; }
.g12 { gap: 12px; }
.g16 { gap: 16px; }
.p16 { padding: 16px; }
`

  return {
    title,
    html: `${headBlock}${moduleBlock}\n${cleanMarkup}`,
    css: cssBlock,
    js: jsCode || '',
    editors: jsCode ? '101' : '100',
  }
}

const DIVIDER_PREVIEW_MARKUP =
  '<div class="flex col g12" style="width: 100%">\n  <div>Above divider</div>\n  <md-divider></md-divider>\n  <div>Inset divider</div>\n  <md-divider inset></md-divider>\n</div>'

/**
 * Rewrites relative Markdown links so internal component README links navigate inside the viewer.
 */
export function rewriteMarkdownHref(href = '') {
  const trimmed = String(href).trim()
  const compMatch = trimmed.match(/^(?:\.\/)?([a-z-]+)\/README\.md(#.*)?$/i)
  if (compMatch) {
    const slug = compMatch[1].toLowerCase()
    if (COMPONENT_BY_SLUG.has(slug)) {
      return `?component=${slug}${compMatch[2] || ''}`
    }
  }
  if (/^(?:\.\/)?README\.md(#.*)?$/i.test(trimmed)) {
    const hash = trimmed.includes('#') ? trimmed.slice(trimmed.indexOf('#')) : ''
    return `?guide=getting-started${hash}`
  }
  if (trimmed === 'llms.txt' || trimmed === './llms.txt') {
    return '../llms.txt'
  }
  return trimmed
}

/**
 * Lightweight inline formatter for short `llms.txt` API table descriptions and subtitles.
 * Full README Markdown is rendered by `<marked-down>` (`treeder/marked-down`).
 */
export function renderInlineMarkdown(text = '') {
  const codeSpans = []
  let work = String(text).replace(/`([^`]+)`/g, (_m, code) => {
    const idx = codeSpans.length
    codeSpans.push(`<code class="inline-code">${escapeHtml(code)}</code>`)
    return `\u0000CODE${idx}\u0000`
  })
  work = escapeHtml(work)
  work = work.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  work = work.replace(/(^|[\s(])\*([^*]+)\*(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>')
  return work.replace(/\u0000CODE(\d+)\u0000/g, (_m, idx) => codeSpans[Number(idx)])
}

/**
 * Extracts lightweight route metadata (title, outline headings, canonical imports, live preview tags,
 * and README table coverage) from a Markdown document. Actual Markdown-to-HTML rendering,
 * syntax highlighting, and prose sanitization are delegated to `<marked-down>`.
 */
export function parseMarkdown(markdown = '', options = {}) {
  const { slug = '' } = options
  const normalized = String(markdown).replace(/\r\n/g, '\n')
  const lines = normalized.split('\n')
  const headings = []
  const usedIds = new Map()
  const importsInMarkdown = []
  const exampleTags = new Set()
  let exampleCount = 0
  let title = ''
  let hasTables = false
  let hasUntaggedTables = false
  const documentedTableTags = new Set()
  const sectionTagsByLevel = new Map()

  const makeId = (raw) => {
    const base = slugifyHeading(raw)
    const count = usedIds.get(base) || 0
    usedIds.set(base, count + 1)
    return count === 0 ? base : `${base}-${count + 1}`
  }

  let firstTitleLineIdx = -1
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    // Fenced code blocks
    const fenceMatch = trimmed.match(/^```([\w-]*)\s*$/)
    if (fenceMatch) {
      const lang = fenceMatch[1].toLowerCase()
      const codeLines = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i])
        i++
      }
      if (i < lines.length) i++
      const code = codeLines.join('\n')

      for (const m of code.matchAll(/^\s*(import\s+[^\n;]*?['"]material\/[^'"]+['"]);?\s*$/gm)) {
        const stmt = m[1].trim().replace(/;$/, '')
        if (!importsInMarkdown.includes(stmt)) {
          importsInMarkdown.push(stmt)
        }
      }

      const mdTags = [...code.matchAll(/<(md-[\w-]+)\b/gi)].map((m) => m[1].toLowerCase())
      const isHtmlPreview = lang === 'html' && mdTags.length > 0 && !/<script\s+type=["']importmap["']/i.test(code)
      if (slug === 'divider' && !isHtmlPreview && mdTags.includes('md-divider')) {
        exampleCount++
        exampleTags.add('md-divider')
      } else if (isHtmlPreview) {
        exampleCount++
        for (const t of mdTags) exampleTags.add(t)
      }
      continue
    }

    // Headings
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/)
    if (headingMatch) {
      const level = headingMatch[1].length
      const rawText = headingMatch[2].trim()
      if (level === 1 && !title) {
        title = rawText.replace(/`([^`]+)`/g, '$1').trim()
        firstTitleLineIdx = i
        i++
        continue
      }
      const id = makeId(rawText)
      const label =
        rawText
          .replace(/`([^`]+)`/g, '$1')
          .replace(/\s*\([^)]*\)\s*$/, '')
          .trim() || rawText
      for (const lvl of [...sectionTagsByLevel.keys()]) {
        if (lvl >= level) {
          sectionTagsByLevel.delete(lvl)
        }
      }
      const headingTagMatch = rawText.match(/<?\b(md-[a-z0-9-]+)>?/i)
      if (headingTagMatch) {
        sectionTagsByLevel.set(level, `<${headingTagMatch[1].toLowerCase()}>`)
      }
      if (level === 2) {
        headings.push({ id, level, text: label })
      }
      i++
      continue
    }

    // GFM table header detection (for per-element API table coverage)
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(lines[i + 1])
    ) {
      hasTables = true
      let activeTableTag = ''
      for (let lvl = 4; lvl >= 1; lvl--) {
        if (sectionTagsByLevel.has(lvl)) {
          activeTableTag = sectionTagsByLevel.get(lvl)
          break
        }
      }
      if (activeTableTag) {
        documentedTableTags.add(activeTableTag)
      } else {
        hasUntaggedTables = true
      }
      i += 2
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        i++
      }
      continue
    }

    i++
  }

  const bodyMarkdown =
    firstTitleLineIdx === -1
      ? normalized
      : [...lines.slice(0, firstTitleLineIdx), ...lines.slice(firstTitleLineIdx + 1)].join('\n').trimStart()

  return {
    markdown: normalized,
    bodyMarkdown,
    title,
    headings,
    exampleCount,
    exampleTags: [...exampleTags],
    hasTables,
    hasUntaggedTables,
    documentedTableTags,
    importsInMarkdown,
  }
}

function splitTopLevel(str = '', sep = ';') {
  const parts = []
  let cur = ''
  let depth = 0
  let inTick = false
  for (let i = 0; i < str.length; i++) {
    const ch = str[i]
    if (ch === '`') {
      inTick = !inTick
      cur += ch
    } else if (!inTick && ch === '(') {
      depth++
      cur += ch
    } else if (!inTick && ch === ')') {
      depth = Math.max(0, depth - 1)
      cur += ch
    } else if (!inTick && depth === 0 && ch === sep) {
      if (cur.trim()) parts.push(cur.trim())
      cur = ''
    } else {
      cur += ch
    }
  }
  if (cur.trim()) parts.push(cur.trim())
  return parts
}

function cleanTickText(str = '') {
  return String(str).replace(/`/g, '').trim()
}

/**
 * Parses a single property specification clause from `llms.txt` into one or more `{ name, type, defaultVal, description }` rows.
 */
function parsePropClause(clause = '', elementTag = '') {
  const rows = []
  let text = clause.trim().replace(/\.$/, '')
  if (!text) return rows

  // Strip leading `Props:` prefix if present
  text = text.replace(/^Props:\s*/i, '').trim()

  // Extract trailing ` — description` only when at top level (depth === 0 && !inTick)
  let explicitDesc = ''
  let dashIdx = -1
  {
    let dDepth = 0
    let dInTick = false
    for (let i = 0; i <= text.length - 3; i++) {
      const ch = text[i]
      if (ch === '`') dInTick = !dInTick
      else if (!dInTick && ch === '(') dDepth++
      else if (!dInTick && ch === ')') dDepth = Math.max(0, dDepth - 1)
      else if (!dInTick && dDepth === 0 && text.slice(i, i + 3) === ' — ') {
        dashIdx = i
        break
      }
    }
  }
  if (dashIdx !== -1) {
    explicitDesc = text.slice(dashIdx + 3).trim()
    text = text.slice(0, dashIdx).trim()
  }

  // Case 1: `<names>: <typeAndNotes>` where colon is outside parentheses
  let colonIdx = -1
  let depth = 0
  let inTick = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (ch === '`') inTick = !inTick
    else if (!inTick && ch === '(') depth++
    else if (!inTick && ch === ')') depth = Math.max(0, depth - 1)
    else if (!inTick && depth === 0 && ch === ':') {
      colonIdx = i
      break
    }
  }

  if (colonIdx !== -1) {
    const lhs = text.slice(0, colonIdx).trim()
    let rhs = text.slice(colonIdx + 1).trim()

    // Extract default value e.g. `'filled'` (default) or (`'on'` default) or (`true` default) or (`0`)
    let defaultVal = '—'
    let defaultFromRhsParen = false
    const unionDefaultMatch = rhs.match(/(`'[^']*'`|`[a-z0-9-]+`)\s*\(default(?::\s*([^)]+))?\)/i)
    if (unionDefaultMatch) {
      defaultVal = cleanTickText(unionDefaultMatch[1])
      if (unionDefaultMatch[2] && !explicitDesc) {
        explicitDesc = `Default behavior: ${unionDefaultMatch[2].trim()}.`
      }
      rhs = rhs.replace(/\s*\(default(?::[^)]+)?\)/i, '')
    } else {
      const parenDefaultMatch = rhs.match(/\((`[^`]+`|\d+|true|false)\s+default(?:[^)]*)\)/i)
      if (parenDefaultMatch) {
        defaultVal = cleanTickText(parenDefaultMatch[1])
        defaultFromRhsParen = true
      }
    }

    // Extract trailing parenthetical description on RHS if not union
    let rhsType = rhs
    const trailingParen = rhs.match(/^(`[^`]+`)\s*\((.+)\)$/)
    if (trailingParen) {
      rhsType = trailingParen[1]
      const note = trailingParen[2].trim()
      const defInNote = note.match(/^(`[^`]+`|\d+|true|false)\s*default(?:[,;]\s*(.*))?$/i)
      if (defInNote) {
        defaultVal = cleanTickText(defInNote[1])
        defaultFromRhsParen = true
        if (defInNote[2] && !explicitDesc) explicitDesc = defInNote[2].trim()
      } else if (!explicitDesc) {
        explicitDesc = note
      }
    }

    const cleanType = cleanTickText(rhsType).replace(/\s+\|\s+/g, ' | ')
    const nameItems = splitTopLevel(lhs, ',')
    for (let itemIdx = 0; itemIdx < nameItems.length; itemIdx++) {
      const item = nameItems[itemIdx]
      const nameMatch = item.match(/`([^`]+)`(?:\s*\(([^)]+)\))?/)
      if (!nameMatch) continue
      const propName = nameMatch[1].trim()
      const paren = (nameMatch[2] || '').trim()
      // When a multi-name clause has a trailing RHS parenthetical default (e.g. `` `name`, `value`: `string` (`'on'` default) ``),
      // apply it only to the final property so earlier names keep their type defaults.
      let itemDefault = defaultFromRhsParen && nameItems.length > 1 && itemIdx < nameItems.length - 1 ? '—' : defaultVal
      let itemDesc = explicitDesc

      if (paren) {
        const cleanParen = cleanTickText(paren)
        if (/^(?:'[^']*'|\d+|true|false)$/.test(cleanParen)) {
          itemDefault = cleanParen
        } else if (cleanParen.startsWith('alias ')) {
          itemDesc = itemDesc ? `${itemDesc} (${cleanParen})` : `Supported ${cleanParen}.`
        } else if (/^(?:boolean|string|number)$/i.test(cleanParen)) {
          // Redundant inline type annotation already reflected by the clause RHS type
        } else if (/^`?(?:boolean|string|number)`?\s*—\s*/i.test(paren)) {
          const noteAfterDash = paren.replace(/^`?(?:boolean|string|number)`?\s*—\s*/i, '').trim()
          if (noteAfterDash && !itemDesc) {
            itemDesc = noteAfterDash
          }
        } else if (!itemDesc && cleanParen !== propName && /^[a-zA-Z_$][\w$]*$/.test(cleanParen)) {
          itemDesc = `JS property: \`${cleanParen}\`.`
        } else if (!itemDesc && cleanParen !== propName) {
          itemDesc = paren
        }
      }

      if (itemDefault === '—') {
        if (cleanType === 'boolean') itemDefault = 'false'
        else if (cleanType === 'string') itemDefault = "''"
      }

      if (!itemDesc) {
        const tagLabel = elementTag ? ` on \`${elementTag}\`` : ''
        if (cleanType === 'boolean') {
          itemDesc = `Configures the \`${propName}\` state${tagLabel}.`
        } else if (cleanType.includes('|')) {
          itemDesc = `Selects the \`${propName}\` variant${tagLabel}.`
        } else {
          itemDesc = `Configures \`${propName}\`${tagLabel}.`
        }
      }

      rows.push({
        element: elementTag,
        name: propName,
        type: cleanType || 'string',
        defaultVal: itemDefault,
        description: itemDesc,
      })
    }
    return rows
  }

  // Case 2: Inline `name` (`type` / notes) comma list without colon (e.g. Tabs, Switch, Menu, Snackbar)
  for (const item of splitTopLevel(text, ',')) {
    const m = item.match(/`([^`]+)`(?:\s*\((.+)\))?/)
    if (!m) continue
    const propName = m[1].trim()
    const note = (m[2] || '').trim()
    let propType = 'string | boolean'
    let defaultVal = '—'
    let desc = explicitDesc

    let noteConsumedAsType = false
    const defMatch = note.match(/(`'[^']*'`|`[^`]+`|\d+|true|false)\s+default/i)
    if (defMatch) {
      defaultVal = cleanTickText(defMatch[1])
    }

    if (/\bboolean\b/i.test(note)) {
      propType = 'boolean'
      if (defaultVal === '—') defaultVal = 'false'
    } else if (/\bnumber\b/i.test(note)) {
      propType = 'number'
      if (defaultVal === '—') defaultVal = '0'
    } else if (/\bstring\b/i.test(note)) {
      propType = 'string'
      if (defaultVal === '—') defaultVal = "''"
    } else if (/\|/.test(note) && /'[^']*'/.test(note)) {
      propType = cleanTickText(note.replace(/\s+default\b/gi, '')).replace(/\s*\|\s*/g, ' | ')
      noteConsumedAsType = true
    } else if (/^`?'[^']*'`?(?:\s+default)?$/i.test(note)) {
      propType = 'string'
      if (defaultVal === '—') {
        defaultVal = cleanTickText(note.replace(/\s+default\b/gi, ''))
      }
      noteConsumedAsType = true
    } else if (
      !note &&
      /(?:^|-)(?:type|variant|color|size|label|headline|subhead|shape|href|target|value|name|format|message)$/.test(
        propName,
      )
    ) {
      propType = 'string'
    }

    const cleanedNote = noteConsumedAsType
      ? ''
      : note
          .replace(/(`'[^']*'`|`[^`]+`|\d+|true|false)\s+default/gi, '')
          .replace(/`?(?:boolean|number|string)`?/gi, '')
          .replace(/^[\s,—-]+|[\s,—-]+$/g, '')
          .trim()
    if (cleanedNote && !desc) {
      desc = cleanedNote
    }
    if (!desc) {
      const tagLabel = elementTag ? ` on \`${elementTag}\`` : ''
      if (propType.includes('|') && propType !== 'string | boolean') {
        desc = `Selects the \`${propName}\` variant${tagLabel}.`
      } else {
        desc = `Configures \`${propName}\`${tagLabel}.`
      }
    }

    rows.push({
      element: elementTag,
      name: propName,
      type: propType,
      defaultVal,
      description: desc,
    })
  }

  return rows
}

/**
 * Parses `llms.txt` into a Map keyed by component slug (`app` .. `tooltip`) containing
 * canonical ESM imports, descriptions, properties/attributes, slots, events, and methods.
 */
export function parseLlmsTxt(llmsText = '') {
  const result = new Map()
  for (const comp of COMPONENTS) {
    result.set(comp.slug, {
      slug: comp.slug,
      title: comp.title,
      summary: '',
      imports: [],
      properties: [],
      slots: [],
      events: [],
      methods: [],
    })
  }

  const text = String(llmsText).replace(/\r\n/g, '\n')

  // 1. Parse summary descriptions from `## Documentation` section (lines 528-557)
  for (const m of text.matchAll(/^-\s+\[[^\]]+\]\([^)]*\/([a-z-]+)\/README\.md\):\s*(.+)$/gm)) {
    const slug = m[1].toLowerCase()
    const entry = result.get(slug)
    if (entry) {
      entry.summary = m[2].trim().replace(/\.$/, '')
    }
  }

  // 2. Slice `## Component Reference` section (lines 133-525)
  const refStart = text.indexOf('## Component Reference')
  const docStart = text.indexOf('## Documentation', refStart > -1 ? refStart : 0)
  const refSection = refStart > -1 ? text.slice(refStart, docStart > -1 ? docStart : text.length) : text

  // Title fallback map for matching `### N. <Title>` headers to component slugs
  const titleToSlug = new Map(COMPONENTS.map((c) => [c.title.toLowerCase(), c.slug]))

  const sectionParts = refSection.split(/^###\s+\d+\.\s+/m).slice(1)
  for (const part of sectionParts) {
    const secLines = part.split('\n')
    const headerLine = secLines[0] || ''
    const titleMatch = headerLine.match(/^([^(#\n]+)/)
    const rawTitle = (titleMatch ? titleMatch[1] : headerLine).trim()

    // Identify slug from title or first `material/<slug>/` import in section
    let slug = titleToSlug.get(rawTitle.toLowerCase()) || ''
    if (!slug) {
      const impSlugMatch = part.match(/material\/([a-z-]+)\//)
      if (impSlugMatch && result.has(impSlugMatch[1])) {
        slug = impSlugMatch[1]
      }
    }
    const entry = result.get(slug)
    if (!entry) continue

    const headerTags = [...headerLine.matchAll(/`(<md-[\w-]+>)`/g)].map((m) => m[1])
    let currentTag = headerTags[0] || ''
    let inSubHeading = false
    let mode = ''
    let inFence = false

    const addImport = (impStmt) => {
      const clean = impStmt.trim().replace(/;$/, '')
      if (clean && !entry.imports.includes(clean)) {
        entry.imports.push(clean)
      }
    }

    const addSlotItems = (rawSlots, tag) => {
      for (const item of splitTopLevel(rawSlots.replace(/\.$/, ''), ',')) {
        const m = item.match(/`([^`]+)`(?:\s*\(([^)]+)\))?(?:\s*(.+))?/)
        if (m) {
          const desc = [m[2], m[3]].filter(Boolean).join(' ').trim() || `Slot content on ${tag || entry.title}.`
          entry.slots.push({ element: tag, name: m[1], description: desc })
        }
      }
    }

    const addEventItems = (rawEvents, tag) => {
      const cleaned = rawEvents.replace(/^fires\s+/i, '').replace(/\.$/, '')
      for (const item of splitTopLevel(cleaned, ',')) {
        const m = item.match(/`([^`]+)`(?:\s*\(([^)]+)\))?/)
        if (m) {
          entry.events.push({
            element: tag,
            name: m[1],
            description: m[2] ? cleanTickText(m[2]) : `Dispatched by ${tag || entry.title}.`,
          })
        }
      }
    }

    const addMethodItems = (rawMethods, tag) => {
      for (const item of splitTopLevel(rawMethods.replace(/\.$/, ''), ',')) {
        const m = item.match(/`([^`]+)`/)
        if (m) {
          entry.methods.push({
            element: tag,
            name: m[1],
            description: `Method on ${tag || entry.title}.`,
          })
        }
      }
    }

    for (let idx = 1; idx < secLines.length; idx++) {
      const line = secLines[idx]
      const trimmed = line.trim()
      if (!trimmed) continue

      if (trimmed.startsWith('```')) {
        inFence = !inFence
        continue
      }
      if (inFence) continue

      // Sub-component heading: `#### `<md-button>``
      const subHead = trimmed.match(/^####\s+`?(<md-[\w-]+>)`?/)
      if (subHead) {
        currentTag = subHead[1]
        inSubHeading = true
        mode = ''
        continue
      }

      // Top-level bullet: `- **Label**: rest`
      const topBullet = line.match(/^-\s+\*\*([^*]+)\*\*:\s*(.*)$/)
      if (topBullet) {
        const label = topBullet[1].trim()
        const rest = topBullet[2].trim()
        const labelTagMatch = label.match(/`?(<md-[\w-]+>)`?/)
        if (labelTagMatch) {
          currentTag = labelTagMatch[1]
        } else if (!inSubHeading) {
          currentTag = headerTags[0] || ''
        }

        if (/^Import$/i.test(label)) {
          mode = 'import'
          for (const im of rest.matchAll(/`(import\s+[^`]+material\/[^`]+)`/g)) {
            addImport(im[1])
          }
        } else if (/Props|Attributes/i.test(label)) {
          mode = 'props'
          if (rest) {
            // Check if rest also has inline `Slots:`, `. Fires ...`, or `. Form-associated`
            let propsSegment = rest
            const slotsSplit = propsSegment.split(/\.\s*Slots:\s*/i)
            if (slotsSplit.length > 1) {
              propsSegment = slotsSplit[0]
              addSlotItems(slotsSplit[1], currentTag)
            }
            const firesMatch = propsSegment.match(/\.\s*Fires\s+(.+)$/i)
            if (firesMatch) {
              propsSegment = propsSegment.slice(0, firesMatch.index)
              addEventItems(firesMatch[1], currentTag)
            }
            propsSegment = propsSegment.replace(/\.\s*Form-associated\b\.?/gi, '').trim()
            for (const clause of splitTopLevel(propsSegment, ';')) {
              if (/^fires\s+/i.test(clause)) {
                addEventItems(clause, currentTag)
              } else if (!/^Form-associated$/i.test(clause)) {
                entry.properties.push(...parsePropClause(clause, currentTag))
              }
            }
          }
        } else if (/^Declarative\s+`?<md-/i.test(label)) {
          mode = 'props'
          for (const clause of splitTopLevel(rest, ';')) {
            if (/^Props\s+/i.test(clause)) {
              entry.properties.push(...parsePropClause(clause.replace(/^Props\s+/i, ''), currentTag))
            } else if (/^slots?\s+/i.test(clause)) {
              addSlotItems(clause.replace(/^slots?\s+/i, ''), currentTag)
            } else if (/^methods?\s+/i.test(clause)) {
              addMethodItems(clause.replace(/^methods?\s+/i, ''), currentTag)
            }
          }
        } else if (/Slots/i.test(label) && !/Props/i.test(label)) {
          mode = 'slots'
          if (rest) addSlotItems(rest, currentTag)
        } else if (/Methods\s*&\s*Events/i.test(label)) {
          mode = 'methods'
          for (const clause of splitTopLevel(rest, ';')) {
            if (/^fires\s+/i.test(clause)) addEventItems(clause, currentTag)
            else addMethodItems(clause, currentTag)
          }
        } else if (/Methods/i.test(label)) {
          mode = 'methods'
          if (rest) addMethodItems(rest, currentTag)
        } else if (/Events/i.test(label)) {
          mode = 'events'
          if (rest) addEventItems(rest, currentTag)
        } else {
          mode = 'other'
        }
        continue
      }

      // Indented sub-bullet: `  - ...`
      const subBullet = line.match(/^\s+-\s+(.+)$/)
      if (subBullet) {
        const sub = subBullet[1].trim()
        if (mode === 'import') {
          for (const im of sub.matchAll(/`(import\s+[^`]+material\/[^`]+)`/g)) {
            addImport(im[1])
          }
          // Pickers lists component props inline on import sub-bullets
          const pickerModMatch = sub.match(/material\/pickers\/([\w-]+)\.js/)
          const parenInfo = sub.match(/—\s*([^(]+)\((.+)\)/)
          if (pickerModMatch && parenInfo) {
            const pTag = `<md-${pickerModMatch[1]}>`
            const inner = parenInfo[2]
            for (const clause of splitTopLevel(inner, ';')) {
              if (/^fires\s+/i.test(clause)) {
                addEventItems(clause, pTag)
              } else if (/^methods?\s+/i.test(clause)) {
                addMethodItems(clause.replace(/^methods?\s+/i, ''), pTag)
              } else {
                for (const item of splitTopLevel(clause, ',')) {
                  const attrMatch = item.match(/`([\w-]+)(?:="([^"]+)")?`/)
                  if (attrMatch) {
                    entry.properties.push({
                      element: pTag,
                      name: attrMatch[1],
                      type: attrMatch[2] ? `'${attrMatch[2]}'` : 'string | boolean',
                      defaultVal: '—',
                      description: `Configures \`${attrMatch[1]}\` for ${parenInfo[1].trim()}.`,
                    })
                  }
                }
              }
            }
          }
        } else if (mode === 'props') {
          if (/^Methods?:\s*/i.test(sub)) {
            addMethodItems(sub.replace(/^Methods?:\s*/i, ''), currentTag)
          } else if (/^Slots?:\s*/i.test(sub)) {
            addSlotItems(sub.replace(/^Slots?:\s*/i, ''), currentTag)
          } else if (/^Events?:\s*/i.test(sub)) {
            addEventItems(sub.replace(/^Events?:\s*/i, ''), currentTag)
          } else {
            for (const clause of splitTopLevel(sub, ';')) {
              entry.properties.push(...parsePropClause(clause, currentTag))
            }
          }
        }
      }
    }

    // Ensure canonical fallback imports if any section used non-standard formatting
    const compDef = COMPONENT_BY_SLUG.get(slug)
    if (entry.imports.length === 0 && compDef) {
      entry.imports.push(...compDef.defaultImports)
    }

    // Icon (`<md-icon>`) relies on default slot + CSS custom properties in `icon/icon.js`
    if (slug === 'icon' && entry.properties.length === 0) {
      entry.properties.push(
        {
          element: '<md-icon>',
          name: '--md-icon-size',
          type: 'CSS <length>',
          defaultVal: "'24px'",
          description: 'Sets the rendered width, height, and font-size of the icon.',
        },
        {
          element: '<md-icon>',
          name: '--md-icon-font',
          type: 'CSS <font-family>',
          defaultVal: "'Material Symbols Outlined'",
          description: 'Configures the ligature icon font family.',
        },
        {
          element: '<md-icon>',
          name: 'aria-hidden',
          type: "'true' | 'false'",
          defaultVal: "'true'",
          description: "Hides decorative icons from screen readers unless explicitly set to 'false'.",
        },
      )
      entry.slots.push({
        element: '<md-icon>',
        name: '(default)',
        description: 'Material Symbols ligature name (e.g. search) or custom inline <svg viewBox="0 0 24 24">.',
      })
    }
  }

  return result
}

/**
 * Launches CodePen in a new tab by submitting a hidden POST form to `https://codepen.io/pen/define`.
 */
export function openInCodePen(payload) {
  if (typeof document === 'undefined') return
  const form = document.createElement('form')
  form.action = 'https://codepen.io/pen/define'
  form.method = 'POST'
  form.target = '_blank'
  form.style.display = 'none'

  const input = document.createElement('input')
  input.type = 'hidden'
  input.name = 'data'
  input.value = JSON.stringify(payload)

  form.appendChild(input)
  document.body.appendChild(form)
  form.submit()
  form.remove()
}

/**
 * Merges and deduplicates canonical `material/...` imports from `llms.txt` and `COMPONENTS` defaults.
 */
export function getComponentImports(slug, llmsEntry, parsedDoc) {
  const merged = []
  const seenSpecifiers = new Set()
  const addImport = (stmt) => {
    const clean = String(stmt || '')
      .trim()
      .replace(/;$/, '')
    if (!clean) return
    const specMatch = clean.match(/['"](material\/[^'"]+)['"]/)
    const key = specMatch ? specMatch[1] : clean
    if (!seenSpecifiers.has(key)) {
      seenSpecifiers.add(key)
      merged.push(clean)
    }
  }
  for (const stmt of llmsEntry?.imports || []) addImport(stmt)
  for (const stmt of COMPONENT_BY_SLUG.get(slug)?.defaultImports || []) addImport(stmt)
  if (merged.length === 0) {
    for (const stmt of parsedDoc?.importsInMarkdown || []) addImport(stmt)
  }
  return merged
}

/**
 * Returns `llms.txt` API data for elements not already documented with Markdown tables in the component README.
 */
export function getPendingLlmsApiData(route, parsedDoc, llmsEntry) {
  if (!route || route.type !== 'component' || !parsedDoc || !llmsEntry) return null
  if (!parsedDoc.hasTables) {
    const hasAny =
      llmsEntry.properties.length > 0 ||
      llmsEntry.slots.length > 0 ||
      llmsEntry.events.length > 0 ||
      llmsEntry.methods.length > 0
    return hasAny ? llmsEntry : null
  }
  if (parsedDoc.hasUntaggedTables || !(parsedDoc.documentedTableTags?.size > 0)) {
    return null
  }
  const documented = parsedDoc.documentedTableTags
  const isUndocumented = (item) => !item.element || !documented.has(item.element.toLowerCase())
  const properties = llmsEntry.properties.filter(isUndocumented)
  const slots = llmsEntry.slots.filter(isUndocumented)
  const events = llmsEntry.events.filter(isUndocumented)
  const methods = llmsEntry.methods.filter(isUndocumented)
  if (properties.length === 0 && slots.length === 0 && events.length === 0 && methods.length === 0) {
    return null
  }
  return { ...llmsEntry, properties, slots, events, methods }
}

const MARKED_DOWN_CDN_URL = 'https://cdn.jsdelivr.net/gh/treeder/marked-down@2.1.1/marked-down.js'
let markedDownPromise = null
let markedDownMod = null

async function ensureMarkedDownLoaded() {
  if (markedDownMod) return markedDownMod
  if (typeof window === 'undefined') return null
  if (!markedDownPromise) {
    markedDownPromise = import('marked-down')
      .catch(() => import(MARKED_DOWN_CDN_URL))
      .then((mod) => {
        markedDownMod = mod
        return mod
      })
      .catch((err) => {
        markedDownPromise = null
        console.warn('Failed to load treeder/marked-down:', err)
        return null
      })
  }
  return markedDownPromise
}

const loadedModulePromises = new Map()

async function ensureCustomElementsLoaded(tags = []) {
  const pending = []
  for (const tag of tags) {
    const mod = TAG_TO_MODULE[tag]
    if (!mod) continue
    let promise = loadedModulePromises.get(mod)
    if (!promise) {
      const relPath = '../' + mod.slice('material/'.length)
      const modUrl = new URL(relPath, import.meta.url).href
      promise = import(modUrl).catch((err) => {
        loadedModulePromises.delete(mod)
        console.warn(`Failed to lazy-load ${mod}:`, err)
      })
      loadedModulePromises.set(mod, promise)
    }
    pending.push(promise)
  }
  if (pending.length > 0) {
    await Promise.all(pending)
  }
}

export class DocsApp extends LitElement {
  static properties = {
    route: { state: true },
    searchQuery: { state: true },
    theme: { state: true },
    themeMenuOpen: { state: true },
    mobileSidebarOpen: { state: true },
    loading: { state: true },
    error: { state: true },
    docData: { state: true },
    llmsMap: { state: true },
    activeHeadingId: { state: true },
    copiedKey: { state: true },
  }

  static styles = css`
    :host {
      display: block;
      min-height: 100vh;
      color: var(--md-sys-color-on-background);
      background: var(--docs-page-bg);
      font-family: var(--md-ref-typeface-plain);
    }

    *,
    *::before,
    *::after {
      box-sizing: border-box;
    }

    .material-symbols-outlined {
      font-family: 'Material Symbols Outlined';
      font-weight: normal;
      font-style: normal;
      font-size: 20px;
      line-height: 1;
      letter-spacing: normal;
      text-transform: none;
      display: inline-block;
      white-space: nowrap;
      word-wrap: normal;
      direction: ltr;
      -webkit-font-smoothing: antialiased;
      user-select: none;
    }

    /* --- Top Navigation Bar --- */
    .topbar {
      position: sticky;
      top: 0;
      z-index: 100;
      width: 100%;
      height: 64px;
      background: var(--docs-header-bg);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border-bottom: 1px solid var(--docs-border);
    }

    .topbar-inner {
      max-width: 1440px;
      height: 100%;
      margin: 0 auto;
      padding: 0 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .brand-cluster {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    .mobile-drawer-btn {
      display: none;
      align-items: center;
      justify-content: center;
      width: 38px;
      height: 38px;
      border: none;
      border-radius: 50%;
      background: transparent;
      color: var(--md-sys-color-on-surface);
      cursor: pointer;
    }
    .mobile-drawer-btn:hover {
      background: var(--md-sys-color-surface-container-high);
    }

    .brand-link {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      color: var(--md-sys-color-on-surface);
      flex-shrink: 0;
    }

    .brand-logo {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      object-fit: cover;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.14);
    }

    .brand-name {
      font-size: 17px;
      font-weight: 700;
      letter-spacing: -0.015em;
      color: var(--md-sys-color-on-surface);
    }

    .version-badge {
      padding: 2px 8px;
      border-radius: 9999px;
      font-size: 11px;
      font-weight: 600;
      background: var(--docs-pill-active-bg);
      color: var(--docs-pill-active-fg);
    }

    .primary-nav {
      display: flex;
      align-items: center;
      gap: 26px;
      height: 100%;
    }

    .primary-nav a {
      position: relative;
      display: inline-flex;
      align-items: center;
      height: 100%;
      font-size: 14px;
      font-weight: 500;
      color: var(--md-sys-color-on-surface-variant);
      text-decoration: none;
      transition: color 150ms ease;
    }
    .primary-nav a:hover {
      color: var(--md-sys-color-on-surface);
    }
    .primary-nav a[aria-current='page'] {
      color: var(--md-sys-color-primary);
      font-weight: 600;
    }
    .primary-nav a[aria-current='page']::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      bottom: -1px;
      height: 2px;
      border-radius: 9999px;
      background: var(--md-sys-color-primary);
    }

    .topbar-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
    }

    .theme-switcher {
      position: relative;
      display: inline-flex;
      align-items: center;
    }

    .theme-btn {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      border: none;
      background: transparent;
      color: var(--md-sys-color-on-surface-variant);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition:
        background-color 150ms ease,
        color 150ms ease;
    }
    .theme-btn:hover,
    .theme-btn[aria-expanded='true'] {
      background: var(--md-sys-color-surface-container-high);
      color: var(--md-sys-color-primary);
    }

    .theme-menu {
      position: absolute;
      top: calc(100% + 8px);
      right: 0;
      min-width: 164px;
      background: var(--md-sys-color-surface-container-lowest);
      border: 1px solid var(--docs-border);
      border-radius: 12px;
      padding: 6px;
      display: flex;
      flex-direction: column;
      gap: 2px;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.16);
      z-index: 120;
    }

    .theme-menu-item {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      padding: 8px 10px;
      border: none;
      border-radius: 8px;
      background: transparent;
      color: var(--md-sys-color-on-surface);
      font-family: inherit;
      font-size: 13.5px;
      font-weight: 500;
      cursor: pointer;
      text-align: left;
    }
    .theme-menu-item:hover {
      background: var(--md-sys-color-surface-container-high);
    }
    .theme-menu-item.active {
      background: var(--md-sys-color-secondary-container);
      color: var(--md-sys-color-on-secondary-container);
      font-weight: 600;
    }
    .theme-menu-label {
      flex: 1;
    }

    .pill-action {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 34px;
      padding: 0 14px;
      border-radius: 9999px;
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
      transition:
        background-color 150ms ease,
        border-color 150ms ease,
        filter 150ms ease;
    }
    .pill-action.outlined {
      border: 1px solid var(--docs-border);
      color: var(--md-sys-color-on-surface);
      background: transparent;
    }
    .pill-action.outlined:hover {
      background: var(--md-sys-color-surface-container);
    }
    .pill-action.filled {
      border: 1px solid transparent;
      background: var(--md-sys-color-primary);
      color: var(--md-sys-color-on-primary);
    }
    .pill-action.filled:hover {
      filter: brightness(0.95);
    }

    /* --- Three-Column Shell --- */
    .shell {
      max-width: 1440px;
      margin: 0 auto;
      display: flex;
      align-items: flex-start;
      min-height: calc(100vh - 64px);
    }

    /* --- Left Sidebar --- */
    .sidebar-scrim {
      display: none;
    }

    .sidebar {
      width: 252px;
      flex-shrink: 0;
      position: sticky;
      top: 64px;
      height: calc(100vh - 64px);
      display: flex;
      flex-direction: column;
      background: var(--docs-sidebar-bg);
      border-right: 1px solid var(--docs-border);
    }

    .sidebar-search-wrap {
      padding: 16px 14px 12px;
    }

    .sidebar-search-wrap md-search {
      --md-search-min-width: 0px;
      --md-search-max-width: 100%;
      --md-search-container-height: 38px;
      --md-search-leading-space: 12px;
      --md-search-trailing-space: 10px;
      --md-search-input-text-size: 13px;
      --md-search-supporting-text-size: 13px;
      --md-search-container-color: var(--md-sys-color-surface-container-low);
      border: 1px solid var(--docs-border);
      border-radius: 9999px;
    }

    .sidebar-nav {
      flex: 1;
      overflow-y: auto;
      padding: 0 12px 28px;
      scrollbar-width: thin;
    }
    .sidebar-nav::-webkit-scrollbar {
      width: 5px;
    }
    .sidebar-nav::-webkit-scrollbar-thumb {
      background: var(--docs-border);
      border-radius: 9999px;
    }

    .guide-link {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 12px;
      border-radius: 10px;
      font-size: 13.5px;
      font-weight: 600;
      color: var(--md-sys-color-on-surface);
      text-decoration: none;
      transition: background-color 150ms ease;
    }
    .guide-link:hover {
      background: var(--md-sys-color-surface-container);
    }
    .guide-link[aria-current='page'] {
      background: var(--docs-pill-active-bg);
      color: var(--docs-pill-active-fg);
    }

    .sidebar-section-label {
      padding: 14px 12px 6px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.07em;
      text-transform: uppercase;
      color: var(--md-sys-color-on-surface-variant);
      opacity: 0.8;
    }

    .comp-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .comp-link {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 7px 13px;
      border-radius: 9999px;
      font-size: 13.5px;
      font-weight: 500;
      color: var(--md-sys-color-on-surface-variant);
      text-decoration: none;
      transition:
        background-color 140ms ease,
        color 140ms ease;
    }
    .comp-link:hover {
      background: var(--md-sys-color-surface-container);
      color: var(--md-sys-color-on-surface);
    }
    .comp-link[aria-current='page'] {
      background: var(--docs-pill-active-bg);
      color: var(--docs-pill-active-fg);
      font-weight: 600;
    }

    .empty-search {
      padding: 16px 12px;
      font-size: 13px;
      color: var(--md-sys-color-on-surface-variant);
    }

    /* --- Main Content Column --- */
    .main-col {
      flex: 1;
      min-width: 0;
      max-width: 920px;
      padding: 32px 44px 72px;
    }

    .breadcrumb {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: var(--md-sys-color-on-surface-variant);
      margin-bottom: 12px;
    }
    .breadcrumb a {
      color: var(--md-sys-color-on-surface-variant);
      text-decoration: none;
    }
    .breadcrumb a:hover {
      color: var(--md-sys-color-on-surface);
    }
    .breadcrumb-sep {
      opacity: 0.45;
    }
    .breadcrumb-current {
      color: var(--md-sys-color-primary);
      font-weight: 600;
    }

    .page-header {
      margin-bottom: 24px;
    }
    .page-title {
      margin: 0 0 8px;
      font-size: 36px;
      font-weight: 800;
      line-height: 1.15;
      letter-spacing: -0.025em;
      color: var(--md-sys-color-on-surface);
    }
    .page-subtitle {
      margin: 0;
      font-size: 16px;
      line-height: 1.55;
      color: var(--md-sys-color-on-surface-variant);
    }

    /* --- Installation Bar --- */
    .install-section {
      margin-bottom: 34px;
      scroll-margin-top: 88px;
    }
    .install-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 13px 16px;
      border-radius: 14px;
      background: var(--docs-code-bg);
      border: 1px solid var(--docs-code-border);
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
    }
    .install-code {
      font-family: var(--md-ref-typeface-mono);
      font-size: 13px;
      line-height: 1.65;
      color: var(--docs-code-fg);
      overflow-x: auto;
      white-space: pre;
    }

    /* --- Prose & Headings (rendered by <marked-down light-dom>) --- */
    .docs-markdown {
      display: block;
    }
    .doc-heading-2,
    .docs-markdown h2 {
      margin: 36px 0 14px;
      font-size: 21px;
      font-weight: 700;
      letter-spacing: -0.015em;
      color: var(--md-sys-color-on-surface);
      scroll-margin-top: 88px;
    }
    .doc-heading-3,
    .docs-markdown h3 {
      margin: 26px 0 10px;
      font-size: 17px;
      font-weight: 700;
      color: var(--md-sys-color-on-surface);
      scroll-margin-top: 88px;
    }
    .doc-heading-4,
    .docs-markdown h4 {
      margin: 20px 0 8px;
      font-size: 15px;
      font-weight: 600;
      color: var(--md-sys-color-on-surface);
      scroll-margin-top: 88px;
    }

    .doc-para,
    .docs-markdown p {
      margin: 0 0 14px;
      font-size: 15px;
      line-height: 1.65;
      color: var(--md-sys-color-on-surface-variant);
    }
    .doc-para a,
    .docs-markdown a,
    .docs-table a {
      color: var(--md-sys-color-primary);
      font-weight: 500;
      text-decoration: none;
    }
    .doc-para a:hover,
    .docs-markdown a:hover,
    .docs-table a:hover {
      text-decoration: underline;
    }

    .docs-markdown ul,
    .docs-markdown ol {
      margin: 0 0 16px;
      padding-left: 22px;
      font-size: 14.5px;
      line-height: 1.65;
      color: var(--md-sys-color-on-surface-variant);
    }
    .docs-markdown li {
      margin-bottom: 6px;
    }

    .docs-markdown blockquote {
      margin: 16px 0 22px;
      padding: 14px 18px;
      border-left: 3px solid var(--md-sys-color-primary);
      background: var(--md-sys-color-surface-container-low);
      border-radius: 0 12px 12px 0;
      font-size: 14px;
      line-height: 1.6;
      color: var(--md-sys-color-on-surface-variant);
    }
    .docs-markdown blockquote p:last-child {
      margin-bottom: 0;
    }

    .docs-markdown hr {
      border: none;
      border-top: 1px solid var(--docs-border);
      margin: 32px 0;
    }

    .docs-markdown img.md-img {
      max-width: 100%;
      height: auto;
      border-radius: 18px;
      display: block;
      margin: 0 0 18px;
    }
    .docs-markdown img.md-inline-badge {
      vertical-align: middle;
      height: 20px;
      display: inline-block;
    }

    .inline-code,
    .docs-markdown :not(pre) > code {
      font-family: var(--md-ref-typeface-mono);
      font-size: 0.86em;
      padding: 2px 6px;
      border-radius: 6px;
      background: var(--md-sys-color-surface-container);
      color: var(--md-sys-color-on-surface);
    }

    /* --- Live Example Card & Code Panels --- */
    .example-card {
      margin: 14px 0 28px;
      border-radius: 16px;
      border: 1px solid var(--docs-border);
      background: var(--docs-preview-bg);
      overflow: hidden;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
    }

    .preview-canvas {
      padding: 28px;
      background: var(--docs-preview-bg);
      border-bottom: 1px solid var(--docs-border);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 14px;
      min-height: 84px;
      overflow-x: auto;
    }

    .preview-canvas.block-layout {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 16px;
    }

    .preview-canvas.contain-fixed {
      transform: translateZ(0);
      min-height: 220px;
      align-items: flex-start;
    }

    /* Utility classes used across component READMEs */
    .preview-canvas .flex {
      display: flex;
      flex-wrap: wrap;
    }
    .preview-canvas .col {
      flex-direction: column;
    }
    .preview-canvas .aic {
      align-items: center;
    }
    .preview-canvas .jcc {
      justify-content: center;
    }
    .preview-canvas .g4 {
      gap: 4px;
    }
    .preview-canvas .g8 {
      gap: 8px;
    }
    .preview-canvas .g12 {
      gap: 12px;
    }
    .preview-canvas .g16 {
      gap: 16px;
    }
    .preview-canvas .g24 {
      gap: 24px;
    }
    .preview-canvas .p4 {
      padding: 4px;
    }
    .preview-canvas .p12 {
      padding: 12px;
    }
    .preview-canvas .p16 {
      padding: 16px;
    }
    .preview-canvas .mt8 {
      margin-top: 8px;
    }
    .preview-canvas .mt12 {
      margin-top: 12px;
    }
    .preview-canvas .circle {
      border-radius: 50%;
    }
    .preview-canvas .fabBottom {
      position: relative !important;
      right: auto !important;
      bottom: auto !important;
    }
    .preview-canvas md-carousel {
      width: 100%;
      min-height: 220px;
    }
    .preview-canvas md-app-bar,
    .preview-canvas md-list,
    .preview-canvas md-tabs,
    .preview-canvas md-nav-bar,
    .preview-canvas md-slider {
      width: 100%;
    }

    .code-panel {
      background: var(--docs-code-bg);
      color: var(--docs-code-fg);
      padding: 16px 20px;
    }
    .standalone-code {
      margin: 12px 0 24px;
      border-radius: 14px;
      border: 1px solid var(--docs-code-border);
      overflow: hidden;
    }

    .code-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 10px;
      margin-bottom: 12px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }

    .code-lang-label {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.07em;
      text-transform: uppercase;
      color: #94a3b8;
    }

    .code-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .code-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 10px;
      border-radius: 7px;
      border: 1px solid rgba(255, 255, 255, 0.1);
      background: rgba(255, 255, 255, 0.09);
      color: #e2e8f0;
      font-family: inherit;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      transition: background-color 140ms ease;
    }
    .code-btn:hover {
      background: rgba(255, 255, 255, 0.17);
    }

    .code-btn.codepen-btn {
      background: rgba(78, 91, 146, 0.45);
      border-color: rgba(165, 180, 252, 0.25);
      color: #c7d2fe;
    }
    .code-btn.codepen-btn:hover {
      background: rgba(78, 91, 146, 0.68);
    }

    .code-pre {
      margin: 0;
      font-family: var(--md-ref-typeface-mono);
      font-size: 12.5px;
      line-height: 1.65;
      overflow-x: auto;
      color: #e2e8f0;
    }
    .code-pre code {
      background: transparent;
      padding: 0;
      color: inherit;
      font-size: inherit;
      font-family: inherit;
    }

    /* Highlight.js tokens (GitHub Dark Dimmed palette matching treeder/marked-down) */
    .hljs {
      color: #e2e8f0;
      background: transparent;
    }
    .hljs-doctag,
    .hljs-keyword,
    .hljs-meta .hljs-keyword,
    .hljs-template-tag,
    .hljs-template-variable,
    .hljs-type,
    .hljs-variable.language_ {
      color: #a5b4fc;
    }
    .hljs-title,
    .hljs-title.class_,
    .hljs-title.class_.inherited__,
    .hljs-title.function_ {
      color: #dcbdfb;
    }
    .hljs-attr,
    .hljs-attribute,
    .hljs-literal,
    .hljs-meta,
    .hljs-number,
    .hljs-operator,
    .hljs-selector-attr,
    .hljs-selector-class,
    .hljs-selector-id,
    .hljs-variable {
      color: #7dd3fc;
    }
    .hljs-meta .hljs-string,
    .hljs-regexp,
    .hljs-string {
      color: #fde68a;
    }
    .hljs-built_in,
    .hljs-symbol {
      color: #f69d50;
    }
    .hljs-code,
    .hljs-comment,
    .hljs-formula {
      color: #64748b;
      font-style: italic;
    }
    .hljs-name,
    .hljs-quote,
    .hljs-selector-pseudo,
    .hljs-selector-tag {
      color: #a5b4fc;
    }
    .hljs-subst {
      color: #e2e8f0;
    }
    .hljs-section {
      color: #7dd3fc;
      font-weight: 700;
    }
    .hljs-bullet {
      color: #fde68a;
    }
    .hljs-emphasis {
      font-style: italic;
    }
    .hljs-strong {
      font-weight: 700;
    }

    /* --- API & Markdown Tables --- */
    .api-section {
      margin-top: 38px;
      scroll-margin-top: 88px;
    }
    .api-element-group {
      margin-bottom: 26px;
    }
    .api-element-badge {
      display: inline-block;
      margin: 6px 0 10px;
      font-family: var(--md-ref-typeface-mono);
      font-size: 13px;
      font-weight: 600;
      padding: 3px 10px;
      border-radius: 8px;
      background: var(--docs-pill-active-bg);
      color: var(--docs-pill-active-fg);
    }

    .docs-table-card {
      margin: 12px 0 26px;
      border-radius: 14px;
      border: 1px solid var(--docs-border);
      background: var(--docs-preview-bg);
      overflow-x: auto;
      box-shadow: 0 1px 4px rgba(15, 23, 42, 0.03);
    }

    .docs-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: 13.5px;
    }

    .docs-table thead tr {
      background: var(--docs-table-header-bg);
      border-bottom: 1px solid var(--docs-border);
    }

    .docs-table th {
      padding: 12px 16px;
      font-size: 11.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--md-sys-color-on-surface-variant);
      white-space: nowrap;
    }

    .docs-table td {
      padding: 13px 16px;
      border-bottom: 1px solid var(--docs-border);
      color: var(--md-sys-color-on-surface-variant);
      vertical-align: top;
      line-height: 1.5;
    }
    .docs-table tbody tr:last-child td {
      border-bottom: none;
    }
    .docs-table tbody tr:hover {
      background: var(--md-sys-color-surface-container-low);
    }

    .prop-name {
      font-family: var(--md-ref-typeface-mono);
      font-size: 12.5px;
      font-weight: 600;
      color: var(--md-sys-color-primary);
      white-space: nowrap;
    }
    .prop-type {
      font-family: var(--md-ref-typeface-mono);
      font-size: 12px;
      color: var(--md-sys-color-on-surface);
      max-width: 270px;
      word-break: break-word;
    }
    .prop-default {
      font-family: var(--md-ref-typeface-mono);
      font-size: 12px;
      color: var(--md-sys-color-on-surface-variant);
      white-space: nowrap;
    }

    /* --- Right Outline Rail --- */
    .outline-rail {
      width: 204px;
      flex-shrink: 0;
      position: sticky;
      top: 64px;
      max-height: calc(100vh - 64px);
      overflow-y: auto;
      padding: 32px 24px 32px 4px;
    }

    .outline-title {
      margin: 0 0 12px;
      font-size: 11.5px;
      font-weight: 700;
      letter-spacing: 0.07em;
      text-transform: uppercase;
      color: var(--md-sys-color-on-surface-variant);
      opacity: 0.85;
    }

    .outline-list {
      list-style: none;
      margin: 0;
      padding: 0 0 0 14px;
      border-left: 1px solid var(--docs-border);
      display: flex;
      flex-direction: column;
      gap: 9px;
    }

    .outline-link {
      display: block;
      font-size: 13px;
      line-height: 1.35;
      color: var(--md-sys-color-on-surface-variant);
      text-decoration: none;
      transition: color 140ms ease;
    }
    .outline-link:hover {
      color: var(--md-sys-color-primary);
    }
    .outline-link.active {
      color: var(--md-sys-color-primary);
      font-weight: 600;
    }

    /* --- Status / Error States --- */
    .status-card {
      padding: 28px;
      border-radius: 16px;
      border: 1px solid var(--docs-border);
      background: var(--md-sys-color-surface-container-low);
      color: var(--md-sys-color-on-surface);
    }

    /* --- Responsive Breakpoints --- */
    @media (max-width: 1200px) {
      .outline-rail {
        display: none;
      }
    }

    @media (max-width: 960px) {
      .primary-nav {
        display: none;
      }
      .mobile-drawer-btn {
        display: inline-flex;
      }
      .sidebar-scrim {
        display: block;
        position: fixed;
        inset: 64px 0 0 0;
        background: rgba(0, 0, 0, 0.4);
        z-index: 89;
        opacity: 0;
        visibility: hidden;
        transition:
          opacity 180ms ease,
          visibility 180ms ease;
      }
      .sidebar-scrim.open {
        opacity: 1;
        visibility: visible;
      }
      .sidebar {
        position: fixed;
        top: 64px;
        left: 0;
        bottom: 0;
        z-index: 90;
        transform: translateX(-100%);
        transition: transform 200ms cubic-bezier(0.2, 0, 0, 1);
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.2);
      }
      .sidebar.open {
        transform: translateX(0);
      }
      .main-col {
        padding: 24px 20px 56px;
      }
    }

    @media (max-width: 600px) {
      .pill-action.outlined span:last-child {
        display: none;
      }
      .page-title {
        font-size: 28px;
      }
      .preview-canvas {
        padding: 18px;
      }
    }
  `

  constructor() {
    super()
    this.route = resolveRoute(typeof window !== 'undefined' ? window.location.search : '')
    this.searchQuery = ''
    this.theme = typeof localStorage !== 'undefined' ? localStorage.getItem('material-theme') || 'device' : 'device'
    this.themeMenuOpen = false
    this.mobileSidebarOpen = false
    this.loading = true
    this.error = ''
    this.docData = null
    this.llmsMap = new Map()
    this.activeHeadingId = ''
    this.copiedKey = ''
    this._lastSearch = typeof window !== 'undefined' ? window.location.search : ''
    this._routeToken = 0
    this._scrollSpyRaf = 0
    this._routeCache = new Map()
    this._inFlightRoutes = new Map()

    this._onPopState = this._handlePopState.bind(this)
    this._onDocClick = this._handleDocumentClick.bind(this)
    this._onKeyDown = this._handleKeyDown.bind(this)
    this._onScroll = this._handleScrollSpy.bind(this)
    this._onTransformDoc = this._transformRenderedDoc.bind(this)
    this._onMainClick = (e) => {
      this._handleInternalLinkClick(e)
      this._handlePreviewClick(e)
    }
    this._mediaQuery =
      typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null
    this._onMediaChange = () => {
      if (this.theme === 'device') {
        this.requestUpdate()
      }
    }
  }

  connectedCallback() {
    super.connectedCallback()
    if (typeof window === 'undefined') return
    window.addEventListener('popstate', this._onPopState)
    window.addEventListener('scroll', this._onScroll, { passive: true })
    document.addEventListener('click', this._onDocClick)
    document.addEventListener('keydown', this._onKeyDown)
    this._mediaQuery?.addEventListener('change', this._onMediaChange)

    this._applyTheme(this.theme, false)
    // Lazy-load `<md-search>` for the sidebar and `<marked-down>` for Markdown rendering
    this._ensureCustomElementsLoaded(['md-search'])
    this._ensureMarkedDownLoaded()
    this._initData()
  }

  _ensureMarkedDownLoaded() {
    return ensureMarkedDownLoaded()
  }

  _ensureCustomElementsLoaded(tags = []) {
    return ensureCustomElementsLoaded(tags)
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    if (typeof window === 'undefined') return
    if (this._scrollSpyRaf) {
      window.cancelAnimationFrame(this._scrollSpyRaf)
      this._scrollSpyRaf = 0
    }
    window.removeEventListener('popstate', this._onPopState)
    window.removeEventListener('scroll', this._onScroll)
    document.removeEventListener('click', this._onDocClick)
    document.removeEventListener('keydown', this._onKeyDown)
    this._mediaQuery?.removeEventListener('change', this._onMediaChange)
  }

  async _fetchLlmsTxt() {
    try {
      const llmsUrl = new URL('../llms.txt', import.meta.url).href
      let txt = null
      const preload = typeof window !== 'undefined' ? window.__DOCS_PRELOAD__ : null
      if (preload?.llmsPromise && preload.llmsUrl === llmsUrl) {
        const promise = preload.llmsPromise
        preload.llmsPromise = null
        const result = await promise
        if (result?.ok) {
          txt = result.text
        }
      } else {
        const resp = await fetch(llmsUrl)
        if (resp.ok) {
          txt = await resp.text()
        }
      }
      if (txt !== null) {
        this.llmsMap = parseLlmsTxt(txt)
        if (this.route.type === 'component') {
          const impList = getComponentImports(this.route.slug, this.llmsMap.get(this.route.slug), this.docData)
          if (impList.length > 0) {
            const tags = Object.entries(TAG_TO_MODULE)
              .filter(([, mod]) => impList.some((stmt) => stmt.includes(mod)))
              .map(([tag]) => tag)
            this._ensureCustomElementsLoaded(tags)
          }
        }
        if (this.docData && typeof window !== 'undefined' && window.location.hash) {
          await this.updateComplete
          this._scrollToCurrentHash('auto')
        }
      }
    } catch (err) {
      console.warn('Could not load llms.txt reference:', err)
    }
  }

  async _initData() {
    await Promise.all([this._fetchLlmsTxt(), this._loadCurrentRoute()])
  }

  async _fetchMarkdownText(mdPath, mdUrl) {
    const preload = typeof window !== 'undefined' ? window.__DOCS_PRELOAD__ : null
    if (preload?.mdPromise && preload.mdPath === mdPath && preload.mdUrl === mdUrl) {
      const promise = preload.mdPromise
      preload.mdPromise = null
      const result = await promise
      if (!result?.ok) {
        throw result?.error || new Error(`HTTP ${result?.status || 0} while loading ${mdPath}`)
      }
      return result.text
    }
    const resp = await fetch(mdUrl)
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} while loading ${mdPath}`)
    }
    return resp.text()
  }

  _fetchAndParseRoute(route) {
    const { mdPath, slug } = route
    if (this._routeCache.has(mdPath)) {
      return Promise.resolve(this._routeCache.get(mdPath))
    }
    let inFlight = this._inFlightRoutes.get(mdPath)
    if (!inFlight) {
      const mdUrl = new URL(`../${mdPath}`, import.meta.url).href
      inFlight = this._fetchMarkdownText(mdPath, mdUrl)
        .then((markdown) => {
          const parsed = parseMarkdown(markdown, { slug })
          this._routeCache.set(mdPath, parsed)
          return parsed
        })
        .finally(() => {
          this._inFlightRoutes.delete(mdPath)
        })
      this._inFlightRoutes.set(mdPath, inFlight)
    }
    return inFlight
  }

  _ensureRouteElements(route, parsed) {
    // Collect all `<md-*>` tags used in live previews on this route and lazy-load only those modules
    const activeTags = new Set(parsed.exampleTags || [])
    if (route.type === 'component') {
      // Also ensure the component's primary custom elements are registered
      const impList = getComponentImports(route.slug, this.llmsMap.get(route.slug), parsed)
      for (const [tag, mod] of Object.entries(TAG_TO_MODULE)) {
        if (impList.some((stmt) => stmt.includes(mod))) {
          activeTags.add(tag)
        }
      }
    }
    return this._ensureCustomElementsLoaded([...activeTags])
  }

  async _finalizeRouteRender(token, markedDownReady, elementsReady) {
    await this.updateComplete
    if (token !== this._routeToken) return
    await markedDownReady
    if (token !== this._routeToken) return
    const mdEl = this.renderRoot?.querySelector?.('marked-down')
    if (mdEl) {
      if (typeof customElements !== 'undefined' && typeof customElements.upgrade === 'function') {
        customElements.upgrade(mdEl)
      }
      if (mdEl.updateComplete) {
        await mdEl.updateComplete
      }
    }
    if (token !== this._routeToken) return
    if (typeof window !== 'undefined' && window.location.hash) {
      this._scrollToCurrentHash('auto')
      await elementsReady
      if (token !== this._routeToken) return
      this._scrollToCurrentHash('auto')
    }
  }

  async _loadCurrentRoute() {
    const token = ++this._routeToken
    const currentRoute = this.route
    this._updateDocumentTitle(currentRoute)

    if (currentRoute.type === 'not-found' || !currentRoute.mdPath) {
      this.loading = false
      this.error = `Unknown documentation route "${currentRoute.slug}". Select a component from the sidebar.`
      this.docData = null
      return
    }

    const markedDownReady = this._ensureMarkedDownLoaded()
    const cached = this._routeCache.get(currentRoute.mdPath)
    if (cached) {
      this.error = ''
      const elementsReady = this._ensureRouteElements(currentRoute, cached)
      this.docData = cached
      this.loading = false
      const outline = this._getOutlineItems(currentRoute, cached)
      this.activeHeadingId = outline[0]?.id || ''
      await this._finalizeRouteRender(token, markedDownReady, elementsReady)
      return
    }

    this.loading = true
    this.error = ''

    try {
      const parsed = await this._fetchAndParseRoute(currentRoute)
      if (token !== this._routeToken) return

      const elementsReady = this._ensureRouteElements(currentRoute, parsed)

      this.docData = parsed
      this.loading = false
      const outline = this._getOutlineItems(currentRoute, parsed)
      this.activeHeadingId = outline[0]?.id || ''
      await this._finalizeRouteRender(token, markedDownReady, elementsReady)
    } catch (err) {
      if (token !== this._routeToken) return
      this.loading = false
      this.error = err?.message || 'Failed to load documentation.'
      this.docData = null
    }
  }

  _updateDocumentTitle(route) {
    if (typeof document === 'undefined') return
    document.title = `${route.title} — Material ESM Documentation`
  }

  _navigateToSearch(search) {
    if (typeof window === 'undefined') return
    const isSameSearch = window.location.search === search
    const targetUrl = `${window.location.pathname}${search}`
    if (!isSameSearch || window.location.hash !== '') {
      window.history.pushState({}, '', targetUrl)
    }
    this._lastSearch = window.location.search
    this.mobileSidebarOpen = false
    window.scrollTo({ top: 0, behavior: 'instant' })
    if (isSameSearch && this.docData) {
      const outline = this._getOutlineItems(this.route, this.docData)
      this.activeHeadingId = outline[0]?.id || ''
      return
    }
    this.route = resolveRoute(window.location.search)
    this._loadCurrentRoute()
  }

  _handlePopState() {
    if (typeof window === 'undefined') return
    if (window.location.search === this._lastSearch) {
      // Hash-only navigation (`#heading`) within the active page
      this._scrollToCurrentHash('smooth')
      return
    }
    this._lastSearch = window.location.search
    this.route = resolveRoute(window.location.search)
    this._loadCurrentRoute()
  }

  _handleInternalLinkClick(e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return
    }
    const anchor = e.target?.closest?.('a')
    if (!anchor) return
    const rawHref = anchor.getAttribute('href') || ''
    if (rawHref.startsWith('?component=') || rawHref.startsWith('?guide=')) {
      e.preventDefault()
      this._navigateToSearch(rawHref)
    } else if (rawHref.startsWith('#') && rawHref.length > 1) {
      e.preventDefault()
      const targetId = rawHref.slice(1)
      this._scrollToSection(targetId)
    }
  }

  _scrollToCurrentHash(behavior = 'auto') {
    if (typeof window === 'undefined' || !window.location.hash) return
    let id = window.location.hash.slice(1)
    try {
      id = decodeURIComponent(id)
    } catch {
      // Keep raw hash fragment if percent-decoding fails
    }
    if (id) {
      this._scrollToSection(id, { updateHash: false, behavior })
    }
  }

  _scrollToSection(id, { updateHash = true, behavior = 'smooth' } = {}) {
    if (!id) return false
    const el = this.renderRoot?.getElementById?.(id) || this.renderRoot?.querySelector?.(`[id="${CSS.escape(id)}"]`)
    if (el) {
      this.activeHeadingId = id
      el.scrollIntoView({ behavior, block: 'start' })
      if (updateHash && typeof window !== 'undefined') {
        window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}#${id}`)
      }
      return true
    }
    return false
  }

  _handlePreviewClick(e) {
    const preventLink = e.target?.closest?.('[data-docs-prevent-nav]')
    if (preventLink) {
      e.preventDefault()
    }

    const trigger = e.target?.closest?.('[data-docs-target]')
    if (!trigger) return
    const targetId = trigger.getAttribute('data-docs-target')
    const action = trigger.getAttribute('data-docs-action')
    const arg = trigger.getAttribute('data-docs-arg') || undefined
    if (!targetId || !action) return

    const targetEl = this.renderRoot?.querySelector?.(`[id="${CSS.escape(targetId)}"]`)
    if (!targetEl) return

    if (action === 'show' && typeof targetEl.show === 'function') {
      targetEl.show()
    } else if (action === 'close' && typeof targetEl.close === 'function') {
      targetEl.close(arg)
    } else if (action === 'toggle-open') {
      targetEl.open = !targetEl.open
    }
  }

  _handleScrollSpy() {
    if (typeof window === 'undefined' || window.innerWidth <= 1200 || !this.docData) return
    if (this._scrollSpyRaf) return
    this._scrollSpyRaf = window.requestAnimationFrame(() => {
      this._scrollSpyRaf = 0
      this._updateScrollSpy()
    })
  }

  _updateScrollSpy() {
    if (!this.docData) return
    const outline = this._getOutlineItems(this.route, this.docData)
    if (outline.length === 0) return

    let current = outline[0].id
    for (const item of outline) {
      const el = this.renderRoot?.querySelector?.(`[id="${CSS.escape(item.id)}"]`)
      if (el) {
        const rect = el.getBoundingClientRect()
        if (rect.top <= 128) {
          current = item.id
        }
      }
    }
    if (current !== this.activeHeadingId) {
      this.activeHeadingId = current
    }
  }

  _applyTheme(nextTheme, persist = true) {
    this.theme = nextTheme
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', nextTheme)
    }
    if (persist && typeof localStorage !== 'undefined') {
      localStorage.setItem('material-theme', nextTheme)
    }
    this.themeMenuOpen = false
  }

  _handleDocumentClick(e) {
    if (!this.themeMenuOpen) return
    const path = e.composedPath()
    const switcher = this.renderRoot?.querySelector?.('.theme-switcher')
    if (switcher && !path.includes(switcher)) {
      this.themeMenuOpen = false
    }
  }

  _handleKeyDown(e) {
    if (e.key === 'Escape') {
      if (this.themeMenuOpen) this.themeMenuOpen = false
      if (this.mobileSidebarOpen) this.mobileSidebarOpen = false
    }
  }

  async _copyText(text, key) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
      } else {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        ta.remove()
      }
      this.copiedKey = key
      setTimeout(() => {
        if (this.copiedKey === key) {
          this.copiedKey = ''
        }
      }, 1600)
    } catch (err) {
      console.warn('Clipboard copy failed:', err)
    }
  }

  _getComponentImports(slug, parsedDoc) {
    return getComponentImports(slug, this.llmsMap.get(slug), parsedDoc)
  }

  _getPendingLlmsApiData(route, parsedDoc) {
    return getPendingLlmsApiData(route, parsedDoc, this.llmsMap.get(route?.slug))
  }

  _shouldAppendLlmsTables(route, parsedDoc) {
    return Boolean(this._getPendingLlmsApiData(route, parsedDoc))
  }

  _getOutlineItems(route, parsedDoc) {
    if (!parsedDoc) return []
    const items = []
    if (route.type === 'component') {
      items.push({ id: 'installation', text: 'Installation' })
    }
    for (const h of parsedDoc.headings) {
      if (h.id !== 'installation') {
        items.push({ id: h.id, text: h.text })
      }
    }
    const pendingApi = this._getPendingLlmsApiData(route, parsedDoc)
    if (pendingApi) {
      if (pendingApi.properties.length > 0) {
        items.push({ id: 'properties-attributes', text: 'Properties & Attributes' })
      }
      if (pendingApi.slots.length > 0) {
        items.push({ id: 'slots-reference', text: 'Slots' })
      }
      if (pendingApi.events.length > 0) {
        items.push({ id: 'events-reference', text: 'Events' })
      }
      if (pendingApi.methods.length > 0) {
        items.push({ id: 'methods-reference', text: 'Methods' })
      }
    }
    return items
  }

  _getThemeIconAndLabel() {
    if (this.theme === 'light') return { icon: 'light_mode', label: 'Theme: Light' }
    if (this.theme === 'dark') return { icon: 'dark_mode', label: 'Theme: Dark' }
    const isDark = this._mediaQuery?.matches
    return { icon: 'devices', label: `Theme: Device (${isDark ? 'Dark' : 'Light'})` }
  }

  _getFilteredComponents(rawQuery = '') {
    const q = String(rawQuery).trim().toLowerCase()
    if (!q) return COMPONENTS
    return COMPONENTS.filter((c) => {
      const summary = this.llmsMap.get(c.slug)?.summary || ''
      return c.title.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q) || summary.toLowerCase().includes(q)
    })
  }

  _handleSearchInput(e) {
    this.searchQuery = e.target?.value || ''
  }

  _handleSearchClear() {
    this.searchQuery = ''
  }

  _handleSearchSubmit(e) {
    const q = (e.detail?.value ?? this.searchQuery ?? '').trim()
    if (!q) return
    const match = this._getFilteredComponents(q)[0]
    if (match) {
      this._navigateToSearch(`?component=${match.slug}`)
    }
  }

  _renderTopbar() {
    const { icon, label } = this._getThemeIconAndLabel()
    return html`
      <header class="topbar">
        <div class="topbar-inner">
          <div class="brand-cluster">
            <button
              type="button"
              class="mobile-drawer-btn"
              aria-label="Toggle component navigation"
              @click=${() => {
                this.mobileSidebarOpen = !this.mobileSidebarOpen
              }}>
              <span class="material-symbols-outlined">${this.mobileSidebarOpen ? 'close' : 'menu'}</span>
            </button>
            <a class="brand-link" href="../">
              <img class="brand-logo" src="../demo/images/material.jpeg" alt="Material ESM Logo" />
              <span class="brand-name">Material ESM</span>
              <span class="version-badge">v3</span>
            </a>
          </div>

          <nav class="primary-nav" aria-label="Primary Navigation">
            <a href="../#features">Features</a>
            <a href="../#quickstart">Quick Start</a>
            <a href="../#components">Components</a>
            <a href="../#demos">Demos</a>
            <a href="?guide=getting-started" aria-current="page" @click=${this._handleInternalLinkClick}>
              Documentation
            </a>
          </nav>

          <div class="topbar-actions">
            <div class="theme-switcher">
              <button
                type="button"
                class="theme-btn"
                aria-label=${label}
                title=${label}
                aria-haspopup="menu"
                aria-expanded=${this.themeMenuOpen ? 'true' : 'false'}
                @click=${(e) => {
                  e.stopPropagation()
                  this.themeMenuOpen = !this.themeMenuOpen
                }}>
                <span class="material-symbols-outlined" style="font-size: 19px">${icon}</span>
              </button>
              ${
                this.themeMenuOpen
                  ? html`
                      <div class="theme-menu" role="menu" aria-label="Select theme">
                        ${[
                          { value: 'light', icon: 'light_mode', text: 'Light' },
                          { value: 'dark', icon: 'dark_mode', text: 'Dark' },
                          { value: 'device', icon: 'devices', text: 'Device' },
                        ].map(
                          (opt) => html`
                            <button
                              type="button"
                              role="menuitemradio"
                              aria-checked=${this.theme === opt.value ? 'true' : 'false'}
                              class="theme-menu-item ${this.theme === opt.value ? 'active' : ''}"
                              @click=${() => this._applyTheme(opt.value, true)}>
                              <span class="material-symbols-outlined" style="font-size: 18px">${opt.icon}</span>
                              <span class="theme-menu-label">${opt.text}</span>
                              ${
                                this.theme === opt.value
                                  ? html`<span class="material-symbols-outlined" style="font-size: 17px">check</span>`
                                  : nothing
                              }
                            </button>
                          `,
                        )}
                      </div>
                    `
                  : nothing
              }
            </div>

            <a
              class="pill-action outlined"
              href="https://github.com/appoxy/material"
              target="_blank"
              rel="noopener noreferrer">
              <span class="material-symbols-outlined" style="font-size: 16px">code</span>
              <span>GitHub</span>
            </a>

            <a class="pill-action filled" href="../demo/">
              <span class="material-symbols-outlined" style="font-size: 16px">rocket_launch</span>
              <span>Live Demo</span>
            </a>
          </div>
        </div>
      </header>
    `
  }

  _renderSidebar() {
    const filtered = this._getFilteredComponents(this.searchQuery)

    return html`
      <div
        class="sidebar-scrim ${this.mobileSidebarOpen ? 'open' : ''}"
        @click=${() => {
          this.mobileSidebarOpen = false
        }}></div>
      <aside
        class="sidebar ${this.mobileSidebarOpen ? 'open' : ''}"
        aria-label="Component Navigation"
        @click=${this._handleInternalLinkClick}>
        <div class="sidebar-search-wrap">
          <md-search
            id="component-search"
            label="Search Components"
            placeholder="Search Components"
            no-filter
            .value=${this.searchQuery}
            @input=${this._handleSearchInput}
            @clear=${this._handleSearchClear}
            @search=${this._handleSearchSubmit}></md-search>
        </div>

        <nav class="sidebar-nav">
          <a
            class="guide-link"
            href="?guide=getting-started"
            aria-current=${this.route.type === 'guide' && this.route.slug === 'getting-started' ? 'page' : nothing}>
            <span>Getting Started</span>
            <span class="material-symbols-outlined" style="font-size: 16px; opacity: 0.65">chevron_right</span>
          </a>

          <div class="sidebar-section-label">Components</div>

          ${
            filtered.length > 0
              ? html`
                  <ul class="comp-list" id="component-list">
                    ${filtered.map((comp) => {
                      const isActive = this.route.type === 'component' && this.route.slug === comp.slug
                      return html`
                        <li>
                          <a
                            class="comp-link"
                            href="?component=${comp.slug}"
                            aria-current=${isActive ? 'page' : nothing}>
                            <span>${comp.title}</span>
                          </a>
                        </li>
                      `
                    })}
                  </ul>
                `
              : html`<div class="empty-search">No components matching "${this.searchQuery}".</div>`
          }
        </nav>
      </aside>
    `
  }

  _renderCopyIcon(isCopied) {
    return isCopied
      ? html`<span class="material-symbols-outlined" style="font-size: 14px">check</span>`
      : html`<span class="material-symbols-outlined" style="font-size: 14px">content_copy</span>`
  }

  _renderInstallationBar(imports) {
    if (!imports || imports.length === 0) return nothing
    const importSnippet = imports.join('\n')
    const key = 'install-bar'
    const isCopied = this.copiedKey === key
    const highlighted = markedDownMod?.hljs
      ? markedDownMod.hljs.highlight(importSnippet, { language: 'javascript' }).value
      : escapeHtml(importSnippet)

    return html`
      <section class="install-section" id="installation">
        <div class="install-bar">
          <code class="install-code hljs">${unsafeHTML(highlighted)}</code>
          <button
            type="button"
            class="code-btn"
            aria-label="Copy ESM import"
            @click=${() => this._copyText(importSnippet, key)}>
            ${this._renderCopyIcon(isCopied)}
            <span>${isCopied ? 'Copied!' : 'Copy'}</span>
          </button>
        </div>
      </section>
    `
  }

  _makeCodeActionButton(label, iconName, extraClass = '') {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = extraClass ? `code-btn ${extraClass}` : 'code-btn'
    const icon = document.createElement('span')
    icon.className = 'material-symbols-outlined'
    icon.style.fontSize = extraClass.includes('codepen') ? '13px' : '14px'
    icon.textContent = iconName
    const span = document.createElement('span')
    span.textContent = label
    if (extraClass.includes('codepen')) {
      btn.append(span, icon)
    } else {
      btn.append(icon, span)
    }
    return { btn, icon, span }
  }

  _bindCopyButton(btn, icon, span, text) {
    let resetTimer = 0
    btn.addEventListener('click', async () => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text)
        } else {
          const ta = document.createElement('textarea')
          ta.value = text
          ta.style.position = 'fixed'
          ta.style.opacity = '0'
          document.body.appendChild(ta)
          ta.select()
          document.execCommand('copy')
          ta.remove()
        }
        icon.textContent = 'check'
        span.textContent = 'Copied!'
        if (resetTimer) window.clearTimeout(resetTimer)
        resetTimer = window.setTimeout(() => {
          icon.textContent = 'content_copy'
          span.textContent = 'Copy'
          resetTimer = 0
        }, 1600)
      } catch (err) {
        console.warn('Clipboard copy failed:', err)
      }
    })
  }

  /**
   * Post-sanitization DOM enhancement hook for `<marked-down light-dom>`.
   * Rewrites internal README links, wraps tables, and upgrades HTML component fences
   * into live interactive previews with Copy and CodePen launchers.
   */
  _transformRenderedDoc(rootEl, { hljs } = {}) {
    if (!rootEl) return
    const route = this.route
    const slug = route?.slug || ''
    const title = route?.title || 'Documentation'
    const fallbackImports = route?.type === 'component' ? this._getComponentImports(slug, this.docData) : []

    // Remove the document's top H1 since `<docs-app>` renders the hero page header
    const firstH1 = rootEl.querySelector('h1')
    if (firstH1) {
      firstH1.remove()
    }

    // Rewrite internal component/guide links and mark external links safely
    for (const anchor of rootEl.querySelectorAll('a[href]')) {
      const rawHref = anchor.getAttribute('href') || ''
      if (!isSafeUrlValue(rawHref)) {
        anchor.removeAttribute('href')
        continue
      }
      const resolved = rewriteMarkdownHref(rawHref)
      if (resolved !== rawHref) {
        anchor.setAttribute('href', resolved)
      }
      if (/^https?:\/\//i.test(resolved)) {
        anchor.setAttribute('target', '_blank')
        anchor.setAttribute('rel', 'noopener noreferrer')
      }
    }

    // Rewrite repo-relative `./docs/` image paths and classify inline badges vs hero images
    for (const img of rootEl.querySelectorAll('img[src]')) {
      const rawSrc = img.getAttribute('src') || ''
      if (!isSafeUrlValue(rawSrc)) {
        img.remove()
        continue
      }
      if (rawSrc.startsWith('./docs/')) {
        img.setAttribute('src', './' + rawSrc.slice('./docs/'.length))
      } else if (rawSrc.startsWith('docs/')) {
        img.setAttribute('src', './' + rawSrc.slice('docs/'.length))
      }
      const isBadge = Boolean(img.closest('a')) && /shields\.io|badge/i.test(rawSrc)
      img.classList.add(isBadge ? 'md-inline-badge' : 'md-img')
    }

    // Wrap Markdown tables in `.docs-table-card` for consistent horizontal scroll and borders
    for (const table of [...rootEl.querySelectorAll('table')]) {
      table.classList.add('docs-table')
      for (const tr of table.querySelectorAll('tbody tr')) {
        tr.firstElementChild?.classList.add('prop-name')
      }
      const card = document.createElement('div')
      card.className = 'docs-table-card'
      table.replaceWith(card)
      card.append(table)
    }

    // Enhance fenced code blocks (leaving `language-mermaid` untouched for `<marked-down>`)
    let previewIndex = 0
    for (const preEl of [...rootEl.querySelectorAll('pre')]) {
      const codeEl = preEl.querySelector('code')
      if (!codeEl) continue
      const langMatch = codeEl.className.match(/language-([\w-]+)/i)
      const lang = (langMatch ? langMatch[1] : '').toLowerCase()
      if (lang === 'mermaid') continue

      const rawCode = (codeEl.textContent || '').replace(/\n$/, '')
      const mdTags = [...new Set([...rawCode.matchAll(/<(md-[\w-]+)\b/gi)].map((m) => m[1].toLowerCase()))]
      const isHtmlPreview = lang === 'html' && mdTags.length > 0 && !/<script\s+type=["']importmap["']/i.test(rawCode)
      const isDividerPreview = slug === 'divider' && !isHtmlPreview && mdTags.includes('md-divider')

      if (isHtmlPreview || isDividerPreview) {
        const idx = previewIndex++
        const previewSource = isDividerPreview ? DIVIDER_PREVIEW_MARKUP : rawCode
        const previewTags = isDividerPreview ? ['md-divider'] : mdTags
        const runnableCode = buildRunnableSnippet(previewSource, 'html', fallbackImports)
        const previewHtml = sanitizeHtmlFragment(previewSource, {
          isPreview: true,
          scopePrefix: `p${idx}`,
        })
        const needsBlockLayout =
          previewTags.some((t) =>
            ['md-app-bar', 'md-carousel', 'md-list', 'md-tabs', 'md-nav-rail', 'md-nav-bar', 'md-slider'].includes(t),
          ) || /class="flex\b/.test(previewSource)
        const containFixed = previewTags.includes('md-snackbar')

        const card = document.createElement('div')
        card.className = 'example-card'

        const canvas = document.createElement('div')
        canvas.className = `preview-canvas${needsBlockLayout ? ' block-layout' : ''}${containFixed ? ' contain-fixed' : ''}`
        canvas.innerHTML = previewHtml

        const codePanel = document.createElement('div')
        codePanel.className = 'code-panel'

        const toolbar = document.createElement('div')
        toolbar.className = 'code-toolbar'
        const label = document.createElement('span')
        label.className = 'code-lang-label'
        label.textContent = 'HTML Markup'
        const actions = document.createElement('div')
        actions.className = 'code-actions'

        const copyAction = this._makeCodeActionButton('Copy', 'content_copy')
        this._bindCopyButton(copyAction.btn, copyAction.icon, copyAction.span, runnableCode)

        const codepenAction = this._makeCodeActionButton('Open in CodePen', 'open_in_new', 'codepen-btn')
        codepenAction.btn.addEventListener('click', () => {
          openInCodePen(
            buildCodePenPayload({
              title: `Material ESM — ${title}`,
              htmlCode: previewSource,
              fallbackImports,
            }),
          )
        })

        actions.append(copyAction.btn, codepenAction.btn)
        toolbar.append(label, actions)

        preEl.classList.add('code-pre')
        if (isDividerPreview && hljs) {
          codeEl.className = 'hljs language-html'
          codeEl.innerHTML = hljs.highlight(previewSource, { language: 'xml' }).value
        }

        preEl.replaceWith(card)
        codePanel.append(toolbar, preEl)
        card.append(canvas, codePanel)
        continue
      }

      // Standalone code block
      const langLabel =
        lang === 'js' || lang === 'javascript'
          ? 'JavaScript'
          : lang === 'sh' || lang === 'bash'
            ? 'Shell'
            : (lang || 'TEXT').toUpperCase()
      const runnableCode = buildRunnableSnippet(rawCode, lang, fallbackImports)
      const canOpenCodePen = lang === 'html' && mdTags.length > 0

      const panel = document.createElement('div')
      panel.className = 'code-panel standalone-code'

      const toolbar = document.createElement('div')
      toolbar.className = 'code-toolbar'
      const label = document.createElement('span')
      label.className = 'code-lang-label'
      label.textContent = langLabel
      const actions = document.createElement('div')
      actions.className = 'code-actions'

      const copyAction = this._makeCodeActionButton('Copy', 'content_copy')
      this._bindCopyButton(copyAction.btn, copyAction.icon, copyAction.span, runnableCode)
      actions.append(copyAction.btn)

      if (canOpenCodePen) {
        const codepenAction = this._makeCodeActionButton('Open in CodePen', 'open_in_new', 'codepen-btn')
        codepenAction.btn.addEventListener('click', () => {
          openInCodePen(
            buildCodePenPayload({
              title: `Material ESM — ${title}`,
              htmlCode: rawCode,
              fallbackImports,
            }),
          )
        })
        actions.append(codepenAction.btn)
      }

      toolbar.append(label, actions)
      preEl.classList.add('code-pre')
      preEl.replaceWith(panel)
      panel.append(toolbar, preEl)
    }
  }

  _renderGeneratedApiSections(slug) {
    const llmsEntry = this._getPendingLlmsApiData(this.route, this.docData)
    if (!llmsEntry || llmsEntry.slug !== slug) return nothing

    // Group properties by sub-element tag if multiple custom elements exist in this folder
    const distinctElements = [...new Set(llmsEntry.properties.map((p) => p.element).filter(Boolean))]
    const multiElement = distinctElements.length > 1

    const renderPropTable = (rows) => html`
      <div class="docs-table-card">
        <table class="docs-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Default</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(
              (row) => html`
                <tr>
                  <td class="prop-name">${row.name}</td>
                  <td class="prop-type">${row.type}</td>
                  <td class="prop-default">${row.defaultVal}</td>
                  <td>${unsafeHTML(renderInlineMarkdown(row.description))}</td>
                </tr>
              `,
            )}
          </tbody>
        </table>
      </div>
    `

    return html`
      ${
        llmsEntry.properties.length > 0
          ? html`
              <section class="api-section" id="properties-attributes">
                <h2 class="doc-heading-2">Properties &amp; Attributes</h2>
                ${
                  multiElement
                    ? distinctElements.map(
                        (elTag) => html`
                          <div class="api-element-group">
                            <span class="api-element-badge">${elTag}</span>
                            ${renderPropTable(llmsEntry.properties.filter((p) => p.element === elTag))}
                          </div>
                        `,
                      )
                    : renderPropTable(llmsEntry.properties)
                }
              </section>
            `
          : nothing
      }
      ${
        llmsEntry.slots.length > 0
          ? html`
              <section class="api-section" id="slots-reference">
                <h2 class="doc-heading-2">Slots</h2>
                <div class="docs-table-card">
                  <table class="docs-table">
                    <thead>
                      <tr>
                        <th>Slot</th>
                        ${multiElement ? html`<th>Element</th>` : nothing}
                        <th>Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${llmsEntry.slots.map(
                        (s) => html`
                          <tr>
                            <td class="prop-name">${s.name}</td>
                            ${multiElement ? html`<td class="prop-type">${s.element || '—'}</td>` : nothing}
                            <td>${unsafeHTML(renderInlineMarkdown(s.description))}</td>
                          </tr>
                        `,
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            `
          : nothing
      }
      ${
        llmsEntry.events.length > 0
          ? html`
              <section class="api-section" id="events-reference">
                <h2 class="doc-heading-2">Events</h2>
                <div class="docs-table-card">
                  <table class="docs-table">
                    <thead>
                      <tr>
                        <th>Event</th>
                        ${multiElement ? html`<th>Element</th>` : nothing}
                        <th>Detail / Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${llmsEntry.events.map(
                        (ev) => html`
                          <tr>
                            <td class="prop-name">${ev.name}</td>
                            ${multiElement ? html`<td class="prop-type">${ev.element || '—'}</td>` : nothing}
                            <td>${unsafeHTML(renderInlineMarkdown(ev.description))}</td>
                          </tr>
                        `,
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            `
          : nothing
      }
      ${
        llmsEntry.methods.length > 0
          ? html`
              <section class="api-section" id="methods-reference">
                <h2 class="doc-heading-2">Methods</h2>
                <div class="docs-table-card">
                  <table class="docs-table">
                    <thead>
                      <tr>
                        <th>Method</th>
                        ${multiElement ? html`<th>Element</th>` : nothing}
                        <th>Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${llmsEntry.methods.map(
                        (m) => html`
                          <tr>
                            <td class="prop-name">${m.name}</td>
                            ${multiElement ? html`<td class="prop-type">${m.element || '—'}</td>` : nothing}
                            <td>${unsafeHTML(renderInlineMarkdown(m.description))}</td>
                          </tr>
                        `,
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            `
          : nothing
      }
    `
  }

  _renderMain() {
    if (this.loading) {
      return html`
        <main class="main-col">
          <div class="status-card">Loading documentation…</div>
        </main>
      `
    }

    if (this.error || !this.docData) {
      return html`
        <main class="main-col" @click=${this._handleInternalLinkClick}>
          <div class="status-card">
            <h1 class="page-title" style="font-size: 24px; margin-bottom: 10px">${this.route.title}</h1>
            <p class="doc-para">${this.error}</p>
            <a href="?component=buttons" class="pill-action filled">Browse Buttons Documentation</a>
          </div>
        </main>
      `
    }

    const isComponent = this.route.type === 'component'
    const llmsEntry = isComponent ? this.llmsMap.get(this.route.slug) : null
    const subtitle = isComponent
      ? llmsEntry?.summary || `Material Design 3 ${this.route.title} web component reference.`
      : 'Pure ESM Material Design 3 Web Components — zero build step required.'
    const componentImports = isComponent ? this._getComponentImports(this.route.slug, this.docData) : []

    return html`
      <main class="main-col" @click=${this._onMainClick}>
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <a href="?guide=getting-started">Documentation</a>
          <span class="breadcrumb-sep">/</span>
          <span class="breadcrumb-current">${this.route.title}</span>
        </nav>

        <header class="page-header">
          <h1 class="page-title">${this.route.title}</h1>
          <p class="page-subtitle">${unsafeHTML(renderInlineMarkdown(subtitle))}</p>
        </header>

        ${isComponent ? this._renderInstallationBar(componentImports) : nothing}
        <marked-down
          class="docs-markdown"
          light-dom
          .content=${this.docData.bodyMarkdown}
          .transform=${this._onTransformDoc}></marked-down>
        ${
          this._shouldAppendLlmsTables(this.route, this.docData)
            ? this._renderGeneratedApiSections(this.route.slug)
            : nothing
        }
      </main>
    `
  }

  _renderOutline() {
    const items = this._getOutlineItems(this.route, this.docData)
    if (this.loading || this.error || items.length === 0) {
      return nothing
    }
    return html`
      <aside class="outline-rail" aria-label="On this page" @click=${this._handleInternalLinkClick}>
        <h3 class="outline-title">On this page</h3>
        <ul class="outline-list">
          ${items.map(
            (item) => html`
              <li>
                <a class="outline-link ${this.activeHeadingId === item.id ? 'active' : ''}" href="#${item.id}">
                  ${item.text}
                </a>
              </li>
            `,
          )}
        </ul>
      </aside>
    `
  }

  render() {
    return html`
      ${this._renderTopbar()}
      <div class="shell">${this._renderSidebar()} ${this._renderMain()} ${this._renderOutline()}</div>
    `
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('docs-app')) {
  customElements.define('docs-app', DocsApp)
}
