/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */

import { existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, isAbsolute, join, normalize, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
export const REPO_ROOT = resolve(__dirname, '..')

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
}

export function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_BIN,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean)
  return candidates.find((p) => existsSync(p)) ?? null
}

function buildTestHarnessHtml(hasLocalLit) {
  const importMap = hasLocalLit
    ? {
        imports: {
          lit: '/node_modules/lit/index.js',
          'lit/': '/node_modules/lit/',
          '@lit/reactive-element': '/node_modules/@lit/reactive-element/reactive-element.js',
          '@lit/reactive-element/': '/node_modules/@lit/reactive-element/',
          'lit-element/lit-element.js': '/node_modules/lit-element/lit-element.js',
          'lit-html': '/node_modules/lit-html/lit-html.js',
          'lit-html/': '/node_modules/lit-html/',
          'material/': '/',
        },
      }
    : {
        imports: {
          lit: 'https://cdn.jsdelivr.net/npm/lit@3/index.js',
          'lit/': 'https://cdn.jsdelivr.net/npm/lit@3/',
          '@lit/reactive-element': 'https://cdn.jsdelivr.net/npm/@lit/reactive-element@2/reactive-element.js',
          '@lit/reactive-element/': 'https://cdn.jsdelivr.net/npm/@lit/reactive-element@2/',
          'lit-element/lit-element.js': 'https://cdn.jsdelivr.net/npm/lit-element@4/lit-element.js',
          'lit-html': 'https://cdn.jsdelivr.net/npm/lit-html@3/lit-html.js',
          'lit-html/': 'https://cdn.jsdelivr.net/npm/lit-html@3/',
          'material/': '/',
        },
      }

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>FAB Menu Test Harness</title>
    <link rel="stylesheet" href="/demo/css/styles.css" />
    <script type="importmap">${JSON.stringify(importMap)}</script>
  </head>
  <body>
    <main id="fixture"></main>
    <script type="module">
      import '/buttons/fab-menu.js'
      import '/icon/icon.js'
      window.__FAB_MENU_READY__ = true
    </script>
  </body>
</html>`
}

export async function startServer() {
  const hasLocalLit = existsSync(join(REPO_ROOT, 'node_modules', 'lit', 'index.js'))
  const harnessHtml = buildTestHarnessHtml(hasLocalLit)

  const server = createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1')
    if (url.pathname === '/__test_harness__.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(harnessHtml)
      return
    }

    let decodedPath
    try {
      decodedPath = decodeURIComponent(url.pathname)
    } catch {
      res.writeHead(400)
      res.end('Bad request')
      return
    }

    const safeRel = normalize(decodedPath).replace(/^(\.\.(\/|\\|$))+/, '')
    const filePath = resolve(REPO_ROOT, '.' + safeRel)
    const relFromRoot = relative(REPO_ROOT, filePath)
    if (
      relFromRoot.startsWith('..') ||
      isAbsolute(relFromRoot) ||
      !existsSync(filePath) ||
      statSync(filePath).isDirectory()
    ) {
      res.writeHead(404)
      res.end('Not found')
      return
    }

    const mime = MIME_TYPES[extname(filePath).toLowerCase()] || 'application/octet-stream'
    res.writeHead(200, { 'Content-Type': mime })
    res.end(readFileSync(filePath))
  })

  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const { port } = server.address()
  return { server, baseUrl: `http://127.0.0.1:${port}` }
}

export class CdpSession {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl)
    this.nextId = 1
    this.pending = new Map()
    this.listeners = new Map()
  }

  async connect() {
    await new Promise((resolveConn, rejectConn) => {
      this.ws.addEventListener('open', resolveConn, { once: true })
      this.ws.addEventListener('error', rejectConn, { once: true })
    })
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data))
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve: res, reject: rej } = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        if (msg.error) rej(new Error(msg.error.message))
        else res(msg.result)
      } else if (msg.method && this.listeners.has(msg.method)) {
        for (const fn of this.listeners.get(msg.method)) fn(msg)
      }
    })
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set())
    this.listeners.get(method).add(fn)
  }

  send(method, params = {}, sessionId = undefined) {
    const id = this.nextId++
    const payload = sessionId ? { id, method, params, sessionId } : { id, method, params }
    return new Promise((res, rej) => {
      this.pending.set(id, { resolve: res, reject: rej })
      this.ws.send(JSON.stringify(payload))
    })
  }

  async evaluate(sessionId, expression) {
    const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId)
    if (res.exceptionDetails) {
      const desc = res.exceptionDetails.exception?.description || res.exceptionDetails.text
      throw new Error(`Browser evaluation error: ${desc}`)
    }
    return res.result?.value
  }

  close() {
    try {
      this.ws.close()
    } catch {
      // ignore
    }
  }
}
