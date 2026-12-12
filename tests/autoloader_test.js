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
import { TAG_TO_MODULE, createAutoloader, discover, resolveModuleUrl } from '../autoloader.js'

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
    const autoloaderSrc = fs.readFileSync(path.join(rootDir, 'autoloader.js'), 'utf8')
    assert.doesNotMatch(autoloaderSrc, /\bfrom\s+['"]lit(?:\/|['"])/)
    assert.doesNotMatch(autoloaderSrc, /\bimport\s+['"]lit(?:\/|['"])/)
    assert.deepEqual(await discover(null), [])
    assert.deepEqual(await discover(undefined), [])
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

  it('eliminates duplicate tag maps in index.html and docs/docs-app.js', async () => {
    const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8')
    const docsAppSrc = fs.readFileSync(path.join(rootDir, 'docs/docs-app.js'), 'utf8')

    assert.doesNotMatch(indexHtml, /\bSHOWCASE_TAG_TO_MODULE\b/)
    assert.match(indexHtml, /import\s*\{\s*TAG_TO_MODULE\s*\}\s*from\s*['"]\.\/autoloader\.js['"]/)

    assert.doesNotMatch(docsAppSrc, /export\s+const\s+TAG_TO_MODULE\s*=/)
    assert.match(docsAppSrc, /import\s*\{\s*TAG_TO_MODULE\s*\}\s*from\s*['"]\.\.\/autoloader\.js['"]/)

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
})
