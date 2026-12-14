/* The start of the app in every shell: start the API where this shell has it, then draw the one page. */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './design-system';
import { ApiProvider, confirmStart, isPhone, startAppUpdate, startBackend } from './domain';
import { Home } from './pages/home';

const root = document.querySelector('#root');
if (root) {
  // The phone draws under the notch, so the styles must know the shell.
  if (isPhone()) document.documentElement.dataset['shell'] = 'phone';
  startAppUpdate();
  // Say that this version started before the lights and the cloud store start. A slow or failed start
  // of those must not make the phone go back to the old version: this one can still update itself.
  void confirmStart().catch(() => undefined);
  const backend = await startBackend();
  createRoot(root).render(
    <StrictMode>
      <ApiProvider client={backend.client}>
        <Home remember />
      </ApiProvider>
    </StrictMode>,
  );
}
