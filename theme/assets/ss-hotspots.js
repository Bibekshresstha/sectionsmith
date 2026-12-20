/*
  <ss-hotspots>: enhances the native <details> hotspots in the Shop the look section.
  - Escape closes the open hotspot and returns focus to its button.
  - A click or tap outside closes it.
  - One open at a time (also covered natively by <details name>, kept here for older browsers).
  - Theme editor: selecting a hotspot block opens it, deselecting closes it.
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
