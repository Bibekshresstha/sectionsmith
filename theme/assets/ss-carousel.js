/*
  <ss-carousel>: previous/next and optional autoplay for a CSS scroll-snap track.
  - Buttons use aria-disabled (not disabled) at the ends so focus never drops to <body>.
  - Autoplay pauses while the pointer is over the carousel or focus is inside it, has a
    stop/start button, and does not start for prefers-reduced-motion visitors.
  - Theme editor: selecting a testimonial block scrolls to it and holds autoplay.
*/
if (!customElements.get('ss-carousel')) {
  class SsCarousel extends HTMLElement {
    connectedCallback() {
      this.track = this.querySelector('.ss-carousel__track');
      this.prev = this.querySelector('[data-carousel-prev]');
      this.next = this.querySelector('[data-carousel-next]');
      this.toggle = this.querySelector('[data-carousel-toggle]');
      if (!this.track) return;

      this.interval = Number(this.dataset.interval) || 7000;
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.userStopped = this.reducedMotion;
      this.hovered = false;
      this.focused = false;
      this.editorHold = false;

      this.onPrev = () => this.go(-1);
      this.onNext = () => this.go(1);
      this.onToggle = () => {
        this.userStopped = !this.userStopped;
        this.syncAutoplay();
      };
      this.onScroll = () => {
        cancelAnimationFrame(this.frame);
        this.frame = requestAnimationFrame(() => this.updateButtons());
      };
      this.onEnter = () => { this.hovered = true; this.syncAutoplay(); };
      this.onLeave = () => { this.hovered = false; this.syncAutoplay(); };
      this.onFocusIn = () => { this.focused = true; this.syncAutoplay(); };
      this.onFocusOut = (event) => {
        if (this.contains(event.relatedTarget)) return;
        this.focused = false;
        this.syncAutoplay();
      };
      this.onBlockSelect = (event) => {
        if (!this.contains(event.target)) return;
        this.editorHold = true;
        this.scrollToSlide(event.target, event.detail?.load ? 'instant' : 'smooth');
        this.syncAutoplay();
      };
      this.onBlockDeselect = (event) => {
        if (!this.contains(event.target)) return;
        this.editorHold = false;
        this.syncAutoplay();
      };

      this.prev?.addEventListener('click', this.onPrev);
      this.next?.addEventListener('click', this.onNext);
      this.toggle?.addEventListener('click', this.onToggle);
      this.track.addEventListener('scroll', this.onScroll, { passive: true });
      this.addEventListener('pointerenter', this.onEnter);
      this.addEventListener('pointerleave', this.onLeave);
      this.addEventListener('focusin', this.onFocusIn);
      this.addEventListener('focusout', this.onFocusOut);
      document.addEventListener('shopify:block:select', this.onBlockSelect);
      document.addEventListener('shopify:block:deselect', this.onBlockDeselect);

      this.updateButtons();
      this.syncAutoplay();
    }

    disconnectedCallback() {
      this.stop();
      cancelAnimationFrame(this.frame);
      this.prev?.removeEventListener('click', this.onPrev);
      this.next?.removeEventListener('click', this.onNext);
      this.toggle?.removeEventListener('click', this.onToggle);
      this.track?.removeEventListener('scroll', this.onScroll);
      this.removeEventListener('pointerenter', this.onEnter);
      this.removeEventListener('pointerleave', this.onLeave);
      this.removeEventListener('focusin', this.onFocusIn);
      this.removeEventListener('focusout', this.onFocusOut);
      document.removeEventListener('shopify:block:select', this.onBlockSelect);
      document.removeEventListener('shopify:block:deselect', this.onBlockDeselect);
    }

    slides() {
      return Array.from(this.track.children);
    }

    step() {
      const [first, second] = this.slides();
      if (!first) return this.track.clientWidth;
      return second ? second.offsetLeft - first.offsetLeft : first.offsetWidth;
    }

    atStart() {
      return this.track.scrollLeft <= 2;
    }

    atEnd() {
      return this.track.scrollLeft + this.track.clientWidth >= this.track.scrollWidth - 2;
    }

    go(direction, { wrap = false } = {}) {
      if (direction > 0 && this.atEnd()) {
        if (wrap) this.track.scrollTo({ left: 0 });
        return;
      }
      if (direction < 0 && this.atStart()) return;
      this.track.scrollBy({ left: direction * this.step() });
    }

    scrollToSlide(slide, behavior) {
      this.track.scrollTo({ left: slide.offsetLeft - this.slides()[0].offsetLeft, behavior });
    }

    updateButtons() {
      this.prev?.setAttribute('aria-disabled', String(this.atStart()));
      this.next?.setAttribute('aria-disabled', String(this.atEnd()));
    }

    syncAutoplay() {
      const enabled = this.dataset.autoplay === 'true' && this.slides().length > 1;
      const running = enabled && !this.userStopped && !this.hovered && !this.focused && !this.editorHold;
      this.toggleAttribute('paused', enabled && this.userStopped);
      if (this.toggle) {
        const label = this.userStopped ? this.toggle.dataset.labelStart : this.toggle.dataset.labelStop;
        if (label) this.toggle.setAttribute('aria-label', label);
      }
      if (running) this.start();
      else this.stop();
    }

    start() {
      if (this.timer) return;
      this.timer = window.setInterval(() => this.go(1, { wrap: true }), this.interval);
    }

    stop() {
      window.clearInterval(this.timer);
      this.timer = undefined;
    }
  }

  customElements.define('ss-carousel', SsCarousel);
}
