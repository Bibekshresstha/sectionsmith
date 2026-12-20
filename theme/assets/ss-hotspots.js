/*
  <ss-hotspots>: enhances the native <details> hotspots in the Shop the look section.
  - Escape closes the open hotspot and returns focus to its button.
  - A click or tap outside closes it.
  - One open at a time (also covered natively by <details name>, kept here for older browsers).
  - Theme editor: selecting a hotspot block opens it, deselecting closes it.
  - On wide layouts an opening card picks the side and direction that covers no
    other hotspot and stays inside the photo (the Liquid sets a first guess).
*/
if (!customElements.get('ss-hotspots')) {
  class SsHotspots extends HTMLElement {
    connectedCallback() {
      this.onToggle = (event) => {
        const details = event.target;
        if (!(details instanceof HTMLDetailsElement) || !details.open) return;
        this.hotspots().forEach((other) => {
          if (other !== details) other.open = false;
        });
        this.place(details);
      };
      this.onKeydown = (event) => {
        if (event.key !== 'Escape') return;
        const open = this.querySelector('details[open]');
        if (!open) return;
        open.open = false;
        open.querySelector('summary')?.focus();
      };
      this.onPointerDown = (event) => {
        if (!this.contains(event.target)) this.closeAll();
      };
      this.onBlockSelect = (event) => this.setFromEditor(event, true);
      this.onBlockDeselect = (event) => this.setFromEditor(event, false);

      this.addEventListener('toggle', this.onToggle, true);
      this.addEventListener('keydown', this.onKeydown);
      document.addEventListener('pointerdown', this.onPointerDown);
      document.addEventListener('shopify:block:select', this.onBlockSelect);
      document.addEventListener('shopify:block:deselect', this.onBlockDeselect);
    }

    disconnectedCallback() {
      this.removeEventListener('toggle', this.onToggle, true);
      this.removeEventListener('keydown', this.onKeydown);
      document.removeEventListener('pointerdown', this.onPointerDown);
      document.removeEventListener('shopify:block:select', this.onBlockSelect);
      document.removeEventListener('shopify:block:deselect', this.onBlockDeselect);
    }

    hotspots() {
      return Array.from(this.querySelectorAll('details.ss-hotspot'));
    }

    place(details) {
      // Phones show the card in a fixed spot along the bottom of the photo.
      if (getComputedStyle(details).position !== 'absolute') return;
      const card = details.querySelector('.ss-hotspot__card');
      if (!card) return;
      const photo = this.getBoundingClientRect();
      const dots = this.hotspots()
        .filter((other) => other !== details)
        .map((other) => other.querySelector('summary').getBoundingClientRect());
      const has = (name) => details.classList.contains(`ss-hotspot--${name}`);
      const side = has('start') ? 'start' : 'end';
      const flip = side === 'start' ? 'end' : 'start';
      const edge = has('above') ? 'above' : 'below';
      const other = edge === 'above' ? 'below' : 'above';
      // The Liquid's first guess, then beside the dot the other ways, then centred over or under it.
      const tries = [[side, edge], [side, other], [flip, edge], [flip, other], ['center', 'above'], ['center', 'below']];
      let best = null;
      for (const [x, y] of tries) {
        this.setPlacement(details, x, y);
        const r = card.getBoundingClientRect();
        const covered = dots.filter((d) => d.right > r.left && d.left < r.right && d.bottom > r.top && d.top < r.bottom).length;
        const outsidePhoto = r.left < photo.left || r.right > photo.right || r.top < photo.top || r.bottom > photo.bottom;
        const offScreen = r.left < 0 || r.right > document.documentElement.clientWidth;
        // Off screen is unusable; covering a hotspot is worse than spilling past the photo's edge.
        const score = (offScreen ? 8 : 0) + covered * 2 + (outsidePhoto ? 1 : 0);
        if (score === 0) return;
        if (!best || score < best.score) best = { x, y, score };
      }
      this.setPlacement(details, best.x, best.y);
    }

    setPlacement(details, side, edge) {
      details.classList.remove('ss-hotspot--start', 'ss-hotspot--end', 'ss-hotspot--center', 'ss-hotspot--above', 'ss-hotspot--below');
      details.classList.add(`ss-hotspot--${side}`, `ss-hotspot--${edge}`);
    }

    closeAll() {
      this.hotspots().forEach((details) => {
        details.open = false;
      });
    }

    setFromEditor(event, open) {
      const target = event.target;
      if (!(target instanceof HTMLDetailsElement) || !this.contains(target)) return;
      if (open) this.closeAll();
      target.open = open;
    }
  }

  customElements.define('ss-hotspots', SsHotspots);
}
