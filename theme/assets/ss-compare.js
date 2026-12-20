/*
  <ss-compare>: drives the before/after divider from its range input.
  The input does the hard parts natively (keyboard, focus, screen reader value).
  This element mirrors the value into --ss-position, keeps aria-valuetext readable
  ("60% Closed, 40% Open"), and lets a tap anywhere on the image move the divider
  (Safari only moves a range input when you grab its thumb).
*/
if (!customElements.get('ss-compare')) {
  class SsCompare extends HTMLElement {
    connectedCallback() {
      this.input = this.querySelector('input[type="range"]');
      if (!this.input) return;

      this.onInput = () => this.update(Number(this.input.value));
      this.onPointerDown = (event) => {
        if (event.button !== 0) return;
        const rect = this.getBoundingClientRect();
        const value = Math.round(((event.clientX - rect.left) / rect.width) * 100);
        this.input.value = String(Math.min(100, Math.max(0, value)));
        this.update(Number(this.input.value));
      };

      this.input.addEventListener('input', this.onInput);
      this.input.addEventListener('pointerdown', this.onPointerDown);
      this.update(Number(this.input.value));
    }

    disconnectedCallback() {
      this.input?.removeEventListener('input', this.onInput);
      this.input?.removeEventListener('pointerdown', this.onPointerDown);
    }

    update(value) {
      this.style.setProperty('--ss-position', `${value}%`);
      const template = this.dataset.valuetext;
      if (template) {
        this.input.setAttribute(
          'aria-valuetext',
          template.replace('[before]', String(value)).replace('[after]', String(100 - value)),
        );
      }
    }
  }

  customElements.define('ss-compare', SsCompare);
}
