import { startAppUpdate } from './app-update/app-update';
import { startFleet } from './store/fleet-store';

export function startApp() {
  startAppUpdate();
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('demo')) {
    void import('./store/demo-fleet').then(({ startDemoFleet }) => startDemoFleet());
  } else {
    startFleet();
  }
}
