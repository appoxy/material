/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { describe, it } from 'node:test'
import vm from 'node:vm'

globalThis.customElements ??= {
  registry: new Map(),
  define(name, ctor) {
    this.registry.set(name, ctor)
  },
  get(name) {
    return this.registry.get(name)
  },
}

const {
  COMPONENTS,
  COMPONENT_BY_SLUG,
  resolveRoute,
  sanitizeHtmlFragment,
  rewriteMarkdownHref,
  parseMarkdown,
  parseLlmsTxt,
  getComponentImports,
  getPendingLlmsApiData,
  buildRunnableSnippet,
  buildCodePenPayload,
  DocsApp,
} = await import('../docs/docs-app.js')

const rootDir = path.resolve(import.meta.dirname, '..')

describe('Native ESM docs viewer & homepage documentation links', () => {
  it('removes the stray trailing bracket in buttons/README.md', () => {
    const buttonsReadme = fs.readFileSync(path.join(rootDir, 'buttons/README.md'), 'utf8')
    assert.doesNotMatch(buttonsReadme, /floating-action-button\/overview\)\]/)
    assert.match(
      buttonsReadme,
      /\[Material 3 Floating Action Button\]\(https:\/\/m3\.material\.io\/components\/floating-action-button\/overview\)/,
    )
  })

  it('points desktop and mobile top-nav Documentation links in index.html to ./docs/', () => {
    const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8')
    assert.match(indexHtml, /<ul class="nav-links">[\s\S]*?<li><a href="\.\/docs\/">Documentation<\/a><\/li>/)
    assert.match(
      indexHtml,
      /<nav id="mobileNavDrawer"[\s\S]*?<a href="\.\/docs\/" onclick="closeMobileMenu\(\)">Documentation<\/a>/,
    )
    assert.doesNotMatch(indexHtml, /href=["']#docs["']/)
  })

  it('points all 39 homepage documentation links in index.html to docs/ routes and removes raw README.md hrefs', () => {
    const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8')

    // Zero raw README.md links should remain in index.html
    assert.doesNotMatch(indexHtml, /href=["'][^"']*README\.md["']/)

    const docHrefs = [...indexHtml.matchAll(/href=["'](docs\/\?[^"']+)["']/g)].map((m) => m[1])
    assert.equal(docHrefs.length, 39, `Expected 39 docs/ links in index.html, found ${docHrefs.length}`)

    const seenComponents = new Set()
    let hasGettingStarted = false

    for (const href of docHrefs) {
      const query = href.slice('docs/'.length)
      const route = resolveRoute(query)
      assert.notEqual(route.type, 'not-found', `Homepage link ${href} did not resolve to a valid docs route`)
      assert.ok(route.mdPath && fs.existsSync(path.join(rootDir, route.mdPath)), `Missing markdown file for ${href}`)
      if (route.type === 'component') {
        seenComponents.add(route.slug)
      } else if (route.type === 'guide' && route.slug === 'getting-started') {
        hasGettingStarted = true
      }
    }

    assert.equal(seenComponents.size, 26, 'All 26 component folders must be linked from index.html')
    assert.equal(hasGettingStarted, true, 'Getting Started guide must be linked from index.html')
  })

  it('adds Copy and Open in CodePen launchers with CDN importmap setup to all 12 homepage showcase cards', () => {
    const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8')
    const copyButtons = [...indexHtml.matchAll(/onclick=["']copyShowcaseSnippet\(this\)["']/g)]
    const codepenButtons = [...indexHtml.matchAll(/onclick=["']openShowcaseInCodePen\(this\)["']/g)]
    const snippets = [...indexHtml.matchAll(/<code class=["']showcase-snippet["']>/g)]

    assert.equal(copyButtons.length, 12)
    assert.equal(codepenButtons.length, 12)
    assert.equal(snippets.length, 12)
    assert.match(indexHtml, /https:\/\/codepen\.io\/pen\/define/)
    assert.match(indexHtml, /https:\/\/cdn\.jsdelivr\.net\/gh\/appoxy\/material@3\//)
  })

  it('links demo/index.html to rendered component documentation under ../docs/', () => {
    const demoHtml = fs.readFileSync(path.join(rootDir, 'demo/index.html'), 'utf8')
    assert.match(demoHtml, /href=["']\.\.\/docs\/\?guide=getting-started["']/)
    assert.match(demoHtml, /href=["']\.\.\/docs\/\?component=buttons["']/)
  })

  it('resolves all 39 homepage docs links to HTTP 200 text/html over static file serving', async () => {
    const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8')
    const docHrefs = [...indexHtml.matchAll(/href=["'](docs\/\?[^"']+)["']/g)].map((m) => m[1])

    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url, 'http://127.0.0.1')
      let relPath = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, '')
      let diskPath = path.join(rootDir, relPath)
      if (fs.existsSync(diskPath) && fs.statSync(diskPath).isDirectory()) {
        diskPath = path.join(diskPath, 'index.html')
      }
      if (!fs.existsSync(diskPath) || !fs.statSync(diskPath).isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end('Not Found')
        return
      }
      const ext = path.extname(diskPath)
      const type =
        ext === '.html'
          ? 'text/html; charset=utf-8'
          : ext === '.js'
            ? 'text/javascript; charset=utf-8'
            : 'text/plain; charset=utf-8'
      res.writeHead(200, { 'Content-Type': type })
      res.end(fs.readFileSync(diskPath))
    })

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    const { port } = server.address()

    try {
      for (const href of docHrefs) {
        const res = await fetch(`http://127.0.0.1:${port}/${href}`)
        assert.equal(res.status, 200, `Expected HTTP 200 for ${href}`)
        assert.match(res.headers.get('content-type') || '', /^text\/html/i)
        const body = await res.text()
        assert.match(body, /<docs-app><\/docs-app>/)
      }
    } finally {
      await new Promise((resolve) => server.close(resolve))
    }
  })

  it('parses llms.txt and README.md so all 26 component routes have canonical material/... imports, live previews, and API tables', () => {
    const llmsText = fs.readFileSync(path.join(rootDir, 'llms.txt'), 'utf8')
    const llmsMap = parseLlmsTxt(llmsText)
    assert.equal(llmsMap.size, 26)

    for (const comp of COMPONENTS) {
      assert.ok(COMPONENT_BY_SLUG.has(comp.slug))
      const llmsEntry = llmsMap.get(comp.slug)
      assert.ok(llmsEntry, `Missing llms.txt entry for ${comp.slug}`)
      assert.ok(llmsEntry.imports.length > 0, `Expected imports for ${comp.slug}`)
      for (const stmt of llmsEntry.imports) {
        assert.match(stmt, /^import\s+.*['"]material\/[^'"]+['"]$/, `Invalid import "${stmt}" for ${comp.slug}`)
      }

      const readme = fs.readFileSync(path.join(rootDir, `${comp.slug}/README.md`), 'utf8')
      const parsed = parseMarkdown(readme, { slug: comp.slug })
      assert.ok(parsed.exampleCount >= 1, `Expected at least 1 live custom element preview for ${comp.slug}`)

      const hasApiTable = parsed.hasTables || llmsEntry.properties.length > 0
      assert.equal(hasApiTable, true, `Expected structured API table for ${comp.slug}`)
      assert.ok(llmsEntry.properties.length > 0, `Expected parsed llms.txt properties for ${comp.slug}`)
    }

    // Verify concrete property names, clean types, defaults, and events for generated-table components
    const sw = llmsMap.get('switch')
    assert.deepEqual(
      sw.properties.map((p) => p.name),
      ['selected', 'icons', 'show-only-selected-icon', 'disabled', 'required', 'name', 'value'],
    )
    const swSelected = sw.properties.find((p) => p.name === 'selected')
    assert.equal(swSelected.type, 'boolean')
    assert.equal(swSelected.defaultVal, 'false')
    assert.doesNotMatch(swSelected.description, /show-only-selected-icon/)
    assert.deepEqual(
      sw.events.map((e) => e.name),
      ['change', 'input'],
    )

    const radio = llmsMap.get('radio')
    assert.deepEqual(
      radio.properties.map((p) => p.name),
      ['name', 'value', 'checked', 'disabled', 'required'],
    )
    for (const prop of radio.properties) {
      assert.doesNotMatch(prop.type, /Form-associated|Fires/i)
    }
    assert.equal(radio.properties.find((p) => p.name === 'checked').type, 'boolean')
    assert.equal(radio.properties.find((p) => p.name === 'checked').defaultVal, 'false')
    assert.deepEqual(
      radio.events.map((e) => e.name),
      ['change', 'input'],
    )

    const checkbox = llmsMap.get('checkbox')
    assert.deepEqual(
      checkbox.properties.map((p) => p.name),
      ['checked', 'indeterminate', 'disabled', 'required', 'name', 'value'],
    )
    for (const prop of checkbox.properties) {
      assert.doesNotMatch(prop.type, /Form-associated/i)
    }
    assert.equal(checkbox.properties.find((p) => p.name === 'name').type, 'string')
    assert.equal(checkbox.properties.find((p) => p.name === 'name').defaultVal, "''")
    assert.equal(checkbox.properties.find((p) => p.name === 'value').type, 'string')
    assert.equal(checkbox.properties.find((p) => p.name === 'value').defaultVal, "'on'")
    assert.deepEqual(
      checkbox.events.map((e) => e.name),
      ['change', 'input'],
    )

    const select = llmsMap.get('select')
    assert.deepEqual(
      select.events.map((e) => e.name),
      ['change', 'input', 'opening', 'opened', 'closing', 'closed'],
    )
    for (const ev of select.events) {
      assert.equal(ev.element, '<md-select>', `Expected select event "${ev.name}" to belong to <md-select>`)
    }

    // Multi-element READMEs with partial tables (buttons, list) still append undocumented elements and merge defaultImports
    const buttonsParsed = parseMarkdown(fs.readFileSync(path.join(rootDir, 'buttons/README.md'), 'utf8'), {
      slug: 'buttons',
    })
    const buttonsPending = getPendingLlmsApiData(
      resolveRoute('?component=buttons'),
      buttonsParsed,
      llmsMap.get('buttons'),
    )
    assert.ok(buttonsPending, 'Expected buttons route to append undocumented llms.txt tables alongside fab-menu tables')
    assert.deepEqual(
      [...new Set(buttonsPending.properties.map((p) => p.element))],
      ['<md-button>', '<md-button-group>', '<md-icon-button>', '<md-fab>', '<md-split-button>'],
    )
    const splitProps = buttonsPending.properties.filter((p) => p.element === '<md-split-button>')
    const splitColor = splitProps.find((p) => p.name === 'color')
    const splitSize = splitProps.find((p) => p.name === 'size')
    const splitDisabled = splitProps.find((p) => p.name === 'disabled')
    const splitSeparatorType = splitProps.find((p) => p.name === 'separator-type')
    assert.equal(splitColor.type, "'filled' | 'tonal' | 'outlined' | 'elevated'")
    assert.equal(splitColor.defaultVal, "'filled'")
    assert.doesNotMatch(splitColor.description, /default\s*\|/i)
    assert.equal(splitSize.type, 'string')
    assert.equal(splitSize.defaultVal, "'small'")
    assert.doesNotMatch(splitSize.description, /default/i)
    assert.equal(splitDisabled.type, 'boolean')
    assert.equal(splitDisabled.defaultVal, 'false')
    assert.equal(splitSeparatorType.type, 'string')
    const buttonsImports = getComponentImports('buttons', llmsMap.get('buttons'), buttonsParsed)
    assert.ok(buttonsImports.includes("import 'material/buttons/fab-menu.js'"))
    assert.ok(buttonsImports.includes("import 'material/buttons/fab-menu-item.js'"))
    assert.ok(buttonsImports.includes("import 'material/buttons/button.js'"))

    const listParsed = parseMarkdown(fs.readFileSync(path.join(rootDir, 'list/README.md'), 'utf8'), { slug: 'list' })
    const listPending = getPendingLlmsApiData(resolveRoute('?component=list'), listParsed, llmsMap.get('list'))
    assert.ok(listPending, 'Expected list route to append <md-list-item> tables alongside <md-list> table')
    assert.deepEqual([...new Set(listPending.properties.map((p) => p.element))], ['<md-list-item>'])

    // Fully documented READMEs should not duplicate llms.txt tables
    for (const fullSlug of ['dialog', 'carousel', 'indicators', 'nav', 'pickers', 'menu']) {
      const fullParsed = parseMarkdown(fs.readFileSync(path.join(rootDir, `${fullSlug}/README.md`), 'utf8'), {
        slug: fullSlug,
      })
      assert.equal(
        getPendingLlmsApiData(resolveRoute(`?component=${fullSlug}`), fullParsed, llmsMap.get(fullSlug)),
        null,
        `Expected no duplicated llms.txt tables for ${fullSlug}`,
      )
    }
  })

  it('rejects untrusted query routes and sanitizes unsafe HTML tags, event attributes, and URLs', () => {
    assert.equal(resolveRoute('?component=../../package.json').type, 'not-found')
    assert.equal(resolveRoute('?component=https://evil.example/readme.md').type, 'not-found')
    assert.equal(resolveRoute('?component=<script>alert(1)</script>').type, 'not-found')
    assert.equal(resolveRoute('?guide=../../etc/passwd').type, 'not-found')

    const dirty = `
      <script>window.__pwned = true</script>
      <scr<script>ipt>window.__nested = true</script>
      <template><script>alert(1)</script><img src=x onerror=alert(1)></template>
      <svg><a id="svg-x"><rect width="100" height="100"/><set attributeName="href" to="javascript:alert(1)"/><animate attributeName="href" values="javascript:alert(1)"/></a><foreignObject><script>alert(1)</script></foreignObject><use href="data:image/svg+xml,<svg/>"/></svg>
      <iframe src="https://evil.example"></iframe>
      <img src="photo1.jpg" onerror="alert('xss')" onload="evil()" />
      <img/src=x/onerror=alert(1)>
      <svg/onload=alert(1)>
      <details/open/ontoggle=alert(1)>
      <a title=">" onclick="alert(1)">Quoted GT</a>
      <a href="javascript:alert(1)">Bad Link</a>
      <md-button color="filled" onclick="alert('xss')">Click</md-button>
      <md-dialog id="dlg"></md-dialog>
      <md-button onclick="document.getElementById('dlg').show()">Open</md-button>
    `
    const clean = sanitizeHtmlFragment(dirty, { isPreview: true, scopePrefix: 'p0' })
    assert.doesNotMatch(clean, /<script/i)
    assert.doesNotMatch(clean, /<template/i)
    assert.doesNotMatch(clean, /<(?:set|animate|animatemotion|animatetransform|foreignobject|use)\b/i)
    assert.doesNotMatch(clean, /<iframe/i)
    assert.doesNotMatch(clean, /\bonerror=/i)
    assert.doesNotMatch(clean, /\bonload=/i)
    assert.doesNotMatch(clean, /\bontoggle=/i)
    assert.doesNotMatch(clean, /\bonclick=/i)
    assert.doesNotMatch(clean, /javascript:/i)
    assert.match(clean, /src="\.\.\/demo\/images\/img1\.jpg"/)
    assert.match(clean, /data-docs-target="p0-dlg"/)
    assert.match(clean, /data-docs-action="show"/)
  })

  it('preserves dialog method="dialog" form content in live previews while stripping action/formaction and unwrapping non-dialog forms', () => {
    const dialogForm = `
      <md-dialog id="form-dialog">
        <div slot="headline">Reset settings?</div>
        <form slot="content" id="reset-form" method="dialog" action="https://evil.example">
          <p>All customized preferences will be restored to their initial defaults.</p>
        </form>
        <div slot="actions">
          <md-button form="reset-form" formaction="https://evil.example" value="reset" color="filled">Reset</md-button>
        </div>
      </md-dialog>
    `
    const cleanPreview = sanitizeHtmlFragment(dialogForm, { isPreview: true, scopePrefix: 'p1' })
    assert.match(cleanPreview, /<form[^>]*id="p1-reset-form"[^>]*method="dialog"/)
    assert.match(cleanPreview, /All customized preferences will be restored/)
    assert.match(cleanPreview, /form="p1-reset-form"/)
    assert.doesNotMatch(cleanPreview, /\baction=/i)
    assert.doesNotMatch(cleanPreview, /\bformaction=/i)

    const nonDialogForm = '<form action="https://evil.example" method="post"><p>Safe inner text</p></form>'
    const unwrapped = sanitizeHtmlFragment(nonDialogForm, { isPreview: true })
    assert.doesNotMatch(unwrapped, /<form/i)
    assert.match(unwrapped, /<p>Safe inner text<\/p>/)

    const strippedNonPreview = sanitizeHtmlFragment(nonDialogForm, { isPreview: false })
    assert.doesNotMatch(strippedNonPreview, /<form/i)
  })

  it('delegates Markdown rendering and highlighting to treeder/marked-down and rewrites internal README links', () => {
    const docsIndexHtml = fs.readFileSync(path.join(rootDir, 'docs/index.html'), 'utf8')
    const docsAppJs = fs.readFileSync(path.join(rootDir, 'docs/docs-app.js'), 'utf8')
    assert.match(docsIndexHtml, /"marked-down":\s*"https:\/\/cdn\.jsdelivr\.net\/gh\/treeder\/marked-down@2/)
    assert.match(docsAppJs, /<marked-down\b/)
    assert.equal(rewriteMarkdownHref('buttons/README.md'), '?component=buttons')
    assert.equal(rewriteMarkdownHref('./buttons/README.md#button-groups'), '?component=buttons#button-groups')
    assert.equal(rewriteMarkdownHref('README.md'), '?guide=getting-started')
    assert.equal(rewriteMarkdownHref('./llms.txt'), '../llms.txt')
    assert.equal(rewriteMarkdownHref('https://m3.material.io/'), 'https://m3.material.io/')
  })

  it('builds runnable copy snippets and CodePen payloads with material/... imports and CDN importmap', () => {
    const htmlCode = '<md-button color="filled"><md-icon slot="icon">add</md-icon>Create</md-button>'
    const runnable = buildRunnableSnippet(htmlCode, 'html')
    assert.match(runnable, /import 'material\/buttons\/button\.js'/)
    assert.match(runnable, /import 'material\/icon\/icon\.js'/)
    assert.match(runnable, /<md-button color="filled">/)

    const payload = buildCodePenPayload({
      title: 'Material ESM — Buttons',
      htmlCode,
    })
    assert.equal(payload.title, 'Material ESM — Buttons')
    assert.match(payload.html, /<script type="importmap">/)
    assert.match(payload.html, /https:\/\/cdn\.jsdelivr\.net\/gh\/appoxy\/material@3\//)
    assert.match(payload.html, /import 'material\/buttons\/button\.js'/)
  })

  it('preloads jsDelivr, core lit/marked-down modules, and only allowlisted route Markdown in docs/index.html', async () => {
    const docsIndexHtml = fs.readFileSync(path.join(rootDir, 'docs/index.html'), 'utf8')

    // Preconnect and modulepreload hints
    assert.match(docsIndexHtml, /<link\s+rel="preconnect"\s+href="https:\/\/cdn\.jsdelivr\.net"/)
    assert.match(docsIndexHtml, /<link\s+rel="modulepreload"\s+href="\.\/docs-app\.js"/)
    assert.match(
      docsIndexHtml,
      /<link\s+rel="modulepreload"\s+href="https:\/\/cdn\.jsdelivr\.net\/npm\/lit@3\/index\.js"/,
    )
    assert.match(
      docsIndexHtml,
      /<link\s+rel="modulepreload"\s+href="https:\/\/cdn\.jsdelivr\.net\/npm\/lit@3\/directives\/unsafe-html\.js"/,
    )
    assert.match(
      docsIndexHtml,
      /<link\s+rel="modulepreload"\s+href="https:\/\/cdn\.jsdelivr\.net\/gh\/treeder\/marked-down@2\.1\.1\/marked-down\.js"/,
    )

    // Extract inline bootstrap preload script
    const inlineScripts = [...docsIndexHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1])
    const preloadScript = inlineScripts.find((src) => src.includes('__DOCS_PRELOAD__'))
    assert.ok(preloadScript, 'Expected inline __DOCS_PRELOAD__ bootstrap script in docs/index.html')

    const runPreloadForSearch = (search) => {
      const fetchedUrls = []
      const win = {
        location: {
          href: `http://127.0.0.1:8080/docs/${search}`,
          search,
        },
      }
      const context = vm.createContext({
        window: win,
        URL,
        URLSearchParams,
        fetch: async (url) => {
          fetchedUrls.push(url)
          return { ok: true, status: 200, text: async () => `# Mock for ${url}` }
        },
      })
      vm.runInContext(preloadScript, context)
      return { fetchedUrls, preload: win.__DOCS_PRELOAD__ }
    }

    // Every canonical component route in COMPONENTS must stay in sync with ALLOWED_COMPONENTS
    for (const comp of COMPONENTS) {
      const validComp = runPreloadForSearch(`?component=${comp.slug}`)
      assert.deepEqual(validComp.fetchedUrls, [
        'http://127.0.0.1:8080/llms.txt',
        `http://127.0.0.1:8080/${comp.slug}/README.md`,
      ])
      assert.equal(validComp.preload.mdPath, `${comp.slug}/README.md`)
      assert.ok(validComp.preload.mdPromise)
    }

    // Default root route and explicit getting-started guide route
    for (const guideSearch of ['', '?guide=getting-started']) {
      const guideRoute = runPreloadForSearch(guideSearch)
      assert.deepEqual(guideRoute.fetchedUrls, ['http://127.0.0.1:8080/llms.txt', 'http://127.0.0.1:8080/README.md'])
      assert.equal(guideRoute.preload.mdPath, 'README.md')
      assert.ok(guideRoute.preload.mdPromise)
    }

    // Untrusted / invalid routes must NEVER trigger a Markdown preload fetch
    for (const badSearch of ['?component=../../package.json', '?guide=unknown', '?component=evil']) {
      const invalid = runPreloadForSearch(badSearch)
      assert.deepEqual(invalid.fetchedUrls, ['http://127.0.0.1:8080/llms.txt'])
      assert.equal(invalid.preload.mdPath, null)
      assert.equal(invalid.preload.mdPromise, null)
    }
  })

  it('consumes __DOCS_PRELOAD__ and starts preview element imports without waiting for marked-down', async () => {
    const prevWindow = globalThis.window
    const prevFetch = globalThis.fetch
    const prevDocument = globalThis.document

    const buttonsMdUrl = new URL('../buttons/README.md', new URL('../docs/docs-app.js', import.meta.url)).href
    const llmsUrl = new URL('../llms.txt', new URL('../docs/docs-app.js', import.meta.url)).href
    const sampleButtonsMd = '# Buttons\n\n```html\n<md-button color="filled">Click</md-button>\n```\n'
    const sampleLlms = fs.readFileSync(path.join(rootDir, 'llms.txt'), 'utf8')

    let fetchCalls = 0
    let resolveMarkedDown
    const deferredMarkedDown = new Promise((resolve) => {
      resolveMarkedDown = resolve
    })
    const loadedElementBatches = []

    try {
      globalThis.document = { title: '' }
      globalThis.window = {
        location: { search: '?component=buttons', pathname: '/docs/', hash: '' },
        __DOCS_PRELOAD__: {
          llmsUrl,
          llmsPromise: Promise.resolve({ ok: true, status: 200, text: sampleLlms }),
          mdPath: 'buttons/README.md',
          mdUrl: buttonsMdUrl,
          mdPromise: Promise.resolve({ ok: true, status: 200, text: sampleButtonsMd }),
        },
      }
      globalThis.fetch = async () => {
        fetchCalls++
        throw new Error('Unexpected duplicate fetch when __DOCS_PRELOAD__ is present')
      }

      const app = new DocsApp()
      let requestUpdateCalls = 0
      app.performUpdate = () => {}
      app.requestUpdate = () => {
        requestUpdateCalls++
      }
      Object.defineProperty(app, 'updateComplete', { value: Promise.resolve(true), configurable: true })
      app._ensureMarkedDownLoaded = () => deferredMarkedDown
      app._ensureCustomElementsLoaded = async (tags) => {
        loadedElementBatches.push([...tags])
      }

      // Start route load and llms.txt load while marked-down is still pending
      const loadPromise = app._loadCurrentRoute()
      await app._fetchLlmsTxt()

      // Allow microtasks for preload consumption and parseMarkdown() to settle
      await new Promise((resolve) => setImmediate(resolve))

      // Regression guard: parseMarkdown() and preview element imports MUST run before marked-down resolves
      assert.equal(fetchCalls, 0, 'Expected zero duplicate fetch() calls when preload promises are available')
      assert.ok(app.docData, 'Expected docData to be parsed before marked-down finishes loading')
      assert.equal(app.loading, false, 'Expected loading to clear before marked-down finishes loading')
      assert.ok(
        loadedElementBatches.some((batch) => batch.includes('md-button')),
        'Expected preview element imports to start before marked-down resolves',
      )

      // Now finish marked-down with hljs and verify _finalizeRouteRender() requests a re-render to highlight the install bar
      const requestUpdateCallsBeforeHljs = requestUpdateCalls
      resolveMarkedDown({ hljs: { highlight: (code) => ({ value: code }) } })
      await loadPromise
      assert.equal(
        requestUpdateCalls,
        requestUpdateCallsBeforeHljs + 1,
        'Expected requestUpdate() to re-render component install bar once hljs resolves',
      )
    } finally {
      globalThis.window = prevWindow
      globalThis.fetch = prevFetch
      globalThis.document = prevDocument
    }
  })

  it('caches parsed routes, deduplicates concurrent fetches, and serves sidebar/popstate revisits synchronously without loading flicker', async () => {
    const prevWindow = globalThis.window
    const prevFetch = globalThis.fetch
    const prevDocument = globalThis.document

    const mdFixtures = {
      'buttons/README.md': '# Buttons\n\n```html\n<md-button>Save</md-button>\n```\n',
      'pickers/README.md': '# Pickers\n\n```html\n<md-date-picker></md-date-picker>\n```\n',
    }
    const fetchedPaths = []
    let releaseFirstButtonsFetch

    try {
      const loc = { search: '?component=buttons', pathname: '/docs/', hash: '' }
      globalThis.document = { title: '' }
      globalThis.window = {
        location: loc,
        history: {
          pushState(_state, _title, url) {
            const qIdx = url.indexOf('?')
            loc.search = qIdx >= 0 ? url.slice(qIdx) : ''
            loc.hash = ''
          },
        },
        scrollTo() {},
      }
      globalThis.fetch = async (url) => {
        const match = Object.keys(mdFixtures).find((k) => url.endsWith(`/${k}`))
        assert.ok(match, `Unexpected fetch URL: ${url}`)
        fetchedPaths.push(match)
        if (match === 'buttons/README.md' && !releaseFirstButtonsFetch) {
          await new Promise((resolve) => {
            releaseFirstButtonsFetch = resolve
          })
        }
        return { ok: true, status: 200, text: async () => mdFixtures[match] }
      }

      const app = new DocsApp()
      app.performUpdate = () => {}
      app.requestUpdate = () => {}
      Object.defineProperty(app, 'updateComplete', { value: Promise.resolve(true), configurable: true })
      app._ensureMarkedDownLoaded = async () => ({})
      app._ensureCustomElementsLoaded = async () => {}

      // Track every transition of `loading`
      const loadingTransitions = []
      let loadingVal = app.loading
      Object.defineProperty(app, 'loading', {
        get: () => loadingVal,
        set: (v) => {
          loadingVal = v
          loadingTransitions.push(v)
        },
        configurable: true,
      })

      // 1. Concurrent fetches for the same route deduplicate to a single network request
      const p1 = app._loadCurrentRoute()
      const p2 = app._loadCurrentRoute()
      assert.equal(fetchedPaths.length, 1, 'Expected concurrent loads of the same route to share one fetch')
      releaseFirstButtonsFetch()
      await Promise.all([p1, p2])
      assert.equal(fetchedPaths.filter((p) => p === 'buttons/README.md').length, 1)

      // 2. Navigate to Pickers (cache miss -> 1 fetch)
      app._navigateToSearch('?component=pickers')
      await new Promise((resolve) => setImmediate(resolve))
      assert.equal(fetchedPaths.filter((p) => p === 'pickers/README.md').length, 1)
      assert.equal(app.route.slug, 'pickers')

      // 3. Revisit Buttons via sidebar click -> synchronous cache hit, zero fetches, never sets loading = true
      loadingTransitions.length = 0
      const fetchCountBeforeSidebarRevisit = fetchedPaths.length
      app._navigateToSearch('?component=buttons')
      assert.equal(app.route.slug, 'buttons')
      assert.equal(app.loading, false)
      assert.ok(app.docData?.bodyMarkdown.includes('<md-button>Save</md-button>'))
      assert.equal(
        loadingTransitions.includes(true),
        false,
        'Expected cached sidebar revisit not to set loading = true',
      )
      assert.equal(fetchedPaths.length, fetchCountBeforeSidebarRevisit, 'Expected zero fetches on sidebar revisit')

      // 4. Browser back (popstate) to Pickers -> synchronous cache hit, zero fetches, never sets loading = true
      loadingTransitions.length = 0
      loc.search = '?component=pickers'
      app._handlePopState()
      assert.equal(app.route.slug, 'pickers')
      assert.equal(app.loading, false)
      assert.ok(app.docData?.bodyMarkdown.includes('<md-date-picker></md-date-picker>'))
      assert.equal(
        loadingTransitions.includes(true),
        false,
        'Expected cached popstate revisit not to set loading = true',
      )
      assert.equal(fetchedPaths.length, fetchCountBeforeSidebarRevisit, 'Expected zero fetches on popstate revisit')
    } finally {
      globalThis.window = prevWindow
      globalThis.fetch = prevFetch
      globalThis.document = prevDocument
    }
  })
})
