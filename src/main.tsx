import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './ui/tokens.css';
import './ui/base.css';
import App from './App.tsx';
import { createAppStore, readConfig } from './client/index.ts';

const root = document.getElementById('root');
if (!root) throw new Error('The #root element is missing from index.html');

const store = createAppStore(readConfig(new URL(window.location.href)));

createRoot(root).render(
  <StrictMode>
    <App store={store} />
  </StrictMode>,
);
