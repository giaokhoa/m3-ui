import { StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import '@m3-ui/ui/styles.css';
import { ThemeFixture } from './theme-fixture';

const scenario = new URL(window.location.href).searchParams.get('scenario') ?? 'owned';
hydrateRoot(
  document.getElementById('root')!,
  <StrictMode><ThemeFixture scenario={scenario} /></StrictMode>,
  { onRecoverableError: (error) => console.error('Recoverable hydration error', error) },
);
