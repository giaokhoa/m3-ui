import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { ThemeFixture } from './theme-fixture';

export function render(scenario: string) {
  return renderToString(<StrictMode><ThemeFixture scenario={scenario} /></StrictMode>);
}
