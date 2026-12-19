import { clientLogosInventory } from '../data/portfolio-assets-data.js';

const logoUrls = import.meta.glob('/assets/clients/client-*.svg', {
  eager: true,
  query: '?url',
  import: 'default',
});

const approvedLogos = clientLogosInventory.map(({ id, svg }) => ({
  id,
  src: logoUrls['/' + svg],
}));

class TrustedClientsManager {
  constructor() {
    this.container = null;
    this.logos = [];
  }

  init(logos = approvedLogos) {
    this.logos = logos;
    this.container = document.getElementById('trustedClients');
    if (!this.container) return;

    if (!this.logos || this.logos.length === 0) {
      // Keep section completely hidden to prevent empty gaps or placeholder clutter
      this.container.classList.add('hidden');
      return;
    }

    this.render();
  }

  render() {
    if (!this.container || this.logos.length === 0) return;

    this.container.classList.remove('hidden');
    const track = this.container.querySelector('.clients-track');
    if (!track) return;

    const tiles = this.logos.map(logo => {
      const tile = document.createElement('div');
      // This approved logo has white artwork and needs a dark surface.
      const surface = logo.id === 'client-06' ? 'bg-slate-800' : 'bg-slate-100';
      tile.classList.add('aspect-square', 'overflow-hidden', 'rounded-xl', surface);

      const image = document.createElement('img');
      image.src = logo.src;
      image.alt = logo.name || '';
      image.width = 1080;
      image.height = 1080;
      image.loading = 'lazy';
      image.decoding = 'async';
      image.className = 'h-full w-full object-contain';
      tile.append(image);
      return tile;
    });
    track.replaceChildren(...tiles);
  }

  setLogos(logos) {
    this.init(logos);
  }
}

export const trustedClientsManager = new TrustedClientsManager();
