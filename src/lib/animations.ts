import { useEffect, useRef } from 'react';
import type { DependencyList, RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  gsap.registerPlugin(ScrollTrigger);
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Choreographs a subtle editorial entrance on mount or key change:
 * header -> hero -> staggered list children -> faded accents.
 * Automatically respects prefers-reduced-motion and cleans up via gsap.context().
 */
export function usePageEntrance(scopeRef: RefObject<HTMLElement | null>, deps: DependencyList = []) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out', duration: 0.48 } });
      const headers = scope.querySelectorAll('[data-anim="header"]');
      const heroes = scope.querySelectorAll('[data-anim="hero"]');
      const cards = scope.querySelectorAll('[data-anim="card"]');
      const staggerParents = scope.querySelectorAll('[data-anim="stagger"]');

      if (headers.length > 0) {
        tl.from(headers, { y: 12, opacity: 0, duration: 0.36 });
      }
      if (heroes.length > 0) {
        tl.from(heroes, { y: 18, opacity: 0, scale: 0.985, duration: 0.52, stagger: 0.08 }, headers.length ? '-=0.18' : 0);
      }
      if (cards.length > 0) {
        tl.from(cards, { y: 14, opacity: 0, duration: 0.42, stagger: 0.055 }, heroes.length ? '-=0.28' : 0);
      }
      staggerParents.forEach((parent) => {
        const items = parent.children;
        if (items.length > 0) {
          tl.from(items, { y: 14, opacity: 0, duration: 0.38, stagger: 0.045, clearProps: 'transform' }, '-=0.28');
        }
      });
    }, scope);

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/**
 * Smooth entrance whenever an in-page tab switches.
 */
export function useTabContentMotion(panelRef: RefObject<HTMLElement | null>, tabKey: string) {
  const isFirst = useRef(true);
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || prefersReducedMotion()) return;
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        panel,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.32, ease: 'power2.out', clearProps: 'transform' },
      );
    }, panel);
    return () => ctx.revert();
  }, [panelRef, tabKey]);
}

/**
 * Lightweight count-up animation for hero stat numbers (e.g. "55", "11", "88").
 * Non-numeric labels like "TBD" or "~Oct 29" are left untouched.
 */
export function useCountUpNumbers(scopeRef: RefObject<HTMLElement | null>, deps: DependencyList = []) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const nodes = scope.querySelectorAll<HTMLElement>('[data-countup]');
      nodes.forEach((node) => {
        const raw = node.dataset.countup ?? '';
        const match = raw.match(/^(\d+)(\+?)$/);
        if (!match) return;
        const target = Number(match[1]);
        const suffix = match[2] ?? '';
        const proxy = { val: 0 };
        gsap.to(proxy, {
          val: target,
          duration: 0.85,
          ease: 'power2.out',
          delay: 0.15,
          onUpdate: () => {
            node.textContent = `${Math.round(proxy.val)}${suffix}`;
          },
        });
      });
    }, scope);

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/**
 * Subtle spring reveal for the floating toast bar.
 */
export function useToastMotion(toastRef: RefObject<HTMLElement | null>, visible: boolean) {
  useEffect(() => {
    const el = toastRef.current;
    if (!el || !visible || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { y: 16, opacity: 0, scale: 0.96 },
        { y: 0, opacity: 1, scale: 1, duration: 0.28, ease: 'back.out(1.7)', clearProps: 'transform' },
      );
    }, el);
    return () => ctx.revert();
  }, [toastRef, visible]);
}
