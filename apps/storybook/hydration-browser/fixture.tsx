import { LayoutFixture } from './layout-fixture';
import { ListDetailFixture } from './list-detail-fixture';
import { ThemeFixture } from './theme-fixture';

export function Fixture({ scenario }: { scenario: string }) {
  if (scenario.startsWith('list-detail'))
    return <ListDetailFixture scenario={scenario} />;
  if (scenario.startsWith('layout'))
    return <LayoutFixture adapter={scenario === 'layout-adapter'} />;
  return <ThemeFixture scenario={scenario} />;
}
