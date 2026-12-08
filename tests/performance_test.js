/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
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

const { Progress } = await import('../indicators/progress.js')
const { Loading } = await import('../indicators/loading.js')

const rootDir = path.resolve(import.meta.dirname, '..')

function walkFiles(dir, ext, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') {
      continue
    }
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      walkFiles(full, ext, out)
    } else if (entry.name.endsWith(ext)) {
      out.push(full)
    }
  }
  return out
}

function walkJs(dir, out = []) {
  return walkFiles(dir, '.js', out)
}

function stripJsComments(src) {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}

function extractModuleSpecifiers(src, { stripComments = false } = {}) {
  const text = stripComments ? stripJsComments(src) : src
  const specs = []
  const sideEffectRe = /(?:^|;)\s*import\s*['"]([^'"]+)['"]/gm
  const fromRe = /(?:^|;)\s*(?:import|export)\s+[^'";]+?\bfrom\s*['"]([^'"]+)['"]/gm
  const dynamicRe = /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g
  for (const match of text.matchAll(sideEffectRe)) specs.push(match[1])
  for (const match of text.matchAll(fromRe)) specs.push(match[1])
  for (const match of text.matchAll(dynamicRe)) specs.push(match[1])
  return specs
}

function resolveRepoModule(fromFile, spec, jsSet) {
  let candidate = null
  if (spec.startsWith('.')) {
    candidate = path.resolve(path.dirname(fromFile), spec)
  } else if (spec.startsWith('material/')) {
    candidate = path.join(rootDir, spec.slice('material/'.length))
  }
  return candidate && jsSet.has(candidate) ? candidate : null
}

function extractCatalogSpecifiers(docFile, src) {
  const specs = extractModuleSpecifiers(src)
  if (docFile.endsWith('.html')) {
    for (const match of src.matchAll(/<script\b[^>]*\bsrc\s*=\s*['"]([^'"]+)['"]/gi)) {
      specs.push(match[1])
    }
  } else {
    for (const match of src.matchAll(/`import\s+(?:[^`'"\n]+?\bfrom\s*)?['"]([^'"]+)['"]`/g)) {
      specs.push(match[1])
    }
  }
  return specs
}

function findUnreachableJsModules() {
  const jsFiles = walkJs(rootDir)
  const jsSet = new Set(jsFiles)
  const roots = new Set()

  for (const entry of ['all.js', 'common.js']) {
    const full = path.join(rootDir, entry)
    if (jsSet.has(full)) {
      roots.add(full)
    }
  }

  for (const file of jsFiles) {
    const rel = path.relative(rootDir, file).split(path.sep).join('/')
    if (rel.startsWith('tests/') && rel.endsWith('_test.js')) {
      roots.add(file)
    }
  }

  const catalogFiles = [path.join(rootDir, 'llms.txt'), ...walkFiles(rootDir, '.html')]
  for (const docFile of catalogFiles) {
    if (!fs.existsSync(docFile)) continue
    const src = fs.readFileSync(docFile, 'utf8')
    for (const spec of extractCatalogSpecifiers(docFile, src)) {
      const target = resolveRepoModule(docFile, spec, jsSet)
      if (target) {
        roots.add(target)
      }
    }
  }

  const visited = new Set(roots)
  const queue = [...roots]
  while (queue.length > 0) {
    const current = queue.shift()
    const src = fs.readFileSync(current, 'utf8')
    for (const spec of extractModuleSpecifiers(src, { stripComments: true })) {
      const target = resolveRepoModule(current, spec, jsSet)
      if (target && !visited.has(target)) {
        visited.add(target)
        queue.push(target)
      }
    }
  }

  return jsFiles
    .filter((file) => !visited.has(file))
    .map((file) => path.relative(rootDir, file).split(path.sep).join('/'))
    .sort()
}

describe('ESM network & runtime performance guards', () => {
  it('does not statically import heavy optional picker or search modules in text-field or app-bar', () => {
    const textFieldSrc = fs.readFileSync(path.join(rootDir, 'text/text-field.js'), 'utf8')
    assert.doesNotMatch(textFieldSrc, /^import\s+['"]\.\.\/pickers\/datetime-picker-dialog\.js['"]/m)
    assert.doesNotMatch(textFieldSrc, /^import\s+['"]\.\.\/buttons\/icon-button\.js['"]/m)

    const appBarSrc = fs.readFileSync(path.join(rootDir, 'app/bar.js'), 'utf8')
    assert.doesNotMatch(appBarSrc, /^import\s+['"]\.\.\/search\/search\.js['"]/m)
    assert.doesNotMatch(appBarSrc, /^import\s+['"]\.\.\/icon\/icon\.js['"]/m)
  })

  it('does not import lit/decorators.js, lit/directives/when.js, or leave broken sourceMappingURL comments', () => {
    for (const file of walkJs(rootDir)) {
      const src = fs.readFileSync(file, 'utf8')
      const rel = path.relative(rootDir, file)
      assert.doesNotMatch(src, /from\s+['"]lit\/decorators\.js['"]/, `${rel} should not import lit/decorators.js`)
      assert.doesNotMatch(
        src,
        /from\s+['"]lit\/directives\/when\.js['"]/,
        `${rel} should not import lit/directives/when.js`,
      )
      assert.doesNotMatch(src, /\/\/#\s*sourceMappingURL=/, `${rel} should not contain broken sourceMappingURL`)
    }
  })

  it('keeps every tracked JavaScript module reachable from entrypoints, llms.txt, demos, or active tests', () => {
    const llmsPath = path.join(rootDir, 'llms.txt')
    const llmsSpecs = new Set(extractCatalogSpecifiers(llmsPath, fs.readFileSync(llmsPath, 'utf8')))
    assert.ok(llmsSpecs.has('material/buttons/split-button.js'))
    assert.ok(llmsSpecs.has('material/nav/rail.js'))

    const tooltipDemoPath = path.join(rootDir, 'demo/tooltip.html')
    const tooltipSpecs = new Set(extractCatalogSpecifiers(tooltipDemoPath, fs.readFileSync(tooltipDemoPath, 'utf8')))
    assert.ok(tooltipSpecs.has('../tooltip/tooltip.js'))

    assert.deepEqual(findUnreachableJsModules(), [])
  })

  it('co-locates navigation item utility styles in NavigationItem.styles without external shared stylesheet', async () => {
    const navItemPath = path.join(rootDir, 'nav/item.js')
    const navItemSrc = fs.readFileSync(navItemPath, 'utf8')
    assert.doesNotMatch(navItemSrc, /\.\.\/shared\//)
    assert.doesNotMatch(navItemSrc, /\bsharedStyles\b/)
    assert.equal(fs.existsSync(path.join(rootDir, 'shared')), false)

    const navItemUrl = new URL('../nav/item.js', import.meta.url)
    const { NavigationItem } = await import(navItemUrl)
    assert.equal(globalThis.customElements.get('md-nav-item'), NavigationItem)
    assert.equal(Array.isArray(NavigationItem.styles), false)

    const cssText = NavigationItem.styles.cssText

    const expectedOrder = ['.flex', '.col', '.row', '.aic', '.jcc', '.g8', '.g12', ':host']

    let lastIndex = -1
    for (const selector of expectedOrder) {
      const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const match = new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{`).exec(cssText)
      assert.ok(match, `expected selector ${selector} in NavigationItem.styles`)
      assert.ok(match.index > lastIndex, `expected ${selector} to appear in order after previous utility rule`)
      lastIndex = match.index
    }

    for (const unused of ['.fw', '.g4', '.g16', '.g24', '.pl4', '.pl8', '.pl16', '.pr4', '.pr8', '.pr16']) {
      const escaped = unused.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      assert.doesNotMatch(cssText, new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{`), `unexpected unused rule ${unused}`)
    }
  })

  it('pauses wavy md-progress rAF loop when contentvisibilityautostatechange reports skipped', () => {
    const prevRaf = globalThis.requestAnimationFrame
    const prevCancel = globalThis.cancelAnimationFrame
    let nextId = 1
    let cancelled = 0
    globalThis.requestAnimationFrame = () => nextId++
    globalThis.cancelAnimationFrame = () => {
      cancelled++
    }

    try {
      const el = new Progress()
      el.type = 'circular'
      el.shape = 'wavy'
      el.indeterminate = true

      el._updateWavyAnimationState()
      assert.equal(el._wavyAnimationActive, true)

      el._onContentVisibilityChange({ skipped: true })
      assert.equal(el._isOffscreen, true)
      assert.equal(el._wavyAnimationActive, false)
      assert.ok(cancelled >= 1)

      el._onContentVisibilityChange({ skipped: false })
      assert.equal(el._isOffscreen, false)
      assert.equal(el._wavyAnimationActive, true)

      el._stopWavyAnimation()
    } finally {
      globalThis.requestAnimationFrame = prevRaf
      globalThis.cancelAnimationFrame = prevCancel
    }
  })

  it('pauses md-loading rAF loop when contentvisibilityautostatechange reports skipped', () => {
    const prevRaf = globalThis.requestAnimationFrame
    const prevCancel = globalThis.cancelAnimationFrame
    let nextId = 1
    let cancelled = 0
    globalThis.requestAnimationFrame = () => nextId++
    globalThis.cancelAnimationFrame = () => {
      cancelled++
    }

    try {
      const el = new Loading()
      el.ctx = {}
      el.renderRoot = {
        querySelector(sel) {
          return sel === '#canvas' ? {} : null
        },
      }

      el.startAnimation()
      assert.ok(el.rafId > 0)

      el._onContentVisibilityChange({ skipped: true })
      assert.equal(el._isOffscreen, true)
      assert.equal(el.rafId, 0)
      assert.ok(cancelled >= 1)

      // Calling startAnimation while offscreen stays paused
      el.startAnimation()
      assert.equal(el.rafId, 0)

      el._onContentVisibilityChange({ skipped: false })
      assert.equal(el._isOffscreen, false)
      assert.ok(el.rafId > 0)

      el.stopAnimation()
    } finally {
      globalThis.requestAnimationFrame = prevRaf
      globalThis.cancelAnimationFrame = prevCancel
    }
  })
})
