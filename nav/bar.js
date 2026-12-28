import { css, html, LitElement, nothing } from 'lit'
import '../internal/elevation/elevation.js'
import { isRtl } from '../internal/controller/is-rtl.js'

const activeIndexConverter = {
  fromAttribute(value) {
    if (value === null || value.trim() === '') return -1
    const num = Number(value)
    return Number.isNaN(num) ? -1 : num
  },
}

/**
 * NavigationBar
 */
export class NavigationBar extends LitElement {
  static properties = {
    activeIndex: { type: Number, attribute: 'active-index', converter: activeIndexConverter },
    hideInactiveLabels: { type: Boolean, attribute: 'hide-inactive-labels' },
    tabs: { state: true },
  }
  constructor() {
    super()
    this.activeIndex = -1
    this.hideInactiveLabels = false
    this.tabs = []
  }
  render() {
    // Needed for closure conformance
    const { ariaLabel } = this
    return html`<div
      class="md3-navigation-bar"
      role="tablist"
      aria-label=${ariaLabel || nothing}
      @keydown="${this.handleKeydown}"
      @navigation-tab-interaction="${this.handleNavigationTabInteraction}"
      @navigation-tab-rendered=${this.handleNavigationTabConnected}>
      <md-elevation part="elevation"></md-elevation>
      <div class="md3-navigation-bar__tabs-slot-container"><slot @slotchange=${this.layout}></slot></div>
    </div>`
  }
  updated(changedProperties) {
    if (changedProperties.has('activeIndex')) {
      this.onActiveIndexChange(this.activeIndex)
      if (this.activeIndex >= 0 && this.tabs[this.activeIndex]) {
        this.dispatchEvent(
          new CustomEvent('navigation-bar-activated', {
            detail: {
              tab: this.tabs[this.activeIndex],
              activeIndex: this.activeIndex,
            },
            bubbles: true,
            composed: true,
          }),
        )
      }
    }
    if (changedProperties.has('hideInactiveLabels')) {
      this.onHideInactiveLabelsChange(this.hideInactiveLabels)
    }
    if (changedProperties.has('tabs')) {
      this.onHideInactiveLabelsChange(this.hideInactiveLabels)
      this.onActiveIndexChange(this.activeIndex)
    }
  }
  firstUpdated(changedProperties) {
    super.firstUpdated(changedProperties)
    this.layout()
  }
  layout() {
    if (!this.tabsElement) return
    const navTabs = []
    for (const node of this.tabsElement) {
      navTabs.push(node)
    }
    this.tabs = navTabs
  }
  handleNavigationTabConnected(event) {
    const target = event.target
    if (this.tabs.indexOf(target) === -1) {
      this.layout()
    }
  }
  handleNavigationTabInteraction(event) {
    this.activeIndex = this.tabs.indexOf(event.detail.state)
  }
  handleKeydown(event) {
    if (this.tabs.length === 0) return
    const key = event.key
    const focusedTabIndex = this.tabs.findIndex((tab) => {
      return tab.matches(':focus-within')
    })
    const isRTL = isRtl(this)
    const maxIndex = this.tabs.length - 1
    if (key === 'Enter' || key === ' ') {
      if (focusedTabIndex >= 0) {
        this.activeIndex = focusedTabIndex
      }
      return
    }
    if (key === 'Home') {
      this.tabs[0]?.focus()
      return
    }
    if (key === 'End') {
      this.tabs[maxIndex]?.focus()
      return
    }
    const toNextTab = (key === 'ArrowRight' && !isRTL) || (key === 'ArrowLeft' && isRTL)
    if (toNextTab && focusedTabIndex === maxIndex) {
      this.tabs[0]?.focus()
      return
    }
    if (toNextTab) {
      this.tabs[focusedTabIndex + 1]?.focus()
      return
    }
    const toPreviousTab = (key === 'ArrowLeft' && !isRTL) || (key === 'ArrowRight' && isRTL)
    if (toPreviousTab && focusedTabIndex <= 0) {
      this.tabs[maxIndex]?.focus()
      return
    }
    if (toPreviousTab) {
      this.tabs[focusedTabIndex - 1]?.focus()
      return
    }
  }
  onActiveIndexChange(value) {
    for (let i = 0; i < this.tabs.length; i++) {
      this.tabs[i].active = i === value
    }
  }
  onHideInactiveLabelsChange(value) {
    for (const tab of this.tabs) {
      tab.hideInactiveLabel = value
    }
  }
  get tabsElement() {
    let slot = ''
    const slotSelector = `slot${slot ? `[name=${slot}]` : ':not([name])'}`
    let els = this.renderRoot?.querySelector(slotSelector)
    // console.log("ELS:", els)
    // let els = this.renderRoot?.querySelector('slot')?.assignedElements({ flatten: true })
    // return els.filter((e) => e.tagName === 'MD-NAVIGATION-TAB')
    return els?.assignedElements({ flatten: true })
  }

  static styles = [
    css`
      :host {
        --_container-color: var(--md-navigation-bar-container-color, var(--md-sys-color-surface-container, #f3edf7));
        --_container-elevation: var(--md-navigation-bar-container-elevation, 2);
        --_container-shape: var(--md-navigation-bar-container-shape, var(--md-sys-shape-corner-none, 0px));
        --md-elevation-level: var(--_container-elevation);
        width: 100%;
      }

      .md3-navigation-bar {
        display: flex;
        position: relative;
        width: 100%;
        background-color: var(--_container-color);
        border-radius: var(--_container-shape);
        z-index: 10000;
      }

      .md3-navigation-bar .md3-navigation-bar__tabs-slot-container {
        display: inherit;
        width: inherit;
      }

      md-elevation {
        transition-duration: 280ms;
        z-index: 0;
      }
    `,
  ]
}

customElements.define('md-nav-bar', NavigationBar)
