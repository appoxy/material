import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { generateManifests } from '../scripts/generate-manifests.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const EXCLUDED_DIRS = new Set(['node_modules', 'dist', 'tests', 'demo', 'docs', 'scripts', '.git', '.wrangler'])

function walkFiles(dir, predicate, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue
      walkFiles(path.join(dir, entry.name), predicate, results)
    } else if (entry.isFile()) {
      const fullPath = path.join(dir, entry.name)
      if (predicate(fullPath)) results.push(fullPath)
    }
  }
  return results
}

function collectDefinedMdTags() {
  const jsFiles = walkFiles(ROOT_DIR, (p) => p.endsWith('.js'))
  const tags = new Set()
  const defineRegex = /customElements\.define\(\s*['"](md-[a-z0-9-]+)['"]/g
  for (const file of jsFiles) {
    const content = fs.readFileSync(file, 'utf8')
    let match
    while ((match = defineRegex.exec(content)) !== null) {
      tags.add(match[1])
    }
  }
  return [...tags].sort()
}

describe('Manifests, IDE metadata, and TypeScript declarations', () => {
  const expectedTags = collectDefinedMdTags()
  const cem = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'custom-elements.json'), 'utf8'))
  const vscodeData = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'vscode.html-custom-data.json'), 'utf8'))
  const webTypes = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'web-types.json'), 'utf8'))

  it('covers every defined md-* custom element across CEM, VS Code, and Web-Types', () => {
    assert.ok(expectedTags.length >= 48, `Expected at least 48 md-* elements, found ${expectedTags.length}`)

    const cemTags = []
    for (const mod of cem.modules) {
      for (const decl of mod.declarations ?? []) {
        if (decl.customElement && decl.tagName) {
          cemTags.push(decl.tagName)
        }
      }
    }
    cemTags.sort()

    const vscodeTags = vscodeData.tags.map((t) => t.name).sort()
    const webTypesTags = webTypes.contributions.html.elements.map((e) => e.name).sort()

    assert.deepEqual(cemTags, expectedTags, 'CEM tags must match all defined md-* elements')
    assert.deepEqual(vscodeTags, expectedTags, 'VS Code custom data tags must match all defined md-* elements')
    assert.deepEqual(webTypesTags, expectedTags, 'Web-Types elements must match all defined md-* elements')

    // Ensure non-library demo/docs elements are excluded
    assert.ok(!cemTags.includes('expressive-component'))
    assert.ok(!cemTags.includes('docs-app'))
  })

  it('includes literal union values, events, slots, and CSS custom properties in manifests', () => {
    const vscodeButton = vscodeData.tags.find((t) => t.name === 'md-button')
    assert.ok(vscodeButton)

    const colorAttr = vscodeButton.attributes.find((a) => a.name === 'color')
    assert.deepEqual(
      colorAttr.values.map((v) => v.name).sort(),
      ['elevated', 'filled', 'outlined', 'text', 'tonal'],
    )

    const sizeAttr = vscodeButton.attributes.find((a) => a.name === 'size')
    assert.deepEqual(
      sizeAttr.values.map((v) => v.name).sort(),
      ['extra-large', 'extra-small', 'large', 'medium', 'small'],
    )

    const disabledAttr = vscodeButton.attributes.find((a) => a.name === 'disabled')
    assert.equal(disabledAttr.valueSet, 'v')

    const webTypesButton = webTypes.contributions.html.elements.find((e) => e.name === 'md-button')
    assert.ok(webTypesButton.slots.length >= 2)
    assert.ok(webTypesButton.events.some((e) => e.name === 'change'))
    assert.ok(webTypes.contributions.css.properties.some((p) => p.name === '--md-button-container-color'))

    // Verify no internal underscore-prefixed state leaks into HTML attributes
    for (const tag of vscodeData.tags) {
      for (const attr of tag.attributes) {
        assert.ok(!attr.name.startsWith('_'), `Internal attribute ${tag.name}.${attr.name} leaked into VS Code data`)
      }
    }
  })

  it('configures package.json metadata, exports, files, and .assetsignore properly', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'))
    assert.equal(pkg.types, './all.d.ts')
    assert.equal(pkg.customElements, './custom-elements.json')
    assert.equal(pkg['web-types'], './web-types.json')
    assert.equal(pkg.scripts.build, 'node scripts/generate-manifests.mjs')

    assert.equal(pkg.exports['.'].types, './all.d.ts')
    assert.equal(pkg.exports['.'].default, './all.js')
    assert.equal(pkg.exports['./custom-elements.json'], './custom-elements.json')
    assert.equal(pkg.exports['./vscode.html-custom-data.json'], './vscode.html-custom-data.json')
    assert.equal(pkg.exports['./web-types.json'], './web-types.json')
    assert.equal(pkg.exports['./jsx.d.ts'], './jsx.d.ts')
    assert.equal(pkg.exports['./*.js'].types, './*.d.ts')

    assert.ok(pkg.files.includes('custom-elements.json'))
    assert.ok(pkg.files.includes('vscode.html-custom-data.json'))
    assert.ok(pkg.files.includes('web-types.json'))
    assert.ok(!pkg.files.some((f) => f.includes('testing/harness')))
    assert.ok(!pkg.files.some((f) => f.includes('testing/transform-pseudo-classes')))

    const assetsIgnore = fs.readFileSync(path.join(ROOT_DIR, '.assetsignore'), 'utf8')
    for (const entry of ['*.d.ts', 'custom-elements.json', 'vscode.html-custom-data.json', 'web-types.json', 'scripts']) {
      assert.ok(assetsIgnore.includes(entry), `.assetsignore should exclude ${entry}`)
    }
  })

  it('emits matching .d.ts files for every library .js module', () => {
    const jsFiles = walkFiles(ROOT_DIR, (p) => p.endsWith('.js'))
    for (const jsFile of jsFiles) {
      const dtsFile = jsFile.replace(/\.js$/, '.d.ts')
      assert.ok(fs.existsSync(dtsFile), `Missing declaration file for ${path.relative(ROOT_DIR, jsFile)}`)
    }
    assert.ok(fs.existsSync(path.join(ROOT_DIR, 'jsx.d.ts')), 'Missing root jsx.d.ts')
  })

  it('passes TypeScript and JSX type-checking on valid consumer usage and rejects invalid usage', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'material-ts-consumer-'))
    const tscBin = path.join(ROOT_DIR, 'node_modules', '.bin', 'tsc')
    try {
      const nmDir = path.join(tmpDir, 'node_modules')
      fs.mkdirSync(nmDir, { recursive: true })
      fs.symlinkSync(ROOT_DIR, path.join(nmDir, 'material'), 'dir')
      fs.symlinkSync(path.join(ROOT_DIR, 'node_modules', 'lit'), path.join(nmDir, 'lit'), 'dir')
      fs.symlinkSync(path.join(ROOT_DIR, 'node_modules', 'lit-html'), path.join(nmDir, 'lit-html'), 'dir')
      fs.symlinkSync(path.join(ROOT_DIR, 'node_modules', 'lit-element'), path.join(nmDir, 'lit-element'), 'dir')
      fs.symlinkSync(path.join(ROOT_DIR, 'node_modules', '@lit'), path.join(nmDir, '@lit'), 'dir')

      fs.writeFileSync(
        path.join(tmpDir, 'tsconfig.json'),
        JSON.stringify(
          {
            compilerOptions: {
              target: 'esnext',
              module: 'esnext',
              moduleResolution: 'bundler',
              jsx: 'preserve',
              strict: true,
              noEmit: true,
              skipLibCheck: true,
            },
            include: ['valid.tsx'],
          },
          null,
          2,
        ),
      )

      fs.writeFileSync(
        path.join(tmpDir, 'valid.tsx'),
        `
import 'material';
import { Button } from 'material/buttons/button.js';
import { Switch } from 'material/switch/switch.js';
import { snack, SnackBar } from 'material/snackbar/snackbar.js';
import { injectTypescaleStyles } from 'material/typography/md-typescale.js';

const btn: Button | null = document.querySelector('md-button');
if (btn) {
  btn.color = 'tonal';
  btn.size = 'large';
  btn.disabled = true;
  btn.requestUpdate();
}

const sw: Switch = document.createElement('md-switch');
sw.selected = true;
sw.disabled = false;
sw.checkValidity();

const bar: SnackBar = snack('Saved successfully', { duration: 3000, showCloseIcon: true });
bar.close();

injectTypescaleStyles();
injectTypescaleStyles(document.head);

export const ValidView = () => (
  <md-card type="outlined">
    <md-button color="filled" size="medium" shape="round" disabled data-testid="save-btn" aria-label="Save">
      Save
    </md-button>
    <md-switch selected disabled />
    <md-text-field color="outlined" type="email" error-text="Invalid email" label="Email" />
    <md-chip type="filter" selected>Tag</md-chip>
    <md-progress type="circular" indeterminate />
  </md-card>
);
`,
      )

      // Positive check must succeed with 0 errors
      execFileSync(tscBin, ['-p', path.join(tmpDir, 'tsconfig.json')], { cwd: tmpDir, stdio: 'pipe' })

      // Negative check: invalid enum value, invalid attribute name, legacy @material/web tag, invalid property assignment
      fs.writeFileSync(
        path.join(tmpDir, 'tsconfig.invalid.json'),
        JSON.stringify(
          {
            compilerOptions: {
              target: 'esnext',
              module: 'esnext',
              moduleResolution: 'bundler',
              jsx: 'preserve',
              strict: true,
              noEmit: true,
              skipLibCheck: true,
            },
            include: ['invalid.tsx'],
          },
          null,
          2,
        ),
      )

      fs.writeFileSync(
        path.join(tmpDir, 'invalid.tsx'),
        `
import 'material';

export const BadEnum = () => <md-button color="invalid">Bad</md-button>;
export const BadSwitchAttr = () => <md-switch checked />;
export const LegacyTag = () => <md-filled-button>Legacy</md-filled-button>;

const btn = document.createElement('md-button');
btn.color = 'neon';
`,
      )

      let failed = false
      let diagnostics = ''
      try {
        execFileSync(tscBin, ['-p', path.join(tmpDir, 'tsconfig.invalid.json')], { cwd: tmpDir, stdio: 'pipe' })
      } catch (err) {
        failed = true
        diagnostics = [err.stdout?.toString(), err.stderr?.toString()].filter(Boolean).join('\n')
      }

      assert.ok(failed, 'Expected tsc to fail on invalid.tsx')
      assert.match(diagnostics, /"invalid"/, 'Expected error on invalid color enum value')
      assert.match(diagnostics, /checked/, 'Expected error on invalid checked attribute on md-switch')
      assert.match(diagnostics, /md-filled-button/, 'Expected error on legacy @material/web tag md-filled-button')
      assert.match(diagnostics, /"neon"/, 'Expected error on invalid btn.color assignment')
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true })
    }
  })

  it('keeps committed manifests and .d.ts declarations fresh with npm run build', () => {
    const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'material-freshness-'))
    try {
      generateManifests({ rootDir: ROOT_DIR, outDir: tmpOut })

      // Compare custom-elements.json
      assert.equal(
        fs.readFileSync(path.join(tmpOut, 'custom-elements.json'), 'utf8'),
        fs.readFileSync(path.join(ROOT_DIR, 'custom-elements.json'), 'utf8'),
        'custom-elements.json is stale — run `npm run build`',
      )

      // Compare vscode.html-custom-data.json
      assert.equal(
        fs.readFileSync(path.join(tmpOut, 'vscode.html-custom-data.json'), 'utf8'),
        fs.readFileSync(path.join(ROOT_DIR, 'vscode.html-custom-data.json'), 'utf8'),
        'vscode.html-custom-data.json is stale — run `npm run build`',
      )

      // Compare web-types.json (ignore version field so automated patch bumps do not fail freshness checks)
      const freshWebTypes = JSON.parse(fs.readFileSync(path.join(tmpOut, 'web-types.json'), 'utf8'))
      const committedWebTypes = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'web-types.json'), 'utf8'))
      freshWebTypes.version = ''
      committedWebTypes.version = ''
      assert.deepEqual(freshWebTypes, committedWebTypes, 'web-types.json is stale — run `npm run build`')

      // Compare jsx.d.ts and all generated .d.ts files
      const freshDts = walkFiles(tmpOut, (p) => p.endsWith('.d.ts'))
        .map((p) => path.relative(tmpOut, p))
        .sort()
      const committedDts = walkFiles(ROOT_DIR, (p) => p.endsWith('.d.ts'))
        .map((p) => path.relative(ROOT_DIR, p))
        .sort()
      assert.deepEqual(committedDts, freshDts, 'Set of committed .d.ts files does not match `npm run build` output')

      for (const rel of freshDts) {
        assert.equal(
          fs.readFileSync(path.join(tmpOut, rel), 'utf8'),
          fs.readFileSync(path.join(ROOT_DIR, rel), 'utf8'),
          `${rel} is stale — run \`npm run build\``,
        )
      }
    } finally {
      fs.rmSync(tmpOut, { recursive: true, force: true })
    }
  })
})
