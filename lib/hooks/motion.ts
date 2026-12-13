'use client';

// Motion hooks ported from RestoBill's landing (useScrollFx, useReveal, useTilt, useCountUp,
// useHeroParallax). They only write CSS custom properties / classes; all the 3D is in CSS,
// so the work per frame is tiny and prefers-reduced-motion is honoured in one place.

import { useEffect, useRef, useState, type RefObject } from 'react';

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Scroll engine. Writes --sp (0..1 page progress) on the root element and --p (0..1) on every
 * [data-sp] element inside it. Modes via data-sp:
 *   through (default): 0 when the element enters at the bottom, 1 when it leaves at the top
 *   exit: 0 while the element's top is at the viewport top, 1 once it has scrolled out
 *   pin:  progress through a tall section whose child is position:sticky
 */
export function useScrollFx(rootRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      const max = document.documentElement.scrollHeight - vh;
      root.style.setProperty('--sp', String(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0));
      root.querySelectorAll<HTMLElement>('[data-sp]').forEach((el) => {
        const r = el.getBoundingClientRect();
        const mode = el.dataset.sp || 'through';
        let p: number;
        if (mode === 'exit') p = -r.top / Math.max(1, r.height);
        else if (mode === 'pin') p = -r.top / Math.max(1, r.height - vh);
        else p = (vh - r.top) / (vh + r.height);
        el.style.setProperty('--p', Math.min(1, Math.max(0, p)).toFixed(4));
      });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [rootRef]);
}

/** Adds .in to [data-reveal] elements as they enter the viewport (once). */
export function useReveal(rootRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      els.forEach((el) => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      }),
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [rootRef]);
}

/** Pointer tilt with glare for [data-tilt] elements: writes --rx/--ry/--gx/--gy. */
export function useTilt(rootRef: RefObject<HTMLElement | null>, max = 9) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion()) return;
    if (window.matchMedia?.('(hover: none)').matches) return;
    const cleanups: Array<() => void> = [];
    root.querySelectorAll<HTMLElement>('[data-tilt]').forEach((el) => {
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        el.style.setProperty('--ry', `${(x - 0.5) * 2 * max}deg`);
        el.style.setProperty('--rx', `${(0.5 - y) * 2 * max}deg`);
        el.style.setProperty('--gx', `${x * 100}%`);
        el.style.setProperty('--gy', `${y * 100}%`);
        el.classList.add('tilting');
      };
      const leave = () => {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
        el.classList.remove('tilting');
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      cleanups.push(() => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); });
    });
    return () => cleanups.forEach((c) => c());
  }, [rootRef, max]);
}

/** Pointer parallax for the hero: writes --px/--py (-1..1) on the element. */
export function useHeroParallax(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    let raf = 0;
    let tx = 0, ty = 0;
    const move = (e: PointerEvent) => {
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0;
        el.style.setProperty('--px', tx.toFixed(3));
        el.style.setProperty('--py', ty.toFixed(3));
      });
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => { window.removeEventListener('pointermove', move); if (raf) cancelAnimationFrame(raf); };
  }, [ref]);
}

/** Counts from 0 to `to` once the element is visible. */
export function useCountUp(to: number, ms = 1400) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') { setValue(to); return; }
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / ms);
        setValue(Math.round(to * (1 - Math.pow(1 - k, 3))));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, [to, ms]);
  return { ref, value };
}
