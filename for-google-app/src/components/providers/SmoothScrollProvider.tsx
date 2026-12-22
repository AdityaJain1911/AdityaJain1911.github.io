'use client';

import { useEffect } from 'react';
import type { ReactNode } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { TRAVEL, setLenis } from '@/lib/scroll';

/**
 * One Lenis instance, driven by GSAP's ticker, so smooth scrolling and every
 * ScrollTrigger share a single frame loop. With reduced motion on, Lenis never
 * starts: native scrolling stays and ScrollTrigger keeps working from it.
 */
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const lenis = new Lenis({ anchors: TRAVEL });
      const raf = (time: number) => lenis.raf(time * 1000);

      setLenis(lenis);
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);

      return () => {
        gsap.ticker.remove(raf);
        gsap.ticker.lagSmoothing(500, 33); // GSAP's default
        setLenis(null);
        lenis.destroy();
      };
    });

    return () => mm.revert();
  }, []);

  // Triggers remember page positions, so measure again when the page grows or shrinks.
  useEffect(() => {
    let height = document.body.offsetHeight;
    let timer = 0;
    const observer = new ResizeObserver(() => {
      if (document.body.offsetHeight === height) return;
      height = document.body.offsetHeight;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 200);
    });
    observer.observe(document.body);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  return children;
}
