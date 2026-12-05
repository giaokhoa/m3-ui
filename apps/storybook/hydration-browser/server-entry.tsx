import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { Fixture } from './fixture';

export function render(scenario: string) {
  return renderToString(<StrictMode><Fixture scenario={scenario} /></StrictMode>);
}
