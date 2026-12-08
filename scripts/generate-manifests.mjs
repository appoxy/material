import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DEFAULT_ROOT_DIR = path.resolve(__dirname, '..')

const EXCLUDED_DIRS = new Set(['node_modules', 'dist', 'tests', 'demo', 'docs', 'scripts', '.git', '.wrangler'])

/**
 * Recursively collect files matching a predicate under a directory.
 */
function walkFiles(dir, predicate, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name)) continue
      walkFiles(path.join(dir, entry.name), predicate, results)
    } else if (entry.isFile()) {
      const fullPath = path.join(dir, entry.name)
      if (predicate(fullPath)) {
        results.push(fullPath)
      }
    }
  }
  return results
}

/**
 * Normalize a type string from TS/JSDoc (double quotes -> single quotes, trim whitespace).
 */
function normalizeTypeText(text) {
  if (!text) return ''
  return text
    .replace(/\s+/g, ' ')
    .replace(/"([^"\\]*)"/g, "'$1'")
    .trim()
}

/**
 * Extract string literal union values from a TypeScript union type string.
 * Returns null if the type is not a pure union of string literals.
 */
function extractStringLiterals(typeText) {
  if (!typeText) return null
  const normalized = normalizeTypeText(typeText)
  const parts = normalized.split('|').map((p) => p.trim()).filter(Boolean)
  if (parts.length === 0) return null
  const literals = []
  for (const part of parts) {
    const match = part.match(/^'([^']*)'$/)
    if (!match) return null
    literals.push(match[1])
  }
  return literals
}

/**
 * Convert a kebab-case tag name like 'md-fab-menu-item' to PascalCase 'MdFabMenuItem'.
 */
function tagNameToPascal(tagName) {
  return tagName
    .split('-')
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
    .join('')
}

/**
 * Convert a kebab-case event name like 'action-click' to 'onActionClick'.
 */
function eventNameToHandler(eventName) {
  const pascal = eventName
    .split(/[-:]/)
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
    .join('')
  return `on${pascal}`
}

/**
 * Check if a string is a valid JS identifier (no hyphens, etc.).
 */
function isValidIdentifier(name) {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name)
}

/**
 * Parse `export type Foo = ...;` and class member/getter types from emitted .d.ts files.
 */
function collectTypedefsFromDts(outDir) {
  const byFile = new Map()
  const memberTypesByFile = new Map()
  const globalMap = new Map()

  const dtsFiles = walkFiles(outDir, (p) => p.endsWith('.d.ts') && path.basename(p) !== 'jsx.d.ts')
  for (const file of dtsFiles) {
    const relJs = path.relative(outDir, file).replace(/\.d\.ts$/, '.js').replace(/\\/g, '/')
    const content = fs.readFileSync(file, 'utf8')
    const fileMap = new Map()
    const regex = /^export type (\w+)\s*=\s*([^;]+);/gm
    let match
    while ((match = regex.exec(content)) !== null) {
      const name = match[1]
      const value = normalizeTypeText(match[2])
      fileMap.set(name, value)
      if (!globalMap.has(name)) {
        globalMap.set(name, value)
      }
    }
    if (fileMap.size > 0) {
      byFile.set(relJs, fileMap)
    }

    const memberMap = new Map()
    const getterRegex = /^\s+get (\w+)\(\):\s*([^;]+);/gm
    while ((match = getterRegex.exec(content)) !== null) {
      memberMap.set(match[1], normalizeTypeText(match[2]))
    }
    const propRegex = /^\s+(\w+):\s*([^;{]+);/gm
    while ((match = propRegex.exec(content)) !== null) {
      if (!memberMap.has(match[1])) {
        memberMap.set(match[1], normalizeTypeText(match[2]))
      }
    }
    if (memberMap.size > 0) {
      memberTypesByFile.set(relJs, memberMap)
    }
  }
  return { byFile, memberTypesByFile, globalMap }
}

/**
 * Resolve a type string by expanding any known typedef names.
 */
function resolveTypeText(typeText, fileTypedefs, globalTypedefs) {
  if (!typeText) return ''
  let resolved = normalizeTypeText(typeText)
  if (fileTypedefs?.has(resolved)) {
    return fileTypedefs.get(resolved)
  }
  if (globalTypedefs.has(resolved)) {
    return globalTypedefs.get(resolved)
  }
  // Handle unions containing a typedef name, e.g. "ButtonColor | undefined" or "TextFieldType | null"
  const parts = resolved.split('|').map((p) => p.trim())
  if (parts.length > 1) {
    const expanded = parts.map((part) => {
      if (fileTypedefs?.has(part)) return fileTypedefs.get(part)
      if (globalTypedefs.has(part)) return globalTypedefs.get(part)
      return part
    })
    return expanded.join(' | ')
  }
  return resolved
}

/**
 * Map a CEM attribute type string to a strict TypeScript JSX prop type.
 */
function cemTypeToJsxType(typeText) {
  const normalized = normalizeTypeText(typeText)
  if (!normalized) return 'string'
  const literals = extractStringLiterals(normalized)
  if (literals) {
    return literals.map((v) => `'${v}'`).join(' | ')
  }
  const lower = normalized.toLowerCase()
  if (lower === 'boolean') return 'boolean'
  if (lower === 'number') return 'number | string'
  if (lower === 'string') return 'string'
  if (lower === 'string | null' || lower === 'null | string') return 'string | null'
  if (lower === 'number | null' || lower === 'null | number') return 'number | string | null'
  if (lower === 'boolean | null' || lower === 'null | boolean') return 'boolean | null'
  // If it's a union containing string literals + null/undefined
  const parts = normalized.split('|').map((p) => p.trim()).filter(Boolean)
  if (parts.length > 1 && parts.every((p) => /^'[^']*'$/.test(p) || p === 'null' || p === 'undefined' || p === 'string' || p === 'number' || p === 'boolean')) {
    return parts.join(' | ')
  }
  return 'string'
}

/**
 * Ensure form-associated custom elements include inherited `disabled` and `name` attributes.
 */
function augmentMixinAttributes(decl, jsSource) {
  if (!jsSource.includes('mixinFormAssociated')) return

  const attrs = (decl.attributes ??= [])
  const members = (decl.members ??= [])
  const hasAttr = (name) => attrs.some((a) => a.name === name)
  const hasField = (name) => members.some((m) => m.kind === 'field' && m.name === name)

  if (!hasAttr('disabled')) {
    attrs.push({
      name: 'disabled',
      type: { text: 'boolean' },
      default: 'false',
      description: 'Disables the control and prevents user interaction.',
      fieldName: 'disabled',
    })
  }
  if (!hasField('disabled')) {
    members.push({
      kind: 'field',
      name: 'disabled',
      type: { text: 'boolean' },
      default: 'false',
      description: 'Disables the control and prevents user interaction.',
      attribute: 'disabled',
    })
  }

  if (!hasAttr('name')) {
    attrs.push({
      name: 'name',
      type: { text: 'string' },
      default: "''",
      description: 'The HTML name to use in form submission.',
      fieldName: 'name',
    })
  }
  if (!hasField('name')) {
    members.push({
      kind: 'field',
      name: 'name',
      type: { text: 'string' },
      default: "''",
      description: 'The HTML name to use in form submission.',
      attribute: 'name',
    })
  }
}

/**
 * Post-process CEM manifest: resolve typedefs, propagate field union types to attributes,
 * augment mixin attributes, and sort deterministically.
 */
function postProcessManifest(manifest, rootDir, typedefs) {
  const { byFile, memberTypesByFile, globalMap } = typedefs

  for (const mod of manifest.modules ?? []) {
    const relPath = mod.path.replace(/^\.\//, '')
    const fileTypedefs = byFile.get(relPath)
    const fileMemberTypes = memberTypesByFile?.get(relPath)
    const jsPath = path.join(rootDir, relPath)
    const jsSource = fs.existsSync(jsPath) ? fs.readFileSync(jsPath, 'utf8') : ''

    for (const decl of mod.declarations ?? []) {
      if (decl.kind !== 'class' || !decl.customElement || !decl.tagName) continue

      augmentMixinAttributes(decl, jsSource)

      const fieldMap = new Map()
      for (const member of decl.members ?? []) {
        if (member.kind === 'field') {
          if (member.type?.text) {
            member.type.text = resolveTypeText(member.type.text, fileTypedefs, globalMap)
          }
          fieldMap.set(member.name, member)
        }
      }

      for (const attr of decl.attributes ?? []) {
        const memberName = attr.fieldName || attr.name
        const field = fieldMap.get(memberName)
        const attrTypeText = attr.type?.text ? resolveTypeText(attr.type.text, fileTypedefs, globalMap) : ''
        const fieldTypeText = field?.type?.text ? resolveTypeText(field.type.text, fileTypedefs, globalMap) : ''
        const dtsMemberType = fileMemberTypes?.get(memberName)
          ? resolveTypeText(fileMemberTypes.get(memberName), fileTypedefs, globalMap)
          : ''

        // Prefer a narrower literal union type from field JSDoc or .d.ts getter/property over generic 'string'
        if (fieldTypeText && extractStringLiterals(fieldTypeText)) {
          attr.type = { text: fieldTypeText }
        } else if (dtsMemberType && extractStringLiterals(dtsMemberType)) {
          attr.type = { text: dtsMemberType }
        } else if (fieldTypeText && (!attrTypeText || attrTypeText === 'string')) {
          attr.type = { text: fieldTypeText }
        } else if (attrTypeText) {
          attr.type = { text: attrTypeText }
        }

        if (!attr.description && field?.description) {
          attr.description = field.description
        }
      }

      if (decl.attributes) {
        decl.attributes = decl.attributes.filter((a) => Boolean(a.name) && !a.name.startsWith('_'))
        decl.attributes.sort((a, b) => a.name.localeCompare(b.name))
      }
      if (decl.events) {
        decl.events = decl.events.filter((e) => Boolean(e.name))
        decl.events.sort((a, b) => a.name.localeCompare(b.name))
      }
      if (decl.slots) {
        decl.slots.sort((a, b) => (a.name || '').localeCompare(b.name || ''))
      }
      if (decl.cssProperties) {
        decl.cssProperties = decl.cssProperties.filter((p) => Boolean(p.name))
        decl.cssProperties.sort((a, b) => a.name.localeCompare(b.name))
      }
    }
  }

  if (manifest.modules) {
    manifest.modules.sort((a, b) => a.path.localeCompare(b.path))
  }

  return manifest
}

/**
 * Collect all custom elements from the processed CEM manifest, sorted by tagName.
 */
function collectCustomElements(manifest) {
  const elements = []
  for (const mod of manifest.modules ?? []) {
    const relPath = mod.path.replace(/^\.\//, '')
    for (const decl of mod.declarations ?? []) {
      if (decl.kind === 'class' && decl.customElement && decl.tagName && decl.tagName.startsWith('md-')) {
        elements.push({
          tagName: decl.tagName,
          className: decl.name,
          modulePath: relPath,
          dtsPath: relPath.replace(/\.js$/, '.d.ts'),
          description: decl.description || decl.summary || '',
          attributes: decl.attributes ?? [],
          events: decl.events ?? [],
          slots: decl.slots ?? [],
          cssProperties: decl.cssProperties ?? [],
        })
      }
    }
  }
  elements.sort((a, b) => a.tagName.localeCompare(b.tagName))
  return elements
}

/**
 * Generate VS Code HTML Custom Data v1.1 manifest.
 */
function buildVsCodeCustomData(elements) {
  const tags = elements.map((el) => {
    const tag = {
      name: el.tagName,
    }
    if (el.description) {
      tag.description = el.description.trim()
    }
    tag.attributes = el.attributes.map((attr) => {
      const entry = {
        name: attr.name,
      }
      if (attr.description) {
        entry.description = attr.description.trim()
      }
      const literals = extractStringLiterals(attr.type?.text)?.filter((v) => v !== '')
      if (literals && literals.length > 0) {
        entry.values = literals.map((name) => ({ name }))
      } else if (attr.type?.text?.toLowerCase() === 'boolean') {
        entry.valueSet = 'v'
      }
      return entry
    })
    return tag
  })

  return {
    version: 1.1,
    tags,
  }
}

/**
 * Generate JetBrains Web-Types 2.0 manifest.
 */
function buildWebTypes(elements, pkg) {
  const cssPropMap = new Map()

  const htmlElements = elements.map((el) => {
    const item = {
      name: el.tagName,
      source: {
        module: `./${el.modulePath}`,
        symbol: el.className,
      },
    }
    if (el.description) {
      item.description = el.description.trim()
    }
    if (el.attributes.length > 0) {
      item.attributes = el.attributes.map((attr) => {
        const typeText = attr.type?.text || 'string'
        const isBool = typeText.toLowerCase() === 'boolean'
        const a = {
          name: attr.name,
          value: {
            kind: isBool ? 'no-value' : 'plain',
            type: typeText,
          },
        }
        if (attr.description) {
          a.description = attr.description.trim()
        }
        return a
      })
    }
    if (el.slots.length > 0) {
      item.slots = el.slots.map((slot) => {
        const s = { name: slot.name || '' }
        if (slot.description) s.description = slot.description.trim()
        return s
      })
    }
    if (el.events.length > 0) {
      item.events = el.events.map((ev) => {
        const e = { name: ev.name }
        if (ev.description) e.description = ev.description.trim()
        return e
      })
    }
    for (const prop of el.cssProperties) {
      if (!cssPropMap.has(prop.name)) {
        const p = { name: prop.name }
        if (prop.description) p.description = prop.description.trim()
        cssPropMap.set(prop.name, p)
      }
    }
    return item
  })

  const cssProperties = [...cssPropMap.values()].sort((a, b) => a.name.localeCompare(b.name))

  return {
    $schema: 'https://json.schemastore.org/web-types',
    name: pkg.name,
    version: pkg.version,
    'js-types-syntax': 'typescript',
    'description-markup': 'markdown',
    contributions: {
      html: {
        elements: htmlElements,
      },
      css: {
        properties: cssProperties,
      },
    },
  }
}

/**
 * Format JSX prop members for a single custom element.
 */
function renderElementPropsInterface(el) {
  const ifaceName = `${tagNameToPascal(el.tagName)}Props`
  const lines = [`export interface ${ifaceName} extends MaterialJSXElementProps {`]
  const emittedProps = new Set()

  for (const attr of el.attributes) {
    const propType = cemTypeToJsxType(attr.type?.text)
    const key = isValidIdentifier(attr.name) ? attr.name : `'${attr.name}'`
    if (!emittedProps.has(attr.name)) {
      lines.push(`  ${key}?: ${propType};`)
      emittedProps.add(attr.name)
    }
    if (attr.fieldName && attr.fieldName !== attr.name && isValidIdentifier(attr.fieldName) && !emittedProps.has(attr.fieldName)) {
      lines.push(`  ${attr.fieldName}?: ${propType};`)
      emittedProps.add(attr.fieldName)
    }
  }

  for (const ev of el.events) {
    const handlerName = eventNameToHandler(ev.name)
    if (isValidIdentifier(handlerName) && !emittedProps.has(handlerName)) {
      lines.push(`  ${handlerName}?: (event: CustomEvent | Event) => void;`)
      emittedProps.add(handlerName)
    }
  }

  lines.push('}')
  return { ifaceName, code: lines.join('\n') }
}

/**
 * Build root jsx.d.ts declaring shared MaterialJSXElementProps, per-element props interfaces,
 * HTMLElementTagNameMap, and strict JSX.IntrinsicElements for all md-* elements.
 */
function buildJsxDts(elements) {
  const imports = elements.map((el) => {
    const alias = `${tagNameToPascal(el.tagName)}Element`
    return `import type { ${el.className} as ${alias} } from './${el.modulePath}';`
  })

  const propsInterfaces = elements.map((el) => renderElementPropsInterface(el))

  const tagMapEntries = elements.map((el) => {
    const alias = `${tagNameToPascal(el.tagName)}Element`
    return `    '${el.tagName}': ${alias};`
  })

  const jsxEntries = elements.map((el) => {
    const ifaceName = `${tagNameToPascal(el.tagName)}Props`
    return `    '${el.tagName}': ${ifaceName};`
  })

  return `// Auto-generated by scripts/generate-manifests.mjs. Do not edit manually.
${imports.join('\n')}

export interface MaterialJSXElementProps {
  id?: string;
  class?: string;
  className?: string;
  style?: string | Record<string, string | number | undefined>;
  slot?: string;
  part?: string;
  title?: string;
  hidden?: boolean;
  tabIndex?: number;
  tabindex?: number | string;
  role?: string;
  dir?: 'ltr' | 'rtl' | 'auto';
  lang?: string;
  draggable?: boolean;
  autofocus?: boolean;
  autoFocus?: boolean;
  contentEditable?: boolean | 'true' | 'false' | 'inherit' | 'plaintext-only';
  spellcheck?: boolean;
  inputMode?: string;
  inputmode?: string;
  popover?: '' | 'auto' | 'manual';
  children?: any;
  key?: string | number;
  ref?: any;
  onClick?: (event: MouseEvent) => void;
  onDblClick?: (event: MouseEvent) => void;
  onMouseDown?: (event: MouseEvent) => void;
  onMouseUp?: (event: MouseEvent) => void;
  onMouseEnter?: (event: MouseEvent) => void;
  onMouseLeave?: (event: MouseEvent) => void;
  onPointerDown?: (event: PointerEvent) => void;
  onPointerUp?: (event: PointerEvent) => void;
  onFocus?: (event: FocusEvent) => void;
  onBlur?: (event: FocusEvent) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  onKeyUp?: (event: KeyboardEvent) => void;
  onInput?: (event: Event) => void;
  onChange?: (event: Event) => void;
  [dataAttr: \`data-\${string}\`]: string | number | boolean | undefined;
  [ariaAttr: \`aria-\${string}\`]: string | number | boolean | undefined;
}

${propsInterfaces.map((p) => p.code).join('\n\n')}

declare global {
  interface HTMLElementTagNameMap {
${tagMapEntries.join('\n')}
  }

  namespace JSX {
    interface IntrinsicElements {
${jsxEntries.join('\n')}
    }
  }
}
`
}

/**
 * Append HTMLElementTagNameMap and JSX.IntrinsicElements global augmentation
 * to each individual element's .d.ts file.
 */
function augmentElementDtsFiles(elements, outDir) {
  for (const el of elements) {
    const dtsFile = path.join(outDir, el.dtsPath)
    if (!fs.existsSync(dtsFile)) continue

    const relToJsx = path.relative(path.dirname(dtsFile), path.join(outDir, 'jsx.d.ts')).replace(/\\/g, '/')
    const importPath = relToJsx.startsWith('.') ? relToJsx : `./${relToJsx}`
    const ifaceName = `${tagNameToPascal(el.tagName)}Props`

    const existing = fs.readFileSync(dtsFile, 'utf8')
    const augmentation = `
import type { ${ifaceName} } from '${importPath}';

declare global {
  interface HTMLElementTagNameMap {
    '${el.tagName}': ${el.className};
  }
  namespace JSX {
    interface IntrinsicElements {
      '${el.tagName}': ${ifaceName};
    }
  }
}
`
    fs.writeFileSync(dtsFile, existing.trimEnd() + '\n' + augmentation)
  }
}

/**
 * Create a clean shadow directory containing symlinks to library .js files,
 * jsconfig.json, package.json, and node_modules (no .d.ts files), so `tsc`
 * always compiles from .js sources and never hits TS5055 on existing .d.ts files.
 */
function createCleanShadowDir(rootDir) {
  const shadowDir = fs.mkdtempSync(path.join(os.tmpdir(), 'material-tsc-shadow-'))
  fs.symlinkSync(path.join(rootDir, 'node_modules'), path.join(shadowDir, 'node_modules'), 'dir')
  fs.symlinkSync(path.join(rootDir, 'jsconfig.json'), path.join(shadowDir, 'jsconfig.json'))
  fs.copyFileSync(path.join(rootDir, 'package.json'), path.join(shadowDir, 'package.json'))

  const jsFiles = walkFiles(rootDir, (p) => p.endsWith('.js'))
  for (const jsFile of jsFiles) {
    const rel = path.relative(rootDir, jsFile)
    const dest = path.join(shadowDir, rel)
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.symlinkSync(jsFile, dest)
  }
  return shadowDir
}

/**
 * Generate all manifests and TypeScript declaration files.
 *
 * @param {{ rootDir?: string, outDir?: string }} [options]
 */
export function generateManifests(options = {}) {
  const rootDir = path.resolve(options.rootDir ?? DEFAULT_ROOT_DIR)
  const outDir = path.resolve(options.outDir ?? rootDir)
  fs.mkdirSync(outDir, { recursive: true })

  const tscBin = path.join(rootDir, 'node_modules', '.bin', 'tsc')
  const cemBin = path.join(rootDir, 'node_modules', '.bin', 'cem')

  const shadowDir = createCleanShadowDir(rootDir)
  try {
    // 1. Remove any stale .d.ts files in outDir before emitting fresh ones
    for (const existingDts of walkFiles(outDir, (p) => p.endsWith('.d.ts'))) {
      fs.rmSync(existingDts, { force: true })
    }

    // 2. Emit .d.ts declarations for all library JS modules via tsc from clean shadowDir
    const tscArgs = ['-p', path.join(shadowDir, 'jsconfig.json'), '--rootDir', shadowDir, '--outDir', outDir]
    try {
      execFileSync(tscBin, tscArgs, { cwd: shadowDir, stdio: 'pipe' })
    } catch (err) {
      const output = [err.stdout?.toString(), err.stderr?.toString()].filter(Boolean).join('\n')
      throw new Error(`tsc declaration emit failed:\n${output}`)
    }

    // 3. Run @custom-elements-manifest/analyzer inside shadowDir so rootDir/package.json is never mutated
    const cemArgs = [
      'analyze',
      '--litelement',
      '--globs',
      '**/*.js',
      '--exclude',
      'node_modules/**',
      'dist/**',
      'tests/**',
      'demo/**',
      'docs/**',
      'scripts/**',
      'all.js',
      'common.js',
      '**/*.d.ts',
      '--outdir',
      '.',
    ]
    execFileSync(cemBin, cemArgs, { cwd: shadowDir, stdio: 'pipe' })

    const rawManifestPath = path.join(shadowDir, 'custom-elements.json')
    const manifest = JSON.parse(fs.readFileSync(rawManifestPath, 'utf8'))

    // 4. Post-process CEM with resolved typedefs from emitted .d.ts files
    const typedefs = collectTypedefsFromDts(outDir)
    postProcessManifest(manifest, rootDir, typedefs)

    const elements = collectCustomElements(manifest)
    const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'))

    // 5. Write custom-elements.json
    fs.writeFileSync(path.join(outDir, 'custom-elements.json'), JSON.stringify(manifest, null, 2) + '\n')

    // 6. Write vscode.html-custom-data.json
    const vsCodeData = buildVsCodeCustomData(elements)
    fs.writeFileSync(path.join(outDir, 'vscode.html-custom-data.json'), JSON.stringify(vsCodeData, null, 2) + '\n')

    // 7. Write web-types.json
    const webTypes = buildWebTypes(elements, pkg)
    fs.writeFileSync(path.join(outDir, 'web-types.json'), JSON.stringify(webTypes, null, 2) + '\n')

    // 8. Write jsx.d.ts and augment per-element .d.ts files + all.d.ts
    const jsxDts = buildJsxDts(elements)
    fs.writeFileSync(path.join(outDir, 'jsx.d.ts'), jsxDts)
    augmentElementDtsFiles(elements, outDir)

    const allDtsPath = path.join(outDir, 'all.d.ts')
    if (fs.existsSync(allDtsPath)) {
      const allDts = fs.readFileSync(allDtsPath, 'utf8')
      if (!allDts.includes('./jsx.d.ts')) {
        fs.writeFileSync(allDtsPath, allDts.trimEnd() + "\nimport './jsx.d.ts';\n")
      }
    }

    return { manifest, elements, vsCodeData, webTypes }
  } finally {
    fs.rmSync(shadowDir, { recursive: true, force: true })
  }
}

// CLI entry point
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const outDirIdx = process.argv.indexOf('--out-dir')
  const outDir = outDirIdx !== -1 ? process.argv[outDirIdx + 1] : undefined
  const { elements } = generateManifests({ outDir })
  console.log(`Generated manifests and declarations for ${elements.length} custom elements.`)
}
