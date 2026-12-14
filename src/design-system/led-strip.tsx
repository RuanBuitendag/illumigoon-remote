import { useEffect, useRef } from 'react';
import styles from './led-strip.module.css';

/** One LED colour as red, green and blue from 0 to 255. */
type PixelColour = readonly [number, number, number];

/** Gives the colour of LED `index` of `count` at time `seconds`. */
export type PixelSource = (seconds: number, index: number, count: number) => PixelColour;

type LedStripProps = {
  readonly source: PixelSource | null;
  readonly pixels?: number;
  /** 0 to 1. */
  readonly level?: number;
  /** `stage` is the light you act on; `lane` is a thin real light; `key` and `mini` are previews with no glow. */
  readonly size?: 'stage' | 'lane' | 'key' | 'mini';
  /** What the strip shows, for screen readers. Leave it empty when a parent already names it. */
  readonly label: string;
};

const OFF: PixelColour = [30, 30, 30];

type Frame = { readonly source: PixelSource | null; readonly pixels: number; readonly level: number; readonly seconds: number };

/** How much of its light each LED gives to the LED on each side, as a diffuser on a real strip does. */
const SPREAD = 0.3;

/** The colour of LED `index` after the diffuser mixes in its neighbours. */
function diffused(colours: readonly PixelColour[], index: number): PixelColour {
  const own = colours[index] ?? OFF;
  const before = colours[index - 1] ?? own;
  const after = colours[index + 1] ?? own;
  const mix = (channel: 0 | 1 | 2) => own[channel] * (1 - 2 * SPREAD) + (before[channel] + after[channel]) * SPREAD;
  return [mix(0), mix(1), mix(2)];
}

/** Draws the strip as one band of light: each LED blends into the next, with no gaps. */
function drawFrame(canvas: HTMLCanvasElement, { source, pixels, level, seconds }: Frame) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const scale = source ? level : 1;
  const colours = Array.from({ length: pixels }, (_, index): PixelColour => (source ? source(seconds, index, pixels) : OFF));
  const band = context.createLinearGradient(0, 0, canvas.width, 0);
  for (let index = 0; index < pixels; index += 1) {
    const [red, green, blue] = diffused(colours, index);
    band.addColorStop((index + 0.5) / pixels, `rgb(${red * scale} ${green * scale} ${blue * scale})`);
  }
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = band;
  context.fillRect(0, 0, canvas.width, canvas.height);
}

/** A row of LEDs drawn live. A `null` source draws a light that is off. */
export function LedStrip({ source, pixels = 60, level = 1, size = 'lane', label }: LedStripProps) {
  const ledsRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLCanvasElement>(null);
  const sourceRef = useRef(source);
  const levelRef = useRef(level);
  useEffect(() => {
    sourceRef.current = source;
    levelRef.current = level;
  });

  useEffect(() => {
    const leds = ledsRef.current;
    const glow = glowRef.current;
    if (!leds) return undefined;
    for (const canvas of [leds, glow]) {
      if (!canvas) continue;
      canvas.width = pixels * 6;
      canvas.height = 6;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const seconds = (now - start) / 1000;
      drawFrame(leds, { source: sourceRef.current, pixels, level: levelRef.current, seconds });
      if (glow) {
        const context = glow.getContext('2d');
        context?.clearRect(0, 0, glow.width, glow.height);
        context?.drawImage(leds, 0, 0);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [pixels]);

  return (
    <div className={styles[size]} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      {size === 'lane' || size === 'stage' ? <canvas ref={glowRef} className={styles.glow} /> : null}
      <canvas ref={ledsRef} className={styles.leds} />
    </div>
  );
}
