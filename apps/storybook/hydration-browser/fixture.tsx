import { Issue492HardeningFixture } from './issue-492-hardening-fixture';
import { Issue492Fixture } from './issue-492-fixture';
import { ThemeDirectionFixture } from './theme-direction-fixture';
import { DirectionFixture } from './direction-fixture';
import { UIFixture } from './ui-fixture';
import { LayoutFixture } from './layout-fixture';
import { LayoutDirectionFixture } from './layout-direction-fixture';
import { ListDetailFixture } from './list-detail-fixture';
import { ThemeFixture } from './theme-fixture';

export function Fixture({ scenario }: { scenario: string }) {
  if (scenario === 'issue-492-hardening') return <Issue492HardeningFixture />;
  if (scenario === 'issue-492-tooltips') return <Issue492HardeningFixture tooltipsOnly />;
  if (scenario.startsWith('issue-492')) return <Issue492Fixture scenario={scenario} />;
  if (scenario === 'theme-direction') return <ThemeDirectionFixture />;
  if (scenario === 'direction') return <DirectionFixture />;
  if (scenario === 'ui') return <UIFixture />;
  if (scenario.startsWith('list-detail')) return <ListDetailFixture scenario={scenario} />;
  if (scenario.startsWith('layout-direction')) return <LayoutDirectionFixture scenario={scenario} />;
  if (scenario.startsWith('layout')) return <LayoutFixture adapter={scenario === 'layout-adapter'} />;
  return <ThemeFixture scenario={scenario} />;
}
