import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Button, DatePicker, Dialog, DialogOverlay, DialogTitle, DialogTrigger, DialogCloseAction,
  NavigationBar, NavigationBarItem, NavigationPanel, Switch, ThemeProvider, TimeInput,
  UIProvider, type UIMessageOverrides, type MotionPolicy,
} from '@m3-ui/ui';

import { ThreePaneScaffold } from '@m3-ui/ui/layout/advanced';
import {
  MutableThreePaneScaffoldState,
  PaneAdaptedValue,
  defaultPaneScaffoldDirective,
  supportingPaneScaffoldOrder,
} from '@m3-ui/ui/layout/core';

const meta = { title: 'Foundations/UIProvider', parameters: { layout: 'fullscreen' } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
const icon = <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 4h16v16H4z" /></svg>;
const vietnamese: UIMessageOverrides = {
  datePicker: { selectDate: 'Chọn ngày', nextMonth: 'Tháng sau', previousMonth: 'Tháng trước', calendar: 'Lịch chọn ngày' },
  timePicker: { hour: 'Giờ', minute: 'Phút', period: 'Buổi' },
  navigation: { primary: 'Điều hướng chính' },
};

function LocaleExample() {
  const [locale, setLocale] = useState('vi-VN');
  return <UIProvider locale={locale} messages={locale === 'vi-VN' ? vietnamese : {}}><ThemeProvider>
    <main style={{ padding: 24, display: 'grid', gap: 16 }}>
      <div><button onClick={() => setLocale('vi-VN')}>Vietnamese</button><button onClick={() => setLocale('en-US')}>English</button><button onClick={() => setLocale('ar-EG')}>Arabic</button><button onClick={() => setLocale('he-IL')}>Hebrew</button></div>
      <div data-testid="localized-picker"><DatePicker value="2026-08-26" /></div>
      <TimeInput value={{ hour: 13, minute: 5 }} />
      <NavigationBar defaultSelectedKey="first" panels={<><NavigationPanel id="first">First panel</NavigationPanel><NavigationPanel id="second">Second panel</NavigationPanel></>}>
        <NavigationBarItem id="first" icon={icon} label="First" /><NavigationBarItem id="second" icon={icon} label="Second" />
      </NavigationBar>
      <UIProvider locale="en-US" messages={{ datePicker: { selectDate: 'Birthday' } }}><section data-testid="nested-locale"><DatePicker value="2026-08-26" /></section></UIProvider>
      <DialogTrigger><Button>Open localized dialog</Button><DialogOverlay><Dialog><DialogTitle>Calendar dialog</DialogTitle><DatePicker value="2026-08-26" /><DialogCloseAction>Close dialog</DialogCloseAction></Dialog></DialogOverlay></DialogTrigger>
    </main>
  </ThemeProvider></UIProvider>;
}
export const LocaleInheritance: Story = { render: () => <LocaleExample /> };

function MotionControl({ name }: { name: string }) {
  const [selected, setSelected] = useState(false);
  return <section data-testid={name} style={{ padding: 24 }}>
    <Button>{name} button</Button>
    <Switch isSelected={selected} onChange={setSelected}>{name} switch</Switch>
    <output>{selected ? 'on' : 'off'}</output>
  </section>;
}
function MotionExample() {
  const [policy, setPolicy] = useState<MotionPolicy>('auto');
  return <UIProvider motion={policy}><ThemeProvider>
    <button onClick={() => setPolicy('auto')}>Use auto</button><button onClick={() => setPolicy('reduced')}>Use reduced</button><button onClick={() => setPolicy('full')}>Use full</button>
    <MotionControl name="inherited" />
    <UIProvider motion="full"><MotionControl name="full" /><UIProvider motion="reduced"><MotionControl name="nested-reduced" /></UIProvider></UIProvider>
    <UIProvider motion="reduced"><MotionControl name="reduced" /><UIProvider motion="full"><MotionControl name="nested-full" /></UIProvider></UIProvider>
  </ThemeProvider></UIProvider>;
}
export const MotionPreferences: Story = { render: () => <MotionExample /> };

const initialLayout = { primary: PaneAdaptedValue.Expanded, secondary: PaneAdaptedValue.Hidden, tertiary: PaneAdaptedValue.Hidden };
const expandedLayout = { ...initialLayout, secondary: PaneAdaptedValue.Expanded };
function LayoutMotionExample() {
  const [motion, setMotion] = useState<MotionPolicy>('full');
  const [state] = useState(() => new MutableThreePaneScaffoldState(initialLayout));
  const [result, setResult] = useState('idle');
  return <UIProvider locale="vi-VN" motion={motion} messages={{ layout: { primaryPane: 'Nội dung chính', secondaryPane: 'Nội dung phụ' } }}><ThemeProvider>
    <button onMouseDown={(event) => event.preventDefault()} onClick={() => setMotion('full')}>Full layout motion</button>
    <button onMouseDown={(event) => event.preventDefault()} onClick={() => setMotion('reduced')}>Reduced layout motion</button>
    <button onMouseDown={(event) => event.preventDefault()} onClick={() => state.seekTo(0.25, expandedLayout)}>Seek layout midpoint</button>
    <button onMouseDown={(event) => event.preventDefault()} onClick={() => state.snapTo(expandedLayout)}>Finish layout</button>
    <button onClick={() => { setResult('running'); void state.animateTo(expandedLayout).then(() => setResult('complete')); }}>Animate layout</button>
    <output data-testid="layout-operation">{result}</output>
    <ThreePaneScaffold directive={{ ...defaultPaneScaffoldDirective, maxHorizontalPartitions: 2, shouldAutoFocusCurrentDestination: false }} scaffoldState={state}
      paneOrder={supportingPaneScaffoldOrder} primaryPane={<input aria-label="Retained layout draft" defaultValue="Draft" />} secondaryPane={<p>Secondary contents</p>}
      paneTransitions={{ primary: { bounds: { durationMs: 600 } }, secondary: { enter: { durationMs: 600, from: { opacity: 0, translateInline: 100 }, to: { opacity: 1 } } } }}
      style={{ width: 1000, height: 400 }} />
  </ThemeProvider></UIProvider>;
}
export const AdaptiveMotion: Story = { render: () => <LayoutMotionExample /> };
