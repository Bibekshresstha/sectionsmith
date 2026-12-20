/*
  <ss-hero-video>: plays a muted background video only when the visitor allows motion,
  and gives them a pause/play button (WCAG 2.2.2 Pause, Stop, Hide).
*/
if (!customElements.get('ss-hero-video')) {
  class SsHeroVideo extends HTMLElement {
    connectedCallback() {
      this.video = this.querySelector('video');
      this.button = this.querySelector('.ss-hero__video-toggle');
      if (!this.video || !this.button) return;

      this.motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.onToggle = () => (this.video.paused ? this.play() : this.pause());
      this.button.addEventListener('click', this.onToggle);

      if (this.motionQuery.matches) {
        this.pause();
      } else {
        this.play();
      }
    }

    disconnectedCallback() {
      this.button?.removeEventListener('click', this.onToggle);
    }

    play() {
      const attempt = this.video.play();
      this.setState(false);
      if (attempt && typeof attempt.catch === 'function') {
        attempt.catch(() => this.setState(true));
      }
    }

    pause() {
      this.video.pause();
      this.setState(true);
    }

    setState(paused) {
      this.toggleAttribute('paused', paused);
      const label = paused ? this.button.dataset.labelPlay : this.button.dataset.labelPause;
      if (label) this.button.setAttribute('aria-label', label);
    }
  }

  customElements.define('ss-hero-video', SsHeroVideo);
}
