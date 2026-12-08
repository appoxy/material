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

    // Verify syncVersionBadge() updates .version-tag from ./package.json at runtime
    const moduleBlocks = [...indexHtml.matchAll(/<script\s+type="module">([\s\S]*?)<\/script>/g)].map((m) => m[1])
    const docsControllerSrc = moduleBlocks.find((src) => src.includes('syncVersionBadge'))
    assert.ok(docsControllerSrc, 'Expected inline docs/version controller module script in index.html')

    const versionTagEl = { textContent: badgeMatch[1].trim() }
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
        querySelectorAll: (sel) => (sel === '.version-tag' ? [versionTagEl] : []),
        createElement: () => ({}),
        addEventListener() {},
      },
      CSS: { escape: (s) => s },
      fetch: async (url) =>
        url === './package.json' ? { ok: true, json: async () => ({ version: '9.8.7' }) } : { ok: false },
      decodeURIComponent,
      encodeURIComponent,
    })

    vm.runInContext(docsControllerSrc, context)
    await new Promise((resolve) => setImmediate(resolve))
    assert.equal(versionTagEl.textContent, 'v9.8.7')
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
  function extractDocsControllerSource() {
    const moduleBlocks = [...indexHtml.matchAll(/<script\s+type="module">([\s\S]*?)<\/script>/g)].map((m) => m[1])
    const docsControllerSrc = moduleBlocks.find((src) => src.includes('DOCS_CATALOG'))
    assert.ok(docsControllerSrc, 'Expected inline docs controller module script in index.html')
    return docsControllerSrc
  }

  function createDocsControllerHarness({
    initialHash = '',
    fetchImpl = async () => ({ ok: false, status: 404 }),
    importSheetImpl = async () => ({}),
  } = {}) {
    const docsControllerSrc = extractDocsControllerSource().replace(
      /import\(['"]material\/sheet\/sheet\.js['"]\)/g,
      "__importModule('material/sheet/sheet.js')",
    )

    const bodyClasses = new Set()
    const compItemClasses = new Set()
    const sheetListeners = new Map()
    const docListeners = new Map()
    const winListeners = new Map()
    let showCalls = 0
    let closeCalls = 0
    let closeDeferred = null

    const makeClassList = (set) => ({
      add(c) {
        set.add(c)
      },
      remove(c) {
        set.delete(c)
      },
      toggle(c, force) {
        if (force) set.add(c)
        else set.delete(c)
      },
      contains: (c) => set.has(c),
    })

    const docsSheet = {
      open: false,
      isOpening: false,
      isClosing: false,
      isModal: false,
      style: { setProperty() {} },
      scroller: { scrollTop: 50 },
      addEventListener(type, fn) {
        if (!sheetListeners.has(type)) sheetListeners.set(type, [])
        sheetListeners.get(type).push(fn)
      },
      dispatchClosed() {
        this.open = false
        this.isClosing = false
        for (const fn of sheetListeners.get('closed') || []) fn()
      },
      async show() {
        showCalls++
        if (closeDeferred) {
          const resolvePrev = closeDeferred
          closeDeferred = null
          resolvePrev()
        }
        this.isClosing = false
        this.isOpening = false
        this.open = true
      },
      close() {
        closeCalls++
        this.isClosing = true
        return new Promise((resolve) => {
          closeDeferred = resolve
        })
      },
      finishClose() {
        if (closeDeferred) {
          const resolvePrev = closeDeferred
          closeDeferred = null
          this.dispatchClosed()
          resolvePrev()
        }
      },
    }

    const docsSheetBody = { innerHTML: '', addEventListener() {}, querySelector: () => null }
    const docsFullLink = { href: './docs/', addEventListener() {} }
    const docsGithubLink = { href: 'https://github.com/appoxy/material', addEventListener() {} }
    const snackbar = {
      message: '',
      shownCount: 0,
      show() {
        this.shownCount++
      },
    }
    const noopEl = {
      style: { setProperty() {} },
      classList: makeClassList(new Set()),
      appendChild() {},
      addEventListener() {},
      querySelector: () => null,
      textContent: '',
      value: '',
    }
    const buttonsCompItem = {
      getAttribute: (name) => (name === 'href' ? 'docs/?component=buttons' : null),
      hasAttribute: () => false,
      classList: makeClassList(compItemClasses),
    }

    const elementsById = {
      docsSheet,
      docsSheetBody,
      docsFullLink,
      docsGithubLink,
      globalSnackbar: snackbar,
    }

    const historyOps = []
    const sandboxWindow = {
      location: { hash: initialHash, pathname: '/', search: '' },
      matchMedia: () => ({ matches: true, addEventListener() {} }),
      addEventListener(type, fn) {
        if (!winListeners.has(type)) winListeners.set(type, [])
        winListeners.get(type).push(fn)
      },
    }
    const context = vm.createContext({
      window: sandboxWindow,
      history: {
        pushState(_state, _title, url) {
          historyOps.push({ type: 'push', url })
          sandboxWindow.location.hash = url.startsWith('#') ? url : ''
        },
        replaceState(_state, _title, url) {
          historyOps.push({ type: 'replace', url })
          sandboxWindow.location.hash = url.startsWith('#') ? url : ''
        },
      },
      document: {
        body: { classList: makeClassList(bodyClasses) },
        getElementById: (id) => elementsById[id] || noopEl,
        querySelector: () => noopEl,
        querySelectorAll: (sel) => (sel === '.comp-item' ? [buttonsCompItem] : []),
        createElement: () => ({}),
        addEventListener(type, fn) {
          if (!docListeners.has(type)) docListeners.set(type, [])
          docListeners.get(type).push(fn)
        },
      },
      CSS: { escape: (s) => s },
      fetch: fetchImpl,
      __importModule: importSheetImpl,
      decodeURIComponent,
      encodeURIComponent,
    })

    vm.runInContext(docsControllerSrc, context)

    return {
      api: sandboxWindow.__materialDocs,
      window: sandboxWindow,
      docsSheet,
      docsSheetBody,
      docsFullLink,
      docsGithubLink,
      snackbar,
      buttonsCompItem,
      bodyClasses,
      compItemClasses,
      docListeners,
      winListeners,
      historyOps,
      getShowCalls: () => showCalls,
      getCloseCalls: () => closeCalls,
    }
  }

  it('preserves all 36 docs/? fallback links and lazy-loads material/sheet/sheet.js via dynamic import()', () => {
    const docsHrefs = [...indexHtml.matchAll(/<a\s+[^>]*href="(docs\/\?[^"]+)"/g)].map((m) => m[1])
    assert.equal(docsHrefs.length, 36, 'Expected all 36 docs/? links in index.html to retain fallback hrefs')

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
    assert.match(indexHtml, /id="docsFullLink"[^>]*data-docs-external/)
    assert.match(
      indexHtml,
      /if\s*\(e\.key === 'Escape' && themeMenu\?\.classList\.contains\('open'\)\)\s*\{\s*e\.preventDefault\(\)/,
      'themeMenu Escape handler must call e.preventDefault() so Escape does not also close #docsSheet',
    )
  })

  it('restricts doc paths to allowlisted repo .md files, handles docs/? routes, and escapes raw HTML entities', async () => {
    const harness = createDocsControllerHarness({
      initialHash: '#doc=%E0%A4%A',
      fetchImpl: async (url) =>
        url === './buttons/README.md'
          ? { ok: true, text: async () => '# Buttons\n\nSee [llms.txt](llms.txt).' }
          : { ok: false, status: 404 },
    })
    const { api, docListeners, buttonsCompItem, compItemClasses, docsFullLink, docsSheetBody } = harness
    assert.ok(api, 'Expected window.__materialDocs helper API')

    // Every docs/? link in index.html must resolve via resolveDocEntry to an existing .md file
    const docsHrefs = [...indexHtml.matchAll(/<a\s+[^>]*href="(docs\/\?[^"]+)"/g)].map((m) => m[1])
    for (const href of docsHrefs) {
      const entry = api.resolveDocEntry(href)
      assert.ok(entry, `Expected ${href} to resolve via resolveDocEntry`)
      assert.ok(fs.existsSync(path.join(rootDir, entry.path)), `Linked markdown file ${entry.path} does not exist`)
    }

    // Path allowlist & malformed-encoding checks
    assert.equal(api.resolveDocEntry('buttons')?.path, 'buttons/README.md')
    assert.equal(api.resolveDocEntry('buttons/README.md')?.slug, 'buttons')
    assert.equal(api.resolveDocEntry('docs/?component=buttons')?.path, 'buttons/README.md')
    assert.equal(api.resolveDocEntry('docs/?guide=getting-started')?.path, 'README.md')
    assert.equal(api.resolveDocEntry('README.md')?.slug, 'readme')
    assert.equal(api.resolveDocEntry('%E0%A4%A'), null)
    assert.equal(api.resolveDocEntry('docs/?component=%E0%A4%A'), null)
    assert.equal(api.resolveDocEntry('docs/?component=../../package.json'), null)
    assert.equal(api.resolveDocEntry('../package.json'), null)
    assert.equal(api.resolveDocEntry('package.json'), null)
    assert.equal(api.resolveDocEntry('index.html'), null)
    assert.equal(api.resolveDocEntry('https://evil.example/buttons/README.md'), null)

    // Verify click interceptor handles docs/?component=buttons and skips data-docs-external links
    const clickListeners = docListeners.get('click') || []
    assert.equal(clickListeners.length, 1, 'Expected document click interceptor to be registered')
    let externalPrevented = false
    clickListeners[0]({
      defaultPrevented: false,
      button: 0,
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      target: {
        closest: () => ({
          getAttribute: () => 'docs/?component=buttons',
          hasAttribute: (attr) => attr === 'data-docs-external',
        }),
      },
      preventDefault() {
        externalPrevented = true
      },
    })
    assert.equal(externalPrevented, false, 'Links marked data-docs-external must bypass inline sheet interception')

    let prevented = false
    clickListeners[0]({
      defaultPrevented: false,
      button: 0,
      metaKey: false,
      ctrlKey: false,
      shiftKey: false,
      altKey: false,
      target: {
        closest: (sel) => (sel === 'a[href]' ? buttonsCompItem : null),
      },
      preventDefault() {
        prevented = true
      },
    })
    assert.equal(prevented, true, 'Expected click on docs/?component=buttons link to be intercepted')
    assert.equal(compItemClasses.has('docs-active'), true, 'Expected matching .comp-item to receive docs-active class')

    await new Promise((resolve) => setImmediate(resolve))
    assert.equal(docsFullLink.href, 'docs/?component=buttons')
    assert.match(docsSheetBody.innerHTML, /href="\.\/llms\.txt"/)

    // XSS, HTML entity escaping, llms.txt allowlist, and single-escape checks on rejected URLs
    const maliciousMd = [
      '# Malicious <script>alert(1)</script>',
      '',
      '## Section <img src=x onerror=alert(1)>',
      '',
      'Raw tag <script>evil()</script> and `<md-button color="filled">` and [llms.txt](llms.txt) and [**Bad**](javascript:alert(1)) and ![<alt>](javascript:alert(1)) and [Broken](%E0%A4%A).',
      '',
      '```html',
      '<md-button color="filled">Click</md-button>',
      '```',
    ].join('\n')

    const rendered = api.renderMarkdownToHtml(maliciousMd)
    assert.doesNotMatch(rendered, /<script\b/i)
    assert.doesNotMatch(rendered, /<img\b[^>]*onerror=/i)
    assert.doesNotMatch(rendered, /href=["']javascript:/i)
    assert.match(rendered, /&lt;img src=x onerror=alert\(1\)&gt;/)
    assert.match(rendered, /&lt;script&gt;evil\(\)&lt;\/script&gt;/)
    assert.match(rendered, /<a href="\.\/llms\.txt"[^>]*>llms\.txt<\/a>/)
    assert.match(
      rendered,
      /<strong>Bad<\/strong>/,
      'Rejected link label must preserve formatting without double-escaping',
    )
    assert.doesNotMatch(rendered, /&lt;strong&gt;Bad&lt;\/strong&gt;/)
    assert.match(
      rendered,
      /!\[&lt;alt&gt;\]\(javascript:alert\(1\)\)/,
      'Rejected image fallback must be single-escaped',
    )
    assert.doesNotMatch(rendered, /&amp;lt;alt&amp;gt;/)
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

  it('retries sheet import after transient failure, opens sheet on markdown fetch error, and handles close/hash races', async () => {
    let importAttempts = 0
    let failSheetImport = true
    let failMarkdownFetch = false
    let resolveDeferredFetch = null

    const harness = createDocsControllerHarness({
      importSheetImpl: async () => {
        importAttempts++
        if (failSheetImport) throw new Error('Network blip loading sheet')
        return {}
      },
      fetchImpl: async (url) => {
        if (url === './menu/README.md') {
          return new Promise((resolve) => {
            resolveDeferredFetch = () => resolve({ ok: true, text: async () => '# Menu\n\nMenu docs.' })
          })
        }
        if (failMarkdownFetch) return { ok: false, status: 503 }
        return { ok: true, text: async () => '# Buttons\n\nButton docs.' }
      },
    })

    // 1. Sheet import failure resets state, clears hash, shows snackbar, and allows retry
    const firstResult = await harness.api.openDoc('buttons')
    assert.equal(firstResult, false)
    assert.equal(importAttempts, 1)
    assert.equal(harness.docsSheet.open, false)
    assert.equal(harness.bodyClasses.has('docs-sheet-open'), false)
    assert.equal(harness.window.location.hash, '')
    assert.equal(harness.snackbar.shownCount, 1)

    // 2. Retry succeeds after transient failure; markdown fetch error still opens sheet to display error
    failSheetImport = false
    failMarkdownFetch = true
    const fetchErrResult = await harness.api.openDoc('slider')
    assert.equal(fetchErrResult, false)
    assert.equal(importAttempts, 2)
    assert.equal(harness.docsSheet.open, true, 'Sheet must open so markdown fetch error is visible')
    assert.match(harness.docsSheetBody.innerHTML, /Failed to load slider\/README\.md \(503\)/)

    // 3. Duplicate popstate + hashchange while closing only invokes close() once and keeps hash clean
    harness.window.location.hash = ''
    for (const fn of harness.winListeners.get('popstate') || []) fn()
    for (const fn of harness.winListeners.get('hashchange') || []) fn()
    assert.equal(harness.getCloseCalls(), 1, 'Duplicate popstate + hashchange must not invoke close() twice')
    assert.equal(harness.docsSheet.isClosing, true)

    // 4. Reopening during close transition calls show() to cancel the close animation
    failMarkdownFetch = false
    const showsBeforeReopen = harness.getShowCalls()
    const reopenResult = await harness.api.openDoc('buttons')
    assert.equal(reopenResult, true)
    assert.equal(harness.getShowCalls(), showsBeforeReopen + 1, 'Reopening while isClosing must call docsSheet.show()')
    assert.equal(harness.docsSheet.open, true)
    assert.equal(harness.docsSheet.isClosing, false)

    // Finish closing cleanly so sheet is closed before testing in-flight cancellation
    harness.window.location.hash = ''
    for (const fn of harness.winListeners.get('popstate') || []) fn()
    harness.docsSheet.finishClose()
    await new Promise((resolve) => setImmediate(resolve))
    assert.equal(harness.docsSheet.open, false)

    // 5. Navigating away while openDoc() is in-flight cancels the stale open
    const pendingOpen = harness.api.openDoc('menu')
    harness.window.location.hash = ''
    for (const fn of harness.winListeners.get('popstate') || []) fn()
    assert.ok(resolveDeferredFetch, 'Expected deferred menu markdown fetch to start')
    resolveDeferredFetch()
    await pendingOpen
    assert.equal(
      harness.docsSheet.open,
      false,
      'Cancelled in-flight openDoc() must not open sheet after navigating away',
    )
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
