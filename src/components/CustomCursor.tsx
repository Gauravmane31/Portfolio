'use client';

import { useEffect, useRef } from 'react';

export default function CustomCursor() {
  const container = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fineQuery = window.matchMedia('(pointer: fine)');
    let isFine = fineQuery.matches;

    let mx = -100;
    let my = -100;
    let active = 1;
    let pressed = false;
    let visible = false;

    const applyTransform = () => {
      if (!isFine || !visible) {
        if (ring.current) ring.current.style.opacity = '0';
        if (dot.current) dot.current.style.opacity = '0';
        return;
      }
      if (dot.current) {
        dot.current.style.transform = `translate3d(${mx - 3}px,${my - 3}px,0)`;
        dot.current.style.opacity = '1';
      }
      if (ring.current) {
        const scale = pressed ? 0.82 : active;
        ring.current.style.transform = `translate3d(${mx - 19}px,${my - 19}px,0) scale(${scale})`;
        ring.current.style.opacity = '1';
      }
    };

    const syncVisibility = () => {
      if (container.current) {
        container.current.style.display = isFine ? 'block' : 'none';
      }
      if (!isFine) {
        visible = false;
        applyTransform();
      }
    };

    const move = (event: PointerEvent) => {
      if (!isFine || event.pointerType === 'touch') return;
      visible = true;
      mx = event.clientX;
      my = event.clientY;
      applyTransform();
    };

    const over = (event: MouseEvent) => {
      if (!isFine) return;
      const interactive = (event.target as Element)?.closest(
        'a, button, input, textarea, select, [role="button"], [role="tab"]',
      );
      active = interactive ? 1.38 : 1;
      applyTransform();
    };

    const down = (event: PointerEvent) => {
      if (isFine && event.pointerType !== 'touch') {
        pressed = true;
        applyTransform();
      }
    };

    const up = () => {
      pressed = false;
      applyTransform();
    };

    const leave = () => {
      visible = false;
      applyTransform();
    };

    const enter = (event: MouseEvent) => {
      if (!isFine) return;
      visible = true;
      mx = event.clientX;
      my = event.clientY;
      applyTransform();
    };

    const onFineChange = (e: MediaQueryListEvent) => {
      isFine = e.matches;
      syncVisibility();
    };

    syncVisibility();
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('mouseover', over, { passive: true });
    window.addEventListener('pointerdown', down, { passive: true });
    window.addEventListener('pointerup', up, { passive: true });
    document.documentElement.addEventListener('mouseleave', leave, { passive: true });
    document.documentElement.addEventListener('mouseenter', enter, { passive: true });
    fineQuery.addEventListener('change', onFineChange);

    return () => {
      window.removeEventListener('pointermove', move);
      document.removeEventListener('mouseover', over);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      document.documentElement.removeEventListener('mouseleave', leave);
      document.documentElement.removeEventListener('mouseenter', enter);
      fineQuery.removeEventListener('change', onFineChange);
    };
  }, []);

  return (
    <div
      ref={container}
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[100] hidden"
    >
      <div
        ref={ring}
        className="custom-cursor-ring absolute h-[38px] w-[38px] rounded-full border border-cyan/80 opacity-0 shadow-[0_0_18px_rgba(84,223,242,.24)]"
      />
      <div
        ref={dot}
        className="custom-cursor-dot absolute h-[6px] w-[6px] rounded-full bg-aqua opacity-0 shadow-[0_0_12px_rgba(84,229,208,.9)]"
      />
    </div>
  );
}
