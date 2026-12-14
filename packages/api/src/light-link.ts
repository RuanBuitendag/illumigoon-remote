/*
 * The connection to one light. It opens the socket, asks the light who it is, and keeps trying
 * for as long as the app runs. Every write is fire and forget: the next heartbeat confirms it.
 */
import { envelopeSchema, type Outbound } from '@illumigoon/schemas';
import type { LightNetwork, LightSocket } from './ports';

/** A drag sends its newest value this often. */
const SAMPLE_MS = 80;
/** A light sends a heartbeat every 500 ms. This long without one means the light is gone. */
const SILENCE_MS = 15_000;
/** A read waits this long for its answer before the next read goes. */
const READ_WAIT_MS = 2500;
/** The pause between an answer and the next read, so a light never builds two answers at once. */
const READ_GAP_MS = 250;
const RETRY_MS = [1000, 2000, 4000, 8000, 10_000] as const;

export type LinkEvents = {
  /** A message from this light, after it said who it is. */
  readonly onMessage: (type: string, payload: unknown) => void;
  readonly onNewLight: (mac: string) => void;
  readonly onDown: () => void;
};

type Write = { readonly type: string; readonly payload: unknown };
type Read = Write & { readonly answer: string };

export class LightLink {
  private socket: LightSocket | null = null;
  private isOpen = false;
  /** The MAC the light answers to. Empty until `device_info_res`, and a light takes empty as itself. */
  private target = '';
  private sequence = 1;
  private attempt = 0;
  private isStopped = false;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  private silenceTimer: ReturnType<typeof setTimeout> | undefined;
  private sampleTimer: ReturnType<typeof setTimeout> | undefined;
  /** The reads that wait. One read is out at a time: a light has little memory for answers. */
  private readonly reads: Read[] = [];
  private readOut: Read | null = null;
  private readTimer: ReturnType<typeof setTimeout> | undefined;
  /** The newest value of each drag, sent on the sample timer. */
  private readonly sampled = new Map<string, Write>();
  /** State writes that could not go out. They go out when the light is back. */
  private readonly waiting = new Map<string, Write>();

  constructor(
    readonly address: string,
    private readonly network: LightNetwork,
    private readonly identity: string,
    private readonly events: LinkEvents,
  ) {}

  start() {
    this.isStopped = false;
    this.connect();
  }

  stop() {
    this.isStopped = true;
    clearTimeout(this.retryTimer);
    clearTimeout(this.silenceTimer);
    clearTimeout(this.sampleTimer);
    this.dropReads();
    this.socket?.close();
    this.socket = null;
    this.isOpen = false;
  }

  /** Try now, because the phone woke or the network came back. */
  retryNow() {
    if (this.isOpen || this.isStopped) return;
    clearTimeout(this.retryTimer);
    this.attempt = 0;
    this.connect();
  }

  get isReady() {
    return this.isOpen && this.target !== '';
  }

  send(type: string, payload: unknown = {}, target = this.target): boolean {
    if (!this.isOpen || !this.socket) return false;
    const frame: Outbound = {
      type,
      version: 1,
      payloadVersion: 1,
      id: this.sequence,
      source: this.identity,
      target,
      payload,
    };
    this.sequence += 1;
    this.socket.send(JSON.stringify(frame));
    return true;
  }

  /**
   * Asks the light for something. Reads go one at a time, each after the answer to the one
   * before. A burst of reads made lights with little free memory restart (13 Dec 2026).
   */
  ask(type: string, answer: string, payload: unknown = {}) {
    const isWaiting = this.reads.some((read) => read.type === type) || this.readOut?.type === type;
    if (isWaiting && type !== 'device_config_get') return;
    this.reads.push({ type, payload, answer });
    if (!this.readOut) this.nextRead();
  }

  private nextRead() {
    clearTimeout(this.readTimer);
    this.readOut = this.reads.shift() ?? null;
    if (!this.readOut) return;
    this.send(this.readOut.type, this.readOut.payload);
    this.readTimer = setTimeout(() => {
      this.nextRead();
    }, READ_WAIT_MS);
  }

  private readAnswered(type: string) {
    if (this.readOut?.answer !== type) return;
    clearTimeout(this.readTimer);
    this.readTimer = setTimeout(() => {
      this.nextRead();
    }, READ_GAP_MS);
  }

  /** For a drag: the first value goes at once, then the newest value every 80 ms. */
  sendSampled(key: string, type: string, payload: unknown) {
    if (this.sampleTimer === undefined) {
      this.send(type, payload);
      this.sampleTimer = setTimeout(() => {
        this.flushSampled();
      }, SAMPLE_MS);
      return;
    }
    this.sampled.set(key, { type, payload });
  }

  /**
   * For a change of state. It goes now, or when the light is back. A new look replaces every
   * earlier write that waits, except the level: the level is not part of a look.
   */
  sendState(key: string, type: string, payload: unknown) {
    if (this.send(type, payload)) return;
    if (key === 'look') {
      for (const waitingKey of this.waiting.keys()) if (waitingKey !== 'brightness') this.waiting.delete(waitingKey);
    }
    this.waiting.set(key, { type, payload });
  }

  private flushSampled() {
    this.sampleTimer = undefined;
    if (this.sampled.size === 0) return;
    for (const { type, payload } of this.sampled.values()) this.send(type, payload);
    this.sampled.clear();
    this.sampleTimer = setTimeout(() => {
      this.flushSampled();
    }, SAMPLE_MS);
  }

  private connect() {
    this.target = '';
    const socket = this.network.open(this.address, {
      onOpen: () => {
        if (this.socket !== socket) return;
        this.isOpen = true;
        this.armSilence();
        // A light registers the session on the first message, so say something at once.
        this.send('device_info_req');
      },
      onMessage: (text) => {
        if (this.socket === socket) this.receive(text);
      },
      onClose: () => {
        if (this.socket === socket) this.end();
      },
    });
    this.socket = socket;
  }

  private dropReads() {
    clearTimeout(this.readTimer);
    this.reads.length = 0;
    this.readOut = null;
  }

  private end() {
    clearTimeout(this.silenceTimer);
    this.dropReads();
    const wasReady = this.isReady;
    this.isOpen = false;
    this.socket = null;
    if (wasReady) this.events.onDown();
    if (this.isStopped) return;
    const wait = RETRY_MS[Math.min(this.attempt, RETRY_MS.length - 1)] ?? 10_000;
    this.attempt += 1;
    this.retryTimer = setTimeout(() => {
      this.connect();
    }, wait);
  }

  /** A light that restarts sends no close. Silence is the only sign, so the heartbeat is the clock. */
  private armSilence() {
    clearTimeout(this.silenceTimer);
    this.silenceTimer = setTimeout(() => {
      const dead = this.socket;
      this.end();
      dead?.close();
    }, SILENCE_MS);
  }

  private receive(text: string) {
    const frame = readFrame(text);
    if (!frame) return;
    if (frame.type === 'heartbeat_ws') this.armSilence();
    const source = (frame.source ?? '').toUpperCase();
    if (frame.type === 'unprovisioned_heartbeat') {
      this.events.onNewLight(source);
      return;
    }
    if (frame.type === 'device_info_res') {
      this.adoptIdentity(frame.payload);
    } else if (this.target === '' || (source !== '' && source !== this.target)) {
      // Before the light said who it is, or a heartbeat that a master forwards for another light.
      return;
    }
    this.readAnswered(frame.type);
    this.events.onMessage(frame.type, frame.payload ?? {});
  }

  private adoptIdentity(payload: unknown) {
    const id = typeof payload === 'object' && payload !== null && 'device_id' in payload ? payload.device_id : '';
    if (typeof id !== 'string' || id === '') return;
    this.target = id.toUpperCase();
    this.attempt = 0;
    for (const { type, payload: waitingPayload } of this.waiting.values()) this.send(type, waitingPayload);
    this.waiting.clear();
  }
}

function readFrame(text: string) {
  try {
    const parsed = envelopeSchema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
