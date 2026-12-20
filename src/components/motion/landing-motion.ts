/**
 * Landing page motion. Loaded on demand after first paint (see MotionBoot), never on the
 * LCP path. Everything runs inside one gsap.context and one gsap.matchMedia, so a single
 * dispose() reverts every tween, ScrollTrigger, split and listener.
 *
 * Concept: a storefront is a stack of sections. Motion is architectural: parts slide
 * along axes and lock into place. Eases are expo/power3 out, no springs.
 */
import gsap from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin);

const MOTION_OK = '(prefers-reduced-motion: no-preference)';

/** Below the fold right now? Only those elements get a hidden "before" state. */
function belowFold(element: Element, margin = 0.92): boolean {
  return element.getBoundingClientRect().top > window.innerHeight * margin;
}

function smoothScroll(): () => void {
  const lenis = new Lenis({ autoRaf: false, anchors: true, lerp: 0.12 });
  lenis.on('scroll', ScrollTrigger.update);
  const tick = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => {
    gsap.ticker.remove(tick);
    gsap.ticker.lagSmoothing(500, 33);
    lenis.destroy();
  };
}

/** The exploded page assembles while its section is stuck to the viewport. */
function explodedPage(): void {
  const section = document.querySelector<HTMLElement>('[data-explode]');
  const assembly = section?.querySelector<HTMLElement>('[data-explode-assembly]');
  const stage = section?.querySelector<HTMLElement>('.explode__stage');
  if (!section || !assembly || !stage) return;

  const q = gsap.utils.selector(section);
  const fitScale = () => Math.min(1, (stage.clientHeight * 0.86) / Math.max(1, assembly.offsetHeight));

  const timeline = gsap.timeline({
    defaults: { ease: 'power3.out' },
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.6,
      invalidateOnRefresh: true,
    },
  });

  timeline
    // Callouts retract first, bottom to top, like annotations being lifted off a drawing.
    .to(q('.explode__tag'), { autoAlpha: 0, x: -8, duration: 1.1, stagger: { each: 0.1, from: 'end' } }, 0)
    .to(q('[data-explode-leader]'), { scaleX: 0, duration: 1.3, ease: 'power3.inOut', stagger: { each: 0.1, from: 'end' } }, 0.15)
    // Slabs slide together along Y and Z, top first, and lock in.
    .to(q('[data-explode-slab], [data-explode-label]'), {
      '--e': 0,
      duration: 4,
      ease: 'expo.out',
      // Each callout moves with its own slab: delay by the slab's index, not list position.
      stagger: (_index, target: HTMLElement) => Number(target.style.getPropertyValue('--i')) * 0.26,
    }, 0.8)
    // The whole page turns flat to face the viewer.
    .to(assembly, { '--tilt': 0, duration: 5, ease: 'power3.inOut' }, 0.7)
    .to(assembly, { '--s': () => fitScale(), duration: 2.2 }, 4.4)
    // Seams close: the hairlines and shadows between parts disappear.
    .to(assembly, { '--seam': 0, duration: 1.1, ease: 'power2.out' }, 6.1)
    // Dimension annotations for the assembled page.
    .to(q('[data-explode-width]'), { autoAlpha: 1, duration: 0.6 }, 6.4)
    .to(q('[data-explode-ruler]'), { autoAlpha: 1, duration: 0.2 }, 6.5)
    .fromTo(q('[data-explode-ruler-line]'), { scaleY: 0 }, { scaleY: 1, duration: 1.5, ease: 'expo.out' }, 6.5)
    .from(q('[data-explode-tick]'), { autoAlpha: 0, x: -6, duration: 0.5, stagger: 0.1 }, 6.7)
    // Hold the assembled page before the section scrolls away.
    .to({}, { duration: 1.4 });
}

/** Display headings: masked line reveal (SplitText) when they come into view. */
function headings(): void {
  for (const heading of gsap.utils.toArray<HTMLElement>('[data-split]')) {
    if (!belowFold(heading, 0.88)) continue;
    SplitText.create(heading, {
      type: 'lines',
      mask: 'lines',
      autoSplit: true,
      onSplit(self) {
        return gsap.from(self.lines, {
          yPercent: 105,
          duration: 1,
          ease: 'expo.out',
          stagger: 0.08,
          scrollTrigger: { trigger: heading, start: 'top 86%', once: true },
        });
      },
    });
  }
}

/** Gallery: clip-path wipes, direction and delay taken from each card's grid column. */
function galleryReveal(): void {
  const cards = gsap.utils.toArray<HTMLElement>('[data-gallery-card]');
  const pending = cards.filter((card) => belowFold(card));
  const columnOf = (card: HTMLElement) => {
    const grid = card.parentElement;
    const columns = grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 1;
    const index = cards.indexOf(card);
    return columns > 1 ? index % columns : index % 2;
  };

  for (const card of pending) {
    const clip = card.querySelector('.gallery-clip');
    const image = card.querySelector('.gallery-clip img');
    const fromLeft = columnOf(card) === 0;
    gsap.set(clip, { clipPath: fromLeft ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)' });
    gsap.set(image, { scale: 1.16, xPercent: fromLeft ? -4 : 4 });
  }

  ScrollTrigger.batch(pending, {
    start: 'top 86%',
    once: true,
    onEnter: (batch) => {
      for (const card of batch as HTMLElement[]) {
        const delay = columnOf(card) * 0.14;
        gsap.to(card.querySelector('.gallery-clip'), { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.15, ease: 'expo.out', delay });
        gsap.to(card.querySelector('.gallery-clip img'), { scale: 1.06, xPercent: 0, duration: 1.5, ease: 'expo.out', delay });
      }
    },
  });
}

/** Desktop: the screenshot drifts against the pointer inside its frame. */
function galleryPointer(): () => void {
  const removers: Array<() => void> = [];
  for (const card of gsap.utils.toArray<HTMLElement>('[data-gallery-card]')) {
    const image = card.querySelector<HTMLElement>('.gallery-clip img');
    if (!image) continue;
    const toX = gsap.quickTo(image, 'x', { duration: 0.7, ease: 'power3.out' });
    const toY = gsap.quickTo(image, 'y', { duration: 0.7, ease: 'power3.out' });
    const move = (event: PointerEvent) => {
      const rect = card.getBoundingClientRect();
      toX(((event.clientX - rect.left) / rect.width - 0.5) * -14);
      toY(((event.clientY - rect.top) / rect.height - 0.5) * -10);
    };
    const leave = () => {
      toX(0);
      toY(0);
    };
    card.addEventListener('pointermove', move);
    card.addEventListener('pointerleave', leave);
    removers.push(() => {
      card.removeEventListener('pointermove', move);
      card.removeEventListener('pointerleave', leave);
    });
  }
  return () => removers.forEach((remove) => remove());
}

/** Touch: the same depth, driven by scroll instead of a pointer. */
function galleryScrollParallax(): void {
  for (const card of gsap.utils.toArray<HTMLElement>('[data-gallery-card]')) {
    const image = card.querySelector('.gallery-clip img');
    gsap.fromTo(
      image,
      { y: -10 },
      { y: 10, ease: 'none', scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true } },
    );
  }
}

/** Pipeline diagram: lines draw along their paths, nodes lock in when a line arrives. */
function pipeline(layout: 'wide' | 'narrow'): void {
  const figure = document.querySelector<HTMLElement>('[data-pipeline]');
  const svg = figure?.querySelectorAll('svg')[layout === 'wide' ? 0 : 1];
  if (!figure || !svg || !belowFold(svg, 0.85)) return;

  const pick = (selector: string, order: number) => svg.querySelectorAll(`${selector}[data-order="${order}"]`);
  const timeline = gsap.timeline({
    scrollTrigger: { trigger: svg, start: 'top 82%', end: 'bottom 52%', scrub: 0.5 },
  });

  for (let order = 0; order <= 5; order += 1) {
    const at = order * 0.9;
    const paths = pick('[data-pipe-path]', order);
    const arrows = pick('[data-pipe-arrow]', order);
    const nodes = pick('[data-pipe-node]', order);
    if (paths.length) timeline.from(paths, { drawSVG: '0%', duration: 0.7, ease: 'power3.out' }, at);
    if (arrows.length) timeline.from(arrows, { autoAlpha: 0, duration: 0.1 }, at + 0.6);
    if (nodes.length) {
      timeline.from(nodes, { autoAlpha: 0, scale: 0.94, transformOrigin: '50% 50%', duration: 0.3, ease: 'expo.out' }, at + 0.66);
    }
  }
}

export function start(): () => void {
  ScrollTrigger.config({ ignoreMobileResize: true });
  const media = gsap.matchMedia();

  media.add(MOTION_OK, () => {
    const stopScroll = smoothScroll();
    explodedPage();
    headings();
    galleryReveal();
    return stopScroll;
  });
  media.add(`${MOTION_OK} and (hover: hover) and (pointer: fine)`, () => galleryPointer());
  media.add(`${MOTION_OK} and (hover: none)`, () => galleryScrollParallax());
  media.add(`${MOTION_OK} and (min-width: 768px)`, () => pipeline('wide'));
  media.add(`${MOTION_OK} and (max-width: 767px)`, () => pipeline('narrow'));

  // Web fonts can change line heights after load; re-measure once they're in.
  void document.fonts?.ready.then(() => ScrollTrigger.refresh());

  return () => media.revert();
}
