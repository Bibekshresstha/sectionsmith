/** Lenis smooth scroll on its own, for reading pages without other motion (/shim). */
import Lenis from 'lenis';

export function start(): () => void {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');
  let lenis: Lenis | null = null;
  const sync = () => {
    if (query.matches) {
      lenis?.destroy();
      lenis = null;
    } else if (!lenis) {
      lenis = new Lenis({ autoRaf: true, anchors: true, lerp: 0.12 });
    }
  };
  sync();
  query.addEventListener('change', sync);
  return () => {
    query.removeEventListener('change', sync);
    lenis?.destroy();
  };
}
