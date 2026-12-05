import { useEffect, useState } from 'react';
import { UIProvider } from '@m3-ui/ui/provider';
import { ThreePaneScaffold } from '@m3-ui/ui/layout/advanced';
import {
  PaneAdaptedValue,
  defaultPaneScaffoldDirective,
  supportingPaneScaffoldOrder,
} from '@m3-ui/ui/layout/core';

const value = {
  primary: PaneAdaptedValue.Expanded,
  secondary: PaneAdaptedValue.Expanded,
  tertiary: PaneAdaptedValue.Hidden,
};
const directive = {
  ...defaultPaneScaffoldDirective,
  maxHorizontalPartitions: 2,
  horizontalPartitionSpacerSize: '24px',
  shouldAutoFocusCurrentDestination: false,
};

export function LayoutDirectionFixture({ scenario }: { scenario: string }) {
  const [locale, setLocale] = useState('en-US');
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return (
    <>
      <output data-testid="hydration-status">{hydrated ? 'hydrated' : 'server'}</output>
      <button onClick={() => setLocale('ar-EG')}>Arabic layout</button>
      <button onClick={() => setLocale('en-US')}>English layout</button>
      <UIProvider locale={locale} motion="reduced">
        <UIProvider>
          <div dir={scenario === 'layout-direction-wrapper' ? 'ltr' : undefined}>
            <ThreePaneScaffold
              data-testid="direction-scaffold"
              directive={directive}
              value={value}
              paneOrder={supportingPaneScaffoldOrder}
              dir={scenario === 'layout-direction-explicit' ? 'ltr' : undefined}
              primaryPane={<input aria-label="Retained direction input" defaultValue="Pane state" />}
              secondaryPane={<p>Secondary content</p>}
              style={{
                width: 900,
                height: 250,
                direction: scenario === 'layout-direction-style' ? 'ltr' : undefined,
              }}
            />
          </div>
        </UIProvider>
      </UIProvider>
    </>
  );
}
