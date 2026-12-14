/*
 * Turns a listener into the async iterable a tRPC subscription returns. `listen` gets a `push`
 * and returns the function that stops it. The stream ends when the caller aborts.
 */
export async function* eventStream<Event>(
  signal: AbortSignal | undefined,
  listen: (push: (event: Event) => void) => () => void,
): AsyncGenerator<Event, void, unknown> {
  const queue: Event[] = [];
  let wake: (() => void) | null = null;
  const stop = listen((event) => {
    queue.push(event);
    wake?.();
  });
  const onAbort = () => wake?.();
  signal?.addEventListener('abort', onAbort);
  const isOpen = () => signal?.aborted !== true;
  try {
    while (isOpen()) {
      const next = queue.shift();
      if (next !== undefined) {
        yield next;
        continue;
      }
      await new Promise<void>((resolve) => {
        wake = resolve;
      });
      wake = null;
    }
  } finally {
    signal?.removeEventListener('abort', onAbort);
    stop();
  }
}
