import type { EditorOutputData } from '@shelamkoff/rector-model/types'
import type { TocData, TocHeading, TocOptions, TocSource, TocSourceOptions } from './index.js'
export { TOC_TYPE, DEFAULT_TOC_DATA, tocSchema, normalizeTocData, htmlToText, collectTocHeadings, buildTocTree, tocAnchorId } from './index.js'
export type { TocBlock, TocData, TocExtractionOptions, TocHeading, TocOptions, TocSourceOptions, TocTreeNode, TocSource } from './index.js'

export declare const tocStyleUrl: string
export declare function createTocView(ownerDocument: Document, options?: Pick<TocOptions, 'anchorPrefix' | 'navigate'>): {
  element: HTMLElement
  render(data: Readonly<TocData>, headings: readonly TocHeading[]): void
  destroy(): void
}
export declare function sameHeadings(left: readonly TocHeading[], right: readonly TocHeading[]): boolean
export declare function createTocSourceState(options?: TocSourceOptions, onDestroy?: () => void): {
  source: TocSource
  assertLive(): void
  captureProjection<T>(project: () => T): { next: T, expectedRevision: number }
  /** A single heading update projects the changed blocks without serializing the document. */
  projectDocument(data: Pick<EditorOutputData, 'blocks'> & Partial<EditorOutputData>): readonly TocHeading[]
  publishHeadings(headings: readonly TocHeading[]): void
  report(error: unknown): void
}
