/*
 * The ports: what the API needs from the machine it runs on. Each has a Node, an iPhone and a
 * fake adapter, so the router is the same code on the laptop, on the phone and in a test.
 */

export type SocketHandlers = {
  readonly onOpen: () => void;
  readonly onMessage: (text: string) => void;
  readonly onClose: () => void;
};

export type LightSocket = {
  readonly send: (text: string) => void;
  readonly close: () => void;
};

/** Opens the WebSocket of one light, by address. */
export type LightNetwork = {
  readonly open: (address: string, handlers: SocketHandlers) => LightSocket;
};

export type FoundLight = { readonly address: string; readonly name: string; readonly id: string };

/** Finds lights on the network. `start` returns the function that stops the search. */
export type Discovery = {
  readonly start: (onFound: (light: FoundLight) => void) => () => void;
};

/** Keeps documents by key, for example `looks/aurora`. */
export type Store = {
  readonly read: (key: string) => Promise<unknown>;
  readonly write: (key: string, value: unknown) => Promise<void>;
  readonly remove: (key: string) => Promise<void>;
  readonly list: (folder: string) => Promise<readonly string[]>;
};

/** The firmware server: the newest build of each channel, and the looks people published. */
export type FirmwareServer = {
  readonly latestVersions: (server: string) => Promise<ReadonlyMap<string, string>>;
  readonly publishedLooks: (server: string) => Promise<readonly unknown[]>;
};

export type Ports = {
  readonly network: LightNetwork;
  readonly discovery: Discovery;
  readonly store: Store;
  readonly firmware: FirmwareServer;
  /** The name this app signs messages with. A lock names it, so it survives a restart. */
  readonly identity: string;
};
