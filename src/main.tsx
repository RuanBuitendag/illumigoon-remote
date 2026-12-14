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
  const backend = await startBackend();
  createRoot(root).render(
    <StrictMode>
      <ApiProvider client={backend.client}>
        <Home remember />
      </ApiProvider>
    </StrictMode>,
  );
  void confirmStart().catch(() => undefined);
}
