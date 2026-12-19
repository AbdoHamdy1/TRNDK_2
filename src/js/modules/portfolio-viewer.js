import { languageManager } from './language.js';

// PDF page units are points (72 per inch). Browser layout uses 96 CSS pixels per inch.
const actualSize = 96 / 72;
const maxScale = 4 * actualSize;
const translate = key => languageManager.getTranslation('gallery.' + key, languageManager.getCurrentLanguage());

class PortfolioViewer {
  constructor() {
    this.dialog = document.getElementById('pdfViewer');
    this.title = document.getElementById('pdfTitle');
    this.stage = document.getElementById('pdfStage');
    this.slot = document.getElementById('pdfCanvasSlot');
    this.status = document.getElementById('pdfStatus');
    this.statusMessage = document.getElementById('pdfStatusMessage');
    this.spinner = this.status.querySelector('.pdf-spinner');
    this.fallback = document.getElementById('pdfFallback');
    this.previous = document.getElementById('previousPage');
    this.next = document.getElementById('nextPage');
    this.pageInput = document.getElementById('pdfPage');
    this.pageCount = document.getElementById('pdfPageCount');
    this.zoomOut = document.getElementById('zoomOut');
    this.zoomIn = document.getElementById('zoomIn');
    this.fitWidth = document.getElementById('fitWidth');
    this.fitPage = document.getElementById('fitPage');
    this.zoomValue = document.getElementById('zoomValue');
    this.fullscreen = document.getElementById('pdfFullscreen');
    this.fullscreen.hidden = !document.fullscreenEnabled || !document.documentElement.requestFullscreen;
    this.session = null;

    document.getElementById('closeViewer').addEventListener('click', () => this.dialog.close());
    this.dialog.addEventListener('close', () => this.close());
    this.dialog.addEventListener('keydown', event => this.handleKey(event));
    this.previous.addEventListener('click', () => this.goToPage(this.session.page - 1));
    this.next.addEventListener('click', () => this.goToPage(this.session.page + 1));
    this.pageInput.addEventListener('change', () => this.goToPage(this.pageInput.valueAsNumber));
    this.pageInput.addEventListener('keydown', event => {
      if (event.key === 'Enter') this.pageInput.blur();
    });
    this.zoomOut.addEventListener('click', () => this.zoom(0.8));
    this.zoomIn.addEventListener('click', () => this.zoom(1.25));
    this.fitWidth.addEventListener('click', () => this.fit('width'));
    this.fitPage.addEventListener('click', () => this.fit('page'));
    this.fullscreen.addEventListener('click', () => this.toggleFullscreen());
    document.addEventListener('fullscreenchange', () => this.updateFullscreen());
    window.addEventListener('trndk:languageChanged', () => this.updateLanguage());

    this.bindSwipe();
    this.resizeObserver = new ResizeObserver(() => {
      const session = this.session;
      if (!this.dialog.open || !session?.document) return;
      clearTimeout(session.resizeTimer);
      session.resizeTimer = setTimeout(() => this.renderPage(session), 80);
    });
  }

  async open(project, trigger) {
    if (this.session) return;
    const session = {
      project, trigger,
      scrollY: window.scrollY,
      triggerTop: trigger.getBoundingClientRect().top,
      language: languageManager.getCurrentLanguage(),
      page: 1,
      mode: 'page',
      request: 0,
      status: 'loading',
    };
    this.session = session;
    this.updateControls();
    this.updateLanguage();
    this.dialog.showModal();
    this.resizeObserver.observe(this.stage);

    try {
      const { openPdf } = await import('./pdf-document.js');
      if (this.session !== session || !this.dialog.open) return;
      session.loadingTask = openPdf(new URL(project.file, document.baseURI).href);
      session.document = await session.loadingTask.promise;
      if (this.session !== session || !this.dialog.open) return;
      this.renderPage(session);
    } catch (error) {
      if (this.session === session) this.showError(session, error);
    }
  }

  close() {
    const session = this.session;
    if (!session) return;
    this.session = null;
    this.resizeObserver.disconnect();
    clearTimeout(session.resizeTimer);
    session.renderTask?.cancel();
    session.loadingTask?.destroy().catch(error => console.error('PDF cleanup failed', error));
    this.slot.replaceChildren();
    this.fallback.removeAttribute('href');
    if (session.enteredFullscreen && document.fullscreenElement) {
      document.exitFullscreen().catch(error => console.error('Fullscreen exit failed', error));
    }

    // Keep the same card at the same screen position when translated content reflows.
    session.trigger.focus({ preventScroll: true });
    const cardTop = session.trigger.getBoundingClientRect().top;
    const top = session.language === languageManager.getCurrentLanguage()
      ? session.scrollY
      : window.scrollY + cardTop - session.triggerTop;
    window.scrollTo({ top, behavior: 'instant' });
  }

  async toggleFullscreen() {
    const session = this.session;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        // Modal dialogs cannot themselves be fullscreen targets.
        await document.documentElement.requestFullscreen();
        session.enteredFullscreen = true;
        if (this.session !== session && document.fullscreenElement) await document.exitFullscreen();
      }
    } catch (error) {
      this.fullscreen.hidden = true;
      console.warn('Fullscreen unavailable', error);
    }
  }

  updateFullscreen() {
    const active = Boolean(document.fullscreenElement);
    this.fullscreen.setAttribute('aria-pressed', String(active));
    this.fullscreen.title = translate(active ? 'exitFullscreen' : 'fullscreen');
    this.fullscreen.setAttribute('aria-label', this.fullscreen.title);
  }

  handleKey(event) {
    const session = this.session;
    if (!session?.document || event.target === this.pageInput || event.altKey || event.ctrlKey || event.metaKey) return;
    const forward = document.documentElement.dir === 'rtl' ? -1 : 1;
    switch (event.key) {
      case 'ArrowLeft': this.goToPage(session.page - forward); break;
      case 'ArrowRight': this.goToPage(session.page + forward); break;
      case 'PageDown': this.goToPage(session.page + 1); break;
      case 'PageUp': this.goToPage(session.page - 1); break;
      case 'Home': this.goToPage(1); break;
      case 'End': this.goToPage(session.document.numPages); break;
      case '+':
      case '=': this.zoom(1.25); break;
      case '-': this.zoom(0.8); break;
      case '0': this.fit('page'); break;
      default: return;
    }
    event.preventDefault();
  }

  bindSwipe() {
    let start;
    this.stage.addEventListener('touchstart', event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });
    this.stage.addEventListener('touchend', event => {
      const session = this.session;
      if (!start || !session?.document || this.stage.scrollWidth > this.stage.clientWidth) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.clientX;
      const dy = end.clientY - start.clientY;
      start = null;
      if (Math.abs(dx) < 55 || Math.abs(dx) < 2 * Math.abs(dy)) return;
      const next = document.documentElement.dir === 'rtl' ? dx > 0 : dx < 0;
      this.goToPage(session.page + (next ? 1 : -1));
    }, { passive: true });
  }

  goToPage(page) {
    const session = this.session;
    if (!session?.document) return;
    const nextPage = Number.isInteger(page)
      ? Math.max(1, Math.min(session.document.numPages, page))
      : session.page;
    this.pageInput.value = String(nextPage);
    if (session.page === nextPage) return;
    session.page = nextPage;
    this.updateControls();
    this.renderPage(session);
  }

  fit(mode) {
    const session = this.session;
    if (!session?.document) return;
    session.mode = mode;
    this.renderPage(session);
  }

  zoom(factor) {
    const session = this.session;
    if (!session?.scale) return;
    session.mode = 'manual';
    session.scale = Math.max(session.minScale, Math.min(maxScale, session.scale * factor));
    this.renderPage(session);
  }

  updateControls() {
    const { document: pdf, page, mode, scale, minScale } = this.session;
    const total = pdf?.numPages;
    this.pageInput.value = String(page);
    this.pageInput.max = total || 1;
    this.pageCount.textContent = total || '–';
    this.zoomValue.textContent = scale ? Math.round(scale / actualSize * 100) + '%' : '–';
    this.pageInput.disabled = !total;
    this.previous.disabled = !total || page <= 1;
    this.next.disabled = !total || page >= total;
    this.zoomOut.disabled = !scale || scale <= minScale;
    this.zoomIn.disabled = !scale || scale >= maxScale;
    this.fitWidth.disabled = this.fitPage.disabled = !total;
    this.fitWidth.setAttribute('aria-pressed', String(mode === 'width'));
    this.fitPage.setAttribute('aria-pressed', String(mode === 'page'));
  }

  updateLanguage() {
    const session = this.session;
    if (!session) return;
    const { project } = session;
    this.title.textContent = languageManager.getCurrentLanguage() === 'ar' ? project.titleAr : project.titleEn;
    for (const control of this.dialog.querySelectorAll('[data-i18n-aria]')) {
      control.title = control.getAttribute('aria-label');
    }
    this.updateFullscreen();
    this.status.hidden = !session.status;
    this.statusMessage.textContent = session.status ? translate(session.status) : '';
    this.spinner.hidden = session.status !== 'loading';
    this.fallback.hidden = session.status !== 'loadError';
    const canvas = this.slot.querySelector('canvas');
    if (canvas) canvas.setAttribute('aria-label', translate('page') + ' ' + canvas.dataset.page);
  }

  getViewport(session, page) {
    const base = page.getViewport({ scale: 1 });
    const bounds = this.stage.getBoundingClientRect();
    const width = Math.floor(bounds.width);
    const height = Math.floor(bounds.height);
    const fitPage = Math.min(width / base.width, height / base.height);
    session.minScale = Math.min(fitPage, actualSize * 0.1);
    // Reserve the scrollbar only when a width-fitted page actually needs vertical scrolling.
    const needsScroll = session.mode === 'width' && width * base.height / base.width > height;
    this.stage.style.overflowY = needsScroll ? 'scroll' : 'auto';
    if (session.mode === 'page') session.scale = fitPage;
    if (session.mode === 'width') {
      // clientWidth rounds fractional pixels up on some displays.
      session.scale = (needsScroll ? this.stage.clientWidth - 1 : width) / base.width;
    }
    return page.getViewport({ scale: session.scale });
  }

  async renderPage(session) {
    if (!this.dialog.open || this.session !== session) return;
    const request = ++session.request;
    const isCurrent = () => this.dialog.open && this.session === session && session.request === request;
    const pageNumber = session.page;
    session.renderTask?.cancel();
    if (Number(this.slot.firstElementChild?.dataset.page) !== pageNumber) {
      session.status = 'loading';
      this.updateLanguage();
    }
    try {
      const page = await session.document.getPage(pageNumber);
      if (!isCurrent()) return;
      const viewport = this.getViewport(session, page);
      this.updateControls();
      const current = this.slot.firstElementChild;
      const samePage = Number(current?.dataset.page) === pageNumber;
      if (samePage && current.dataset.scale === String(session.scale)) {
        session.status = null;
        this.updateLanguage();
        return;
      }

      // Keep one visible page while the replacement renders, with a bounded backing store.
      const pixelScale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(8000000 / (viewport.width * viewport.height)));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width * pixelScale));
      canvas.height = Math.max(1, Math.round(viewport.height * pixelScale));
      canvas.style.width = viewport.width + 'px';
      canvas.style.height = viewport.height + 'px';
      canvas.dataset.page = pageNumber;
      canvas.dataset.scale = session.scale;
      canvas.setAttribute('role', 'img');
      const task = page.render({
        canvas,
        viewport,
        transform: [canvas.width / viewport.width, 0, 0, canvas.height / viewport.height, 0, 0],
      });
      session.renderTask = task;
      await task.promise;
      if (!isCurrent()) return;

      session.renderTask = null;
      session.status = null;
      if (session.visiblePage !== page) session.visiblePage?.cleanup();
      session.visiblePage = page;
      const centerX = (this.stage.scrollLeft + this.stage.clientWidth / 2) / this.stage.scrollWidth;
      const centerY = (this.stage.scrollTop + this.stage.clientHeight / 2) / this.stage.scrollHeight;
      this.slot.replaceChildren(canvas);
      if (samePage && session.mode === 'manual') {
        this.stage.scrollLeft = centerX * this.stage.scrollWidth - this.stage.clientWidth / 2;
        this.stage.scrollTop = centerY * this.stage.scrollHeight - this.stage.clientHeight / 2;
      } else {
        this.stage.scrollTo(0, 0);
      }
      this.updateLanguage();
    } catch (error) {
      if (isCurrent()) this.showError(session, error);
    }
  }

  showError(session, error) {
    console.error('Portfolio PDF failed to render', error);
    session.status = 'loadError';
    this.fallback.href = new URL(session.project.file, document.baseURI).href;
    this.updateLanguage();
  }
}

export const portfolioViewer = new PortfolioViewer();
