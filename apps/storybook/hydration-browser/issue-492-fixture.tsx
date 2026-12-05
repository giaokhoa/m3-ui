import { useEffect, useState } from 'react';
import {
  Button, Card, DatePickerDialog, Dialog, DialogOverlay, DialogTitle,
  ExpandableListItem, FullScreenDialog, ReorderableList, RevealListItem,
  Scaffold, SnackbarHost, SnackbarHostProvider, Switch, ThemeProvider,
  TimePickerDialog, UIProvider, useSnackbarHost,
  type MotionScheme, type DatePickerRangeValue,
} from '@m3-ui/ui';
import { viVN } from '@m3-ui/ui/locales';

function SnackbarControls() {
  const host = useSnackbarHost();
  const [results, setResults] = useState<string[]>([]);
  const [activeTask, setActiveTask] = useState<ReturnType<typeof host.showSnackbar> | null>(null);
  const [timedResult, setTimedResult] = useState('pending');
  return (
    <>
      <button onClick={() => {
        const first = host.showSnackbar('First queued notification', {
          duration: 'indefinite', actionLabel: 'Undo', withDismissAction: true,
        });
        first.then((outcome) => setResults((current) => [...current, `first:${outcome}`]));
        const second = host.showSnackbar('Second queued notification', {
          duration: 'indefinite', withDismissAction: true,
        });
        second.then((outcome) => setResults((current) => [...current, `second:${outcome}`]));
        setActiveTask(second);
      }}>Queue two notifications</button>
      <button onClick={() => activeTask?.cancel()}>Cancel pending snackbar</button>
      <button onClick={() => {
        setTimedResult('pending');
        host.showSnackbar('Short timeout', { duration: 'short' }).then(setTimedResult);
      }}>Show short snackbar</button>
      <button onClick={() => {
        setTimedResult('pending');
        host.showSnackbar('Long timeout', { duration: 'long' }).then(setTimedResult);
      }}>Show long snackbar</button>
      <output data-testid="timed-snackbar-outcome">{timedResult}</output>
      <output data-testid="snackbar-outcomes">{results.join(',')}</output>
      <Scaffold style={{ minHeight: 160 }} snackbarHost={<SnackbarHost />}>
        <p>Scaffold notification host</p>
      </Scaffold>
    </>
  );
}

export function Issue492Fixture({ scenario }: { scenario: string }) {
  const [hydrated, setHydrated] = useState(false);
  const [motionScheme, setMotionScheme] = useState<MotionScheme>('expressive');
  const [reduced, setReduced] = useState(false);
  const [items, setItems] = useState(['Alpha', 'Bravo', 'Charlie']);
  const [dateOpen, setDateOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);
  const [fullOpen, setFullOpen] = useState(false);
  const [innerOpen, setInnerOpen] = useState(false);
  const [date, setDate] = useState<string | null>('2026-08-26');
  const [rangeOpen, setRangeOpen] = useState(false);
  const [dateRange, setDateRange] = useState<DatePickerRangeValue | null>({ start: '2026-08-18', end: '2026-08-20' });
  const [time, setTime] = useState({ hour: 9, minute: 30 });
  const [fullSaved, setFullSaved] = useState(false);
  const rtl = scenario.includes('rtl');
  const vietnamese = scenario.includes('vi');
  useEffect(() => setHydrated(true), []);

  return (
    <UIProvider locale={rtl ? 'ar-EG' : vietnamese ? 'vi-VN' : 'en-US'}
      messages={vietnamese ? viVN : undefined} motion={reduced ? 'reduced' : 'full'}>
      <ThemeProvider data-testid="issue-theme" mode="light" sourceColor="#6750a4"
        schemeVariant="expressive" motionScheme={motionScheme} loadExternalFonts={false}
        shapes={{ full: '24px', medium: '22px', large: '24px' }}
        typography={{ plain: 'system-ui' }}>
        <output data-testid="hydration-status">{hydrated ? 'hydrated' : 'server'}</output>
        <button onClick={() => setMotionScheme(motionScheme === 'expressive' ? 'standard' : 'expressive')}>
          Toggle motion scheme
        </button>
        <button onClick={() => setReduced(!reduced)}>Toggle reduced motion</button>
        <Button data-testid="shaped-button">Material button</Button>
        <Card data-testid="shaped-card">Material card</Card>
        <Switch aria-label="Outer motion switch" data-testid="outer-motion-switch" />
        <ExpandableListItem title="Expandable account details">
          <button>Expanded focus target</button>
        </ExpandableListItem>
        <RevealListItem revealLabel="Show actions" actions={<button data-testid="reveal-action">Archive</button>}>
          <span data-testid="reveal-text">Swipe target</span>
        </RevealListItem>
        <ReorderableList items={items} getKey={(item) => item} getTextValue={(item) => item}
          renderItem={(item) => item} onReorder={setItems} />
        <output data-testid="list-order">{items.join(',')}</output>
        <SnackbarHostProvider><SnackbarControls /></SnackbarHostProvider>
        <button onClick={() => setDateOpen(true)}>Open date dialog</button>
        <output data-testid="confirmed-date">{date}</output>
        <DatePickerDialog isOpen={dateOpen} onOpenChange={setDateOpen}
          value={date} title="Calendar transaction" onConfirm={setDate} />
        <button onClick={() => setRangeOpen(true)}>Open date range dialog</button>
        <output data-testid="confirmed-range">{dateRange ? `${dateRange.start}..${dateRange.end}` : 'none'}</output>
        <DatePickerDialog selectionMode="range" isOpen={rangeOpen} onOpenChange={setRangeOpen}
          value={dateRange} title="Range transaction" onConfirm={setDateRange} />
        <button onClick={() => setTimeOpen(true)}>Open time dialog</button>
        <output data-testid="confirmed-time">{`${time.hour}:${String(time.minute).padStart(2, '0')}`}</output>
        <TimePickerDialog isOpen={timeOpen} onOpenChange={setTimeOpen}
          value={time} title="Clock transaction" onConfirm={setTime} />
        <button onClick={() => setFullOpen(true)}>Open full screen dialog</button>
        <output data-testid="full-saved">{fullSaved ? 'saved' : 'not saved'}</output>
        <FullScreenDialog isOpen={fullOpen} onOpenChange={setFullOpen} title="Full-screen editor"
          onSave={() => { setFullSaved(true); setFullOpen(false); }}>
          <div style={{ minHeight: 1250 }}>Scrollable editor body</div>
        </FullScreenDialog>
        <ThemeProvider data-testid="nested-theme" mode="dark" motionScheme="standard" shapes={{ medium: '14px' }}>
          <Card data-testid="nested-shaped-card">Nested card</Card>
          <Switch aria-label="Nested motion switch" data-testid="nested-motion-switch" />
          <button onClick={() => setInnerOpen(true)}>Open nested dialog</button>
          <DialogOverlay isOpen={innerOpen} onOpenChange={setInnerOpen}>
            <Dialog><DialogTitle>Nested modal</DialogTitle><button onClick={() => setInnerOpen(false)}>Close nested modal</button></Dialog>
          </DialogOverlay>
        </ThemeProvider>
      </ThemeProvider>
    </UIProvider>
  );
}
