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
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'))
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
  it('displays current package.json version in .version-tag and fetches ./package.json at runtime', () => {
    const badgeMatch = indexHtml.match(/<span\s+class="version-tag">([^<]+)<\/span>/)
    assert.ok(badgeMatch, 'Expected .version-tag span in index.html')
    assert.equal(badgeMatch[1].trim(), `v${pkg.version}`)
    assert.match(indexHtml, /fetch\(['"]\.\/package\.json['"]/)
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

describe('Inline <md-sheet> documentation viewer & path security', () => {
  it('preserves all 35 raw .md fallback links and lazy-loads material/sheet/sheet.js via dynamic import()', () => {
    const mdHrefs = [...indexHtml.matchAll(/<a\s+[^>]*href="([^"]+\.md)"/g)].map((m) => m[1])
    assert.equal(mdHrefs.length, 35, 'Expected all 35 .md links in index.html to retain raw href fallbacks')
    for (const href of mdHrefs) {
      assert.ok(fs.existsSync(path.join(rootDir, href)), `Linked markdown file ${href} does not exist`)
    }

    assert.doesNotMatch(
      indexHtml,
      /^\s*import\s+['"]material\/sheet\/sheet\.js['"]/m,
      'index.html must not statically import material/sheet/sheet.js at startup',
    )
    assert.match(
      indexHtml,
      /import\(['"]material\/sheet\/sheet\.js['"]\)/,
      'index.html must lazy-load material/sheet/sheet.js via dynamic import()',
    )
  })

  it('restricts doc paths to allowlisted repo .md files and escapes raw HTML entities in rendered markdown', () => {
    const moduleBlocks = [...indexHtml.matchAll(/<script\s+type="module">([\s\S]*?)<\/script>/g)].map((m) => m[1])
    const docsControllerSrc = moduleBlocks.find((src) => src.includes('DOCS_CATALOG'))
    assert.ok(docsControllerSrc, 'Expected inline docs controller module script in index.html')

    const noopEl = {
      style: { setProperty() {} },
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      appendChild() {},
      addEventListener() {},
      querySelector: () => null,
    }
    const sandboxWindow = {
      location: { hash: '', pathname: '/', search: '' },
      matchMedia: () => ({ matches: true, addEventListener() {} }),
      addEventListener() {},
    }
    const context = vm.createContext({
      window: sandboxWindow,
      history: { pushState() {}, replaceState() {} },
      document: {
        body: noopEl,
        getElementById: () => noopEl,
        querySelector: () => noopEl,
        querySelectorAll: () => [],
        createElement: () => ({}),
        addEventListener() {},
      },
      CSS: { escape: (s) => s },
      fetch: async () => ({ ok: false }),
      decodeURIComponent,
      encodeURIComponent,
    })

    vm.runInContext(docsControllerSrc, context)
    const api = sandboxWindow.__materialDocs
    assert.ok(api, 'Expected window.__materialDocs helper API')

    // Path allowlist checks
    assert.equal(api.resolveDocEntry('buttons')?.path, 'buttons/README.md')
    assert.equal(api.resolveDocEntry('buttons/README.md')?.slug, 'buttons')
    assert.equal(api.resolveDocEntry('README.md')?.slug, 'readme')
    assert.equal(api.resolveDocEntry('../package.json'), null)
    assert.equal(api.resolveDocEntry('package.json'), null)
    assert.equal(api.resolveDocEntry('index.html'), null)
    assert.equal(api.resolveDocEntry('https://evil.example/buttons/README.md'), null)

    // XSS & HTML entity escaping checks
    const maliciousMd = [
      '# Malicious <script>alert(1)</script>',
      '',
      '## Section <img src=x onerror=alert(1)>',
      '',
      'Raw tag <script>evil()</script> and `<md-button color="filled">` and [Bad](javascript:alert(1)).',
      '',
      '```html',
      '<md-button color="filled">Click</md-button>',
      '```',
    ].join('\n')

    const rendered = api.renderMarkdownToHtml(maliciousMd)
    assert.doesNotMatch(rendered, /<script\b/i)
    assert.doesNotMatch(rendered, /<img\b[^>]*onerror=/i)
    assert.doesNotMatch(rendered, /javascript:/i)
    assert.match(rendered, /&lt;img src=x onerror=alert\(1\)&gt;/)
    assert.match(rendered, /&lt;script&gt;evil\(\)&lt;\/script&gt;/)
    assert.match(rendered, /docs-copy-btn/)
    assert.match(rendered, /&lt;md-button/)

    // Ensure every linked markdown file in DOCS_CATALOG renders cleanly
    for (const entry of api.DOCS_CATALOG) {
      const md = fs.readFileSync(path.join(rootDir, entry.path), 'utf8')
      const html = api.renderMarkdownToHtml(md)
      assert.ok(html.length > 0, `Expected non-empty rendered HTML for ${entry.path}`)
      assert.doesNotMatch(html, /<script\b/i, `${entry.path} rendered HTML must not contain raw <script> tags`)
    }
  })
})

describe('Component README.md module import coverage', () => {
  const componentDirs = [
    ...new Set(
      [
        ...indexHtml.matchAll(
          /class="comp-item"[^>]*href="([^"]+\/README\.md)"|href="([^"]+\/README\.md)"[^>]*class="comp-item"/g,
        ),
      ].map((m) => (m[1] || m[2]).split('/')[0]),
    ),
  ].sort()

  it('covers all 25 component directories with valid material/<dir>/... imports that exist on disk', () => {
    assert.equal(componentDirs.length, 25, 'Expected 25 component guides in the component directory')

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

  it('lists every .js entrypoint inside ## Import sections for buttons, menu, slider, and text guides', () => {
    const targetDirs = ['buttons', 'menu', 'slider', 'text']
    let totalVerifiedEntrypoints = 0

    for (const dir of targetDirs) {
      const readme = fs.readFileSync(path.join(rootDir, dir, 'README.md'), 'utf8')
      assert.match(readme, /^##\s+Import\b/m, `Expected ## Import heading in ${dir}/README.md`)

      const jsEntrypoints = fs
        .readdirSync(path.join(rootDir, dir), { withFileTypes: true })
        .filter((d) => d.isFile() && d.name.endsWith('.js') && !d.name.endsWith('_test.js'))
        .map((d) => `material/${dir}/${d.name}`)
        .sort()

      const documentedSpecs = new Set(extractMaterialImports(readme))
      for (const expectedSpec of jsEntrypoints) {
        assert.ok(documentedSpecs.has(expectedSpec), `Expected ${dir}/README.md to document import '${expectedSpec}'`)
        totalVerifiedEntrypoints++
      }
    }

    assert.equal(totalVerifiedEntrypoints, 10, 'Expected all 10 entrypoints across buttons, menu, slider, and text')
  })
})
