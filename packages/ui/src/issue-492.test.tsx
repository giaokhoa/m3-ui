import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider, useTheme } from './theme/ThemeProvider';
import { UIProvider } from './provider/UIProvider';
import { createDynamicColorScheme } from './theme/dynamic';
import { en, viVN, mergeMessages } from './locales';
import { SnackbarHost, SnackbarHostState } from './components/Snackbar/SnackbarHost';
import { ExpandableListItem, RevealListItem, ReorderableList } from './components/ListItem/ExpressiveList';
import { DatePickerDialog, TimePickerDialog } from './components/Dialog/PickerDialogs';
import { FullScreenDialog } from './components/Dialog/FullScreenDialog';

function ThemeInfo() {
  const theme = useTheme();
  return <output>{theme.schemeVariant}|{theme.motionScheme}|{theme.scheme.primary}</output>;
}

describe('issue 492 public theme and locale contracts', () => {
  it('supports all Material dynamic color variants in both modes', () => {
    const variants = ['tonalSpot', 'vibrant', 'expressive', 'neutral', 'fidelity', 'content', 'monochrome'] as const;
    for (const variant of variants) {
      for (const mode of ['light', 'dark'] as const) {
        const scheme = createDynamicColorScheme('#6750a4', mode, 0, variant);
        expect(scheme.primary).toMatch(/^#[0-9a-f]{6}$/);
        expect(scheme.surface).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
    expect(createDynamicColorScheme('#6750a4', 'light', 0, 'expressive').primary).not.toBe(createDynamicColorScheme('#6750a4', 'light').primary);
    expect(() => createDynamicColorScheme('#6750a4', 'light', 1.1)).toThrow(RangeError);
  });

  it('renders deterministic partial color, font, shape, and motion overrides for SSR', () => {
    const view = (
      <ThemeProvider mode="dark" schemeVariant="expressive" motionScheme="expressive"
        colorScheme={{ primary: '#123456' }} loadExternalFonts={false}
        typography={{ plain: 'system-ui' }} shapes={{ medium: '20px' }}>
        <ThemeInfo />
      </ThemeProvider>
    );
    const html = renderToStaticMarkup(view);
    expect(renderToStaticMarkup(view)).toBe(html);
    expect(html).toContain('expressive|expressive|#123456');
    expect(html).toContain('--primary:#123456');
    expect(html).toContain('--font-family-plain:system-ui');
    expect(html).toContain('--m3-shape-medium:20px');
    expect(html).toContain('data-m3-motion-scheme="expressive"');
    expect(html).not.toContain('fonts.googleapis.com');
  });

  it('keeps the English and Vietnamese dictionaries structurally complete and supports typed merging', () => {
    expect(Object.keys(viVN).sort()).toEqual(Object.keys(en).sort());
    for (const category of Object.keys(en) as (keyof typeof en)[]) {
      expect(Object.keys(viVN[category]).sort()).toEqual(Object.keys(en[category]).sort());
    }
    const merged = mergeMessages(viVN, { datePicker: { selectDate: 'Tùy chỉnh' }, snackbar: { dismiss: undefined } });
    expect(merged.datePicker.selectDate).toBe('Tùy chỉnh');
    expect(merged.datePicker.nextMonth).toBe('Tháng sau');
    expect(merged.snackbar.dismiss).toBe('Đóng thông báo');
    const app = <UIProvider locale="vi-VN" messages={merged}><ThemeProvider><span>ready</span></ThemeProvider></UIProvider>;
    expect(renderToStaticMarkup(app)).toBe(renderToStaticMarkup(app));
  });
});

describe('issue 492 snackbar host contracts', () => {
  it('settles FIFO notifications and makes each action outcome observable', async () => {
    const state = new SnackbarHostState();
    const notified = vi.fn();
    const unsubscribe = state.subscribe(notified);
    const first = state.showSnackbar('First');
    const second = state.showSnackbar('Second', { actionLabel: 'Undo' });
    expect(state.getSnapshot()?.message).toBe('First');
    state.finish('dismissed');
    expect(await first).toBe('dismissed');
    expect(state.getSnapshot()?.message).toBe('Second');
    state.finish('action');
    expect(await second).toBe('action');
    expect(state.getSnapshot()).toBeNull();
    expect(notified).toHaveBeenCalledTimes(3);
    unsubscribe();
  });

  it('cancels queued requests and clears all outstanding promises', async () => {
    const state = new SnackbarHostState();
    const first = state.showSnackbar('First');
    const second = state.showSnackbar('Second');
    const third = state.showSnackbar('Third');
    second.cancel();
    expect(await second).toBe('dismissed');
    expect(state.getSnapshot()?.message).toBe('First');
    state.cancel(first.id);
    expect(await first).toBe('dismissed');
    state.clear();
    expect(await third).toBe('dismissed');
  });

  it('renders an empty host on the server with no hydration-only queue content', () => {
    const state = new SnackbarHostState();
    state.showSnackbar('Queued before hydration');
    const html = renderToStaticMarkup(<SnackbarHost state={state} />);
    expect(html).toContain('snackbar-host');
    expect(html).not.toContain('Queued before hydration');
    state.clear();
  });
});

describe('issue 492 list and modal SSR semantics', () => {
  it('exposes native disclosure controls and a hidden collapsed region', () => {
    const html = renderToStaticMarkup(<ExpandableListItem title="Details"><span>Extended details</span></ExpandableListItem>);
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('role="region"');
    expect(html).toContain('inert=""');
    expect(renderToStaticMarkup(<ExpandableListItem title="Details" defaultExpanded>Content</ExpandableListItem>)).toContain('aria-expanded="true"');
  });

  it('supplies keyboard-accessible reveal and reorder handles in RTL', () => {
    const html = renderToStaticMarkup(<UIProvider locale="ar-EG">
      <RevealListItem revealLabel="Show actions" actions={<button>Remove</button>}>Card</RevealListItem>
      <ReorderableList items={['First','Second']} getKey={(item) => item} renderItem={(item) => item} onReorder={() => {}} />
    </UIProvider>);
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('role="listbox"');
    expect(html).toContain('data-allows-dragging="true"');
  });

  it('does not mount closed picker or full-screen dialogs on the server', () => {
    const html = renderToStaticMarkup(<UIProvider locale="vi-VN" messages={viVN}><ThemeProvider>
      <DatePickerDialog isOpen={false} onOpenChange={() => {}} value={null} onConfirm={() => {}} />
      <TimePickerDialog isOpen={false} onOpenChange={() => {}} value={{ hour: 10, minute: 30 }} onConfirm={() => {}} />
      <FullScreenDialog isOpen={false} onOpenChange={() => {}} title="Create" onSave={() => {}}>Contents</FullScreenDialog>
    </ThemeProvider></UIProvider>);
    expect(html).not.toContain('Contents');
    expect(html).not.toContain('Date picker calendar');
  });
});
