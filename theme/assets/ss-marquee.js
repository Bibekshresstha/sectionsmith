/*
  <ss-marquee>: the pause/play button for the CSS-animated marquee.
  The animation itself is CSS; reduced-motion visitors never see it move.
*/
if (!customElements.get('ss-marquee')) {
  class SsMarquee extends HTMLElement {
    connectedCallback() {
      this.button = this.querySelector('.ss-marquee__toggle');
      if (!this.button) return;
      this.onClick = () => this.setPaused(!this.hasAttribute('paused'));
      this.button.addEventListener('click', this.onClick);
    }

    disconnectedCallback() {
      this.button?.removeEventListener('click', this.onClick);
    }

    setPaused(paused) {
      this.toggleAttribute('paused', paused);
      const label = paused ? this.dataset.labelPlay : this.dataset.labelPause;
      if (label) this.button.setAttribute('aria-label', label);
    }
  }

  customElements.define('ss-marquee', SsMarquee);
}
