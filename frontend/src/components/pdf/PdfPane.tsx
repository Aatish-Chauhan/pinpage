import { useState } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/TextLayer.css'
import { useElementWidth } from '../../hooks/useElementWidth'
import { usePdfDocument } from '../../hooks/usePdfDocument'
import { usePdfSelection } from '../../hooks/usePdfSelection'
import { useAppStore } from '../../store/useAppStore'
import { AddToNotesButton } from './AddToNotesButton'
import { PdfToolbar } from './PdfToolbar'

// The README requires this in the same module that renders <Document>/<Page>.
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

const MIN_ZOOM = 0.5
const MAX_ZOOM = 3
const ZOOM_STEP = 0.25

export function PdfPane() {
  const { file, openFile, handleLoaded } = usePdfDocument()
  // 1 = fit pane width. Page width = pane width × zoom, so it re-fits on resize.
  const [zoom, setZoom] = useState(1)
  const { ref, width } = useElementWidth<HTMLDivElement>()
  const currentPage = useAppStore((s) => s.currentPage)
  const { selection, clearSelection } = usePdfSelection(ref)

  const handleFileChosen = (f: File) => {
    setZoom(1)
    void openFile(f)
  }

  return (
    <div className="flex h-full flex-col">
      <PdfToolbar
        zoom={zoom}
        onZoomIn={() => setZoom((z) => Math.min(z + ZOOM_STEP, MAX_ZOOM))}
        onZoomOut={() => setZoom((z) => Math.max(z - ZOOM_STEP, MIN_ZOOM))}
        onFileChosen={handleFileChosen}
      />
      {/* stable gutter: the scrollbar appearing must not change the measured width */}
      <div ref={ref} className="relative min-h-0 flex-1 overflow-auto p-4 [scrollbar-gutter:stable]">
        {file ? (
          <Document
            file={file}
            onLoadSuccess={handleLoaded}
            loading={<p className="text-muted">Loading PDF…</p>}
            error={<p className="text-muted">Couldn't open this PDF. Is it a valid file?</p>}
          >
            {width > 0 && (
              <Page
                pageNumber={currentPage}
                width={width}
                scale={zoom}
                renderTextLayer
                renderAnnotationLayer={false}
                className="mx-auto w-fit bg-page"
              />
            )}
          </Document>
        ) : (
          <div className="flex h-full items-center justify-center text-muted">
            Open a PDF to start reading.
          </div>
        )}
        {selection && selection.page === currentPage && (
          <AddToNotesButton selection={selection} onDone={clearSelection} />
        )}
      </div>
    </div>
  )
}
