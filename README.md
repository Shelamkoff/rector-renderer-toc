# Rector TOC renderer

Renders a table of contents from a saved Rector document. Heading links use block IDs and stay stable when titles change.

## Install

~~~sh
npm install @shelamkoff/rector-renderer @shelamkoff/rector-renderer-heading @shelamkoff/rector-renderer-toc
~~~

## Render a document

~~~js
import { EditorRenderer } from '@shelamkoff/rector-renderer'
import { createHeaderRenderer } from '@shelamkoff/rector-renderer-heading'
import { createTocSource, createTocRenderer, renderTocDocument } from '@shelamkoff/rector-renderer-toc'

const source = createTocSource()
const renderer = new EditorRenderer()
const anchorPrefix = 'article-'
renderer.registerRenderer(createHeaderRenderer(renderer.getClassPrefix(), {}))
renderer.registerRenderer(createTocRenderer({ source, anchorPrefix }))
renderTocDocument(renderer, documentData, document.querySelector('#article'), { source, anchorPrefix })
~~~

Use one source and anchor prefix per article. Register renderers for the other block types in your document. Pass the inline definitions used by the editor to `createTocSource({ inlinePlugins })` when headings contain inline widgets.

When the application removes the article, call `renderer.destroy()` and `source.destroy()`.

For bundler-managed styles, set `injectStyles: false` and import the renderer engine stylesheet and `@shelamkoff/rector-renderer-toc/styles.css`. The [editor plugin](https://github.com/Shelamkoff/rector-toc-plugin) uses the same TOC schema.

[MIT license](LICENSE)
