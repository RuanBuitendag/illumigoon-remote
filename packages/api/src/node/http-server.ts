/*
 * Serves the router over HTTP on the laptop, and the built app beside it. Subscriptions go out
 * as server-sent events.
 */
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import { readFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { appRouter, type Context } from '../router';

export type RunningServer = { readonly port: number; readonly close: () => Promise<void> };
export type ServeOptions = {
  readonly port?: number;
  /** The folder of the built app. Without it the server answers only the API. */
  readonly staticRoot?: string;
};

/** A page of another site must not reach the lights through this server. */
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

function isLocalOrigin(origin: string): boolean {
  if (origin === 'capacitor://localhost') return true;
  if (!URL.canParse(origin)) return false;
  const url = new URL(origin);
  return (url.protocol === 'http:' || url.protocol === 'https:') && LOCAL_HOSTS.has(url.hostname) && url.origin === origin;
}

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

async function sendFile(root: string, urlPath: string, response: ServerResponse) {
  const relative = normalize(decodeURIComponent(urlPath)).replace(/^[/\\]+/, '');
  const isInside = !relative.split(sep).includes('..');
  const file = isInside && extname(relative) !== '' ? relative : 'index.html';
  try {
    const body = await readFile(join(root, file));
    response.writeHead(200, { 'Content-Type': CONTENT_TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    response.writeHead(404).end();
  }
}

function refuseForeign(request: IncomingMessage, response: ServerResponse) {
  const { origin } = request.headers;
  if (origin === undefined || isLocalOrigin(origin)) {
    if (origin !== undefined) {
      response.setHeader('Access-Control-Allow-Origin', origin);
      response.setHeader('Access-Control-Allow-Headers', '*');
      response.setHeader('Vary', 'Origin');
    }
    return false;
  }
  response.writeHead(403).end();
  return true;
}

/** Listens on the loopback address only, so nothing outside the laptop reaches the lights through it. */
export function serveApi(context: Context, { port = 0, staticRoot }: ServeOptions = {}): Promise<RunningServer> {
  const server = createHTTPServer({
    router: appRouter,
    createContext: () => context,
    basePath: '/trpc/',
    middleware: (request, response, next) => {
      if (refuseForeign(request, response)) return;
      if (request.method === 'OPTIONS') {
        response.writeHead(204).end();
        return;
      }
      const path = (request.url ?? '/').split('?')[0] ?? '/';
      if (path.startsWith('/trpc/') || staticRoot === undefined) {
        next();
        return;
      }
      void sendFile(staticRoot, path, response);
    },
  });
  const close = () =>
    new Promise<void>((resolve) => {
      server.closeAllConnections();
      server.close(() => {
        resolve();
      });
    });
  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => {
      const address = server.address();
      resolve({ port: typeof address === 'object' && address !== null ? address.port : port, close });
    });
  });
}
