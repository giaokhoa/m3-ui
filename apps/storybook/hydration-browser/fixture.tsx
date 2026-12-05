import { LayoutFixture } from './layout-fixture';
import { ThemeFixture } from './theme-fixture';

export function Fixture({ scenario }: { scenario: string }) {
  return scenario.startsWith('layout')
    ? <LayoutFixture adapter={scenario === 'layout-adapter'} />
    : <ThemeFixture scenario={scenario} />;
}
