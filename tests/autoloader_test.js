/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import { pathToFileURL } from 'node:url'
import { TAG_TO_MODULE, createAutoloader, resolveModuleUrl } from '../autoloader-core.js'
import { TAG_TO_MODULE as AUTOLOADER_TAG_TO_MODULE, discover, stop } from '../autoloader.js'

const rootDir = path.resolve(import.meta.dirname, '..')
const EXCLUDED_DIRS = new Set(['.git', 'node_modules', 'internal', 'tests', 'demo', 'docs'])

function findPublicDefinedElements(dir, out = new Map()) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || EXCLUDED_DIRS.has(entry.name)) {
      continue
    }
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      findPublicDefinedElements(full, out)
    } else if (entry.name.endsWith('.js') && !entry.name.endsWith('_test.js') && !entry.name.endsWith('.test.js')) {
      const src = fs.readFileSync(full, 'utf8')
      const rel = path.relative(rootDir, full).split(path.sep).join('/')
      for (const match of src.matchAll(/customElements\.define\(\s*['"](md-[a-z0-9-]+)['"]/g)) {
        out.set(match[1], `material/${rel}`)
      }
    }
  }
  return out
}

describe('Native ESM autoloader & canonical tag registry', () => {
  const publicElements = findPublicDefinedElements(rootDir)

  it('has zero lit imports and imports cleanly in Node without DOM globals', async () => {
    for (const file of ['autoloader.js', 'autoloader-core.js']) {
      const src = fs.readFileSync(path.join(rootDir, file), 'utf8')
      assert.doesNotMatch(src, /\bfrom\s+['"]lit(?:\/|['"])/, `${file} must not import lit`)
      assert.doesNotMatch(src, /\bimport\s+['"]lit(?:\/|['"])/, `${file} must not import lit`)
    }
    assert.strictEqual(AUTOLOADER_TAG_TO_MODULE, TAG_TO_MODULE)
    assert.deepEqual(await discover(null), [])
    assert.deepEqual(await discover(undefined), [])
    // Calling stop() in Node is a safe no-op
    assert.doesNotThrow(() => stop())
  })

  it('keeps autoloader-core.js side-effect free even when browser DOM globals exist', async () => {
    const prevDoc = globalThis.document
    const prevMO = globalThis.MutationObserver
    let observerCreated = false
    let queried = false
    let listenerAdded = false

    globalThis.document = {
      documentElement: {},
      querySelectorAll() {
        queried = true
        return []
      },
      addEventListener() {
        listenerAdded = true
      },
    }
    globalThis.MutationObserver = class {
      constructor() {
        observerCreated = true
      }
      observe() {}
      disconnect() {}
    }

    try {
      const core = await import(`../autoloader-core.js?sideEffectCheck=${Date.now()}`)
      assert.ok(core.TAG_TO_MODULE)
      assert.equal(observerCreated, false, 'autoloader-core.js must not instantiate MutationObserver')
      assert.equal(queried, false, 'autoloader-core.js must not query the DOM on import')
      assert.equal(listenerAdded, false, 'autoloader-core.js must not register DOM listeners on import')
    } finally {
      globalThis.document = prevDoc
      globalThis.MutationObserver = prevMO
    }
  })

  it('covers all 47 public customElements.define("md-...") declarations in TAG_TO_MODULE', () => {
    assert.equal(publicElements.size, 47, `Expected 47 public md-* elements, found ${publicElements.size}`)
    assert.equal(Object.keys(TAG_TO_MODULE).length, publicElements.size)

    const expectedTags = [...publicElements.keys()].sort()
    const actualTags = Object.keys(TAG_TO_MODULE).sort()
    assert.deepEqual(actualTags, expectedTags)

    assert.equal(TAG_TO_MODULE['md-item'], 'material/labs/item/item.js')
    assert.equal(TAG_TO_MODULE['md-toolbar'], 'material/toolbar/toolbar.js')

    for (const [tag, expectedMod] of publicElements.entries()) {
      assert.equal(TAG_TO_MODULE[tag], expectedMod, `Module mismatch for ${tag}`)
      const filePath = path.join(rootDir, expectedMod.slice('material/'.length))
      assert.ok(fs.existsSync(filePath), `Mapped file does not exist for ${tag}: ${expectedMod}`)
    }
  })

  it('keeps all.js synced with all 47 public elements including the 9 previously omitted components', async () => {
    const allSrc = fs.readFileSync(path.join(rootDir, 'all.js'), 'utf8')
    for (const [tag, mod] of publicElements.entries()) {
      const rel = `./${mod.slice('material/'.length)}`
      assert.ok(allSrc.includes(`import '${rel}'`), `all.js is missing import '${rel}' for ${tag}`)
      assert.ok(allSrc.includes(`export * from '${rel}'`), `all.js is missing export * from '${rel}' for ${tag}`)
    }

    const prevCE = globalThis.customElements
    const registry = new Map()
    globalThis.customElements = {
      define(name, ctor) {
        registry.set(name, ctor)
      },
      get(name) {
        return registry.get(name)
      },
    }

    try {
      const allModule = await import(`../all.js?test=${Date.now()}`)
      for (const tag of publicElements.keys()) {
        assert.ok(registry.has(tag), `Importing all.js did not register <${tag}>`)
      }
      // Spot-check the 9 previously omitted public elements are registered and exported
      for (const tag of [
        'md-card',
        'md-date-picker',
        'md-datetime-picker-dialog',
        'md-nav-bar',
        'md-nav-item',
        'md-nav-rail',
        'md-split-button',
        'md-time-picker',
        'md-tooltip',
      ]) {
        assert.ok(registry.has(tag), `Expected all.js to register ${tag}`)
      }
      assert.ok(allModule.Card)
      assert.ok(allModule.DatePicker)
      assert.ok(allModule.DateTimePickerDialog)
      assert.ok(allModule.NavigationBar)
      assert.ok(allModule.NavigationItem)
      assert.ok(allModule.Rail)
      assert.ok(allModule.SplitButton)
      assert.ok(allModule.TimePicker)
      assert.ok(allModule.Tooltip)
    } finally {
      globalThis.customElements = prevCE
    }
  })

  it('eliminates duplicate tag maps in index.html and docs/docs-app.js without side-effect imports', async () => {
    const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8')
    const docsAppSrc = fs.readFileSync(path.join(rootDir, 'docs/docs-app.js'), 'utf8')

    assert.doesNotMatch(indexHtml, /\bSHOWCASE_TAG_TO_MODULE\b/)
    assert.match(indexHtml, /import\s*\{\s*TAG_TO_MODULE\s*\}\s*from\s*['"]\.\/autoloader-core\.js['"]/)

    assert.doesNotMatch(docsAppSrc, /export\s+const\s+TAG_TO_MODULE\s*=/)
    assert.doesNotMatch(docsAppSrc, /\bloadedModulePromises\b/)
    assert.match(
      docsAppSrc,
      /import\s*\{\s*TAG_TO_MODULE\s*,\s*createAutoloader\s*\}\s*from\s*['"]\.\.\/autoloader-core\.js['"]/,
    )

    const prevCE = globalThis.customElements
    globalThis.customElements ??= {
      registry: new Map(),
      define(name, ctor) {
        this.registry.set(name, ctor)
      },
      get(name) {
        return this.registry.get(name)
      },
    }
    try {
      const docsApp = await import('../docs/docs-app.js')
      assert.strictEqual(docsApp.TAG_TO_MODULE, TAG_TO_MODULE)
    } finally {
      globalThis.customElements = prevCE
    }
  })

  it('resolves module URLs relative to autoloader.js via import.meta.url', () => {
    const expectedButtonUrl = pathToFileURL(path.join(rootDir, 'buttons/button.js')).href
    assert.equal(resolveModuleUrl('material/buttons/button.js'), expectedButtonUrl)

    const expectedItemUrl = pathToFileURL(path.join(rootDir, 'labs/item/item.js')).href
    assert.equal(resolveModuleUrl('material/labs/item/item.js'), expectedItemUrl)
  })

  it('discovers unregistered elements in Document, ShadowRoot, and Element roots and deduplicates in-flight and completed imports', async () => {
    const calls = []
    const resolvers = new Map()
    const definedTags = new Set(['md-icon'])

    const { discover: testDiscover } = createAutoloader({
      customElementsRegistry: {
        get: (tag) => (definedTags.has(tag) ? class {} : undefined),
      },
      importer: (url, tag) => {
        calls.push({ url, tag })
        return new Promise((resolve) => {
          resolvers.set(tag, () => resolve({ tag }))
        })
      },
    })

    const mockRoot1 = {
      querySelectorAll(selector) {
        assert.equal(selector, ':not(:defined)')
        return [
          { tagName: 'MD-BUTTON' },
          { tagName: 'MD-BUTTON' }, // duplicate in same root
          { tagName: 'MD-ICON' }, // already defined
          { tagName: 'MY-UNKNOWN-TAG' }, // not in TAG_TO_MODULE
        ]
      },
    }

    const mockShadowRoot = {
      querySelectorAll() {
        return [{ tagName: 'MD-BUTTON' }, { tagName: 'MD-TEXT-FIELD' }]
      },
    }

    // Start two concurrent discover calls before md-button finishes loading
    const p1 = testDiscover(mockRoot1)
    const p2 = testDiscover(mockShadowRoot)

    assert.equal(calls.length, 2, 'Expected exactly one import per unique unregistered md-* tag')
    assert.deepEqual(
      calls.map((c) => c.tag),
      ['md-button', 'md-text-field'],
    )
    assert.equal(calls[0].url, resolveModuleUrl('material/buttons/button.js'))
    assert.equal(calls[1].url, resolveModuleUrl('material/text/text-field.js'))

    // Resolve in-flight promises
    resolvers.get('md-button')()
    resolvers.get('md-text-field')()
    const [r1, r2] = await Promise.all([p1, p2])
    assert.equal(r1.length, 1)
    assert.equal(r1[0].status, 'fulfilled')
    assert.equal(r2.length, 2)
    assert.ok(r2.every((item) => item.status === 'fulfilled'))

    // Subsequent discovery of completed tags should not trigger additional imports
    await testDiscover(mockShadowRoot)
    assert.equal(calls.length, 2, 'Completed tags should not be re-imported')

    // Element root itself (e.g. MutationObserver addedNode) is also discovered
    const addedEl = {
      tagName: 'MD-CHIP',
      matches: (sel) => sel === ':not(:defined)',
      querySelectorAll: () => [],
    }
    const p3 = testDiscover(addedEl)
    assert.equal(calls.length, 3)
    assert.equal(calls[2].tag, 'md-chip')
    resolvers.get('md-chip')()
    const r3 = await p3
    assert.equal(r3.length, 1)
    assert.equal(r3[0].status, 'fulfilled')
  })

  it('isolates failed imports via Promise.allSettled so sibling elements still load and allows retry', async () => {
    let dialogAttempts = 0
    const importedTags = []

    const { discover: testDiscover } = createAutoloader({
      customElementsRegistry: { get: () => undefined },
      importer: async (_url, tag) => {
        importedTags.push(tag)
        if (tag === 'md-dialog') {
          dialogAttempts++
          if (dialogAttempts === 1) {
            throw new Error('network failure')
          }
        }
        return { tag }
      },
    })

    const mockRoot = {
      querySelectorAll: () => [{ tagName: 'MD-DIALOG' }, { tagName: 'MD-BUTTON' }],
    }

    const results = await testDiscover(mockRoot)
    assert.equal(results.length, 2)
    assert.equal(results[0].status, 'rejected')
    assert.match(results[0].reason.message, /network failure/)
    assert.equal(results[1].status, 'fulfilled')
    assert.deepEqual(results[1].value, { tag: 'md-button' })

    // Retrying later succeeds for md-dialog without re-importing md-button
    const retryResults = await testDiscover(mockRoot)
    assert.equal(retryResults.length, 2)
    assert.ok(retryResults.every((r) => r.status === 'fulfilled'))
    assert.deepEqual(importedTags, ['md-dialog', 'md-button', 'md-dialog'])
  })

  it('skips matches() and querySelectorAll() on non-Material leaf elements', async () => {
    let matchesCalled = false
    let querySelectorAllCalled = false
    let importerCalled = false

    const { discover: testDiscover } = createAutoloader({
      customElementsRegistry: { get: () => undefined },
      importer: async () => {
        importerCalled = true
      },
    })

    const leafDiv = {
      tagName: 'DIV',
      childElementCount: 0,
      matches() {
        matchesCalled = true
        return true
      },
      querySelectorAll() {
        querySelectorAllCalled = true
        return []
      },
    }

    const res = await testDiscover(leafDiv)
    assert.deepEqual(res, [])
    assert.equal(matchesCalled, false, 'Expected matches() not to be called for non-registry tag')
    assert.equal(querySelectorAllCalled, false, 'Expected querySelectorAll() not to be called for leaf element')
    assert.equal(importerCalled, false)
  })

  it('auto-starts MutationObserver immediately when documentElement exists, filters addedNodes to element nodes, and supports stop()', async () => {
    const prevDoc = globalThis.document
    const prevMO = globalThis.MutationObserver

    const observedCalls = []
    let disconnected = false
    let observerCallback = null
    const queriedRoots = []

    const documentElement = { tagName: 'HTML' }
    globalThis.document = {
      documentElement,
      querySelectorAll(selector) {
        queriedRoots.push({ root: 'document', selector })
        return []
      },
      addEventListener() {
        throw new Error('Should not wait for DOMContentLoaded when documentElement exists')
      },
      removeEventListener() {},
    }

    globalThis.MutationObserver = class {
      constructor(cb) {
        observerCallback = cb
      }
      observe(target, options) {
        observedCalls.push({ target, options })
      }
      disconnect() {
        disconnected = true
      }
    }

    try {
      const mod = await import(`../autoloader.js?testImmediate=${Date.now()}`)
      assert.equal(queriedRoots.length, 1, 'Expected immediate discover(document) pass')
      assert.equal(queriedRoots[0].selector, ':not(:defined)')
      assert.equal(observedCalls.length, 1)
      assert.strictEqual(observedCalls[0].target, documentElement)
      assert.deepEqual(observedCalls[0].options, { childList: true, subtree: true })

      // Trigger MutationObserver callback with mixed node types
      let elementQueried = false
      let textNodeQueried = false
      let commentNodeQueried = false

      observerCallback([
        {
          addedNodes: [
            {
              nodeType: 3, // TEXT_NODE
              querySelectorAll() {
                textNodeQueried = true
                return []
              },
            },
            {
              nodeType: 8, // COMMENT_NODE
              querySelectorAll() {
                commentNodeQueried = true
                return []
              },
            },
            {
              nodeType: 1, // ELEMENT_NODE
              tagName: 'DIV',
              childElementCount: 1,
              querySelectorAll(selector) {
                assert.equal(selector, ':not(:defined)')
                elementQueried = true
                return []
              },
            },
          ],
        },
      ])

      assert.equal(textNodeQueried, false, 'Text nodes must be ignored by MutationObserver')
      assert.equal(commentNodeQueried, false, 'Comment nodes must be ignored by MutationObserver')
      assert.equal(elementQueried, true, 'Element nodes (nodeType === 1) must trigger discovery')

      mod.stop()
      assert.equal(disconnected, true, 'stop() must disconnect the MutationObserver')
    } finally {
      globalThis.document = prevDoc
      globalThis.MutationObserver = prevMO
    }
  })

  it('defers startup to DOMContentLoaded ({ once: true }) when documentElement is absent and cleans up on stop()', async () => {
    const prevDoc = globalThis.document
    const prevMO = globalThis.MutationObserver

    const listeners = []
    const removedListeners = []
    const observedCalls = []
    let docQueried = 0
    let disconnected = false

    const doc = {
      documentElement: null,
      querySelectorAll() {
        docQueried++
        return []
      },
      addEventListener(type, fn, options) {
        listeners.push({ type, fn, options })
      },
      removeEventListener(type, fn) {
        removedListeners.push({ type, fn })
      },
    }
    globalThis.document = doc
    globalThis.MutationObserver = class {
      observe(target, options) {
        observedCalls.push({ target, options })
      }
      disconnect() {
        disconnected = true
      }
    }

    try {
      const mod = await import(`../autoloader.js?testDeferred=${Date.now()}`)
      assert.equal(docQueried, 0, 'Must not discover before documentElement exists')
      assert.equal(observedCalls.length, 0, 'Must not observe before documentElement exists')
      assert.equal(listeners.length, 1)
      assert.equal(listeners[0].type, 'DOMContentLoaded')
      assert.deepEqual(listeners[0].options, { once: true })

      // Simulate DOMContentLoaded firing once documentElement is available
      doc.documentElement = { tagName: 'HTML' }
      listeners[0].fn()

      assert.equal(docQueried, 1, 'Expected discover(document) on DOMContentLoaded')
      assert.equal(observedCalls.length, 1)
      assert.strictEqual(observedCalls[0].target, doc.documentElement)
      assert.deepEqual(observedCalls[0].options, { childList: true, subtree: true })

      mod.stop()
      assert.equal(disconnected, true)
      assert.equal(removedListeners.length, 1)
      assert.equal(removedListeners[0].type, 'DOMContentLoaded')
      assert.strictEqual(removedListeners[0].fn, listeners[0].fn)
    } finally {
      globalThis.document = prevDoc
      globalThis.MutationObserver = prevMO
    }
  })
})
