/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { describe, it } from 'node:test'
import { findBrowserExecutable } from './fab-menu-harness.js'

globalThis.customElements ??= {
  registry: new Map(),
  define(name, ctor) {
    void ctor.observedAttributes
    this.registry.set(name, ctor)
  },
  get(name) {
    return this.registry.get(name)
  },
}

const { internals } = await import('../labs/behaviors/element-internals.js')
const { onReportValidity } = await import('../labs/behaviors/on-report-validity.js')
const { TextField } = await import('../text/text-field.js')
const { Select } = await import('../select/select.js')

const rootDir = path.resolve(import.meta.dirname, '..')

/**
 * Attaches a controllable mock ElementInternals to an element instance for Node unit tests.
 */
function attachMockInternals(el, { valid = true, willValidate = true, validationMessage = '', form = null } = {}) {
  const state = {
    valid,
    willValidate,
    validationMessage,
    form,
    formValues: [],
    checkValidityCalls: 0,
  }
  const mockInternals = {
    get form() {
      return state.form
    },
    get validity() {
      return { valid: state.valid, customError: Boolean(state.customError) }
    },
    get validationMessage() {
      return state.validationMessage
    },
    get willValidate() {
      return state.willValidate
    },
    setFormValue(value) {
      state.formValues.push(value)
    },
    setValidity(flags, message) {
      const hasInvalidFlag = Object.values(flags ?? {}).some(Boolean)
      state.customError = Boolean(flags?.customError)
      state.valid = !hasInvalidFlag
      state.validationMessage = state.valid ? '' : (message ?? '')
    },
    checkValidity() {
      state.checkValidityCalls++
      return !state.willValidate || state.valid
    },
    reportValidity() {
      if (!state.valid) {
        const invalidEvent = {
          type: 'invalid',
          isTrusted: true,
          defaultPrevented: false,
          preventDefault() {
            this.defaultPrevented = true
          },
        }
        el[onReportValidity](invalidEvent)
      }
      return state.valid
    },
  }
  Object.defineProperty(el, internals, {
    configurable: true,
    get: () => mockInternals,
  })
  el.focus = () => {}
  el.scheduleUpdate = () => {}
  return { state, mockInternals }
}

function makeInvalidEvent() {
  return {
    type: 'invalid',
    isTrusted: true,
    defaultPrevented: false,
    preventDefault() {
      this.defaultPrevented = true
    },
  }
}

function makeKeyEvent(overrides = {}) {
  let prevented = Boolean(overrides.defaultPrevented)
  return {
    key: 'Enter',
    keyCode: 13,
    isComposing: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    ...overrides,
    get defaultPrevented() {
      return prevented
    },
    preventDefault() {
      prevented = true
    },
  }
}

describe('form error recovery and Enter submission (unit)', () => {
  it('clears TextField nativeError on valid input and updates nativeErrorText during partial edits', () => {
    const field = new TextField()
    const { state } = attachMockInternals(field, {
      valid: false,
      validationMessage: 'Please fill out this field.',
    })
    let reannounceCount = 0
    field.renderRoot = {
      querySelector(sel) {
        if (sel === '.field') {
          return {
            reannounceError() {
              reannounceCount++
            },
          }
        }
        return null
      },
    }

    // Untouched invalid partial edit must NOT activate nativeError
    state.validationMessage = 'Please lengthen this text to 4 characters or more.'
    field.handleInput({ target: { value: 'ab' } })
    assert.equal(field.nativeError, false)
    assert.equal(field.nativeErrorText, '')

    // Simulate reportValidity() reporting an invalid event
    state.valid = false
    state.validationMessage = 'Please fill out this field.'
    field.value = ''
    // Trigger mixinOnReportValidity private reporting via reportValidity + constructor-equivalent path:
    // Since isServer is true in Node, exercise reportValidity when valid vs privateCallOnReportValidity via reportValidity flow:
    // Simulate reported invalid state through a custom invalid dispatch helper on the prototype.
    const reportInvalidSym = Object.getOwnPropertySymbols(Object.getPrototypeOf(Object.getPrototypeOf(field))).find(
      (s) => s.description === 'privateCallOnReportValidity',
    )
    assert.ok(reportInvalidSym, 'expected privateCallOnReportValidity symbol on OnReportValidityElement')

    field[reportInvalidSym](makeInvalidEvent())
    assert.equal(field.nativeError, true)
    assert.equal(field.nativeErrorText, 'Please fill out this field.')
    assert.equal(reannounceCount, 0)

    // Reporting again with the same message reannounces the error while nativeError is true
    field[reportInvalidSym](makeInvalidEvent())
    assert.equal(reannounceCount, 1)

    // Partial edit that remains invalid updates nativeErrorText live without invoking checkValidity()
    state.valid = false
    state.validationMessage = 'Please lengthen this text to 4 characters or more.'
    field.handleInput({ target: { value: 'ab' } })
    assert.equal(field.nativeError, true)
    assert.equal(field.nativeErrorText, 'Please lengthen this text to 4 characters or more.')
    assert.equal(state.checkValidityCalls, 0, 'requestUpdate must not call checkValidity() while invalid')

    // Valid edit immediately clears nativeError and nativeErrorText without reannouncing
    state.valid = true
    state.validationMessage = ''
    field.handleInput({ target: { value: 'abcd' } })
    assert.equal(field.nativeError, false)
    assert.equal(field.nativeErrorText, '')
    assert.equal(reannounceCount, 1)
    assert.equal(state.checkValidityCalls, 0)

    // Subsequent edit back to invalid does not show error until reported again
    state.valid = false
    state.validationMessage = 'Please fill out this field.'
    field.handleInput({ target: { value: '' } })
    assert.equal(field.nativeError, false)
    assert.equal(field.nativeErrorText, '')
  })

  it('clears reported errors on setCustomValidity("") and resets tracking on formResetCallback', () => {
    const field = new TextField()
    const { state } = attachMockInternals(field, {
      valid: false,
      validationMessage: 'Username already taken',
    })
    let reannounceCount = 0
    field.renderRoot = {
      querySelector(sel) {
        if (sel === '.field') {
          return {
            reannounceError() {
              reannounceCount++
            },
          }
        }
        return null
      },
    }

    const reportInvalidSym = Object.getOwnPropertySymbols(Object.getPrototypeOf(Object.getPrototypeOf(field))).find(
      (s) => s.description === 'privateCallOnReportValidity',
    )

    field[reportInvalidSym](makeInvalidEvent())
    assert.equal(field.nativeError, true)
    assert.equal(field.nativeErrorText, 'Username already taken')

    // Clearing custom validity makes validity.valid true and clears nativeError immediately
    state.valid = true
    state.validationMessage = ''
    field.setCustomValidity('')
    assert.equal(field.nativeError, false)
    assert.equal(field.nativeErrorText, '')
    assert.equal(reannounceCount, 0)
    assert.equal(state.checkValidityCalls, 0, 'setCustomValidity must not call checkValidity()')

    // Becoming barred from constraint validation (!willValidate) also clears reported nativeError
    state.valid = false
    state.willValidate = true
    state.validationMessage = 'Please fill out this field.'
    field[reportInvalidSym](makeInvalidEvent())
    assert.equal(field.nativeError, true)
    state.willValidate = false
    field.disabled = true
    assert.equal(field.nativeError, false)
    assert.equal(field.nativeErrorText, '')
    field.disabled = false
    state.willValidate = true

    // Preserves custom error / errorText properties when nativeError clears
    field.error = true
    field.errorText = 'Custom error override'
    state.valid = false
    state.validationMessage = 'Native error'
    field[reportInvalidSym](makeInvalidEvent())
    assert.equal(field.hasError, true)
    assert.equal(field.getErrorText(), 'Custom error override')

    state.valid = true
    state.validationMessage = ''
    field.setCustomValidity('')
    assert.equal(field.nativeError, false)
    assert.equal(field.hasError, true)
    assert.equal(field.getErrorText(), 'Custom error override')

    // formResetCallback resets reported state and clears nativeError without reannouncing
    field.error = false
    field.errorText = ''
    state.valid = false
    state.validationMessage = 'Please fill out this field.'
    const prevReannounces = reannounceCount
    field[reportInvalidSym](makeInvalidEvent())
    assert.equal(field.nativeError, true)

    let reportCallsAfterReset = 0
    const origOnReport = field[onReportValidity].bind(field)
    field[onReportValidity] = (ev) => {
      reportCallsAfterReset++
      origOnReport(ev)
    }

    field.formResetCallback()
    assert.equal(field.nativeError, false)
    assert.equal(field.nativeErrorText, '')
    assert.equal(reannounceCount, prevReannounces)

    state.valid = true
    state.validationMessage = ''
    field.requestUpdate('value', '')
    assert.equal(reportCallsAfterReset, 0, 'formResetCallback should clear reported-invalid tracking')

    // Direct reset() also clears reported-invalid tracking even when the reset value remains invalid
    state.valid = false
    state.validationMessage = 'Please fill out this field.'
    field[reportInvalidSym](makeInvalidEvent())
    assert.equal(field.nativeError, true)
    reportCallsAfterReset = 0

    field.reset()
    assert.equal(field.nativeError, false)
    assert.equal(field.nativeErrorText, '')
    state.valid = true
    state.validationMessage = ''
    field.requestUpdate('value', '')
    assert.equal(reportCallsAfterReset, 0, 'direct reset() should clear reported-invalid tracking')
  })

  it('requests a value update in Select.updateValueAndDisplayText even when displayText is empty', () => {
    const select = new Select()
    const { state } = attachMockInternals(select, {
      valid: false,
      validationMessage: 'Please select an item in the list.',
    })
    let reannounceCount = 0
    const emptyOption = {
      selected: true,
      value: '',
      displayText: '',
      hasAttribute: (attr) => attr === 'selected',
    }
    const quietOption = {
      selected: false,
      value: 'quiet-mode',
      displayText: '', // intentionally empty displayText
      hasAttribute: () => false,
    }
    const items = [emptyOption, quietOption]

    select.renderRoot = {
      querySelector(sel) {
        if (sel === '.field') {
          return {
            reannounceError() {
              reannounceCount++
            },
          }
        }
        if (sel === 'md-menu') {
          return { items, updateComplete: Promise.resolve(true) }
        }
        return null
      },
    }

    const reportInvalidSym = Object.getOwnPropertySymbols(Object.getPrototypeOf(Object.getPrototypeOf(select))).find(
      (s) => s.description === 'privateCallOnReportValidity',
    )

    select.updateValueAndDisplayText()
    select[reportInvalidSym](makeInvalidEvent())
    assert.equal(select.nativeError, true)
    assert.equal(select.nativeErrorText, 'Please select an item in the list.')

    const requestedProps = []
    const origRequestUpdate = select.requestUpdate.bind(select)
    select.requestUpdate = (name, oldValue, options) => {
      requestedProps.push([name, oldValue])
      return origRequestUpdate(name, oldValue, options)
    }

    // Selecting an option with non-empty value but empty displayText must still requestUpdate('value', '')
    state.valid = true
    state.validationMessage = ''
    select.selectItem(quietOption)

    assert.equal(select.value, 'quiet-mode')
    assert.equal(select.displayText, '')
    assert.ok(
      requestedProps.some(([name, oldVal]) => name === 'value' && oldVal === ''),
      'expected requestUpdate("value", "") when internal VALUE changed',
    )
    assert.equal(select.nativeError, false)
    assert.equal(select.nativeErrorText, '')
    assert.equal(reannounceCount, 0)

    // reset() clears nativeError and reported-invalid tracking without reannouncing
    state.valid = false
    state.validationMessage = 'Please select an item in the list.'
    select[reportInvalidSym](makeInvalidEvent())
    assert.equal(select.nativeError, true)
    let selectReportCallsAfterReset = 0
    const origSelectOnReport = select[onReportValidity].bind(select)
    select[onReportValidity] = (ev) => {
      selectReportCallsAfterReset++
      origSelectOnReport(ev)
    }
    select.reset()
    assert.equal(select.nativeError, false)
    assert.equal(select.nativeErrorText, '')
    assert.equal(reannounceCount, 0)
    state.valid = true
    state.validationMessage = ''
    select.requestUpdate('value', '')
    assert.equal(selectReportCallsAfterReset, 0, 'Select.reset() should clear reported-invalid tracking')
  })

  it('binds @keydown on <input> only and follows HTML implicit submission rules for submitters and blocking fields', async () => {
    const textFieldSrc = fs.readFileSync(path.join(rootDir, 'text/text-field.js'), 'utf8')
    const textareaBlock = textFieldSrc.match(/<textarea[\s\S]*?<\/textarea>/)?.[0] ?? ''
    const inputBlock = textFieldSrc.match(/<input[\s\S]*?\/>/)?.[0] ?? ''
    assert.ok(textareaBlock.length > 0, 'expected <textarea> template in text-field.js')
    assert.ok(inputBlock.length > 0, 'expected <input> template in text-field.js')
    assert.ok(!textareaBlock.includes('@keydown'), '<textarea> must not bind @keydown')
    assert.ok(inputBlock.includes('@keydown=${this.handleKeydown}'), '<input> must bind @keydown=${this.handleKeydown}')

    const calls = []
    const clicks = []
    let candidates = []
    const mockForm = {
      id: '',
      isConnected: true,
      querySelectorAll() {
        return candidates
      },
      requestSubmit(submitter) {
        calls.push({ arg: submitter })
      },
    }

    const field = new TextField()
    attachMockInternals(field, { valid: true, form: mockForm })

    // 1. Form with no submitter and 1 blocking field (+ non-blocking fields) -> form.requestSubmit()
    candidates = [
      { localName: 'md-text-field', type: 'text', form: mockForm },
      { localName: 'md-text-field', type: 'textarea', form: mockForm },
      { localName: 'md-text-field', type: 'color', form: mockForm },
      { localName: 'input', type: 'hidden', form: mockForm },
      { localName: 'input', type: 'checkbox', form: mockForm },
    ]
    await field.handleKeydown(makeKeyEvent())
    assert.equal(calls.length, 1)
    assert.equal(calls[0].arg, undefined)

    // 2. Form with no submitter and >1 blocking fields -> must NOT implicitly submit
    candidates = [
      { localName: 'md-text-field', type: 'text', form: mockForm },
      { localName: 'md-text-field', type: 'email', form: mockForm },
    ]
    await field.handleKeydown(makeKeyEvent())
    assert.equal(calls.length, 1)

    candidates = [
      { localName: 'md-text-field', type: 'text', form: mockForm },
      { localName: 'input', type: 'password', form: mockForm },
    ]
    await field.handleKeydown(makeKeyEvent())
    assert.equal(calls.length, 1)

    // 3. Disconnected form -> must NOT submit
    mockForm.isConnected = false
    candidates = [{ localName: 'md-text-field', type: 'text', form: mockForm }]
    await field.handleKeydown(makeKeyEvent())
    assert.equal(calls.length, 1)
    mockForm.isConnected = true

    // 4. Native <button type="button"> ignored; native <button type="submit"> receives click()
    const cancelBtn = {
      localName: 'button',
      type: 'button',
      disabled: false,
      form: mockForm,
      click() {
        clicks.push(cancelBtn)
      },
    }
    const nativeSubmit = {
      localName: 'button',
      type: 'submit',
      disabled: false,
      form: mockForm,
      click() {
        clicks.push(nativeSubmit)
      },
    }
    candidates = [
      { localName: 'md-text-field', type: 'text', form: mockForm },
      { localName: 'md-text-field', type: 'password', form: mockForm },
      cancelBtn,
      nativeSubmit,
    ]
    await field.handleKeydown(makeKeyEvent())
    assert.deepEqual(clicks, [nativeSubmit])
    assert.equal(calls.length, 1)

    // 5. Enabled <md-button> (skipping link md-button) receives click()
    const linkMdBtn = {
      localName: 'md-button',
      type: 'submit',
      disabled: false,
      href: '/docs',
      form: mockForm,
      click() {
        clicks.push(linkMdBtn)
      },
    }
    const mdSubmit = {
      localName: 'md-button',
      type: 'submit',
      disabled: false,
      href: '',
      name: 'action',
      value: 'confirm',
      form: mockForm,
      click() {
        clicks.push(mdSubmit)
      },
    }
    candidates = [linkMdBtn, mdSubmit]
    await field.handleKeydown(makeKeyEvent())
    assert.deepEqual(clicks, [nativeSubmit, mdSubmit])

    // 6. Enabled <md-icon-button> receives click()
    const mdIconSubmit = {
      localName: 'md-icon-button',
      type: 'submit',
      disabled: false,
      href: '',
      name: '',
      value: '',
      form: mockForm,
      click() {
        clicks.push(mdIconSubmit)
      },
    }
    candidates = [mdIconSubmit]
    await field.handleKeydown(makeKeyEvent())
    assert.deepEqual(clicks, [nativeSubmit, mdSubmit, mdIconSubmit])

    // 7. Shadowed form.id (e.g. <input name="id">) uses getAttribute('id') instead of form.id
    let rootQueryCount = 0
    let shadowedFormAttrId = null
    const externalSubmit = {
      localName: 'button',
      type: 'submit',
      disabled: false,
      getAttribute(name) {
        return name === 'form' ? 'profile-form' : null
      },
      click() {
        clicks.push(externalSubmit)
      },
    }
    const shadowedForm = {
      id: { localName: 'input', name: 'id' }, // simulates HTMLFormElement named-property shadowing
      isConnected: true,
      getAttribute(name) {
        return name === 'id' ? shadowedFormAttrId : null
      },
      getRootNode() {
        return {
          querySelectorAll() {
            rootQueryCount++
            return [externalSubmit]
          },
        }
      },
      querySelectorAll() {
        return [{ localName: 'md-text-field', type: 'text', form: shadowedForm }]
      },
      requestSubmit(submitter) {
        calls.push({ arg: submitter })
      },
    }
    const shadowedField = new TextField()
    attachMockInternals(shadowedField, { valid: true, form: shadowedForm })
    await shadowedField.handleKeydown(makeKeyEvent())
    assert.equal(rootQueryCount, 0, 'form without id attribute must not scan root when form.id is shadowed')
    assert.equal(calls.length, 2)

    shadowedFormAttrId = 'profile-form'
    await shadowedField.handleKeydown(makeKeyEvent())
    assert.equal(rootQueryCount, 1, 'form with id attribute should scan root and match form="id" via getAttribute')
    assert.deepEqual(clicks, [nativeSubmit, mdSubmit, mdIconSubmit, externalSubmit])

    // 8. Cleared non-reflected JS properties (href='' / type='') override stale HTML attributes on md-button
    const clearedPropsBtn = {
      localName: 'md-button',
      href: '',
      type: '',
      disabled: false,
      form: mockForm,
      getAttribute(name) {
        if (name === 'href') return '/stale-link'
        if (name === 'type') return 'button'
        return null
      },
      click() {
        clicks.push(clearedPropsBtn)
      },
    }
    candidates = [clearedPropsBtn]
    await field.handleKeydown(makeKeyEvent())
    assert.deepEqual(clicks, [nativeSubmit, mdSubmit, mdIconSubmit, externalSubmit, clearedPropsBtn])
  })

  it('skips Enter submission for IME composition, modifiers, canceled events, excluded types, and disabled submitters', async () => {
    let submitCount = 0
    let candidates = []
    const mockForm = {
      querySelectorAll() {
        return candidates
      },
      requestSubmit() {
        submitCount++
      },
    }

    const field = new TextField()
    attachMockInternals(field, { valid: true, form: mockForm })

    // Non-Enter key
    await field.handleKeydown(makeKeyEvent({ key: 'a' }))
    // IME guards
    await field.handleKeydown(makeKeyEvent({ isComposing: true }))
    await field.handleKeydown(makeKeyEvent({ keyCode: 229 }))
    // Canceled event (already defaultPrevented)
    await field.handleKeydown(makeKeyEvent({ defaultPrevented: true }))
    // Canceled during bubble phase (after target-phase handleKeydown starts)
    const bubbleCanceledEvent = makeKeyEvent()
    const bubblePromise = field.handleKeydown(bubbleCanceledEvent)
    bubbleCanceledEvent.preventDefault()
    await bubblePromise
    // Modifier keys
    await field.handleKeydown(makeKeyEvent({ shiftKey: true }))
    await field.handleKeydown(makeKeyEvent({ ctrlKey: true }))
    await field.handleKeydown(makeKeyEvent({ metaKey: true }))
    await field.handleKeydown(makeKeyEvent({ altKey: true }))
    assert.equal(submitCount, 0)

    // Disabled field
    field.disabled = true
    await field.handleKeydown(makeKeyEvent())
    assert.equal(submitCount, 0)
    field.disabled = false

    // Excluded types: textarea and color
    field.type = 'textarea'
    await field.handleKeydown(makeKeyEvent())
    field.type = 'color'
    await field.handleKeydown(makeKeyEvent())
    assert.equal(submitCount, 0)
    field.type = 'text'

    // Disabled default submitter blocks implicit submission even when a second submit button is enabled
    candidates = [
      { localName: 'md-button', type: 'submit', disabled: true, href: '', form: mockForm },
      { localName: 'md-button', type: 'submit', disabled: false, href: '', form: mockForm },
    ]
    await field.handleKeydown(makeKeyEvent())
    assert.equal(submitCount, 0)

    // Native disabled default submitter also blocks implicit submission
    candidates = [{ localName: 'button', type: 'submit', disabled: true, form: mockForm }]
    await field.handleKeydown(makeKeyEvent())
    assert.equal(submitCount, 0)
  })
})

const CHROME_PATH = findBrowserExecutable()
const hasChrome = Boolean(CHROME_PATH) && typeof globalThis.WebSocket === 'function'

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
}

function startTestServer() {
  const testHtml = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <script type="importmap">
      {
        "imports": {
          "lit": "/node_modules/lit/index.js",
          "lit/": "/node_modules/lit/",
          "@lit/reactive-element": "/node_modules/@lit/reactive-element/reactive-element.js",
          "@lit/reactive-element/": "/node_modules/@lit/reactive-element/",
          "lit-element/": "/node_modules/lit-element/",
          "lit-html": "/node_modules/lit-html/lit-html.js",
          "lit-html/": "/node_modules/lit-html/"
        }
      }
    </script>
  </head>
  <body>
    <form id="demo-form">
      <md-text-field id="username" name="username" label="Username" required minlength="4"></md-text-field>
      <md-select id="plan" name="plan" label="Plan" required>
        <md-select-option value="" selected></md-select-option>
        <md-select-option id="opt-quiet" value="quiet"></md-select-option>
        <md-select-option id="opt-pro" value="pro"><div slot="headline">Pro</div></md-select-option>
      </md-select>
      <md-button id="submit-btn" name="intent" value="save">Save</md-button>
    </form>
    <script type="module">
      import '/text/text-field.js'
      import '/select/select.js'
      import '/select/select-option.js'
      import '/buttons/button.js'
      window.__modulesReady = true
    </script>
  </body>
</html>`

  const server = http.createServer((req, res) => {
    const urlPath = new URL(req.url, 'http://127.0.0.1').pathname
    if (urlPath === '/__test.html') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      res.end(testHtml)
      return
    }
    const safeRel = path.normalize(urlPath).replace(/^(\.\.(\/|\\|$))+/, '')
    const filePath = path.join(rootDir, safeRel)
    if (!filePath.startsWith(rootDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404)
      res.end('Not found')
      return
    }
    const ext = path.extname(filePath)
    res.writeHead(200, { 'content-type': MIME_TYPES[ext] ?? 'application/octet-stream' })
    res.end(fs.readFileSync(filePath))
  })

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port })
    })
  })
}

async function withChromiumPage(url, callback) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'md-chrome-test-'))
  const proc = spawn(
    CHROME_PATH,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--no-default-browser-check',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  )

  try {
    const wsUrl = await new Promise((resolve, reject) => {
      let stderr = ''
      const timer = setTimeout(() => reject(new Error(`Timed out waiting for Chrome DevTools: ${stderr}`)), 10000)
      proc.stderr.on('data', (chunk) => {
        stderr += chunk.toString()
        const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/)
        if (match) {
          clearTimeout(timer)
          resolve(match[1])
        }
      })
      proc.on('exit', (code) => {
        clearTimeout(timer)
        reject(new Error(`Chrome exited prematurely (${code}): ${stderr}`))
      })
    })

    const browserUrl = new URL(wsUrl)
    const targetsRes = await fetch(`http://${browserUrl.host}/json/list`)
    const targets = await targetsRes.json()
    const pageTarget = targets.find((t) => t.type === 'page')
    assert.ok(pageTarget?.webSocketDebuggerUrl, 'expected page DevTools WebSocket target')

    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl)
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true })
      ws.addEventListener('error', reject, { once: true })
    })

    let nextId = 1
    const sendCdp = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const id = nextId++
        const onMessage = (ev) => {
          const msg = JSON.parse(ev.data)
          if (msg.id === id) {
            ws.removeEventListener('message', onMessage)
            if (msg.error) reject(new Error(msg.error.message))
            else resolve(msg.result)
          }
        }
        ws.addEventListener('message', onMessage)
        ws.send(JSON.stringify({ id, method, params }))
      })

    const evaluate = async (expression) => {
      const evalRes = await sendCdp('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
      })
      if (evalRes.exceptionDetails) {
        throw new Error(evalRes.exceptionDetails.exception?.description ?? evalRes.exceptionDetails.text)
      }
      return evalRes.result.value
    }

    await sendCdp('Page.enable')
    const loaded = new Promise((resolve) => {
      const onMsg = (ev) => {
        const msg = JSON.parse(ev.data)
        if (msg.method === 'Page.loadEventFired') {
          ws.removeEventListener('message', onMsg)
          resolve()
        }
      }
      ws.addEventListener('message', onMsg)
    })
    await sendCdp('Page.navigate', { url })
    await loaded

    const result = await callback({ sendCdp, evaluate })
    await sendCdp('Browser.close').catch(() => {})
    ws.close()
    return result
  } finally {
    if (proc.exitCode === null) {
      const exited = new Promise((resolve) => proc.once('exit', resolve))
      proc.kill('SIGTERM')
      await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 500))])
      if (proc.exitCode === null) {
        proc.kill('SIGKILL')
        await exited
      }
    }
    await fs.promises.rm(userDataDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }).catch(() => {})
  }
}

describe('form error recovery and Enter submission (Chromium)', { skip: !hasChrome }, () => {
  it('clears reported errors in md-text-field and md-select and submits form on Enter in real DOM', async () => {
    const { server, port } = await startTestServer()
    try {
      const results = await withChromiumPage(`http://127.0.0.1:${port}/__test.html`, async ({ sendCdp, evaluate }) => {
        await evaluate(`
          (async () => {
            while (!window.__modulesReady) {
              await new Promise((r) => setTimeout(r, 10))
            }
            const form = document.getElementById('demo-form')
            const username = document.getElementById('username')
            const plan = document.getElementById('plan')
            const submitBtn = document.getElementById('submit-btn')
            await Promise.all([username.updateComplete, plan.updateComplete, submitBtn.updateComplete])

            window.__submissions = []
            form.addEventListener('submit', (e) => {
              e.preventDefault()
              window.__submissions.push({
                submitterId: e.submitter?.id ?? null,
                entries: Object.fromEntries(new FormData(form).entries()),
              })
            })
            username.focus()
          })()
        `)

        // 1. Untouched typing does not prematurely set nativeError
        await sendCdp('Input.insertText', { text: 'ab' })
        const untouchedNativeError = await evaluate(`
          (async () => {
            const username = document.getElementById('username')
            await username.updateComplete
            const err = username.nativeError
            username.reset()
            await username.updateComplete
            return err
          })()
        `)

        // 2. Report invalid on empty form
        const initial = await evaluate(`
          (async () => {
            const form = document.getElementById('demo-form')
            const username = document.getElementById('username')
            const plan = document.getElementById('plan')
            const valid = form.reportValidity()
            await Promise.all([username.updateComplete, plan.updateComplete])
            window.__spuriousInvalidEvents = 0
            username.addEventListener('invalid', () => {
              window.__spuriousInvalidEvents++
            })
            username.focus()
            return {
              valid,
              textFieldError: username.nativeError,
              textFieldMsg: username.nativeErrorText,
              selectError: plan.nativeError,
            }
          })()
        `)

        // 3. Real user partial edit updates nativeErrorText from valueMissing -> tooShort while keeping nativeError true
        await sendCdp('Input.insertText', { text: 'ab' })
        const partial = await evaluate(`
          (async () => {
            const username = document.getElementById('username')
            await username.updateComplete
            return {
              error: username.nativeError,
              msg: username.nativeErrorText,
              spuriousInvalidEvents: window.__spuriousInvalidEvents,
            }
          })()
        `)

        // 4. Completing valid text clears username.nativeError immediately even while sibling select is invalid
        await sendCdp('Input.insertText', { text: 'cd' })
        const afterValidInput = await evaluate(`
          (async () => {
            const username = document.getElementById('username')
            const plan = document.getElementById('plan')
            await username.updateComplete
            return {
              textFieldError: username.nativeError,
              textFieldMsg: username.nativeErrorText,
              siblingStillInvalid: plan.nativeError,
            }
          })()
        `)

        // 5. Real Enter key while sibling select is still invalid blocks submit and keeps username valid
        await sendCdp('Input.dispatchKeyEvent', {
          type: 'keyDown',
          key: 'Enter',
          code: 'Enter',
          windowsVirtualKeyCode: 13,
          nativeVirtualKeyCode: 13,
        })
        await sendCdp('Input.dispatchKeyEvent', {
          type: 'keyUp',
          key: 'Enter',
          code: 'Enter',
          windowsVirtualKeyCode: 13,
          nativeVirtualKeyCode: 13,
        })

        // 6. Select error clearing (both empty displayText option and headline option) + Enter guards
        const selectAndGuards = await evaluate(`
          (async () => {
            const username = document.getElementById('username')
            const plan = document.getElementById('plan')
            const optQuiet = document.getElementById('opt-quiet')
            const submitBtn = document.getElementById('submit-btn')
            const input = username.shadowRoot.querySelector('input')

            await new Promise((r) => setTimeout(r, 20))
            const submitsWhileSiblingInvalid = window.__submissions.length

            await optQuiet.updateComplete
            optQuiet.listItemRoot.click()
            await plan.updateComplete
            const clearedEmptyDisplaySelectError = plan.nativeError
            const quietPlanValue = plan.value

            plan.reset()
            await plan.updateComplete
            plan.reportValidity()
            await plan.updateComplete
            const reReportedSelectError = plan.nativeError
            plan.select('pro')
            await plan.updateComplete
            const clearedHeadlineSelectError = plan.nativeError

            // Enter guards: IME isComposing, keyCode 229, Shift+Enter, bubble-phase preventDefault, disabled submitter
            input.dispatchEvent(
              new KeyboardEvent('keydown', {
                key: 'Enter',
                isComposing: true,
                bubbles: true,
                composed: true,
                cancelable: true,
              }),
            )
            const evt229 = new KeyboardEvent('keydown', {
              key: 'Enter',
              bubbles: true,
              composed: true,
              cancelable: true,
            })
            Object.defineProperty(evt229, 'keyCode', { get: () => 229 })
            input.dispatchEvent(evt229)
            input.dispatchEvent(
              new KeyboardEvent('keydown', {
                key: 'Enter',
                shiftKey: true,
                bubbles: true,
                composed: true,
                cancelable: true,
              }),
            )
            const cancelEnter = (e) => {
              if (e.key === 'Enter') e.preventDefault()
            }
            username.addEventListener('keydown', cancelEnter)
            input.dispatchEvent(
              new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true, cancelable: true }),
            )
            await new Promise((r) => setTimeout(r, 20))
            username.removeEventListener('keydown', cancelEnter)

            submitBtn.disabled = true
            await submitBtn.updateComplete
            input.dispatchEvent(
              new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true, cancelable: true }),
            )
            await new Promise((r) => setTimeout(r, 20))
            const submitsAfterGuards = window.__submissions.length

            submitBtn.disabled = false
            await submitBtn.updateComplete

            // Canceling click on the default md-button submitter suppresses implicit submission
            window.__submitBtnClicks = 0
            const onBtnClick = () => {
              window.__submitBtnClicks++
            }
            submitBtn.addEventListener('click', onBtnClick)
            const cancelBtnClick = (e) => e.preventDefault()
            submitBtn.addEventListener('click', cancelBtnClick)
            input.dispatchEvent(
              new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true, cancelable: true }),
            )
            await new Promise((r) => setTimeout(r, 40))
            const clicksWhenCanceled = window.__submitBtnClicks
            const submitsWhenClickCanceled = window.__submissions.length
            submitBtn.removeEventListener('click', cancelBtnClick)

            username.focus()

            return {
              submitsWhileSiblingInvalid,
              clearedEmptyDisplaySelectError,
              quietPlanValue,
              reReportedSelectError,
              clearedHeadlineSelectError,
              submitsAfterGuards,
              clicksWhenCanceled,
              submitsWhenClickCanceled,
            }
          })()
        `)

        // 7. Press real Enter key with enabled md-button submitter -> clicks default button and submits form
        await sendCdp('Input.dispatchKeyEvent', {
          type: 'keyDown',
          key: 'Enter',
          code: 'Enter',
          windowsVirtualKeyCode: 13,
          nativeVirtualKeyCode: 13,
        })
        await sendCdp('Input.dispatchKeyEvent', {
          type: 'keyUp',
          key: 'Enter',
          code: 'Enter',
          windowsVirtualKeyCode: 13,
          nativeVirtualKeyCode: 13,
        })

        const specFollowup = await evaluate(`
          (async () => {
            await new Promise((r) => setTimeout(r, 40))
            const submissions = window.__submissions
            const submitBtnClicks = window.__submitBtnClicks

            // 8. Native <button type="submit"> receives click and honors click preventDefault()
            const nativeForm = document.createElement('form')
            const nativeField = document.createElement('md-text-field')
            nativeField.name = 'q'
            nativeField.value = 'hello'
            const nativeBtn = document.createElement('button')
            nativeBtn.id = 'native-submit'
            nativeBtn.type = 'submit'
            nativeBtn.textContent = 'Go'
            nativeForm.append(nativeField, nativeBtn)
            document.body.append(nativeForm)
            await nativeField.updateComplete

            let nativeBtnClicks = 0
            let nativeSubmits = 0
            let nativeSubmitterId = null
            nativeBtn.addEventListener('click', () => {
              nativeBtnClicks++
            })
            nativeForm.addEventListener('submit', (e) => {
              e.preventDefault()
              nativeSubmits++
              nativeSubmitterId = e.submitter?.id ?? null
            })
            const cancelNativeClick = (e) => e.preventDefault()
            nativeBtn.addEventListener('click', cancelNativeClick)
            nativeField.shadowRoot.querySelector('input').dispatchEvent(
              new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true, cancelable: true }),
            )
            await new Promise((r) => setTimeout(r, 30))
            const nativeSubmitsAfterCanceledClick = nativeSubmits
            nativeBtn.removeEventListener('click', cancelNativeClick)
            nativeField.shadowRoot.querySelector('input').dispatchEvent(
              new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true, cancelable: true }),
            )
            await new Promise((r) => setTimeout(r, 30))

            // 9. No-submitter form: 1 blocking field (+ non-blocking fields) submits; 2 blocking fields does NOT submit
            const noBtnForm = document.createElement('form')
            const soloField = document.createElement('md-text-field')
            soloField.name = 'search'
            soloField.value = 'cats'
            const hiddenInput = document.createElement('input')
            hiddenInput.type = 'hidden'
            hiddenInput.name = 'token'
            hiddenInput.value = 'xyz'
            const notesField = document.createElement('md-text-field')
            notesField.type = 'textarea'
            notesField.name = 'notes'
            noBtnForm.append(soloField, hiddenInput, notesField)
            document.body.append(noBtnForm)
            await Promise.all([soloField.updateComplete, notesField.updateComplete])

            let noBtnSubmits = 0
            noBtnForm.addEventListener('submit', (e) => {
              e.preventDefault()
              noBtnSubmits++
            })
            soloField.shadowRoot.querySelector('input').dispatchEvent(
              new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true, cancelable: true }),
            )
            await new Promise((r) => setTimeout(r, 30))
            const singleFieldNoBtnSubmits = noBtnSubmits

            const secondField = document.createElement('md-text-field')
            secondField.name = 'extra'
            noBtnForm.append(secondField)
            await secondField.updateComplete
            soloField.shadowRoot.querySelector('input').dispatchEvent(
              new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true, cancelable: true }),
            )
            await new Promise((r) => setTimeout(r, 30))
            const multiFieldNoBtnSubmits = noBtnSubmits

            return {
              submissions,
              submitBtnClicks,
              nativeBtnClicks,
              nativeSubmitsAfterCanceledClick,
              nativeSubmits,
              nativeSubmitterId,
              singleFieldNoBtnSubmits,
              multiFieldNoBtnSubmits,
            }
          })()
        `)

        return {
          untouchedNativeError,
          initialValid: initial.valid,
          initialTextFieldError: initial.textFieldError,
          initialTextFieldMsg: initial.textFieldMsg,
          initialSelectError: initial.selectError,
          partialError: partial.error,
          partialMsg: partial.msg,
          spuriousInvalidEvents: partial.spuriousInvalidEvents,
          clearedTextFieldError: afterValidInput.textFieldError,
          clearedTextFieldMsg: afterValidInput.textFieldMsg,
          siblingStillInvalid: afterValidInput.siblingStillInvalid,
          ...selectAndGuards,
          ...specFollowup,
        }
      })

      assert.equal(results.untouchedNativeError, false)
      assert.equal(results.initialValid, false)
      assert.equal(results.initialTextFieldError, true)
      assert.ok(results.initialTextFieldMsg.length > 0)
      assert.equal(results.initialSelectError, true)

      assert.equal(results.partialError, true)
      assert.notEqual(results.partialMsg, results.initialTextFieldMsg)
      assert.match(results.partialMsg, /4/)
      assert.equal(results.spuriousInvalidEvents, 0)

      assert.equal(results.clearedTextFieldError, false)
      assert.equal(results.clearedTextFieldMsg, '')
      assert.equal(results.siblingStillInvalid, true)
      assert.equal(results.submitsWhileSiblingInvalid, 0)

      assert.equal(results.clearedEmptyDisplaySelectError, false)
      assert.equal(results.quietPlanValue, 'quiet')
      assert.equal(results.reReportedSelectError, true)
      assert.equal(results.clearedHeadlineSelectError, false)

      assert.equal(results.submitsAfterGuards, 0)
      assert.equal(results.clicksWhenCanceled, 1)
      assert.equal(results.submitsWhenClickCanceled, 0)
      assert.equal(results.submitBtnClicks, 2)
      assert.equal(results.submissions.length, 1)
      assert.equal(results.submissions[0].submitterId, 'submit-btn')
      assert.deepEqual(results.submissions[0].entries, {
        username: 'abcd',
        plan: 'pro',
        intent: 'save',
      })

      assert.equal(results.nativeBtnClicks, 2)
      assert.equal(results.nativeSubmitsAfterCanceledClick, 0)
      assert.equal(results.nativeSubmits, 1)
      assert.equal(results.nativeSubmitterId, 'native-submit')
      assert.equal(results.singleFieldNoBtnSubmits, 1)
      assert.equal(results.multiFieldNoBtnSubmits, 1)
    } finally {
      await new Promise((resolve) => server.close(resolve))
    }
  })
})
