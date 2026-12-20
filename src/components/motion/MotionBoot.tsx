'use client';

import { useEffect } from 'react';

const INTENT_EVENTS = ['pointerdown', 'pointermove', 'wheel', 'touchstart', 'keydown', 'scroll'] as const;

/**
 * Loads a page's motion module after first paint: on the first sign of intent (scroll,
 * pointer, key) or when the browser goes idle, whichever comes first. Skipped entirely
 * when the inline head script didn't set html.js-motion (reduced motion, Save-Data).
 */
export function MotionBoot({ page }: { page: 'landing' | 'shim' }) {
  useEffect(() => {
    if (!document.documentElement.classList.contains('js-motion')) return;
    let cancelled = false;
    let started = false;
    let dispose: (() => void) | undefined;
    let idleHandle: number | undefined;

    const load = () => {
      if (started) return;
      started = true;
      INTENT_EVENTS.forEach((type) => window.removeEventListener(type, load));
      const loader = page === 'landing' ? import('./landing-motion') : import('./smooth-scroll');
      loader
        .then((motion) => {
          if (!cancelled) dispose = motion.start();
        })
        .catch(() => {
          // Motion is an enhancement: the static page is complete without it.
        });
    };

    INTENT_EVENTS.forEach((type) => window.addEventListener(type, load, { passive: true, once: true }));
    const idle = typeof window.requestIdleCallback === 'function';
    if (idle) idleHandle = window.requestIdleCallback(load, { timeout: 3000 });
    else idleHandle = window.setTimeout(load, 1500);

    return () => {
      cancelled = true;
      INTENT_EVENTS.forEach((type) => window.removeEventListener(type, load));
      if (idleHandle !== undefined) {
        if (idle) window.cancelIdleCallback(idleHandle);
        else window.clearTimeout(idleHandle);
      }
      dispose?.();
    };
  }, [page]);

  return null;
}
