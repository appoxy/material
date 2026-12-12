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
import { TAG_TO_MODULE, resolveModuleUrl } from '../tag-registry.js'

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

describe('Canonical tag registry & all.js parity', () => {
  const publicElements = findPublicDefinedElements(rootDir)

  it('has zero lit imports and exports a frozen TAG_TO_MODULE map', () => {
    const registrySrc = fs.readFileSync(path.join(rootDir, 'tag-registry.js'), 'utf8')
    assert.doesNotMatch(registrySrc, /\bfrom\s+['"]lit(?:\/|['"])/)
    assert.doesNotMatch(registrySrc, /\bimport\s+['"]lit(?:\/|['"])/)
    assert.equal(Object.isFrozen(TAG_TO_MODULE), true)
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
    assert.match(indexHtml, /import\s*\{\s*TAG_TO_MODULE\s*\}\s*from\s*['"]\.\/tag-registry\.js['"]/)

    assert.doesNotMatch(docsAppSrc, /export\s+const\s+TAG_TO_MODULE\s*=/)
    assert.match(docsAppSrc, /import\s*\{[^}]*\bTAG_TO_MODULE\b[^}]*\}\s*from\s*['"]\.\.\/tag-registry\.js['"]/)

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

  it('resolves module URLs relative to tag-registry.js via import.meta.url', () => {
    const expectedButtonUrl = pathToFileURL(path.join(rootDir, 'buttons/button.js')).href
    assert.equal(resolveModuleUrl('material/buttons/button.js'), expectedButtonUrl)

    const expectedItemUrl = pathToFileURL(path.join(rootDir, 'labs/item/item.js')).href
    assert.equal(resolveModuleUrl('material/labs/item/item.js'), expectedItemUrl)
  })
})
