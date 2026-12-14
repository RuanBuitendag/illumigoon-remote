import { useEffect, useRef } from 'react';
import styles from './scope.module.css';

/** A signal from -1 to 1 at time `seconds`. */
export type Wave = (seconds: number) => number;

type ScopeProps = {
  readonly wave: Wave;
  /** Seconds of the signal the scope holds, right edge is now. */
  readonly window?: number;
};

/** A small moving trace of a signal, so a person sees its motion and needs no name for it. */
export function Scope({ wave, window: span = 2 }: ScopeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const waveRef = useRef(wave);
  useEffect(() => {
    waveRef.current = wave;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return undefined;
    canvas.width = 88;
    canvas.height = 36;
    let frame = 0;
    const start = performance.now();
    const still = globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const draw = (now: number) => {
      const seconds = (now - start) / 1000;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.beginPath();
      for (let x = 0; x <= canvas.width; x += 2) {
        const value = waveRef.current(seconds - span * (1 - x / canvas.width));
        const y = canvas.height / 2 - value * (canvas.height / 2 - 3);
        if (x === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.strokeStyle = getComputedStyle(canvas).color;
      context.lineWidth = 3;
      context.lineJoin = 'round';
      context.stroke();
      if (!still) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [span]);

  return <canvas ref={canvasRef} className={styles.scope} />;
}
