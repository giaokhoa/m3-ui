import { useLayoutEffect, useRef } from 'react';

/** Fits the rendered period text without changing its radio target or accessible name. */
export function PeriodLabel({ children }: { children: string }) {
  const frameRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const text = textRef.current;
    if (!frame || !text) return;
    let disposed = false;
    let animationFrame = 0;

    const fit = () => {
      text.style.removeProperty('--_tp-period-fit');
      const available = frame.getBoundingClientRect();
      if (available.width <= 0 || available.height <= 0) return;
      const fits = () => {
        const bounds = text.getBoundingClientRect();
        return bounds.width <= available.width && bounds.height <= available.height;
      };

      // The normal case keeps the requested typography and does no search.
      if (fits()) return;
      const style = getComputedStyle(text);
      const requestedSize = Number.parseFloat(style.fontSize);
      const minimumSize = Number.parseFloat(style.getPropertyValue('--_tp-period-label-min-font-size'));
      if (!Number.isFinite(requestedSize) || requestedSize <= 0 ||
          !Number.isFinite(minimumSize) || minimumSize <= 0) return;

      const setScale = (scale: number) => text.style.setProperty('--_tp-period-fit', String(scale));
      let lower = Math.min(1, minimumSize / requestedSize);
      let upper = 1;
      setScale(lower);
      if (!fits()) return;
      // Search only overflow cases, to a quarter CSS pixel of font size.
      while ((upper - lower) * requestedSize > 0.25) {
        const candidate = (lower + upper) / 2;
        setScale(candidate);
        if (fits()) lower = candidate;
        else upper = candidate;
      }
      setScale(lower);
    };

    const scheduleFit = () => {
      if (disposed || animationFrame) return;
      animationFrame = requestAnimationFrame(() => {
        animationFrame = 0;
        fit();
      });
    };
    fit();
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(scheduleFit);
    observer?.observe(frame);
    observer?.observe(text);
    const fonts = text.ownerDocument.fonts;
    fonts?.addEventListener('loadingdone', scheduleFit);
    void fonts?.ready.then(scheduleFit);
    return () => {
      disposed = true;
      observer?.disconnect();
      fonts?.removeEventListener('loadingdone', scheduleFit);
      if (animationFrame) cancelAnimationFrame(animationFrame);
    };
  }, [children]);

  return (
    <span className="time-picker__period-label">
      <span ref={frameRef} className="time-picker__period-label-content">
        <span ref={textRef} className="time-picker__period-label-text">{children}</span>
      </span>
    </span>
  );
}
