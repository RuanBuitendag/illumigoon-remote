/* Builds the API on a set of ports: the fleet, the library and the context every procedure gets. */
import { Fleet } from './fleet';
import { LibraryService } from './library';
import type { Ports } from './ports';
import type { Context } from './router';

export type Api = Context & {
  /** Connects to the lights the household added by address, and starts the search. */
  readonly start: () => Promise<void>;
  readonly stop: () => void;
};

export function createApi(ports: Ports): Api {
  const fleet = new Fleet(ports);
  const library = new LibraryService(ports.store, ports.firmware);
  return {
    fleet,
    library,
    identity: ports.identity,
    start: async () => {
      const { lightAddresses } = await library.settings();
      fleet.start(lightAddresses);
    },
    stop: () => {
      fleet.stop();
    },
  };
}
