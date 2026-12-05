import { useEffect, useState } from 'react';
import {
  Button,
  Dialog,
  DialogCloseAction,
  DialogOverlay,
  DialogTitle,
  DialogTrigger,
  ThemeProvider,
} from '@m3-ui/ui';

function ThemeDialog({
  name,
  defaultOpen = false,
  onChangeTheme,
}: {
  name: string;
  defaultOpen?: boolean;
  onChangeTheme?: () => void;
}) {
  return (
    <DialogTrigger defaultOpen={defaultOpen}>
      <Button>Open {name} dialog</Button>
      <DialogOverlay>
        <Dialog>
          <DialogTitle>{name} dialog</DialogTitle>
          <p data-testid={`${name}-overlay-color`} style={{ color: 'var(--primary)' }}>
            The overlay inherits its nearest theme.
          </p>
          {onChangeTheme && <Button onPress={onChangeTheme}>Change theme</Button>}
          <DialogCloseAction>Close {name} dialog</DialogCloseAction>
        </Dialog>
      </DialogOverlay>
    </DialogTrigger>
  );
}

export function ThemeFixture({ scenario }: { scenario: string }) {
  const [hydrated, setHydrated] = useState(false);
  const [mounted, setMounted] = useState(true);
  const [changed, setChanged] = useState(false);
  useEffect(() => setHydrated(true), []);
  const externalHost = scenario === 'external'
    ? (typeof document === 'undefined' ? null : document.querySelector<HTMLDivElement>('#external-theme-host'))
    : undefined;

  return (
    <>
      <output data-testid="hydration-status">{hydrated ? 'hydrated' : 'server'}</output>
      <button type="button" onClick={() => setMounted((value) => !value)}>
        {mounted ? 'Unmount providers' : 'Mount providers'}
      </button>
      {mounted && (
        <ThemeProvider
          data-testid="outer-scope"
          mode={changed ? 'dark' : 'light'}
          sourceColor={changed ? '#006c4c' : '#6750a4'}
          portalContainer={externalHost}
        >
          <input aria-label="Preserved input" defaultValue="Server value" />
          <ThemeDialog
            name="outer"
            defaultOpen={scenario === 'initially-open'}
            onChangeTheme={() => setChanged((value) => !value)}
          />
          {scenario === 'nested' && (
            <ThemeProvider data-testid="inner-scope" mode="dark" sourceColor="#a03a1c">
              <ThemeDialog name="inner" />
            </ThemeProvider>
          )}
        </ThemeProvider>
      )}
    </>
  );
}
