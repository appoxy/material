/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '..')

function findBrowserBinary() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
  ].filter(Boolean)
  return candidates.find((p) => fs.existsSync(p)) || null
}

test('Live headless browser audit: demo/scroll-field-demo.html renders cleanly with zero console/page errors', async (t) => {
  const browserBin = findBrowserBinary()
  if (!browserBin || typeof WebSocket !== 'function') {
    t.skip('No headless Chromium binary or native WebSocket available')
    return
  }

  const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.jpeg': 'image/jpeg',
    '.jpg': 'image/jpeg',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
  }

  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url, 'http://127.0.0.1')
    const safeRel = path.normalize(decodeURIComponent(reqUrl.pathname)).replace(/^(\.\.(\/|\\|$))+/, '')
    const filePath = path.join(repoRoot, safeRel)
    if (!filePath.startsWith(repoRoot) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404)
      res.end('Not found')
      return
    }
    const ext = path.extname(filePath).toLowerCase()
    res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' })
    fs.createReadStream(filePath).pipe(res)
  })

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'md-scroll-field-cdp-'))

  const proc = spawn(
    browserBin,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  )

  let ws = null
  try {
    const browserWsUrl = await new Promise((resolve, reject) => {
      let stderr = ''
      const timer = setTimeout(() => reject(new Error(`Timed out waiting for DevTools WS: ${stderr}`)), 10000)
      proc.stderr.on('data', (chunk) => {
        stderr += chunk.toString()
        const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/)
        if (match) {
          clearTimeout(timer)
          resolve(match[1])
        }
      })
      proc.once('exit', (code) => {
        clearTimeout(timer)
        reject(new Error(`Browser exited early with code ${code}`))
      })
    })

    ws = new WebSocket(browserWsUrl)
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true })
      ws.addEventListener('error', reject, { once: true })
    })

    let nextId = 1
    const pending = new Map()
    const exceptions = []
    const consoleErrors = []
    let resolveLoad = null
    const loadPromise = new Promise((resolve) => {
      resolveLoad = resolve
    })

    ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(String(evt.data))
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id)
        pending.delete(msg.id)
        if (msg.error) reject(new Error(msg.error.message))
        else resolve(msg.result)
      } else if (msg.method === 'Page.loadEventFired') {
        resolveLoad?.()
      } else if (msg.method === 'Runtime.exceptionThrown') {
        exceptions.push(msg.params.exceptionDetails?.text || 'Uncaught exception')
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '))
      }
    })

    const send = (method, params = {}, sessionId = undefined) =>
      new Promise((resolve, reject) => {
        const id = nextId++
        pending.set(id, { resolve, reject })
        ws.send(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params }))
      })

    const { targetInfos } = await send('Target.getTargets')
    const pageTarget = targetInfos.find((ti) => ti.type === 'page')
    const { sessionId } = await send('Target.attachToTarget', { targetId: pageTarget.targetId, flatten: true })

    await send('Page.enable', {}, sessionId)
    await send('Runtime.enable', {}, sessionId)
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/demo/scroll-field-demo.html` }, sessionId)
    await loadPromise

    const evalResult = await send(
      'Runtime.evaluate',
      {
        awaitPromise: true,
        returnByValue: true,
        expression: `(async () => {
          await customElements.whenDefined('md-scroll-field')
          await customElements.whenDefined('md-scroll-field-group')
          const fields = [...document.querySelectorAll('md-scroll-field')]
          await Promise.all(fields.map((f) => f.updateComplete))

          const s12 = document.getElementById('size-1-2')
          const s3 = document.getElementById('size-3')
          const s4 = document.getElementById('size-4')
          const weight = document.getElementById('weight-value')
          const widths = [s12, s3, s4].map((el) => Math.round(el.shadowRoot.querySelector('.spinbutton').getBoundingClientRect().width))
          const height = Math.round(s12.shadowRoot.querySelector('.spinbutton').getBoundingClientRect().height)

          // Verify virtual-windowed fields (#size-3: 360 slots, #weight-value: 381 slots) keep scroller height & alignment
          const inspectWindowed = (el) => {
            const scroller = el.shadowRoot.querySelector('.scroller')
            const indRect = el.shadowRoot.querySelector('.selection-indicator').getBoundingClientRect()
            const selRect = el.shadowRoot.querySelector('.wheel-item.selected').getBoundingClientRect()
            const centerDelta = Math.abs((selRect.top + selRect.bottom) / 2 - (indRect.top + indRect.bottom) / 2)
            return {
              clientHeight: scroller.clientHeight,
              scrollTop: Math.round(scroller.scrollTop),
              expectedScrollTop: el.canonicalSlot * 48,
              centerDelta: Math.round(centerDelta),
            }
          }
          const s3Windowed = inspectWindowed(s3)
          const weightWindowed = inspectWindowed(weight)

          // Test 0-9999 cross-window jumps (End key + commitEditing) in real Chromium
          const hugeField = document.createElement('md-scroll-field')
          hugeField.setAttribute('size', '4')
          hugeField.setAttribute('min', '0')
          hugeField.setAttribute('max', '9999')
          hugeField.setAttribute('value', '0')
          document.body.appendChild(hugeField)
          await hugeField.updateComplete
          const hugeInitialHeight = hugeField.shadowRoot.querySelector('.scroller').clientHeight
          hugeField.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
          await hugeField.updateComplete
          await new Promise((r) => setTimeout(r, 60))
          const hugeAfterEnd = {
            value: hugeField.value,
            clientHeight: hugeField.shadowRoot.querySelector('.scroller').clientHeight,
            scrollTop: Math.round(hugeField.shadowRoot.querySelector('.scroller').scrollTop),
          }
          hugeField.startEditing('5000')
          await hugeField.updateComplete
          hugeField.commitEditing()
          await hugeField.updateComplete
          await new Promise((r) => setTimeout(r, 60))
          const hugeAfterEdit = {
            value: hugeField.value,
            scrollTop: Math.round(hugeField.shadowRoot.querySelector('.scroller').scrollTop),
          }
          hugeField.remove()

          // Test virtual-windowed looping recenter on native scroll & drag release in copy 0 (0-999, totalSlots=3000)
          const bigLoop = document.createElement('md-scroll-field')
          bigLoop.setAttribute('size', '3')
          bigLoop.setAttribute('min', '0')
          bigLoop.setAttribute('max', '999')
          bigLoop.setAttribute('value', '500')
          bigLoop.setAttribute('loop', '')
          document.body.appendChild(bigLoop)
          await bigLoop.updateComplete
          await new Promise((r) => setTimeout(r, 60))
          const bigLoopScroller = bigLoop.shadowRoot.querySelector('.scroller')
          // Simulate native scroll landing in copy 0 at slot 499
          bigLoop._windowCenterSlot = 499
          await bigLoop.updateComplete
          bigLoopScroller.style.scrollBehavior = 'auto'
          bigLoopScroller.scrollTop = 499 * 48
          bigLoop._onScrollerScroll()
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
          await bigLoop.updateComplete
          await new Promise((r) => setTimeout(r, 60))
          const bigLoopAfterNativeScroll = {
            value: bigLoop.value,
            scrollTop: Math.round(bigLoopScroller.scrollTop),
            expectedScrollTop: 1499 * 48,
          }
          // Simulate mouse drag release in copy 0 at slot 50 with sub-pixel offset
          bigLoop._windowCenterSlot = 50
          await bigLoop.updateComplete
          bigLoop._onPointerDown({ pointerType: 'mouse', button: 0, pointerId: 11, clientY: 100 })
          bigLoop._onPointerMove({ pointerId: 11, clientY: 80 })
          bigLoopScroller.scrollTop = 50 * 48 + 18
          bigLoop._onPointerUp({ pointerId: 11 })
          await bigLoop.updateComplete
          await new Promise((r) => setTimeout(r, 60))
          const bigLoopAfterDragRelease = {
            value: bigLoop.value,
            scrollTop: Math.round(bigLoopScroller.scrollTop),
            expectedScrollTop: 1050 * 48,
          }
          bigLoop.remove()

          // Verify ARIA spinbutton in real Shadow DOM
          const spin = s12.shadowRoot.querySelector('[role="spinbutton"]')
          const ariaNow = spin.getAttribute('aria-valuenow')
          const ariaText = spin.getAttribute('aria-valuetext')

          // Test consecutive loop wrap-around steps in browser (00 -> 59 -> 58 without reverse spin)
          const loopWheel = document.getElementById('loop-wheel')
          loopWheel.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
          await loopWheel.updateComplete
          const wrappedVal = loopWheel.value
          const firstStepTop = loopWheel._programmaticTargetTop
          loopWheel.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
          await loopWheel.updateComplete
          const secondWrappedVal = loopWheel.value
          const secondStepTop = loopWheel._programmaticTargetTop

          // Test --md-scroll-field-visible-items: 5 padding centering and required empty aria omission
          const customField = document.createElement('md-scroll-field')
          customField.setAttribute('min', '10')
          customField.setAttribute('max', '50')
          customField.setAttribute('suffix', 'spm')
          customField.setAttribute('required', '')
          customField.value = ''
          customField.style.setProperty('--md-scroll-field-visible-items', '5')
          document.body.appendChild(customField)
          await customField.updateComplete
          const customSpin = customField.shadowRoot.querySelector('[role="spinbutton"]')
          const customScroller = customField.shadowRoot.querySelector('.scroller')
          const customHeight = Math.round(customSpin.getBoundingClientRect().height)
          const customPadTop = Math.round(parseFloat(getComputedStyle(customScroller).paddingTop))
          const emptyHasAriaNow = customSpin.hasAttribute('aria-valuenow')
          const emptyHasAriaText = customSpin.hasAttribute('aria-valuetext')
          const emptyValueAsNumberIsNaN = Number.isNaN(customField.valueAsNumber)
          customField.remove()

          // Test direct text input commit and cancel in browser
          const cadence = document.getElementById('form-cadence')
          cadence.shadowRoot.querySelector('.wheel-item.selected').click()
          await cadence.updateComplete
          const inputEl = cadence.shadowRoot.querySelector('input.direct-input')
          const openedEditor = Boolean(inputEl)
          inputEl.value = '184'
          inputEl.dispatchEvent(new Event('input', { bubbles: true }))
          inputEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
          await cadence.updateComplete
          const afterCommit = cadence.value

          cadence.startEditing('999')
          await cadence.updateComplete
          cadence.shadowRoot.querySelector('input.direct-input').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
          await cadence.updateComplete
          const afterCancel = cadence.value

          // Test long-distance smooth scroll via End key without mid-flight value overwrite
          let endEvents = 0
          s12.addEventListener('input', () => endEvents++)
          s12.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
          await new Promise((r) => setTimeout(r, 400))
          const afterEndJump = s12.value

          // Test native FormData participation
          const formVal = new FormData(document.getElementById('demo-form')).get('cadence')

          return {
            count: fields.length,
            widths,
            height,
            s3Windowed,
            weightWindowed,
            hugeInitialHeight,
            hugeAfterEnd,
            hugeAfterEdit,
            bigLoopAfterNativeScroll,
            bigLoopAfterDragRelease,
            ariaNow,
            ariaText,
            wrappedVal,
            secondWrappedVal,
            firstStepTop,
            secondStepTop,
            customHeight,
            customPadTop,
            emptyHasAriaNow,
            emptyHasAriaText,
            emptyValueAsNumberIsNaN,
            openedEditor,
            afterCommit,
            afterCancel,
            afterEndJump,
            endEvents,
            formVal,
          }
        })()`,
      },
      sessionId,
    )

    assert.deepEqual(exceptions, [], `Unexpected page exceptions: ${exceptions.join('; ')}`)
    assert.deepEqual(consoleErrors, [], `Unexpected console errors: ${consoleErrors.join('; ')}`)

    assert.equal(evalResult.exceptionDetails, undefined, JSON.stringify(evalResult.exceptionDetails))
    const data = evalResult.result.value
    assert.ok(data.count >= 14, `Expected >= 14 fields, got ${data.count}`)
    assert.deepEqual(data.widths, [88, 116, 144])
    assert.equal(data.height, 144)
    assert.equal(data.s3Windowed.clientHeight, 144)
    assert.equal(data.s3Windowed.scrollTop, data.s3Windowed.expectedScrollTop)
    assert.ok(
      data.s3Windowed.centerDelta <= 2,
      `Expected #size-3 selected item centered, delta=${data.s3Windowed.centerDelta}`,
    )
    assert.equal(data.weightWindowed.clientHeight, 144)
    assert.equal(data.weightWindowed.scrollTop, data.weightWindowed.expectedScrollTop)
    assert.ok(
      data.weightWindowed.centerDelta <= 2,
      `Expected #weight-value selected item centered, delta=${data.weightWindowed.centerDelta}`,
    )
    assert.equal(data.hugeInitialHeight, 144)
    assert.equal(data.hugeAfterEnd.value, '9999')
    assert.equal(data.hugeAfterEnd.clientHeight, 144)
    assert.equal(data.hugeAfterEnd.scrollTop, 9999 * 48)
    assert.equal(data.hugeAfterEdit.value, '5000')
    assert.equal(data.hugeAfterEdit.scrollTop, 5000 * 48)
    assert.equal(data.bigLoopAfterNativeScroll.value, '499')
    assert.equal(data.bigLoopAfterNativeScroll.scrollTop, data.bigLoopAfterNativeScroll.expectedScrollTop)
    assert.equal(data.bigLoopAfterDragRelease.value, '50')
    assert.equal(data.bigLoopAfterDragRelease.scrollTop, data.bigLoopAfterDragRelease.expectedScrollTop)
    assert.equal(data.ariaNow, '7')
    assert.equal(data.ariaText, '07')
    assert.equal(data.wrappedVal, '59')
    assert.equal(data.secondWrappedVal, '58')
    assert.equal(data.secondStepTop, data.firstStepTop - 48)
    assert.equal(data.customHeight, 240)
    assert.equal(data.customPadTop, 96)
    assert.equal(data.emptyHasAriaNow, false)
    assert.equal(data.emptyHasAriaText, false)
    assert.equal(data.emptyValueAsNumberIsNaN, true)
    assert.equal(data.openedEditor, true)
    assert.equal(data.afterCommit, '184')
    assert.equal(data.afterCancel, '184')
    assert.equal(data.afterEndJump, '59')
    assert.equal(data.endEvents, 1)
    assert.equal(data.formVal, '184')
  } finally {
    try {
      ws?.close()
    } catch {}
    proc.kill()
    server.closeAllConnections?.()
    await new Promise((resolve) => server.close(resolve))
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true })
    } catch {}
  }
})
