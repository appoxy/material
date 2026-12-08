/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import vm from 'node:vm'

const rootDir = path.resolve(import.meta.dirname, '..')
const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8')
const llmsTxt = fs.readFileSync(path.join(rootDir, 'llms.txt'), 'utf8')

const REQUIRED_IMPORTMAP_KEYS = [
  'lit',
  'lit/',
  '@lit/localize',
  '@lit/reactive-element',
  '@lit/reactive-element/',
  'lit-element/lit-element.js',
  'lit-html',
  'lit-html/',
  'material/',
]

function decodeHtmlEntities(str) {
  return str
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
}

function extractCodeElementText(id) {
  const regex = new RegExp(`<code\\s+id="${id}"[^>]*>([\\s\\S]*?)<\\/code>`)
  const match = indexHtml.match(regex)
  assert.ok(match, `Expected <code id="${id}"> in index.html`)
  return decodeHtmlEntities(match[1])
}

function extractImportMap(htmlSnippet, label) {
  const match = htmlSnippet.match(/<script\s+type="importmap">\s*([\s\S]*?)\s*<\/script>/)
  assert.ok(match, `Expected <script type="importmap"> inside ${label}`)
  const parsed = JSON.parse(match[1])
  assert.equal(typeof parsed.imports, 'object', `Expected "imports" object in ${label} importmap`)
  return parsed.imports
}

function extractMaterialImports(text) {
  return [...text.matchAll(/import\s+(?:[^'"]+\s+from\s+)?['"](material\/[^'"]+\.js)['"]/g)].map((m) => m[1])
}

describe('Quickstart snippets & version badge in index.html', () => {
  it('displays a valid semver fallback in .version-tag and syncs ./package.json at runtime', async () => {
    const badgeMatch = indexHtml.match(/<span\s+class="version-tag">([^<]+)<\/span>/)
    assert.ok(badgeMatch, 'Expected .version-tag span in index.html')
    assert.match(badgeMatch[1].trim(), /^v\d+\.\d+\.\d+$/)
    assert.match(indexHtml, /fetch\(['"]\.\/package\.json['"]/)

    const moduleBlocks = [...indexHtml.matchAll(/<script\s+type="module">([\s\S]*?)<\/script>/g)].map((m) => m[1])
    const versionSyncSrc = moduleBlocks.find((src) => src.includes('syncVersionBadge'))
    assert.ok(versionSyncSrc, 'Expected version sync module script in index.html')

    const versionTagEl = { textContent: badgeMatch[1].trim() }
    const context = vm.createContext({
      document: {
        querySelectorAll: (sel) => (sel === '.version-tag' ? [versionTagEl] : []),
      },
      fetch: async (url) =>
        url === './package.json' ? { ok: true, json: async () => ({ version: '9.8.7' }) } : { ok: false },
    })

    vm.runInContext(versionSyncSrc, context)
    await new Promise((resolve) => setImmediate(resolve))
    assert.equal(versionTagEl.textContent, 'v9.8.7')

    // Preserves static fallback badge when offline / fetch fails
    const offlineBadgeEl = { textContent: badgeMatch[1].trim() }
    const offlineContext = vm.createContext({
      document: {
        querySelectorAll: (sel) => (sel === '.version-tag' ? [offlineBadgeEl] : []),
      },
      fetch: async () => {
        throw new Error('offline')
      },
    })
    vm.runInContext(versionSyncSrc, offlineContext)
    await new Promise((resolve) => setImmediate(resolve))
    assert.equal(offlineBadgeEl.textContent, badgeMatch[1].trim())
  })

  it('includes Material Symbols Outlined & Google Sans Flex fonts and all 9 importmap keys in #cdnCode', () => {
    const cdnSnippet = extractCodeElementText('cdnCode')
    assert.match(cdnSnippet, /fonts\.googleapis\.com\/css2\?family=Material\+Symbols\+Outlined/)
    assert.match(cdnSnippet, /family=Google\+Sans\+Flex/)

    const imports = extractImportMap(cdnSnippet, '#cdnCode')
    assert.deepEqual(Object.keys(imports).sort(), [...REQUIRED_IMPORTMAP_KEYS].sort())
    assert.match(imports['material/'], /^https:\/\/cdn\.jsdelivr\.net\/gh\/appoxy\/material@3\/$/)

    const moduleSpecifiers = extractMaterialImports(cdnSnippet)
    assert.ok(moduleSpecifiers.length >= 2, 'Expected sample material/... imports in #cdnCode')
    for (const spec of moduleSpecifiers) {
      const rel = spec.replace(/^material\//, '')
      assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing file for #cdnCode import ${spec}`)
    }
  })

  it('splits NPM tab into separate copyable shell install and JavaScript import blocks without mixed syntax', () => {
    const shellBlock = extractCodeElementText('npmCode')
    const jsBlock = extractCodeElementText('npmImportsCode')

    assert.match(shellBlock, /npm install appoxy\/material/)
    assert.doesNotMatch(shellBlock, /^\s*import\s+/m, '#npmCode shell block must not contain JS import statements')
    assert.doesNotMatch(shellBlock, /^\s*\/\//m, '#npmCode shell block must not contain JS // comments')

    assert.match(jsBlock, /^\s*import\s+['"]material\//m)
    assert.doesNotMatch(
      jsBlock,
      /\b(?:npm install|pnpm add|yarn add)\b/,
      '#npmImportsCode must not contain shell commands',
    )
    assert.doesNotMatch(jsBlock, /^\s*#\s+/m, '#npmImportsCode must not contain # shell comments')

    const moduleSpecifiers = extractMaterialImports(jsBlock)
    assert.ok(moduleSpecifiers.length >= 3, 'Expected sample material/... imports in #npmImportsCode')
    for (const spec of moduleSpecifiers) {
      const rel = spec.replace(/^material\//, '')
      assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing file for #npmImportsCode import ${spec}`)
    }
  })

  it('expands #selfCode with Material Symbols font link, all 9 Lit importmap keys, and sample component imports', () => {
    const selfSnippet = extractCodeElementText('selfCode')
    assert.match(selfSnippet, /fonts\.googleapis\.com\/css2\?family=Material\+Symbols\+Outlined/)

    const imports = extractImportMap(selfSnippet, '#selfCode')
    assert.deepEqual(Object.keys(imports).sort(), [...REQUIRED_IMPORTMAP_KEYS].sort())
    assert.equal(imports['material/'], './vendor/material/')

    const moduleSpecifiers = extractMaterialImports(selfSnippet)
    assert.ok(moduleSpecifiers.length >= 2, 'Expected sample material/... imports in #selfCode')
    for (const spec of moduleSpecifiers) {
      const rel = spec.replace(/^material\//, '')
      assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing file for #selfCode import ${spec}`)
    }
  })
})

describe('Component README.md module import coverage', () => {
  const componentDirs = [
    ...new Set(
      [
        ...indexHtml.matchAll(
          /class="comp-item"[^>]*href="docs\/\?component=([^"&]+)"|href="docs\/\?component=([^"&]+)"[^>]*class="comp-item"/g,
        ),
      ].map((m) => m[1] || m[2]),
    ),
  ].sort()

  it('covers all 26 component directories with valid material/<dir>/... imports that exist on disk', () => {
    assert.equal(componentDirs.length, 26, 'Expected 26 component guides in the component directory')

    for (const dir of componentDirs) {
      const readmePath = path.join(rootDir, dir, 'README.md')
      assert.ok(fs.existsSync(readmePath), `Missing ${dir}/README.md`)
      const readme = fs.readFileSync(readmePath, 'utf8')
      const specs = extractMaterialImports(readme)
      const ownSpecs = specs.filter((s) => s.startsWith(`material/${dir}/`))

      assert.ok(
        ownSpecs.length > 0,
        `${dir}/README.md must document at least one import 'material/${dir}/...' entrypoint`,
      )

      for (const spec of specs) {
        const relFile = spec.replace(/^material\//, '')
        assert.ok(fs.existsSync(path.join(rootDir, relFile)), `${dir}/README.md documents nonexistent module ${spec}`)
      }

      // Every material/<dir>/... import documented in llms.txt must also appear in <dir>/README.md
      const llmsDirImports = [
        ...new Set(
          [...llmsTxt.matchAll(new RegExp(`import\\s+['"](material\\/${dir}\\/[^'"]+\\.js)['"]`, 'g'))].map(
            (m) => m[1],
          ),
        ),
      ]
      for (const expectedSpec of llmsDirImports) {
        assert.ok(ownSpecs.includes(expectedSpec), `${dir}/README.md is missing ${expectedSpec} documented in llms.txt`)
      }
    }
  })

  it('lists every custom-element .js entrypoint inside ## Import sections for buttons, menu, slider, and text guides', () => {
    const targetDirs = ['buttons', 'menu', 'slider', 'text']
    let totalVerifiedEntrypoints = 0

    for (const dir of targetDirs) {
      const readme = fs.readFileSync(path.join(rootDir, dir, 'README.md'), 'utf8')
      assert.match(readme, /^##\s+Import\b/m, `Expected ## Import heading in ${dir}/README.md`)

      const jsEntrypoints = fs
        .readdirSync(path.join(rootDir, dir), { withFileTypes: true })
        .filter((d) => {
          if (!d.isFile() || !d.name.endsWith('.js') || d.name.endsWith('_test.js')) return false
          const src = fs.readFileSync(path.join(rootDir, dir, d.name), 'utf8')
          return /customElements\.define\s*\(/.test(src)
        })
        .map((d) => `material/${dir}/${d.name}`)
        .sort()

      const documentedSpecs = new Set(extractMaterialImports(readme))
      for (const expectedSpec of jsEntrypoints) {
        assert.ok(documentedSpecs.has(expectedSpec), `Expected ${dir}/README.md to document import '${expectedSpec}'`)
        totalVerifiedEntrypoints++
      }
    }

    assert.ok(
      totalVerifiedEntrypoints >= 12,
      `Expected at least 12 custom-element entrypoints across buttons, menu, slider, and text (found ${totalVerifiedEntrypoints})`,
    )
  })
})
