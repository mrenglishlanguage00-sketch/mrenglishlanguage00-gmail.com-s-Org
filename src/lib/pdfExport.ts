import { jsPDF } from 'jspdf';
import { toPng } from 'html-to-image';

export interface PdfExportOptions {
  dpi?: 200 | 300;
  onProgress?: (done: number, total: number) => void;
}

async function waitForPageImages(pages: HTMLElement[]): Promise<void> {
  const imgs = pages.flatMap((page) => Array.from(page.querySelectorAll('img')));
  if (imgs.length === 0) return;
  await Promise.all(
    imgs.map(async (img) => {
      try {
        if (!img.complete) {
          await new Promise<void>((resolve) => {
            const done = () => {
              img.removeEventListener('load', done);
              img.removeEventListener('error', done);
              resolve();
            };
            img.addEventListener('load', done, { once: true });
            img.addEventListener('error', done, { once: true });
            setTimeout(done, 4000);
          });
        }
        if (typeof img.decode === 'function') {
          await img.decode().catch(() => {});
        }
      } catch {
        // Ignore broken/third-party decode failures cleanly
      }
    })
  );
}

/**
 * Exports all A4 pages rendered inside a container (`[data-a4-page="true"]`)
 * directly into a crisp multi-page A4 Portrait PDF document (210mm x 297mm).
 */
export async function exportA4ContainerToPdf(
  containerEl: HTMLElement | null,
  filename: string,
  optionsOrProgress?: ((done: number, total: number) => void) | PdfExportOptions
): Promise<void> {
  if (!containerEl) {
    throw new Error('Printable A4 container is not mounted');
  }

  const opts: PdfExportOptions =
    typeof optionsOrProgress === 'function'
      ? { dpi: 300, onProgress: optionsOrProgress }
      : optionsOrProgress || { dpi: 300 };

  const dpi: 200 | 300 = opts.dpi === 200 ? 200 : 300;
  const pixelRatio = dpi === 300 ? 3 : 2.1;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed cleanly if font API is unavailable
    }
  }

  const pages = Array.from(containerEl.querySelectorAll<HTMLElement>('[data-a4-page="true"]'));
  if (pages.length === 0) {
    throw new Error('No A4 pages found to export');
  }

  await waitForPageImages(pages);

  // Temporarily reset any preview scale transform or zoom on `.print-container` / `.a4-stage` so captures are 1:1
  const scaledContainers = Array.from(
    containerEl.querySelectorAll<HTMLElement>('.print-container, .a4-stage')
  );
  if (containerEl.classList.contains('print-container') || containerEl.classList.contains('a4-stage')) {
    scaledContainers.unshift(containerEl);
  }
  const previousTransforms = scaledContainers.map((el) => ({
    el,
    transform: el.style.transform,
    transformOrigin: el.style.transformOrigin,
    zoom: el.style.zoom,
  }));

  try {
    scaledContainers.forEach((el) => {
      el.style.transform = 'none';
      el.style.transformOrigin = 'top center';
      el.style.zoom = '1';
    });

    await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    for (let i = 0; i < pages.length; i++) {
      const pageEl = pages[i];
      const width = pageEl.offsetWidth || 794;
      const height = pageEl.offsetHeight || 1123;

      const pngDataUrl = await toPng(pageEl, {
        width,
        height,
        pixelRatio,
        backgroundColor: '#ffffff',
        cacheBust: true,
        style: {
          transform: 'none',
          zoom: '1',
          margin: '0',
          boxShadow: 'none',
          borderRadius: '0',
        },
      });

      if (i > 0) {
        pdf.addPage('a4', 'portrait');
      }

      pdf.addImage(pngDataUrl, 'PNG', 0, 0, 210, 297, undefined, dpi === 300 ? 'SLOW' : 'FAST');
      opts.onProgress?.(i + 1, pages.length);
    }

    const baseName = (filename || 'exam').replace(/[^\w\u0600-\u06FF.-]+/g, '_');
    const finalName = baseName.toLowerCase().endsWith('.pdf') ? baseName : `${baseName}.pdf`;
    pdf.save(finalName);
  } finally {
    previousTransforms.forEach(({ el, transform, transformOrigin, zoom }) => {
      el.style.transform = transform;
      el.style.transformOrigin = transformOrigin;
      el.style.zoom = zoom;
    });
  }
}
