import { portfolioProjectsInventory } from './data/portfolio-assets-data.js';
import { languageManager } from './modules/language.js';
import { portfolioViewer } from './modules/portfolio-viewer.js';

function createProjectCard(project) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#1A1C20] text-start transition-colors hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f57275]';

  const cover = document.createElement('img');
  cover.src = new URL(project.cover, document.baseURI).href;
  cover.alt = '';
  cover.width = 1000;
  cover.height = 563;
  cover.loading = 'lazy';
  cover.decoding = 'async';
  cover.className = 'aspect-video w-full object-cover';

  const caption = document.createElement('span');
  caption.className = 'flex w-full flex-1 items-center justify-between gap-3 p-4 sm:p-5';

  const title = document.createElement('span');
  title.className = 'text-base font-semibold sm:text-lg';
  title.dir = 'auto';

  const arrow = document.createElement('span');
  arrow.className = 'shrink-0 text-lg text-[#f57275] rtl:rotate-180';
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = '→';

  caption.append(title, arrow);
  card.append(cover, caption);
  card.addEventListener('click', () => portfolioViewer.open(project, card));
  return { card, project, title };
}

export function initPortfolioGallery() {
  const grid = document.getElementById('galleryGrid');
  const cards = portfolioProjectsInventory.map(createProjectCard);
  grid.replaceChildren(...cards.map(({ card }) => card));

  function updateLanguage() {
    const isArabic = languageManager.getCurrentLanguage() === 'ar';
    for (const { project, title } of cards) {
      title.textContent = isArabic ? project.titleAr : project.titleEn;
    }
  }

  window.addEventListener('trndk:languageChanged', updateLanguage);
  updateLanguage();
}
