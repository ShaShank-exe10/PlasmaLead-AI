import { useEffect, useRef, useState } from 'react';
import { useInView } from 'motion/react';

export default function AnimatedCounter({ to, suffix = '', duration = 1200, format = true }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '0px' });
  const [display, setDisplay] = useState(0);
  const startTime = useRef(null);
  const raf = useRef(null);

  useEffect(() => {
    if (!inView) return;
    if (to === 0) {
      setDisplay(0);
      return;
    }
    startTime.current = null;
    const animate = (ts) => {
      if (!startTime.current) startTime.current = ts;
      const elapsed = ts - startTime.current;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * to);
      setDisplay(current);
      if (progress < 1) raf.current = requestAnimationFrame(animate);
    };
    raf.current = requestAnimationFrame(animate);
    return () => raf.current && cancelAnimationFrame(raf.current);
  }, [inView, to, duration]);

  const formatted = format && display >= 1000
    ? display.toLocaleString('en-IN')
    : display;

  return <span ref={ref}>{formatted}{suffix}</span>;
}
