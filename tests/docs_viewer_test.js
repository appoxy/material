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
  parseMarkdown,
  parseLlmsTxt,
  buildRunnableSnippet,
  buildCodePenPayload,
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

  it('points all 35 homepage documentation links in index.html to docs/ routes and removes raw README.md hrefs', () => {
    const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8')

    // Zero raw README.md links should remain in index.html
    assert.doesNotMatch(indexHtml, /href=["'][^"']*README\.md["']/)

    const docHrefs = [...indexHtml.matchAll(/href=["'](docs\/\?[^"']+)["']/g)].map((m) => m[1])
    assert.equal(docHrefs.length, 35, `Expected 35 docs/ links in index.html, found ${docHrefs.length}`)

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

    assert.equal(seenComponents.size, 25, 'All 25 component folders must be linked from index.html')
    assert.equal(hasGettingStarted, true, 'Getting Started guide must be linked from index.html')
  })

  it('adds Copy and Open in CodePen launchers with CDN importmap setup to all 9 homepage showcase cards', () => {
    const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8')
    const copyButtons = [...indexHtml.matchAll(/onclick=["']copyShowcaseSnippet\(this\)["']/g)]
    const codepenButtons = [...indexHtml.matchAll(/onclick=["']openShowcaseInCodePen\(this\)["']/g)]
    const snippets = [...indexHtml.matchAll(/<code class=["']showcase-snippet["']>/g)]

    assert.equal(copyButtons.length, 9)
    assert.equal(codepenButtons.length, 9)
    assert.equal(snippets.length, 9)
    assert.match(indexHtml, /https:\/\/codepen\.io\/pen\/define/)
    assert.match(indexHtml, /https:\/\/cdn\.jsdelivr\.net\/gh\/appoxy\/material@3\//)
  })

  it('links demo/index.html to rendered component documentation under ../docs/', () => {
    const demoHtml = fs.readFileSync(path.join(rootDir, 'demo/index.html'), 'utf8')
    assert.match(demoHtml, /href=["']\.\.\/docs\/\?guide=getting-started["']/)
    assert.match(demoHtml, /href=["']\.\.\/docs\/\?component=buttons["']/)
  })

  it('resolves all 35 homepage docs links to HTTP 200 text/html over static file serving', async () => {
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

  it('parses llms.txt and README.md so all 25 component routes have canonical material/... imports, live previews, and API tables', () => {
    const llmsText = fs.readFileSync(path.join(rootDir, 'llms.txt'), 'utf8')
    const llmsMap = parseLlmsTxt(llmsText)
    assert.equal(llmsMap.size, 25)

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
      const exampleCount = parsed.blocks.filter((b) => b.type === 'example').length
      assert.ok(exampleCount >= 1, `Expected at least 1 live custom element preview for ${comp.slug}`)

      const hasApiTable = parsed.hasTables || llmsEntry.properties.length > 0
      assert.equal(hasApiTable, true, `Expected structured API table for ${comp.slug}`)
      assert.ok(llmsEntry.properties.length > 0, `Expected parsed llms.txt properties for ${comp.slug}`)
    }
  })

  it('rejects untrusted query routes and sanitizes unsafe HTML tags, event attributes, and URLs', () => {
    assert.equal(resolveRoute('?component=../../package.json').type, 'not-found')
    assert.equal(resolveRoute('?component=https://evil.example/readme.md').type, 'not-found')
    assert.equal(resolveRoute('?component=<script>alert(1)</script>').type, 'not-found')
    assert.equal(resolveRoute('?guide=../../etc/passwd').type, 'not-found')

    const dirty = `
      <script>window.__pwned = true</script>
      <iframe src="https://evil.example"></iframe>
      <img src="photo1.jpg" onerror="alert('xss')" onload="evil()" />
      <a href="javascript:alert(1)">Bad Link</a>
      <md-button color="filled" onclick="alert('xss')">Click</md-button>
      <md-dialog id="dlg"></md-dialog>
      <md-button onclick="document.getElementById('dlg').show()">Open</md-button>
    `
    const clean = sanitizeHtmlFragment(dirty, { isPreview: true, scopePrefix: 'p0' })
    assert.doesNotMatch(clean, /<script/i)
    assert.doesNotMatch(clean, /<iframe/i)
    assert.doesNotMatch(clean, /\bonerror=/i)
    assert.doesNotMatch(clean, /\bonload=/i)
    assert.doesNotMatch(clean, /\bonclick=/i)
    assert.doesNotMatch(clean, /javascript:/i)
    assert.match(clean, /src="\.\.\/demo\/images\/img1\.jpg"/)
    assert.match(clean, /data-docs-target="p0-dlg"/)
    assert.match(clean, /data-docs-action="show"/)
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
})
