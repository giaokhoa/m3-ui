import { StrictMode } from 'react';
import { hydrateRoot } from 'react-dom/client';
import '@m3-ui/ui/styles.css';
import { Fixture } from './fixture';

const scenario = new URL(window.location.href).searchParams.get('scenario') ?? 'owned';
hydrateRoot(
  document.getElementById('root')!,
  <StrictMode><Fixture scenario={scenario} /></StrictMode>,
  { onRecoverableError: (error) => console.error('Recoverable hydration error', error) },
);
