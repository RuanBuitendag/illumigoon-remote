/**
 * How the laptop installer is built. Nothing here publishes: the installer stays on this laptop.
 *
 * electron-builder cannot finish inside a OneDrive folder, because the sync client holds the
 * folder it renames. So under OneDrive the build goes to %LOCALAPPDATA%.
 * `ILLUMIGOON_RELEASE_DIR` overrides both.
 */
import { join } from 'node:path';

const underOneDrive = /onedrive/i.test(process.cwd());
const output =
  process.env.ILLUMIGOON_RELEASE_DIR ??
  (underOneDrive ? join(process.env.LOCALAPPDATA ?? process.cwd(), 'illumigoon', 'release') : 'release');

export default {
  // The id of the app that is on the laptop now, so the new installer replaces it in place.
  appId: 'com.modulyte.patch-editor',
  productName: 'Illumigoon',
  directories: { output, buildResources: 'packaging' },
  // The main process is one bundled file, and the page is built, so no node_modules go in.
  files: ['build/electron/**', 'dist/**', 'package.json', '!node_modules/**'],
  win: { target: 'nsis', icon: 'packaging/icon.ico' },
  nsis: { oneClick: true, perMachine: false },
  publish: null,
};
