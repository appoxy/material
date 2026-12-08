/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */

import test, { after, before, describe } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { CdpSession, findBrowserExecutable, REPO_ROOT, startServer } from './fab-menu-harness.js'

describe('Material 3 Expressive FAB Menu — Static & Modularity Checks', () => {
  const ownedJsFiles = [
    'buttons/fab-menu.js',
    'buttons/fab-menu-item.js',
    'buttons/fab-menu-styles.js',
    'tests/fab-menu-harness.js',
    'tests/fab-menu.test.js',
  ]

  test('all owned JS source and test files stay strictly under 1,000 lines', () => {
    for (const relPath of ownedJsFiles) {
      const fullPath = join(REPO_ROOT, relPath)
      assert.ok(existsSync(fullPath), `${relPath} should exist`)
      const lineCount = readFileSync(fullPath, 'utf8').split(/\r?\n/).length
      assert.ok(lineCount < 1000, `${relPath} has ${lineCount} lines (must be < 1000)`)
    }
  })

  test('fab-menu-styles.js uses Lit css tagged template literals and defines M3 tokens', () => {
    const stylesSrc = readFileSync(join(REPO_ROOT, 'buttons/fab-menu-styles.js'), 'utf8')
    assert.match(stylesSrc, /import\s*\{\s*css\s*\}\s*from\s*'lit'/)
    assert.match(stylesSrc, /export const fabMenuStyles = css`/)
    assert.match(stylesSrc, /export const fabMenuItemStyles = css`/)
    assert.match(stylesSrc, /transition-behavior:\s*allow-discrete/)
    assert.match(stylesSrc, /@starting-style/)
    assert.match(stylesSrc, /prefers-reduced-motion:\s*reduce/)
    assert.match(stylesSrc, /forced-colors:\s*active/)
    assert.match(stylesSrc, /9999px/)
    assert.match(stylesSrc, /56px/)
    assert.match(stylesSrc, /96px/)
  })
})

describe('Material 3 Expressive FAB Menu — Live DOM, Specs, Events & Accessibility', () => {
  let serverInfo
  let chromeProc
  let userDataDir
  let cdp
  let sessionId
  const pageErrors = []

  before(async () => {
    const browserBin = findBrowserExecutable()
    assert.ok(browserBin, 'Expected Chrome or Edge browser executable for DOM tests')

    serverInfo = await startServer()
    userDataDir = mkdtempSync(join(tmpdir(), 'md-fab-menu-test-'))

    chromeProc = spawn(browserBin, [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ])

    const wsUrl = await new Promise((resolveWs, rejectWs) => {
      const timeout = setTimeout(() => rejectWs(new Error('Timed out waiting for Chrome CDP')), 10000)
      chromeProc.stderr.on('data', (chunk) => {
        const match = String(chunk).match(/DevTools listening on (ws:\/\/[^\s]+)/)
        if (match) {
          clearTimeout(timeout)
          resolveWs(match[1])
        }
      })
      chromeProc.once('exit', (code) => {
        clearTimeout(timeout)
        rejectWs(new Error(`Chrome exited prematurely with code ${code}`))
      })
    })

    cdp = new CdpSession(wsUrl)
    await cdp.connect()

    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' })
    const attached = await cdp.send('Target.attachToTarget', { targetId, flatten: true })
    sessionId = attached.sessionId

    cdp.on('Runtime.exceptionThrown', (msg) => {
      if (msg.sessionId === sessionId) {
        pageErrors.push(msg.params?.exceptionDetails?.text || 'Uncaught exception')
      }
    })

    await cdp.send('Page.enable', {}, sessionId)
    await cdp.send('Runtime.enable', {}, sessionId)
    await cdp.send('Page.navigate', { url: `${serverInfo.baseUrl}/__test_harness__.html` }, sessionId)

    await cdp.evaluate(
      sessionId,
      `new Promise((resolve, reject) => {
        const start = Date.now()
        const check = () => {
          if (window.__FAB_MENU_READY__ && customElements.get('md-fab-menu') && customElements.get('md-fab-menu-item')) {
            resolve(true)
          } else if (Date.now() - start > 8000) {
            reject(new Error('Timed out waiting for custom elements'))
          } else {
            setTimeout(check, 25)
          }
        }
        check()
      })`,
    )
  })

  after(async () => {
    cdp?.close()
    if (chromeProc && !chromeProc.killed) {
      chromeProc.kill()
      await new Promise((r) => chromeProc.once('exit', r))
    }
    if (serverInfo?.server) {
      await new Promise((r) => serverInfo.server.close(r))
    }
    if (userDataDir) {
      try {
        rmSync(userDataDir, { recursive: true, force: true })
      } catch {
        // ignore Windows lock race
      }
    }
  })

  test('renders collapsed primary 56px FAB (16px radius) with expected ARIA attributes', async () => {
    const result = await cdp.evaluate(
      sessionId,
      `(async () => {
        const fixture = document.getElementById('fixture')
        fixture.innerHTML = \`
          <md-fab-menu quick aria-label="Create item">
            <md-icon slot="icon">add</md-icon>
            <md-fab-menu-item value="doc" label="Document">
              <md-icon slot="icon">description</md-icon>
            </md-fab-menu-item>
            <md-fab-menu-item value="sheet" label="Spreadsheet"><md-icon slot="icon">table_chart</md-icon></md-fab-menu-item>
          </md-fab-menu>
        \`
        const el = fixture.querySelector('md-fab-menu')
        await el.updateComplete
        await el.items[0].updateComplete
        const multilineLabelText = el.items[0].shadowRoot.querySelector('.label')?.textContent?.trim()
        const trigger = el.shadowRoot.querySelector('#trigger')
        const menu = el.shadowRoot.querySelector('#menu')
        const style = getComputedStyle(trigger)
        const menuStyle = getComputedStyle(menu)
        return {
          open: el.open,
          variant: el.variant,
          size: el.size,
          align: el.align,
          direction: el.direction,
          ariaHaspopup: trigger.getAttribute('aria-haspopup'),
          ariaExpanded: trigger.getAttribute('aria-expanded'),
          ariaControls: trigger.getAttribute('aria-controls'),
          ariaLabel: trigger.getAttribute('aria-label'),
          width: style.width,
          height: style.height,
          borderRadius: style.borderTopLeftRadius,
          menuDisplay: menuStyle.display,
          menuRole: menu.getAttribute('role'),
          multilineLabelText,
        }
      })()`,
    )

    assert.equal(result.open, false)
    assert.equal(result.multilineLabelText, 'Document')
    assert.equal(result.variant, 'primary')
    assert.equal(result.size, 'medium')
    assert.equal(result.align, 'end')
    assert.equal(result.direction, 'up')
    assert.equal(result.ariaHaspopup, 'menu')
    assert.equal(result.ariaExpanded, 'false')
    assert.equal(result.ariaControls, 'menu')
    assert.equal(result.ariaLabel, 'Create item')
    assert.equal(result.width, '56px')
    assert.equal(result.height, '56px')
    assert.equal(result.borderRadius, '16px')
    assert.equal(result.menuDisplay, 'none')
    assert.equal(result.menuRole, 'menu')
  })

  test('morphs medium (56px), large (96px), small (40px), and extended FABs into circular 56px close button with 8px gap & 56px pill items (4px gap)', async () => {
    const result = await cdp.evaluate(
      sessionId,
      `(async () => {
        const fixture = document.getElementById('fixture')
        fixture.innerHTML = \`
          <md-fab-menu id="m-large" size="large" quick aria-label="Large create">
            <md-fab-menu-item icon="edit" label="Write"></md-fab-menu-item>
            <md-fab-menu-item icon="share" label="Share"></md-fab-menu-item>
            <md-fab-menu-item icon="upload" label="Upload"></md-fab-menu-item>
          </md-fab-menu>
          <md-fab-menu id="m-small" size="small" quick aria-label="Small create">
            <md-fab-menu-item icon="edit" label="Write"></md-fab-menu-item>
            <md-fab-menu-item icon="share" label="Share"></md-fab-menu-item>
          </md-fab-menu>
          <md-fab-menu id="m-ext" label="Compose" extended quick>
            <md-fab-menu-item icon="mail" label="Email"></md-fab-menu-item>
            <md-fab-menu-item icon="chat" label="Chat"></md-fab-menu-item>
          </md-fab-menu>
          <md-fab-menu id="m-large-ext" size="large" label="Create" extended quick>
            <md-fab-menu-item icon="mail" label="Email"></md-fab-menu-item>
            <md-fab-menu-item icon="chat" label="Chat"></md-fab-menu-item>
          </md-fab-menu>
          <md-fab-menu id="m-compact-label" label="Accessible label" quick>
            <md-fab-menu-item icon="mail" label="Email"></md-fab-menu-item>
          </md-fab-menu>
        \`
        const large = fixture.querySelector('#m-large')
        const small = fixture.querySelector('#m-small')
        const ext = fixture.querySelector('#m-ext')
        const largeExt = fixture.querySelector('#m-large-ext')
        const compactLabel = fixture.querySelector('#m-compact-label')
        await Promise.all([
          large.updateComplete,
          small.updateComplete,
          ext.updateComplete,
          largeExt.updateComplete,
          compactLabel.updateComplete,
        ])

        const largeTrigger = large.shadowRoot.querySelector('#trigger')
        const smallTrigger = small.shadowRoot.querySelector('#trigger')
        const extTrigger = ext.shadowRoot.querySelector('#trigger')
        const largeExtTrigger = largeExt.shadowRoot.querySelector('#trigger')
        const compactTrigger = compactLabel.shadowRoot.querySelector('#trigger')
        const compactLabelInfo = {
          w: getComputedStyle(compactTrigger).width,
          ariaLabel: compactTrigger.getAttribute('aria-label'),
          hasLabelSpan: Boolean(compactLabel.shadowRoot.querySelector('.trigger-label')),
        }

        const collapsedLarge = {
          w: getComputedStyle(largeTrigger).width,
          h: getComputedStyle(largeTrigger).height,
          r: getComputedStyle(largeTrigger).borderTopLeftRadius,
        }
        const collapsedSmall = {
          w: getComputedStyle(smallTrigger).width,
          h: getComputedStyle(smallTrigger).height,
          r: getComputedStyle(smallTrigger).borderTopLeftRadius,
        }
        const collapsedExtWidth = extTrigger.getBoundingClientRect().width

        await large.show()
        await small.show()
        await ext.show()
        await largeExt.show()

        const openLarge = {
          w: getComputedStyle(largeTrigger).width,
          h: getComputedStyle(largeTrigger).height,
          r: getComputedStyle(largeTrigger).borderTopLeftRadius,
          ariaExpanded: largeTrigger.getAttribute('aria-expanded'),
          ariaLabel: largeTrigger.getAttribute('aria-label'),
        }
        const openSmall = {
          w: getComputedStyle(smallTrigger).width,
          h: getComputedStyle(smallTrigger).height,
        }
        const openExt = {
          w: getComputedStyle(extTrigger).width,
          h: getComputedStyle(extTrigger).height,
        }
        const openLargeExtStyle = getComputedStyle(largeExtTrigger)
        const openLargeExt = {
          w: openLargeExtStyle.width,
          h: openLargeExtStyle.height,
          paddingInlineStart: openLargeExtStyle.paddingInlineStart,
          paddingInlineEnd: openLargeExtStyle.paddingInlineEnd,
          iconWidth: Math.round(largeExt.shadowRoot.querySelector('.icon-stack').getBoundingClientRect().width),
        }

        const menu = large.shadowRoot.querySelector('#menu')
        const menuStyle = getComputedStyle(menu)
        const triggerRect = largeTrigger.getBoundingClientRect()
        const items = large.items
        await Promise.all(items.map((i) => i.updateComplete))
        const firstItemBtn = items[0].shadowRoot.querySelector('#item')
        const lastItemRect = items[items.length - 1].getBoundingClientRect()
        const itemStyle = getComputedStyle(firstItemBtn)

        return {
          collapsedLarge,
          collapsedSmall,
          collapsedExtWidth,
          compactLabelInfo,
          openLarge,
          openSmall,
          openExt,
          openLargeExt,
          menuGap: menuStyle.rowGap || menuStyle.gap,
          buttonToNearestItemGap: Math.round(triggerRect.top - lastItemRect.bottom),
          itemHeight: itemStyle.height,
          itemRadius: itemStyle.borderTopLeftRadius,
          itemRole: firstItemBtn.getAttribute('role'),
        }
      })()`,
    )

    assert.deepEqual(result.collapsedLarge, { w: '96px', h: '96px', r: '28px' })
    assert.deepEqual(result.collapsedSmall, { w: '40px', h: '40px', r: '12px' })
    assert.ok(result.collapsedExtWidth >= 80, `Expected extended FAB >= 80px, got ${result.collapsedExtWidth}`)
    assert.deepEqual(result.compactLabelInfo, { w: '56px', ariaLabel: 'Accessible label', hasLabelSpan: false })

    assert.equal(result.openLarge.w, '56px')
    assert.equal(result.openLarge.h, '56px')
    assert.equal(result.openLarge.r, '9999px')
    assert.equal(result.openLarge.ariaExpanded, 'true')
    assert.equal(result.openLarge.ariaLabel, 'Close menu')

    assert.deepEqual(result.openSmall, { w: '56px', h: '56px' })
    assert.deepEqual(result.openExt, { w: '56px', h: '56px' })
    assert.deepEqual(result.openLargeExt, {
      w: '56px',
      h: '56px',
      paddingInlineStart: '0px',
      paddingInlineEnd: '0px',
      iconWidth: 24,
    })

    assert.equal(result.menuGap, '4px')
    assert.equal(result.buttonToNearestItemGap, 8)
    assert.equal(result.itemHeight, '56px')
    assert.equal(result.itemRadius, '9999px')
    assert.equal(result.itemRole, 'menuitem')
  })

  test('supports primary, secondary, and tertiary tonal color sets plus --md-fab-menu-* custom properties', async () => {
    const colors = await cdp.evaluate(
      sessionId,
      `(async () => {
        const fixture = document.getElementById('fixture')
        fixture.innerHTML = \`
          <md-fab-menu id="p" variant="primary" quick><md-fab-menu-item label="A"></md-fab-menu-item><md-fab-menu-item label="B"></md-fab-menu-item></md-fab-menu>
          <md-fab-menu id="s" variant="secondary" quick><md-fab-menu-item label="A"></md-fab-menu-item><md-fab-menu-item label="B"></md-fab-menu-item></md-fab-menu>
          <md-fab-menu id="t" color="tertiary" quick><md-fab-menu-item label="A"></md-fab-menu-item><md-fab-menu-item label="B"></md-fab-menu-item></md-fab-menu>
          <md-fab-menu id="cs" variant="tertiary" color="secondary" quick><md-fab-menu-item label="A"></md-fab-menu-item></md-fab-menu>
          <md-fab-menu id="cp" variant="tertiary" color="primary" quick><md-fab-menu-item label="A"></md-fab-menu-item></md-fab-menu>
          <md-fab-menu id="ce" variant="tertiary" color="" quick><md-fab-menu-item label="A"></md-fab-menu-item></md-fab-menu>
          <md-fab-menu id="c" style="--md-fab-menu-close-button-container-color: rgb(12, 34, 56); --md-fab-menu-item-container-color: rgb(210, 220, 230);" quick>
            <md-fab-menu-item label="Custom A"></md-fab-menu-item>
            <md-fab-menu-item label="Custom B"></md-fab-menu-item>
          </md-fab-menu>
        \`
        const [p, s, t, cs, cp, ce, c] = ['p', 's', 't', 'cs', 'cp', 'ce', 'c'].map((id) => fixture.querySelector('#' + id))
        await Promise.all([p, s, t, cs, cp, ce, c].map((el) => el.updateComplete))

        const collapsedColors = [p, s, t].map((el) => getComputedStyle(el.shadowRoot.querySelector('#trigger')).backgroundColor)
        const precedence = {
          csResolved: cs.resolvedVariant,
          csBg: getComputedStyle(cs.shadowRoot.querySelector('#trigger')).backgroundColor,
          cpResolved: cp.resolvedVariant,
          cpBg: getComputedStyle(cp.shadowRoot.querySelector('#trigger')).backgroundColor,
          ceResolved: ce.resolvedVariant,
          ceBg: getComputedStyle(ce.shadowRoot.querySelector('#trigger')).backgroundColor,
        }
        await Promise.all([p.show(), s.show(), t.show(), c.show()])

        const openCloseColors = [p, s, t].map((el) => getComputedStyle(el.shadowRoot.querySelector('#trigger')).backgroundColor)
        const itemColors = [p, s, t].map((el) => getComputedStyle(el.items[0].shadowRoot.querySelector('#item')).backgroundColor)

        return {
          collapsedColors,
          openCloseColors,
          itemColors,
          precedence,
          customCloseBg: getComputedStyle(c.shadowRoot.querySelector('#trigger')).backgroundColor,
          customItemBg: getComputedStyle(c.items[0].shadowRoot.querySelector('#item')).backgroundColor,
        }
      })()`,
    )

    // Primary, Secondary, and Tertiary must all have distinct palettes
    assert.notEqual(colors.collapsedColors[0], colors.collapsedColors[1])
    assert.notEqual(colors.collapsedColors[1], colors.collapsedColors[2])
    assert.notEqual(colors.openCloseColors[0], colors.openCloseColors[1])
    assert.notEqual(colors.openCloseColors[1], colors.openCloseColors[2])
    // color overrides variant in both JS (resolvedVariant) and CSS
    assert.equal(colors.precedence.csResolved, 'secondary')
    assert.equal(colors.precedence.csBg, colors.collapsedColors[1])
    assert.equal(colors.precedence.cpResolved, 'primary')
    assert.equal(colors.precedence.cpBg, colors.collapsedColors[0])
    assert.equal(colors.precedence.ceResolved, 'tertiary')
    assert.equal(colors.precedence.ceBg, colors.collapsedColors[2])
    // Close button contrasts with item container color
    assert.notEqual(colors.openCloseColors[0], colors.itemColors[0])
    assert.equal(colors.collapsedColors[0], colors.itemColors[0])
    // Custom property overrides
    assert.equal(colors.customCloseBg, 'rgb(12, 34, 56)')
    assert.equal(colors.customItemBg, 'rgb(210, 220, 230)')
  })

  test('fires cancelable open/close events, opened/closed events, and supports show(), close(), toggle(), and disabled', async () => {
    const lifecycle = await cdp.evaluate(
      sessionId,
      `(async () => {
        const fixture = document.getElementById('fixture')
        fixture.innerHTML = \`
          <md-fab-menu id="ev" quick>
            <md-fab-menu-item value="one" label="One"></md-fab-menu-item>
            <md-fab-menu-item value="two" label="Two"></md-fab-menu-item>
          </md-fab-menu>
        \`
        const menu = fixture.querySelector('#ev')
        await menu.updateComplete
        const log = []
        let blockOpen = true
        let blockClose = false

        menu.addEventListener('open', (e) => {
          log.push('open')
          if (blockOpen) e.preventDefault()
        })
        menu.addEventListener('opened', () => log.push('opened'))
        menu.addEventListener('close', (e) => {
          log.push('close:' + (e.detail?.reason || ''))
          if (blockClose) e.preventDefault()
        })
        menu.addEventListener('closed', (e) => log.push('closed:' + (e.detail?.reason || '')))

        const blockedOpenResult = await menu.show()
        const afterBlockedOpen = menu.open

        blockOpen = false
        const openedResult = await menu.show()
        const afterShow = menu.open && menu.hasAttribute('open')

        blockClose = true
        const blockedCloseResult = await menu.close('manual')
        const afterBlockedClose = menu.open && menu.hasAttribute('open')

        blockClose = false
        const toggledCloseResult = await menu.toggle()
        const afterToggleClose = menu.open

        menu.disabled = true
        await menu.updateComplete
        const disabledOpenResult = await menu.show()

        // Disabling while open closes the menu with reason 'disabled'
        menu.disabled = false
        await menu.updateComplete
        await menu.show()
        menu.disabled = true
        await menu.updateComplete
        await menu.updateComplete
        const openAfterDisableWhileOpen = menu.open

        // Setting open on a detached menu does not leak global document listeners
        const origAdd = document.addEventListener
        let detachedAdds = 0
        document.addEventListener = function (...args) {
          detachedAdds++
          return origAdd.apply(this, args)
        }
        const detached = document.createElement('md-fab-menu')
        detached.quick = true
        detached.open = true
        await new Promise((r) => setTimeout(r, 0))
        document.addEventListener = origAdd

        // Declarative open + disabled (open before disabled) stays closed with zero spurious events
        const odEvents = []
        fixture.insertAdjacentHTML('beforeend', '<md-fab-menu id="od" open disabled quick></md-fab-menu>')
        const odMenu = fixture.querySelector('#od')
        for (const ev of ['open', 'opened', 'close', 'closed']) {
          odMenu.addEventListener(ev, () => odEvents.push(ev))
        }
        await odMenu.updateComplete
        const openDisabledState = { open: odMenu.open, hasOpenAttr: odMenu.hasAttribute('open'), events: odEvents }

        return {
          log,
          blockedOpenResult,
          afterBlockedOpen,
          openedResult,
          afterShow,
          blockedCloseResult,
          afterBlockedClose,
          toggledCloseResult,
          afterToggleClose,
          disabledOpenResult,
          openAfterDisableWhileOpen,
          detachedAdds,
          openDisabledState,
        }
      })()`,
    )

    assert.equal(lifecycle.blockedOpenResult, false)
    assert.equal(lifecycle.afterBlockedOpen, false)
    assert.equal(lifecycle.openedResult, true)
    assert.equal(lifecycle.afterShow, true)
    assert.equal(lifecycle.blockedCloseResult, false)
    assert.equal(lifecycle.afterBlockedClose, true)
    assert.equal(lifecycle.toggledCloseResult, true)
    assert.equal(lifecycle.afterToggleClose, false)
    assert.equal(lifecycle.disabledOpenResult, false)
    assert.equal(lifecycle.openAfterDisableWhileOpen, false)
    assert.equal(lifecycle.detachedAdds, 0)
    assert.deepEqual(lifecycle.openDisabledState, { open: false, hasOpenAttr: false, events: [] })
    assert.deepEqual(lifecycle.log, [
      'open',
      'open',
      'opened',
      'close:manual',
      'close:toggle',
      'closed:toggle',
      'open',
      'opened',
      'close:disabled',
      'closed:disabled',
    ])
  })

  test('handles item-activate, keep-open, href/target link items, and disabled items', async () => {
    const itemRes = await cdp.evaluate(
      sessionId,
      `(async () => {
        const fixture = document.getElementById('fixture')
        fixture.innerHTML = \`
          <md-fab-menu id="im" quick>
            <md-fab-menu-item id="i-keep" value="pin" label="Pin" keep-open></md-fab-menu-item>
            <md-fab-menu-item id="i-dis" value="nope" label="Disabled" disabled></md-fab-menu-item>
            <md-fab-menu-item id="i-link" value="spec" href="#spec-anchor" target="_blank">Spec Link</md-fab-menu-item>
            <md-fab-menu-item id="i-normal" value="save" label="Save"></md-fab-menu-item>
          </md-fab-menu>
        \`
        const menu = fixture.querySelector('#im')
        await menu.updateComplete
        await menu.show()

        const activations = []
        menu.addEventListener('item-activate', (e) => {
          activations.push({
            index: e.detail.index,
            value: e.detail.value,
            label: e.detail.label,
            keepOpen: e.detail.keepOpen,
          })
          if (e.detail.value === 'spec') {
            e.preventDefault() // prevent opening popup window during test
          }
        })

        // Disabled item should not fire item-activate
        fixture.querySelector('#i-dis').click()
        const openAfterDisabled = menu.open

        // keep-open item fires item-activate and stays open
        fixture.querySelector('#i-keep').click()
        const openAfterKeep = menu.open

        // Link item renders <a role="menuitem"> with href, target, rel
        const linkAnchor = fixture.querySelector('#i-link').shadowRoot.querySelector('#item')
        const linkMeta = {
          tag: linkAnchor.tagName,
          role: linkAnchor.getAttribute('role'),
          href: linkAnchor.getAttribute('href'),
          target: linkAnchor.getAttribute('target'),
          rel: linkAnchor.getAttribute('rel'),
        }
        linkAnchor.click()
        const openAfterPreventedLink = menu.open

        // Normal item activates and closes menu
        fixture.querySelector('#i-normal').click()
        await menu.updateComplete
        const openAfterNormal = menu.open

        // Removing a slotted icon when icon prop is also set, then clearing icon prop restores .no-icon
        fixture.insertAdjacentHTML(
          'beforeend',
          '<md-fab-menu-item id="i-dyn" icon="star" label="Dyn"><md-icon slot="icon">bolt</md-icon></md-fab-menu-item>',
        )
        const dynItem = fixture.querySelector('#i-dyn')
        await dynItem.updateComplete
        dynItem.querySelector('[slot="icon"]').remove()
        await new Promise((r) => setTimeout(r, 0))
        dynItem.icon = ''
        await dynItem.updateComplete
        const dynNoIcon = dynItem.shadowRoot.querySelector('#item').classList.contains('no-icon')
        const dynIconEmpty = dynItem.shadowRoot.querySelector('.icon').classList.contains('empty')

        return {
          activations,
          openAfterDisabled,
          openAfterKeep,
          linkMeta,
          openAfterPreventedLink,
          openAfterNormal,
          dynNoIcon,
          dynIconEmpty,
        }
      })()`,
    )

    assert.equal(itemRes.openAfterDisabled, true)
    assert.equal(itemRes.openAfterKeep, true)
    assert.deepEqual(itemRes.linkMeta, {
      tag: 'A',
      role: 'menuitem',
      href: '#spec-anchor',
      target: '_blank',
      rel: 'noopener noreferrer',
    })
    assert.equal(itemRes.openAfterPreventedLink, true)
    assert.equal(itemRes.openAfterNormal, false)
    assert.equal(itemRes.dynNoIcon, true)
    assert.equal(itemRes.dynIconEmpty, true)
    assert.deepEqual(itemRes.activations, [
      { index: 0, value: 'pin', label: 'Pin', keepOpen: true },
      { index: 2, value: 'spec', label: 'Spec Link', keepOpen: false },
      { index: 3, value: 'save', label: 'Save', keepOpen: false },
    ])
  })

  test('supports full keyboard navigation (ArrowDown, ArrowUp, Home, End, disabled skip, Escape focus restore, Tab close)', async () => {
    const kbRes = await cdp.evaluate(
      sessionId,
      `(async () => {
        const fixture = document.getElementById('fixture')
        fixture.innerHTML = \`
          <md-fab-menu id="kb" quick aria-label="Actions">
            <md-fab-menu-item id="k0" label="First"></md-fab-menu-item>
            <md-fab-menu-item id="k1" label="Skipped" disabled></md-fab-menu-item>
            <md-fab-menu-item id="k2" label="Middle"></md-fab-menu-item>
            <md-fab-menu-item id="k3" label="Last"></md-fab-menu-item>
          </md-fab-menu>
        \`
        const menu = fixture.querySelector('#kb')
        await menu.updateComplete
        const trigger = menu.shadowRoot.querySelector('#trigger')
        trigger.focus()

        const press = (target, key) => {
          target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true }))
        }

        // ArrowDown on closed trigger opens menu & focuses k0
        press(trigger, 'ArrowDown')
        await new Promise((r) => setTimeout(r, 30))
        const afterOpenDown = { open: menu.open, activeId: document.activeElement?.id }

        // ArrowDown skips disabled k1 -> focuses k2
        press(document.activeElement, 'ArrowDown')
        const afterSecondDown = document.activeElement?.id

        // End -> k3
        press(document.activeElement, 'End')
        const afterEnd = document.activeElement?.id

        // ArrowDown wraps -> k0
        press(document.activeElement, 'ArrowDown')
        const afterWrapDown = document.activeElement?.id

        // ArrowUp wraps -> k3
        press(document.activeElement, 'ArrowUp')
        const afterWrapUp = document.activeElement?.id

        // Home -> k0
        press(document.activeElement, 'Home')
        const afterHome = document.activeElement?.id

        // Escape closes and restores focus to trigger inside md-fab-menu
        press(document.activeElement, 'Escape')
        await new Promise((r) => setTimeout(r, 30))
        const afterEscape = {
          open: menu.open,
          focusRestoredToMenu: document.activeElement === menu,
          shadowActiveId: menu.shadowRoot.activeElement?.id,
        }

        // Reopen with focus outside menu (on document.body) and press Escape on document -> closes
        await menu.show()
        document.activeElement?.blur?.()
        press(document.body, 'Escape')
        await menu.updateComplete
        const openAfterDocEscape = menu.open

        // Reopen and press Tab -> closes without pulling focus back to #trigger
        await menu.show()
        menu.items[0].focus()
        press(menu.items[0], 'Tab')
        await menu.updateComplete
        const openAfterTab = menu.open
        const activeAfterTab = document.activeElement?.id

        return {
          afterOpenDown,
          afterSecondDown,
          afterEnd,
          afterWrapDown,
          afterWrapUp,
          afterHome,
          afterEscape,
          openAfterDocEscape,
          openAfterTab,
          activeAfterTab,
        }
      })()`,
    )

    assert.deepEqual(kbRes.afterOpenDown, { open: true, activeId: 'k0' })
    assert.equal(kbRes.afterSecondDown, 'k2')
    assert.equal(kbRes.afterEnd, 'k3')
    assert.equal(kbRes.afterWrapDown, 'k0')
    assert.equal(kbRes.afterWrapUp, 'k3')
    assert.equal(kbRes.afterHome, 'k0')
    assert.deepEqual(kbRes.afterEscape, {
      open: false,
      focusRestoredToMenu: true,
      shadowActiveId: 'trigger',
    })
    assert.equal(kbRes.openAfterDocEscape, false)
    assert.equal(kbRes.openAfterTab, false)
    assert.equal(kbRes.activeAfterTab, 'k0')
  })

  test('supports outside-click light-dismiss, scrim dismiss, align="start", direction="down", and RTL stagger origin', async () => {
    const layoutRes = await cdp.evaluate(
      sessionId,
      `(async () => {
        const fixture = document.getElementById('fixture')
        fixture.innerHTML = \`
          <button id="outside">Outside</button>
          <md-fab-menu id="sc" scrim align="start" direction="down" quick>
            <md-fab-menu-item label="Top"></md-fab-menu-item>
            <md-fab-menu-item label="Bottom"></md-fab-menu-item>
          </md-fab-menu>
        \`
        const menu = fixture.querySelector('#sc')
        await menu.updateComplete
        await menu.show()

        const triggerRect = menu.shadowRoot.querySelector('#trigger').getBoundingClientRect()
        const firstItemRect = menu.items[0].getBoundingClientRect()
        const scrimEl = menu.shadowRoot.querySelector('.scrim')
        const hasScrimVisible = Boolean(scrimEl) && !scrimEl.hidden

        let closeReason = ''
        menu.addEventListener('closed', (e) => {
          closeReason = e.detail.reason
        })

        // Scrim click closes with reason 'scrim'
        scrimEl.click()
        await menu.updateComplete
        const reasonAfterScrim = closeReason
        const closedAfterScrim = !menu.open

        // Reopen and click outside -> closes with reason 'outside-click'
        await menu.show()
        await new Promise((r) => setTimeout(r, 0))
        fixture.querySelector('#outside').click()
        await menu.updateComplete
        const reasonAfterOutside = closeReason
        const closedAfterOutside = !menu.open

        // Prepare an external opener button WITHOUT stopPropagation() for trusted CDP mouse click check
        const extBtn = document.createElement('button')
        extBtn.id = 'ext-opener'
        extBtn.textContent = 'Open'
        extBtn.addEventListener('click', () => menu.show())
        fixture.prepend(extBtn)

        // RTL check
        fixture.setAttribute('dir', 'rtl')
        menu.align = 'end'
        await menu.updateComplete
        await menu.show()
        const rtlOriginX = menu.items[0].style.getPropertyValue('--_item-origin-x')
        await menu.close('reset')
        fixture.removeAttribute('dir')

        const extRect = extBtn.getBoundingClientRect()
        return {
          opensDownwardGap: Math.round(firstItemRect.top - triggerRect.bottom),
          alignedStart: Math.abs(firstItemRect.left - triggerRect.left) <= 1,
          hasScrimVisible,
          closedAfterScrim,
          reasonAfterScrim,
          closedAfterOutside,
          reasonAfterOutside,
          rtlOriginX,
          extPoint: { x: extRect.left + extRect.width / 2, y: extRect.top + extRect.height / 2 },
        }
      })()`,
    )

    // Real trusted click on an external opener without stopPropagation() must not self-close
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...layoutRes.extPoint, button: 'left', clickCount: 1 }, sessionId)
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...layoutRes.extPoint, button: 'left', clickCount: 1 }, sessionId)
    const openAfterTrustedExternalClick = await cdp.evaluate(sessionId, `document.getElementById('sc').open`)

    assert.equal(layoutRes.opensDownwardGap, 8)
    assert.equal(layoutRes.alignedStart, true)
    assert.equal(layoutRes.hasScrimVisible, true)
    assert.equal(layoutRes.closedAfterScrim, true)
    assert.equal(layoutRes.reasonAfterScrim, 'scrim')
    assert.equal(layoutRes.closedAfterOutside, true)
    assert.equal(layoutRes.reasonAfterOutside, 'outside-click')
    assert.equal(layoutRes.rtlOriginX, 'left')
    assert.equal(openAfterTrustedExternalClick, true)
    assert.deepEqual(pageErrors, [])
  })

  test('supports animated open/close transitions (without quick), stagger indices, and declarative open attribute', async () => {
    const animRes = await cdp.evaluate(
      sessionId,
      `(async () => {
        const fixture = document.getElementById('fixture')
        fixture.innerHTML = \`
          <md-fab-menu id="anim" open aria-label="Animated menu">
            <md-fab-menu-item label="Top"></md-fab-menu-item>
            <md-fab-menu-item label="Middle"></md-fab-menu-item>
            <md-fab-menu-item label="Nearest"></md-fab-menu-item>
          </md-fab-menu>
        \`
        const menu = fixture.querySelector('#anim')
        await menu.updateComplete
        const declarativeOpen = menu.open
        const staggerIndices = menu.items.map((item) => item.style.getPropertyValue('--_stagger-index'))

        let closedReason = ''
        menu.addEventListener('closed', (e) => {
          closedReason = e.detail?.reason || ''
        })
        const closePromise = menu.close('animated')
        // Redundant close() mid-transition must keep data-closing and elevated z-index
        await menu.close('redundant')
        const closingZIndex = getComputedStyle(menu).zIndex
        const hasClosingAttr = menu.hasAttribute('data-closing')
        await closePromise
        const closedZIndex = getComputedStyle(menu).zIndex
        const hiddenAfterClose = getComputedStyle(menu.shadowRoot.querySelector('#menu')).display === 'none'

        let openedFired = false
        menu.addEventListener('opened', () => {
          openedFired = true
        })
        await menu.show()

        // Removing open attribute triggers close('attribute')
        menu.removeAttribute('open')
        await new Promise((r) => setTimeout(r, 380))
        const attrCloseReason = closedReason

        // Animated ArrowDown focuses first item immediately (before entrance animation finishes)
        // and rapid follow-up ArrowDown advances without snapping back after animation settles
        menu.items[0].id = 'anim-i0'
        menu.items[1].id = 'anim-i1'
        const animTrigger = menu.shadowRoot.querySelector('#trigger')
        animTrigger.focus()
        animTrigger.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true, cancelable: true }),
        )
        await menu.updateComplete
        await new Promise((r) => setTimeout(r, 20))
        const immediateFocusId = document.activeElement?.id
        document.activeElement.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true, cancelable: true }),
        )
        const rapidSecondFocusId = document.activeElement?.id
        await new Promise((r) => setTimeout(r, 520))
        const settledFocusId = document.activeElement?.id

        return {
          declarativeOpen,
          staggerIndices,
          closingZIndex,
          hasClosingAttr,
          closedZIndex,
          hiddenAfterClose,
          openedFired,
          attrCloseReason,
          immediateFocusId,
          rapidSecondFocusId,
          settledFocusId,
        }
      })()`,
    )

    assert.equal(animRes.declarativeOpen, true)
    assert.deepEqual(animRes.staggerIndices, ['2', '1', '0'])
    assert.equal(animRes.closingZIndex, '900')
    assert.equal(animRes.hasClosingAttr, true)
    assert.equal(animRes.closedZIndex, 'auto')
    assert.equal(animRes.hiddenAfterClose, true)
    assert.equal(animRes.openedFired, true)
    assert.equal(animRes.attrCloseReason, 'attribute')
    assert.equal(animRes.immediateFocusId, 'anim-i0')
    assert.equal(animRes.rapidSecondFocusId, 'anim-i1')
    assert.equal(animRes.settledFocusId, 'anim-i1')
  })

  test('loads demo/fab-menu-demo.html cleanly and external show/toggle/close controls work via real mouse clicks', async () => {
    const demoTarget = await cdp.send('Target.createTarget', { url: 'about:blank' })
    const demoAttached = await cdp.send('Target.attachToTarget', {
      targetId: demoTarget.targetId,
      flatten: true,
    })
    const demoSession = demoAttached.sessionId
    const demoErrors = []

    cdp.on('Runtime.exceptionThrown', (msg) => {
      if (msg.sessionId === demoSession) {
        demoErrors.push(msg.params?.exceptionDetails?.text || 'Demo exception')
      }
    })
    cdp.on('Runtime.consoleAPICalled', (msg) => {
      if (msg.sessionId === demoSession && msg.params?.type === 'error') {
        const text = (msg.params.args || []).map((a) => a.value ?? a.description ?? '').join(' ')
        demoErrors.push(`console.error: ${text}`)
      }
    })

    await cdp.send('Page.enable', {}, demoSession)
    await cdp.send('Runtime.enable', {}, demoSession)
    await cdp.send('Page.navigate', { url: `${serverInfo.baseUrl}/demo/fab-menu-demo.html` }, demoSession)

    const demoState = await cdp.evaluate(
      demoSession,
      `new Promise((resolve, reject) => {
        const start = Date.now()
        const poll = () => {
          const menus = document.querySelectorAll('md-fab-menu')
          if (customElements.get('md-fab-menu') && menus.length >= 6 && menus[0].shadowRoot) {
            resolve({ count: menus.length, title: document.title })
          } else if (Date.now() - start > 8000) {
            reject(new Error('Demo failed to upgrade md-fab-menu'))
          } else {
            setTimeout(poll, 50)
          }
        }
        poll()
      })`,
    )

    const clickEl = async (selector) => {
      const box = await cdp.evaluate(
        demoSession,
        `(() => {
          const el = document.querySelector(${JSON.stringify(selector)})
          el.scrollIntoView({ block: 'center' })
          const r = el.getBoundingClientRect()
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
        })()`,
      )
      await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1 }, demoSession)
      await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1 }, demoSession)
    }

    await clickEl('#btn-open')
    const afterOpen = await cdp.evaluate(demoSession, `document.getElementById('playground-menu').open`)
    await clickEl('#btn-toggle')
    const afterToggleClose = await cdp.evaluate(demoSession, `document.getElementById('playground-menu').open`)
    await clickEl('#btn-toggle')
    const afterToggleOpen = await cdp.evaluate(demoSession, `document.getElementById('playground-menu').open`)
    await clickEl('#btn-close')
    const closeCheck = await cdp.evaluate(
      demoSession,
      `({ open: document.getElementById('playground-menu').open, logText: document.getElementById('event-log').textContent })`,
    )

    await cdp.send('Target.closeTarget', { targetId: demoTarget.targetId })
    assert.ok(demoState.count >= 6)
    assert.match(demoState.title, /FAB Menu/i)
    assert.equal(afterOpen, true)
    assert.equal(afterToggleClose, false)
    assert.equal(afterToggleOpen, true)
    assert.equal(closeCheck.open, false)
    assert.match(closeCheck.logText, /close \(reason=button\)/)
    assert.deepEqual(demoErrors, [])
  })
})
