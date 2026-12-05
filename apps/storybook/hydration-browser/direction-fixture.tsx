import { useEffect, useState } from 'react';
import {
  SearchBar,
  SearchBarInput,
  ThemeProvider,
  TimeInput,
  TimePicker,
  TimeScroll,
  ToggleButton,
  TopAppBar,
  UIProvider,
  useSearchBarState,
} from '@m3-ui/ui';

function DirectionControls({ name, explicit = false }: { name: string; explicit?: boolean }) {
  const search = useSearchBarState();
  const [selected, setSelected] = useState(false);
  const nativeDirection = explicit ? 'ltr' : undefined;
  const locale = explicit ? 'en-US' : undefined;
  return (
    <section data-testid={`direction-${name}`} style={{ width: 720, padding: 16 }}>
      <TimeInput locale={locale} value={{ hour: 13, minute: 5 }} />
      <TimePicker locale={locale} value={{ hour: 13, minute: 5 }} layout="vertical" />
      <TimeScroll locale={locale} value={{ hour: 13, minute: 5 }} />
      <ToggleButton
        dir={nativeDirection}
        isSelected={selected}
        onChange={setSelected}
        startIcon={<svg viewBox="0 0 24 24"><path d="M4 4h16v16H4z" /></svg>}
      >
        <span data-testid="toggle-label">Select item</span>
      </ToggleButton>
      <SearchBar state={search}>
        <SearchBarInput dir={nativeDirection} aria-label="Search items" defaultValue="Sample query" />
      </SearchBar>
      <TopAppBar dir={nativeDirection} variant="center-aligned" title="Centered title" />
    </section>
  );
}

export function DirectionFixture() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return (
    <UIProvider locale="en-US"><ThemeProvider>
      <output data-testid="hydration-status">{hydrated ? 'hydrated' : 'server'}</output>
      <DirectionControls name="baseline" />
      <UIProvider locale="ar-EG">
        <DirectionControls name="rtl" />
        <UIProvider locale="en-US"><DirectionControls name="nested" /></UIProvider>
        <DirectionControls name="explicit" explicit />
      </UIProvider>
    </ThemeProvider></UIProvider>
  );
}
