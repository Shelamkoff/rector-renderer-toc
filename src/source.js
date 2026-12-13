import { collectTocHeadings } from './model.js'
import { createInlineTextResolver } from './inlineDefinitions.js'

const EMPTY_DOCUMENT = Object.freeze({ version: '2.0.0', blocks: [] })

export function sameHeadings(left, right) {
  return left.length === right.length && left.every((item, index) =>
    item.id === right[index].id && item.level === right[index].level && item.text === right[index].text)
}

/** Shared heading projection and subscriptions. One instance per document.
 * @param {import('./index.js').TocSourceOptions} [options]
 * @param {() => void} [onDestroy]
 */
export function createTocSourceState(options = {}, onDestroy) {
  if (!options || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('TOC source options must be an object')
  }
  if (options.inlineToText !== undefined && typeof options.inlineToText !== 'function') {
    throw new TypeError('inlineToText must be a function')
  }
  const automaticToText = createInlineTextResolver(options.inlinePlugins)
  // Capture inline definitions once for a whole editor rather than rebuild
  // a type switch/map every time a Heading is edited.
  const extraction = {
    inlineToText: automaticToText || options.inlineToText
      ? (widget, block) => automaticToText?.(widget) ?? options.inlineToText?.(widget, block)
      : undefined,
    textFromBlock: options.textFromBlock,
  }
  if (extraction.textFromBlock !== undefined && typeof extraction.textFromBlock !== 'function') {
    throw new TypeError('textFromBlock must be a function')
  }
  if (options.onError !== undefined && typeof options.onError !== 'function') {
    throw new TypeError('onError must be a function')
  }

  const projectDocument = documentData => collectTocHeadings(documentData, extraction)
  let headings = projectDocument(options.document ?? EMPTY_DOCUMENT)
  let revision = 0
  let destroyed = false
  let delivering = false
  let superseded = false
  const subscribers = new Set()
  const assertLive = () => {
    if (destroyed) throw new Error('TOC source is destroyed')
  }
  const report = error => {
    try {
      /** @type {unknown} */
      const result = options.onError?.(error)
      if (result && (typeof result === 'object' || typeof result === 'function')) Promise.resolve(result).catch(() => {})
    } catch {}
  }
  // A prepared projection can be validated before an external DOM renderer
  // mutates its output. Committing a prepared result never re-runs consumers'
  // possibly fallible canonical text extractors.
  const captureProjection = project => {
    // User callbacks can publish a newer snapshot or retire the source.
    assertLive()
    const expectedRevision = revision
    const next = project()
    assertLive()
    if (revision !== expectedRevision) throw new Error('TOC source changed during heading projection')
    return { next, expectedRevision }
  }
  const setDocument = documentData => {
    const { next } = captureProjection(() => projectDocument(documentData))
    publishHeadings(next)
  }
  const prepareDocument = documentData => {
    const { next, expectedRevision } = captureProjection(() => projectDocument(documentData))
    let used = false
    return () => {
      assertLive()
      if (used) return
      used = true
      // An accepted, newer document supersedes a delayed prepared projection.
      // Rector remains the single source of truth for the actual document.
      if (revision === expectedRevision) publishHeadings(next)
    }
  }
  const publishHeadings = next => {
    assertLive()
    // Even a document with equal headings supersedes previously staged work.
    // Notification deduplication and accepted-document freshness are distinct.
    revision++
    if (sameHeadings(headings, next)) return
    headings = next
    if (delivering) { superseded = true; return }
    delivering = true
    try {
      do {
        superseded = false
        const snapshot = headings
        for (const subscription of [...subscribers]) {
          if (destroyed) break
          // A reentrant update supersedes this notification; restart with
          // the current snapshot rather than send duplicate/stale values.
          if (headings !== snapshot) { superseded = true; break }
          if (!subscribers.has(subscription)) continue
          try {
            const result = subscription.callback(snapshot)
            if (result && (typeof result === 'object' || typeof result === 'function')) {
              Promise.resolve(result).catch(report)
            }
          } catch (error) { report(error) }
        }
      } while (superseded && !destroyed)
    } finally {
      delivering = false
    }
  }

  const source = Object.freeze({
    getHeadings() { assertLive(); return headings },
    setDocument,
    prepareDocument,
    subscribe(callback) {
      assertLive()
      if (typeof callback !== 'function') throw new TypeError('TOC listener must be a function')
      // Subscription identity belongs to each registration, not to the
      // callback function: two owners may intentionally share one callback.
      const subscription = { callback }
      subscribers.add(subscription)
      let active = true
      return () => { if (active) { active = false; subscribers.delete(subscription) } }
    },
    destroy() {
      if (destroyed) return
      // Revoke before consumer-owned unsubscribe hooks run.
      destroyed = true
      try { onDestroy?.() }
      finally {
        subscribers.clear()
        headings = Object.freeze([])
      }
    },
  })
  return { source, assertLive, captureProjection, projectDocument, publishHeadings, report }
}

/** Source owned by the application for a rendered document. */
export function createTocSource(options = {}) {
  return createTocSourceState(options).source
}
