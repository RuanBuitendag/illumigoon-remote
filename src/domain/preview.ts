/*
 * What a look looks like on a strip, from the same engine the lights run (compiled to WebAssembly).
 * One engine films each look for a few seconds; a strip then plays the film in a loop. So sixty
 * looks on a page cost one engine, and a film is what the light would show.
 */
import type { Animation } from '@illumigoon/schemas';
import createEngine, { type EngineModule } from '@illumigoon/engine';
import { useEffect, useMemo, useRef, useState } from 'react';

type Pixel = readonly [number, number, number];
/** The same shape as the strip of the design system takes, so the domain needs no import from it. */
export type StripSource = (seconds: number, index: number, count: number) => Pixel;

const PIXELS = 60;
const FRAMES_PER_SECOND = 20;
const SECONDS = 4;
const FRAMES = SECONDS * FRAMES_PER_SECOND;
/** The frames at the end that fade into the start, so the loop has no jump. */
const FADE_FRAMES = 12;
/** The step a light uses: 200 times a second. */
const TICK = 0.005;
const TICKS_PER_FRAME = 1 / FRAMES_PER_SECOND / TICK;
/** A look fades in when it starts; the film starts after that. */
const LEAD_TICKS = 300;
const KEPT_FILMS = 160;

type Film = Uint8Array;

let engine: EngineModule | null = null;
let loading: Promise<void> | null = null;
const films = new Map<string, Film>();
type Job = { readonly key: string; readonly animation: Animation; readonly done: (film: Film | null) => void };
let queue: Job[] = [];
let isRunning = false;

function send(module: EngineModule, payload: unknown): boolean {
  const frame = { type: 'light_set_state', version: 1, payloadVersion: 1, id: 0, source: 'preview', target: '', payload };
  const pointer = module.stringToNewUTF8(JSON.stringify(frame));
  try {
    return module._eng_message(pointer) === 1;
  } finally {
    module._free(pointer);
  }
}

function shoot(module: EngineModule, animation: Animation): Film | null {
  if (!send(module, { is_on: true, brightness: 1, animation })) return null;
  module._eng_demo_audio(1);
  for (let tick = 0; tick < LEAD_TICKS; tick += 1) module._eng_tick(TICK);
  const raw = new Uint8Array((FRAMES + FADE_FRAMES) * PIXELS * 3);
  for (let frame = 0; frame < FRAMES + FADE_FRAMES; frame += 1) {
    for (let tick = 0; tick < TICKS_PER_FRAME; tick += 1) module._eng_tick(TICK);
    const pointer = module._eng_frame(PIXELS);
    if (pointer) raw.set(module.HEAPU8.subarray(pointer, pointer + PIXELS * 3), frame * PIXELS * 3);
  }
  const film = raw.slice(FADE_FRAMES * PIXELS * 3);
  const size = PIXELS * 3;
  for (let step = 0; step < FADE_FRAMES; step += 1) {
    const frame = FRAMES - FADE_FRAMES + step;
    const share = (step + 1) / FADE_FRAMES;
    for (let at = 0; at < size; at += 1) {
      const late = film[frame * size + at] ?? 0;
      const early = raw[step * size + at] ?? 0;
      film[frame * size + at] = late + (early - late) * share;
    }
  }
  return film;
}

function keep(key: string, film: Film) {
  films.set(key, film);
  const oldest = films.keys().next().value;
  if (films.size > KEPT_FILMS && oldest !== undefined) films.delete(oldest);
}

/** Films one look, then gives the page time to draw before the next. */
function run() {
  const job = queue.shift();
  if (!job || !engine) {
    isRunning = false;
    return;
  }
  let film = films.get(job.key) ?? null;
  if (!film) {
    try {
      film = shoot(engine, job.animation);
    } catch {
      // The engine stopped inside a look. A new engine starts with the next film.
      engine = null;
      loading = null;
    }
    if (film) keep(job.key, film);
  }
  job.done(film);
  setTimeout(run, 0);
}

async function loadEngine() {
  try {
    engine = await createEngine();
  } catch {
    // No engine in this place (a test without WebAssembly files): the strips stay dark.
    queue = [];
  }
}

function start() {
  if (isRunning) return;
  isRunning = true;
  loading ??= loadEngine();
  void loading.then(run);
}

function request(job: Job): () => void {
  queue.push(job);
  start();
  return () => {
    queue = queue.filter((item) => item !== job);
  };
}

function sourceOf(film: Film, seed: number): StripSource {
  return (seconds, index, count) => {
    const frame = Math.floor((seconds + seed * 1.3) * FRAMES_PER_SECOND) % FRAMES;
    const pixel = Math.min(PIXELS - 1, Math.floor((index / Math.max(1, count)) * PIXELS));
    const at = (frame * PIXELS + pixel) * 3;
    return [film[at] ?? 0, film[at + 1] ?? 0, film[at + 2] ?? 0];
  };
}

function parseHex(hex: string): Pixel {
  const value = Number.parseInt(hex.replace('#', ''), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** A slow drift through some colours. It stands in for the animations the engine does not hold. */
function driftSource(colours: readonly string[], seed = 0): StripSource {
  const stops = (colours.length > 0 ? colours : ['#ffffff']).map((hex) => parseHex(hex));
  return (seconds, index, count) => {
    const place = (((index / Math.max(1, count)) * 0.8 + seconds * 0.05 + seed * 0.37) % 1) * stops.length;
    const low = Math.floor(place);
    const from = stops[low % stops.length] ?? stops[0];
    const to = stops[(low + 1) % stops.length] ?? stops[0];
    const share = place - low;
    const mix = (channel: 0 | 1 | 2) => (from?.[channel] ?? 0) + ((to?.[channel] ?? 0) - (from?.[channel] ?? 0)) * share;
    return [mix(0), mix(1), mix(2)];
  };
}

/**
 * The strip source of an animation. Null while the film is not ready, and for no animation.
 * A changed animation keeps the old film on the strip until the new one is ready.
 * `fallback` gives the colours to drift through when the engine does not hold the animation.
 */
export function usePreview(animation: Animation | null, seed = 0, fallback: readonly string[] = []): StripSource | null {
  const key = animation ? JSON.stringify(animation) : '';
  const isPatch = animation?.type === 'patch';
  const latest = useRef(animation);
  useEffect(() => {
    latest.current = animation;
  });
  const [film, setFilm] = useState<Film | null>(null);
  useEffect(() => {
    const wanted = latest.current;
    if (!wanted || !isPatch || films.has(key)) return undefined;
    return request({ key, animation: wanted, done: (next) => next && setFilm(next) });
  }, [key, isPatch]);
  const colours = fallback.join(',');
  return useMemo(() => {
    if (key === '') return null;
    if (!isPatch) return driftSource(colours.split(',').filter(Boolean), seed);
    const shown = films.get(key) ?? film;
    return shown ? sourceOf(shown, seed) : null;
  }, [key, isPatch, colours, seed, film]);
}
