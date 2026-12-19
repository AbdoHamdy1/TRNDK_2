import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.min.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = workerUrl;

const resources = import.meta.env.DEV
  ? new URL('../../', new URL(workerUrl, document.baseURI))
  : new URL('./assets/pdfjs/', document.baseURI);

export function openPdf(url) {
  return getDocument({
    url,
    disableAutoFetch: true,
    disableStream: true,
    cMapUrl: new URL('cmaps/', resources).href,
    standardFontDataUrl: new URL('standard_fonts/', resources).href,
    iccUrl: new URL('iccs/', resources).href,
    wasmUrl: new URL('wasm/', resources).href,
  });
}
