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

const rootDir = path.resolve(import.meta.dirname, '..')

function walkLibraryFiles(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue
    const full = path.join(dir, entry.name)
    const rel = path.relative(rootDir, full)
    if (entry.isDirectory()) {
      if (rel === 'demo' || rel === 'docs' || rel === 'tests') continue
      walkLibraryFiles(full, files)
    } else if (/\.(js|css)$/.test(entry.name)) {
      files.push({ full, rel })
    }
  }
  return files
}

function getCssText(styles) {
  const list = Array.isArray(styles) ? styles : [styles]
  return list
    .map((s) => s.cssText)
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '')
}

// Icon font-size rules use px intentionally for Material Symbols icon glyph dimensions.
const ICON_FONT_SIZE_ALLOWLIST = new Map([
  ['buttons/button.js:font-size: var(--_icon-size, 18px)', 1],
  ['dialog/dialog.js:font-size: var(--md-dialog-icon-size, 24px)', 1],
  ['icon/icon.js:font-size: var(--md-icon-size, 24px)', 1],
  ['menu/menu-item.js:font-size: var(--md-menu-item-icon-size, 20px)', 2],
  ['pickers/date-picker.js:font-size: 18px', 1],
  ['snackbar/snackbar.js:font-size: 24px', 1],
])

describe('component typography units (rem standardization)', () => {
  it('uses rem (never px) for all non-icon text font-size, line-height, and letter-spacing declarations across library components', () => {
    const violations = []
    const allowlistCounts = new Map()
    const declRe =
      /(?<![a-z0-9_-])(?:font|font-size|line-height|letter-spacing|--[a-z0-9_-]*(?:typescale|text-size|text-line-height|text-tracking|text-type|headline-size|subhead-size|label-size|title-size|content-size|font-size))\s*:[^;{}]*\b\d*\.?\d+px\b[^;{}]*/gi

    for (const { full, rel } of walkLibraryFiles(rootDir)) {
      const posixRel = rel.replaceAll('\\', '/')
      const src = fs.readFileSync(full, 'utf8').replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
      for (const match of src.matchAll(declRe)) {
        const normalized = match[0].replace(/\s+/g, ' ').trim()
        const key = `${posixRel}:${normalized}`
        if (ICON_FONT_SIZE_ALLOWLIST.has(key)) {
          allowlistCounts.set(key, (allowlistCounts.get(key) ?? 0) + 1)
          continue
        }
        const line = src.slice(0, match.index).split('\n').length
        violations.push(`${posixRel}:${line}: ${normalized}`)
      }
    }

    assert.deepEqual(violations, [], `Unexpected px typography declarations:\n${violations.join('\n')}`)
    for (const [key, expected] of ICON_FONT_SIZE_ALLOWLIST) {
      assert.equal(allowlistCounts.get(key) ?? 0, expected, `Expected ${expected} allowlisted match(es) for ${key}`)
    }
  })

  it('wires md-button :host typography to --_label-text-* tokens and uses rem across all size variants', async () => {
    const { Button } = await import('../buttons/button.js')
    const cssText = getCssText(Button.styles)

    assert.match(cssText, /font-size:\s*var\(--_label-text-size\)/)
    assert.match(cssText, /font-weight:\s*var\(--_label-text-weight\)/)
    assert.match(cssText, /line-height:\s*var\(--_label-text-line-height\)/)

    assert.match(cssText, /--_size-label-text-size:\s*var\(--md-sys-typescale-label-large-size,\s*0\.875rem\)/)
    assert.match(cssText, /--_size-label-text-size:\s*var\(--md-sys-typescale-title-medium-size,\s*1rem\)/)
    assert.match(cssText, /--_size-label-text-size:\s*var\(--md-sys-typescale-headline-small-size,\s*1\.5rem\)/)
    assert.match(cssText, /--_size-label-text-size:\s*var\(--md-sys-typescale-headline-large-size,\s*2rem\)/)
  })

  it('uses rem typescale tokens/fallbacks in md-fab, md-app-bar, md-tooltip, md-nav-item, md-date-picker, and md-time-picker', async () => {
    const { Fab } = await import('../buttons/fab.js')
    const { AppBar } = await import('../app/bar.js')
    const { Tooltip } = await import('../tooltip/tooltip.js')
    const { NavigationItem } = await import('../nav/item.js')
    const { DatePicker } = await import('../pickers/date-picker.js')
    const { TimePicker } = await import('../pickers/time-picker.js')

    const fabCss = getCssText(Fab.styles)
    assert.match(fabCss, /--md-sys-typescale-title-large-size,\s*1\.375rem/)
    assert.match(fabCss, /--md-sys-typescale-headline-small-size,\s*1\.5rem/)

    const barCss = getCssText(AppBar.styles)
    assert.match(barCss, /--md-sys-typescale-title-large-size,\s*1\.375rem/)
    assert.match(barCss, /--md-sys-typescale-headline-medium-size,\s*1\.75rem/)

    const tooltipCss = getCssText(Tooltip.styles)
    assert.match(tooltipCss, /--md-sys-typescale-body-small-size,\s*0\.75rem/)
    assert.match(tooltipCss, /--md-sys-typescale-body-medium-size,\s*0\.875rem/)

    const navItemCss = getCssText(NavigationItem.styles)
    assert.match(navItemCss, /--md-sys-typescale-label-medium-size,\s*0\.75rem/)
    assert.match(navItemCss, /--md-sys-typescale-label-large-size,\s*0\.875rem/)

    const dateCss = getCssText(DatePicker.styles)
    assert.match(dateCss, /--md-sys-typescale-headline-large-size,\s*2rem/)
    assert.match(dateCss, /--md-sys-typescale-body-medium-size,\s*0\.875rem/)

    const timeCss = getCssText(TimePicker.styles)
    assert.match(timeCss, /--md-sys-typescale-display-medium-size,\s*2\.8125rem/)
    assert.match(timeCss, /--md-text-field-input-text-size:\s*2\.5rem/)
    assert.match(timeCss, /font-size:\s*0\.9375rem/)
    assert.match(timeCss, /font-size:\s*0\.8125rem/)
  })
})
