/*
  <ss-countdown>: counts down to a wall-clock date and time in an IANA timezone.
  The end instant is worked out with Intl, so daylight saving changes are handled.
  - Visual digits tick every second (or minute) and are hidden from screen readers.
  - A spoken summary ("Ends in 2 days, 4 hours, 11 minutes") updates once a minute.
  - When time is up it hides the bar or swaps in the "ended" message.
  - The close button hides the bar for the rest of the session (not in the theme editor).
*/
if (!customElements.get('ss-countdown')) {
  const pad = (value) => String(value).padStart(2, '0');

  /** Offset in ms between the timezone's wall clock and UTC at a given instant. */
  const zoneOffset = (timestamp, timeZone) => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).formatToParts(new Date(timestamp));
    const get = (type) => Number(parts.find((part) => part.type === type)?.value);
    const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
    return asUtc - timestamp;
  };

  /** "2027-01-31" + "23:59" in "America/New_York" -> epoch ms, or NaN if invalid. */
  const zonedTimeToEpoch = (date, time, timeZone) => {
    const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || '');
    if (!dateMatch) return Number.NaN;
    const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(time || '') || [null, '23', '59'];
    const wall = Date.UTC(
      Number(dateMatch[1]),
      Number(dateMatch[2]) - 1,
      Number(dateMatch[3]),
      Math.min(23, Number(timeMatch[1])),
      Math.min(59, Number(timeMatch[2])),
    );
    try {
      const first = wall - zoneOffset(wall, timeZone);
      const second = wall - zoneOffset(first, timeZone);
      return second;
    } catch {
      return wall;
    }
  };

  class SsCountdown extends HTMLElement {
    connectedCallback() {
      const designMode = Boolean(window.Shopify && window.Shopify.designMode);
      this.dismissKey = this.dataset.dismissKey;
      if (!designMode && this.dismissKey && sessionStorage.getItem(this.dismissKey) === '1') {
        this.hidden = true;
        return;
      }

      this.closeButton = this.querySelector('.ss-countdown__close');
      this.onClose = () => {
        this.hidden = true;
        if (!designMode && this.dismissKey) sessionStorage.setItem(this.dismissKey, '1');
      };
      this.closeButton?.addEventListener('click', this.onClose);

      this.end = zonedTimeToEpoch(this.dataset.endDate, this.dataset.endTime, this.dataset.timezone || 'UTC');
      this.showSeconds = this.dataset.showSeconds === 'true';
      this.digits = {
        days: this.querySelector('[data-unit="days"]'),
        hours: this.querySelector('[data-unit="hours"]'),
        minutes: this.querySelector('[data-unit="minutes"]'),
        seconds: this.querySelector('[data-unit="seconds"]'),
      };
      this.spoken = this.querySelector('.ss-countdown__spoken');
      try {
        this.labels = JSON.parse(this.dataset.labels || '{}');
      } catch {
        this.labels = {};
      }
      this.plural = new Intl.PluralRules(document.documentElement.lang || 'en');

      if (Number.isNaN(this.end) || !this.digits.days) return;
      this.setAttribute('data-ready', '');
      this.tick();
      this.timer = window.setInterval(() => this.tick(), this.showSeconds ? 1000 : 15000);
    }

    disconnectedCallback() {
      window.clearInterval(this.timer);
      this.closeButton?.removeEventListener('click', this.onClose);
    }

    unit(name, value) {
      const forms = this.labels[name];
      if (!Array.isArray(forms)) return `${value} ${name}`;
      return `${value} ${this.plural.select(value) === 'one' ? forms[0] : forms[1]}`;
    }

    tick() {
      const remaining = this.end - Date.now();
      if (remaining <= 0) {
        this.finish();
        return;
      }
      const total = Math.floor(remaining / 1000);
      const days = Math.floor(total / 86400);
      const hours = Math.floor((total % 86400) / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      const seconds = total % 60;

      this.digits.days.textContent = pad(days);
      this.digits.hours.textContent = pad(hours);
      this.digits.minutes.textContent = pad(minutes);
      if (this.digits.seconds) this.digits.seconds.textContent = pad(seconds);

      const spokenKey = `${days}:${hours}:${minutes}`;
      if (this.spoken && spokenKey !== this.lastSpoken) {
        this.lastSpoken = spokenKey;
        const parts = [];
        if (days) parts.push(this.unit('day', days));
        if (days || hours) parts.push(this.unit('hour', hours));
        parts.push(this.unit('minute', minutes));
        this.spoken.textContent = `${this.labels.lead || 'Ends in'} ${parts.join(', ')}`;
      }
    }

    finish() {
      window.clearInterval(this.timer);
      if (this.dataset.afterEnd === 'message' && this.dataset.endedMessage) {
        const message = this.querySelector('.ss-countdown__message');
        if (message) message.textContent = this.dataset.endedMessage;
        this.querySelector('.ss-countdown__timer')?.remove();
        this.querySelector('.ss-countdown__fallback')?.remove();
        this.querySelector('.ss-countdown__link')?.remove();
        return;
      }
      this.hidden = true;
    }
  }

  customElements.define('ss-countdown', SsCountdown);
}
