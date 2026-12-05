import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  BottomSheet, Button, PlainTooltip, RichTooltip, RichTooltipTrigger,
  SheetValue, Switch, ThemeProvider, TooltipTrigger, UIProvider, useSheetState,
} from '@m3-ui/ui';

export function Issue492HardeningFixture({ tooltipsOnly = false }: { tooltipsOnly?: boolean }) {
  const [hydrated, setHydrated] = useState(false);
  const [checked, setChecked] = useState(false);
  const [changes, setChanges] = useState(0);
  const state = useSheetState({ initialValue: SheetValue.PartiallyExpanded });
  useSyncExternalStore(state.subscribe, state.getSnapshot, state.getSnapshot);
  useEffect(() => setHydrated(true), []);
  return (
    <UIProvider motion="full"><ThemeProvider loadExternalFonts={false}>
      <output data-testid="hydration-status">{hydrated ? 'hydrated' : 'server'}</output>
      <TooltipTrigger delay={0} closeDelay={0} defaultOpen>
        <Button data-testid="plain-caret-trigger">Plain caret trigger</Button>
        <PlainTooltip caret data-testid="plain-caret">Caret tooltip content</PlainTooltip>
      </TooltipTrigger>
      <RichTooltipTrigger isPersistent={false} delay={0} closeDelay={0} defaultOpen>
        <Button data-testid="rich-caret-trigger">Rich caret trigger</Button>
        <RichTooltip caret title="Rich caret title" data-testid="rich-caret">Rich tooltip content</RichTooltip>
      </RichTooltipTrigger>
      {!tooltipsOnly && (
        <>
          <Switch isSelected={checked} onChange={(value) => { setChecked(value); setChanges((count) => count + 1); }}
            data-testid="drag-switch" aria-label="Draggable switch">Drag switch</Switch>
          <output data-testid="switch-value">{checked ? 'on' : 'off'}</output>
          <output data-testid="switch-changes">{changes}</output>
          <div data-testid="sheet-frame" style={{ height: '310px', position: 'relative', overflow: 'hidden' }}>
            <BottomSheet state={state} style={{ height: '260px' }} data-testid="tracked-sheet">
              <div style={{ height: '180px' }}>Sheet content</div>
            </BottomSheet>
          </div>
          <output data-testid="sheet-value">{state.currentValue}</output>
          <button onClick={() => state.expand()}>Expand tracked sheet</button>
          <button onClick={() => state.partialExpand()}>Partially expand tracked sheet</button>
        </>
      )}
    </ThemeProvider></UIProvider>
  );
}
