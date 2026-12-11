import { createTocRenderer, createTocSource, renderTocDocument, type TocData } from '../src/index.js'
import type { EditorBlockData, EditorOutputData } from '@shelamkoff/rector-model/types'
import type { BlockRendererDefinition } from '@shelamkoff/rector-model/renderer/runtimeTypes.js'

const source = createTocSource()
const definition: BlockRendererDefinition<EditorBlockData<'toc', TocData>> = createTocRenderer({ source })
const data: EditorOutputData = { version: '2.0.0', blocks: [] }
source.setDocument(data)
renderTocDocument({ renderTo() {} }, data, document.createElement('article'), { source })
void definition
