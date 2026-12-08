/**
 * @license
 * Copyright 2026 Material Authors
 * SPDX-License-Identifier: Apache-2.0
 */

import { isServer } from 'lit'

export const WINDOW_THRESHOLD = 240
export const WINDOW_RADIUS = 100

export const clampIndex = (index, count) => (count <= 0 ? 0 : Math.min(Math.max(0, index), count - 1))

export const wrapIndex = (index, count) => (count <= 0 ? 0 : ((index % count) + count) % count)

export function countDecimals(num) {
  if (!Number.isFinite(num)) return 0
  const str = String(num)
  if (str.includes('e-')) return Math.min(6, Number(str.split('e-')[1]) || 0)
  const dot = str.indexOf('.')
  return dot === -1 ? 0 : Math.min(6, str.length - dot - 1)
}

export function parseOptionsAttribute(attrValue) {
  if (attrValue === null || attrValue === undefined || attrValue === '') return null
  try {
    const parsed = JSON.parse(attrValue)
    return Array.isArray(parsed) ? parsed : null
  } catch {
    const parts = String(attrValue)
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean)
    return parts.length > 0 ? parts : null
  }
}

export function normalizeOptionsList(options) {
  if (!Array.isArray(options) || options.length === 0) return []
  return options.map((entry) => {
    if (entry !== null && typeof entry === 'object') {
      const val = String(entry.value ?? entry.label ?? '')
      const lbl = String(entry.label ?? entry.value ?? '')
      return { value: val, label: lbl, ariaLabel: entry.ariaLabel ? String(entry.ariaLabel) : '' }
    }
    return { value: String(entry), label: String(entry), ariaLabel: '' }
  })
}

export function computeRangeSpec(minVal, maxVal, stepVal) {
  const min = Number.isFinite(Number(minVal)) ? Number(minVal) : 0
  const rawMax = Number(maxVal)
  const max = Number.isFinite(rawMax) ? Math.max(min, rawMax) : Math.max(min, 99)
  const rawStep = Number(stepVal)
  const step = Number.isFinite(rawStep) && rawStep > 0 ? rawStep : 1
  return { min, max, step, decimals: Math.max(countDecimals(min), countDecimals(step)) }
}

export function formatNumericValue(num, decimals, pad) {
  if (!Number.isFinite(num)) return ''
  const fixed = decimals > 0 ? num.toFixed(decimals) : String(num)
  const padCount = Number.isFinite(pad) && pad > 0 ? Math.floor(pad) : 0
  if (padCount <= 0) return fixed
  const isNeg = num < 0
  const [intPart, decPart] = (isNeg ? fixed.slice(1) : fixed).split('.')
  const padded = intPart.padStart(padCount, '0')
  return `${isNeg ? '-' : ''}${decPart !== undefined ? `${padded}.${decPart}` : padded}`
}

export function resolveOptionIndex(options, rawStr, { allowPrefix = false } = {}) {
  const exactIdx = options.findIndex((o) => o.value === rawStr)
  if (exactIdx !== -1) return exactIdx
  const lower = rawStr.toLowerCase()
  const ciIdx = options.findIndex((o) => o.value.toLowerCase() === lower || o.label.toLowerCase() === lower)
  if (ciIdx !== -1 || !allowPrefix) return ciIdx
  return options.findIndex((o) => o.label.toLowerCase().startsWith(lower) || o.value.toLowerCase().startsWith(lower))
}

export function resolveNumericIndex(rawStr, { min, max, step }, count) {
  const num = Number(rawStr)
  if (!Number.isFinite(num)) return -1
  return clampIndex(Math.round((Math.min(Math.max(num, min), max) - min) / step), count)
}

export function computeWindowBounds(totalSlots, centerSlot) {
  if (totalSlots <= WINDOW_THRESHOLD) {
    return { useWindow: false, winStart: 0, winEnd: Math.max(0, totalSlots - 1), total: totalSlots }
  }
  return {
    useWindow: true,
    winStart: Math.max(0, centerSlot - WINDOW_RADIUS),
    winEnd: Math.min(totalSlots - 1, centerSlot + WINDOW_RADIUS),
    total: totalSlots,
  }
}

export function setScrollTopInstant(scroller, top) {
  const prevBehavior = scroller.style.scrollBehavior
  scroller.style.scrollBehavior = 'auto'
  scroller.scrollTop = top
  scroller.style.scrollBehavior = prevBehavior
}

export function prefersReducedMotion() {
  return (
    !isServer &&
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  )
}
