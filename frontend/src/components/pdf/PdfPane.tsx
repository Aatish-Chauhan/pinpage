import { useCallback, useRef, useState } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/TextLayer.css'
import { useElementWidth } from '../../hooks/useElementWidth'
import { usePdfDocument } from '../../hooks/usePdfDocument'
import { usePdfSelection } from '../../hooks/usePdfSelection'
import { cropCanvas, saveSnip } from '../../lib/snips'
import { useAppStore } from '../../store/useAppStore'
import { SelectionMenu } from './SelectionMenu'
import { SnipLayer, type SnipResult } from './SnipLayer'
import { SummariseDialog } from './SummariseDialog'
import { PdfToolbar } from './PdfToolbar'
import { RecentList } from './RecentPdfs'

// The README requires this in the same module that renders <Document>/<Page>.
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

const MIN_ZOOM = 0.5
const MAX_ZOOM = 3
const ZOOM_STEP = 0.25
const PAGE_MAT = 24 // the warm p-3 mat around the page, both sides (px)

export function PdfPane() {
  const { file, openFile, openStored, handleLoaded } = usePdfDocument()
  const [summariseOpen, setSummariseOpen] = useState(false)
  // 1 = fit pane width. Page width = pane width × zoom, so it re-fits on resize.
  const [zoom, setZoom] = useState(1)
  const { ref, width } = useElementWidth<HTMLDivElement>()
  const currentPage = useAppStore((s) => s.currentPage)
  const { selection, clearSelection } = usePdfSelection(ref, `${currentPage}:${zoom}:${width}`)
  const [snipMode, setSnipMode] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const cancelSnip = useCallback(() => setSnipMode(false), [])

  const toggleSnip = () => {
    clearSelection()
    setSnipMode((on) => !on)
  }

  // Crop → save to Dexie → insert a snip node (id only) into the notes.
  const handleSnip = async ({ region, pageWidth, pageHeight }: SnipResult) => {
    setSnipMode(false) // one capture per click of Snip
    const canvas = canvasRef.current
    const { currentDoc: docId, currentPage: page, insertIntoNotes } = useAppStore.getState()
    if (!canvas || !docId) return
    try {
      const blob = await cropCanvas(canvas, pageWidth, region)
      const rect = {
        x: region.x / pageWidth,
        y: region.y / pageHeight,
        w: region.w / pageWidth,
        h: region.h / pageHeight,
      }
      const snipId = await saveSnip(docId, page, rect, blob)
      insertIntoNotes({ type: 'snip', attrs: { snipId, docId, page } })
    } catch (err) {
      console.error('Snip failed', err)
    }
  }

  const handleFileChosen = (f: File) => {
    setZoom(1)
    void openFile(f)
  }

  const handleRecent = (fingerprint: string) => {
    setZoom(1)
    openStored(fingerprint).catch((err) => console.error('Could not reopen PDF', err))
  }

  return (
    <div className="flex h-full flex-col">
      <PdfToolbar
        zoom={zoom}
        onZoomIn={() => setZoom((z) => Math.min(z + ZOOM_STEP, MAX_ZOOM))}
        onZoomOut={() => setZoom((z) => Math.max(z - ZOOM_STEP, MIN_ZOOM))}
        onFileChosen={handleFileChosen}
        onRecent={handleRecent}
        onSummarise={() => setSummariseOpen((open) => !open)}
        snipActive={snipMode}
        onSnip={toggleSnip}
      />
      {summariseOpen && (
        // zero-height anchor so the dialog floats over the page instead of pushing it down
        <div className="relative">
          <SummariseDialog onClose={() => setSummariseOpen(false)} />
        </div>
      )}
      {/* stable gutter: the scrollbar appearing must not change the measured width */}
      <div ref={ref} className="relative min-h-0 flex-1 overflow-auto bg-bg p-4 [scrollbar-gutter:stable]">
        {file ? (
          <Document
            file={file}
            onLoadSuccess={handleLoaded}
            loading={<p className="text-muted">Loading PDF…</p>}
            error={<p className="text-muted">Couldn't open this PDF. Is it a valid file?</p>}
          >
            {width > PAGE_MAT && (
              // mat is a wrapper, not padding on <Page>: the text layer is positioned from the page's corner
              <div className="mx-auto w-fit rounded-md bg-page p-3">
              <Page
                pageNumber={currentPage}
                width={width - PAGE_MAT}
                scale={zoom}
                renderTextLayer
                renderAnnotationLayer={false}
                canvasRef={canvasRef}
                className="mx-auto w-fit bg-page"
              >
                {snipMode && <SnipLayer onSnip={handleSnip} onCancel={cancelSnip} />}
              </Page>
              </div>
            )}
          </Document>
        ) : (
          <div className="mx-auto flex w-full max-w-sm flex-col gap-4 pt-6 text-muted">
            <p className="text-center">Open a PDF to start reading, or pick one you've read before.</p>
            <RecentList onPick={handleRecent} />
          </div>
        )}
        {selection && !snipMode && <SelectionMenu selection={selection} onClose={clearSelection} />}
      </div>
    </div>
  )
}
