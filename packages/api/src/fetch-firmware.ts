/* The firmware server over `fetch`. It works the same in Node and in a browser. */
import { fieldOf, isRecord, listOf } from '@illumigoon/schemas';
import type { FirmwareServer } from './ports';

const FETCH_TIMEOUT_MS = 8000;

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  const answer: unknown = await response.json();
  return answer;
}

const rowsOf = (answer: unknown, key: string): readonly unknown[] => listOf(fieldOf(answer, key));

export const fetchFirmware: FirmwareServer = {
  latestVersions: async (server) => {
    const answer = await fetchJson(`${server}/api/versions`);
    const latest = fieldOf(answer, 'latest');
    const versions = new Map<string, string>();
    for (const [channel, build] of Object.entries(isRecord(latest) ? latest : {})) {
      const version = fieldOf(build, 'version');
      if (typeof version === 'string') versions.set(channel, version);
    }
    return versions;
  },
  publishedLooks: async (server) => {
    const ids = rowsOf(await fetchJson(`${server}/api/patches`), 'patches')
      .map((row) => (typeof row === 'object' && row !== null ? (row as { id?: unknown }).id : undefined))
      .filter((id): id is string => typeof id === 'string' && /^[0-9a-f]{32}$/.test(id));
    const documents = await Promise.allSettled(ids.map((id) => fetchJson(`${server}/api/patches/${id}`)));
    return documents.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
  },
};
