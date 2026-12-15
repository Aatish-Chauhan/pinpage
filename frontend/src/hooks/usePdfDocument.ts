import type { PDFDocumentProxy } from 'pdfjs-dist'
import { useCallback, useEffect, useRef, useState } from 'react'
import { fingerprintFile, getLastOpenedDocument, reopenDocument, updateDocument, upsertDocument } from '../lib/documents'
import { useAppStore } from '../store/useAppStore'

// Save the current page now: the debounced save below is cancelled when the document changes.
async function saveCurrentPage() {
  const { currentDoc, currentPage, pageCount } = useAppStore.getState()
  if (currentDoc && pageCount > 0) await updateDocument(currentDoc, { lastPage: currentPage }).catch(() => undefined)
}

// Owns which PDF is open and keeps it in sync with Dexie.
export function usePdfDocument() {
  const [file, setFile] = useState<Blob | null>(null)
  // Page to show once react-pdf reports the page count (we can't clamp before that).
  const pendingPage = useRef(1)
  const userOpened = useRef(false)
  const currentDoc = useAppStore((s) => s.currentDoc)
  const currentPage = useAppStore((s) => s.currentPage)
  const pageCount = useAppStore((s) => s.pageCount)

  const show = useCallback((blob: Blob, fingerprint: string, page: number) => {
    const store = useAppStore.getState()
    store.setPageCount(0) // pauses lastPage saving until the new file has loaded
    store.setCurrentDoc(fingerprint)
    pendingPage.current = page
    store.setPdfDoc(null)
    setFile(blob)
  }, [])

  const openFile = async (f: File) => {
    userOpened.current = true
    await saveCurrentPage()
    const fingerprint = await fingerprintFile(f)
    let lastPage = 1
    try {
      lastPage = await upsertDocument(f, fingerprint)
    } catch (err) {
      console.error('Could not save document to IndexedDB', err) // still show the PDF
    }
    show(f, fingerprint, lastPage)
  }

  // Open a PDF that is already stored on this device (Recent list), at the page it was left on.
  const openStored = useCallback(
    async (fingerprint: string) => {
      if (fingerprint === useAppStore.getState().currentDoc) return
      userOpened.current = true
      await saveCurrentPage()
      const doc = await reopenDocument(fingerprint)
      if (doc) show(doc.fileBlob, doc.fingerprint, doc.lastPage)
    },
    [show],
  )

  // Requests from elsewhere (the notes pane) to open a stored PDF.
  const openRequest = useAppStore((s) => s.openDocRequest)
  useEffect(() => {
    if (!openRequest) return
    useAppStore.getState().requestOpenDoc(null)
    openStored(openRequest).catch((err) => console.error('Could not open requested PDF', err))
  }, [openRequest, openStored])

  // On start (and when coming back from /progress), reopen the most recent document.
  useEffect(() => {
    let cancelled = false
    getLastOpenedDocument()
      .then((doc) => {
        if (cancelled || !doc || userOpened.current) return
        const store = useAppStore.getState()
        // The store survives route changes and may be ahead of the debounced save.
        const page = store.currentDoc === doc.fingerprint ? store.currentPage : doc.lastPage
        show(doc.fileBlob, doc.fingerprint, page)
      })
      .catch((err) => console.error('Could not reopen last document', err))
    return () => {
      cancelled = true
    }
  }, [show])

  const handleLoaded = (pdf: PDFDocumentProxy) => {
    const { numPages } = pdf
    const store = useAppStore.getState()
    store.setPdfDoc(pdf)
    store.setPageCount(numPages)
    store.setCurrentPage(Math.min(Math.max(pendingPage.current, 1), numPages))
    if (store.currentDoc) void updateDocument(store.currentDoc, { pageCount: numPages })
  }

  useEffect(() => {
    if (!currentDoc || pageCount === 0) return
    const timer = setTimeout(() => void updateDocument(currentDoc, { lastPage: currentPage }), 500)
    return () => clearTimeout(timer)
  }, [currentDoc, currentPage, pageCount])

  // react-pdf destroys the document when the pane unmounts (e.g. on /progress).
  useEffect(() => () => useAppStore.getState().setPdfDoc(null), [])

  return { file, openFile, openStored, handleLoaded }
}
