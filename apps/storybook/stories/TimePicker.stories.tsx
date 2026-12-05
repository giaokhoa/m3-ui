import { useState, type CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { TimeInput, TimePicker, TimeScroll, TextButton, UIProvider, type TimeInputDraftValue, type TimeOfDay } from '@m3-ui/ui';

const meta = {
  title: 'Components/TimePicker',
  parameters: { layout: 'centered' },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <TimePicker aria-label="Choose time" defaultValue={{ hour: 10, minute: 30 }} />
  ),
};
export const Midnight: Story = {
  render: () => <TimePicker layout="vertical" defaultValue={{ hour: 0, minute: 0 }} />,
};
export const Noon: Story = {
  render: () => <TimePicker layout="vertical" defaultValue={{ hour: 12, minute: 0 }} />,
};
export const TwentyFourHour: Story = {
  render: () => (
    <TimePicker layout="vertical" is24Hour defaultValue={{ hour: 18, minute: 45 }} />
  ),
};
export const Horizontal: Story = {
  render: () => <TimePicker layout="horizontal" defaultValue={{ hour: 9, minute: 15 }} />,
};
export const Vibrant: Story = {
  render: () => (
    <TimePicker layout="vertical" variant="vibrant" defaultValue={{ hour: 14, minute: 20 }} />
  ),
};
export const VibrantHorizontal: Story = {
  render: () => (
    <TimePicker layout="horizontal" variant="vibrant" defaultValue={{ hour: 14, minute: 20 }} />
  ),
};
export const Input: Story = {
  render: () => <TimeInput defaultValue={{ hour: 10, minute: 30 }} />,
};
export const VibrantInput: Story = {
  render: () => (
    <TimeInput variant="vibrant" defaultValue={{ hour: 21, minute: 5 }} is24Hour />
  ),
};

export const Scroll: Story = {
  render: () => <TimeScroll data-testid="time-scroll" defaultValue={{ hour: 10, minute: 30 }} />,
};
export const ScrollTwentyFourHour: Story = {
  render: () => (
    <TimeScroll data-testid="time-scroll" is24Hour defaultValue={{ hour: 18, minute: 45 }} />
  ),
};
export const ScrollRtl: Story = {
  render: () => (
    <UIProvider locale="ar-EG">
      <TimeScroll data-testid="time-scroll" defaultValue={{ hour: 8, minute: 10 }} />
    </UIProvider>
  ),
};
export const Disabled: Story = {
  render: () => (
    <TimePicker layout="vertical" disabled defaultValue={{ hour: 7, minute: 40 }} />
  ),
};
export const Rtl: Story = {
  render: () => (
    <UIProvider locale="ar-EG">
      <TimePicker layout="vertical" defaultValue={{ hour: 8, minute: 10 }} />
    </UIProvider>
  ),
};

function ResponsiveDemo() {
  const [width, setWidth] = useState(420);
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" onClick={() => setWidth(420)}>Narrow</button>
        <button type="button" onClick={() => setWidth(720)}>Wide</button>
      </div>
      <div data-testid="time-picker-container" style={{ width }}>
        <TimePicker data-testid="responsive-time-picker" defaultValue={{ hour: 9, minute: 15 }} />
      </div>
    </div>
  );
}
export const Responsive: Story = { render: () => <ResponsiveDemo /> };

function SharedDemo() {
  const [value, setValue] = useState<TimeOfDay>({ hour: 11, minute: 25 });
  return (
    <div style={{ display: 'grid', gap: 32 }}>
      <TimePicker layout="vertical" value={value} onChange={setValue} />
      <TimeInput value={value} onChange={setValue} />
      <output data-testid="time-value">
        {String(value.hour).padStart(2, '0')}:{String(value.minute).padStart(2, '0')}
      </output>
    </div>
  );
}
export const SharedState: Story = { render: () => <SharedDemo /> };


function DraftStateDemo() {
  const [value, setValue] = useState<TimeOfDay>({ hour: 10, minute: 30 });
  const [draftValue, setDraftValue] = useState<TimeInputDraftValue>({ hour: '10', minute: '30' });
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <TimeInput
        value={value}
        onChange={setValue}
        draftValue={draftValue}
        onDraftValueChange={setDraftValue}
      />
      <output data-testid="draft-time-value">
        {String(value.hour).padStart(2, '0')}:{String(value.minute).padStart(2, '0')}
      </output>
      <output data-testid="draft-raw-value">{draftValue.hour}:{draftValue.minute}</output>
    </div>
  );
}
export const DraftState: Story = { render: () => <DraftStateDemo /> };

function ModeSwitchDemo() {
  const [value, setValue] = useState<TimeOfDay>({ hour: 11, minute: 25 });
  const [mode, setMode] = useState<'dial' | 'input' | 'scroll'>('dial');
  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" onClick={() => setMode('dial')}>Dial</button>
        <button type="button" onClick={() => setMode('input')}>Input</button>
        <button type="button" onClick={() => setMode('scroll')}>Scroll</button>
      </div>
      {mode === 'dial' ? <TimePicker layout="vertical" value={value} onChange={setValue} /> : null}
      {mode === 'input' ? <TimeInput value={value} onChange={setValue} /> : null}
      {mode === 'scroll' ? <TimeScroll value={value} onChange={setValue} /> : null}
      <output data-testid="switch-time-value">
        {String(value.hour).padStart(2, '0')}:{String(value.minute).padStart(2, '0')}
      </output>
    </div>
  );
}
export const ModeSwitch: Story = { render: () => <ModeSwitchDemo /> };


function ExternalUpdateExample() {
  const [value, setValue] = useState<TimeOfDay>({ hour: 9, minute: 15 });
  const [changes, setChanges] = useState<TimeOfDay[]>([]);
  const [draftChanges, setDraftChanges] = useState<TimeInputDraftValue[]>([]);
  return (
    <div>
      <TimeInput
        value={value}
        onChange={(next) => { setValue(next); setChanges((previous) => [...previous, next]); }}
        onDraftValueChange={(next) => setDraftChanges((previous) => [...previous, next])}
      />
      <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => setValue({ hour: 10, minute: 45 })}>Apply external time</button>
      <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => setValue({ hour: 11, minute: 30 })}>Apply another time</button>
      <button type="button">Leave input</button>
      <output data-testid="time-value">{JSON.stringify(value)}</output>
      <output data-testid="time-changes">{JSON.stringify(changes)}</output>
      <output data-testid="draft-changes">{JSON.stringify(draftChanges)}</output>
    </div>
  );
}

export const ExternalUpdates: Story = { render: () => <ExternalUpdateExample /> };

function UncontainedScrollDemo({ is24Hour = false, disabled = false }: { is24Hour?: boolean; disabled?: boolean }) {
  const [value, setValue] = useState<TimeOfDay>({ hour: 10, minute: 30 });
  const [inputMode, setInputMode] = useState(false);
  return (
    <div>
      {inputMode ? (
        <TimeInput variant="vibrant" value={value} onChange={setValue} is24Hour={is24Hour} />
      ) : (
        <TimeScroll
          value={value}
          onChange={setValue}
          is24Hour={is24Hour}
          disabled={disabled}
          toggle={<TextButton aria-label="Use text input" onPress={() => setInputMode(true)}>Input</TextButton>}
        />
      )}
      <output data-testid="uncontained-time">{value.hour}:{value.minute}</output>
    </div>
  );
}

export const ScrollUncontained: Story = { render: () => <UncontainedScrollDemo /> };
export const ScrollUncontainedTwentyFourHour: Story = { render: () => <UncontainedScrollDemo is24Hour /> };
export const ScrollUncontainedRtl: Story = {
  render: () => <UIProvider locale="ar-EG"><UncontainedScrollDemo /></UIProvider>,
};
export const ScrollUncontainedDisabled: Story = { render: () => <UncontainedScrollDemo disabled /> };

function SelectionDemo() {
  const [selection, setSelection] = useState<'hour' | 'minute'>('minute');
  const [changes, setChanges] = useState<string[]>([]);
  return (
    <div>
      <TimePicker
        is24Hour
        selection={selection}
        onSelectionChange={(next) => { setSelection(next); setChanges((previous) => [...previous, next]); }}
      />
      <button type="button" onClick={() => setSelection('hour')}>Select hour externally</button>
      <output data-testid="selection-changes">{changes.join(',')}</output>
    </div>
  );
}
export const ControlledSelection: Story = { render: () => <SelectionDemo /> };

export const LocalizedSelection: Story = {
  render: () => (
    <UIProvider locale="ar-EG" messages={{ timePicker: { selectField: 'حدد الحقل', hour: 'ساعة', minute: 'دقيقة' } }}>
      <TimePicker layout="vertical" defaultValue={{ hour: 8, minute: 10 }} />
    </UIProvider>
  ),
};

function PeriodLabelSizingDemo() {
  const [locale, setLocale] = useState('en-US');
  const [scale, setScale] = useState<number | 'inherit'>(1);
  const [disabled, setDisabled] = useState(false);
  const style = {
    '--_tp-period-font-size': scale === 'inherit' ? 'initial' : `${16 * scale}px`,
  } as CSSProperties;
  const common = { disabled, defaultValue: { hour: 10, minute: 30 }, style };
  return (
    <div style={{ display: 'grid', gap: 24 }}>
      <div>
        <button type="button" onClick={() => setScale(3)}>Enlarge text only</button>
        <button type="button" onClick={() => setScale(1)}>Reset text size</button>
        <button type="button" onClick={() => setScale('inherit')}>Inherit text size</button>
        <button type="button" onClick={() => setLocale('ne-NP')}>Nepali</button>
        <button type="button" onClick={() => setLocale('lo-LA')}>Lao</button>
        <button type="button" onClick={() => setLocale('as-IN')}>Assamese</button>
        <button type="button" onClick={() => setLocale('he-IL')}>Hebrew</button>
        <button type="button" onClick={() => setDisabled((value) => !value)}>Toggle disabled</button>
      </div>
      <UIProvider locale={locale}>
        <div data-testid="period-label-examples" style={{ display: 'flex', flexWrap: 'wrap', gap: 24 }}>
          <TimePicker {...common} data-testid="period-standard-picker" layout="vertical" />
          <TimePicker {...common} data-testid="period-horizontal-picker" layout="horizontal" />
          <TimePicker {...common} data-testid="period-vibrant-picker" layout="vertical" variant="vibrant" />
          <TimeInput {...common} data-testid="period-standard-input" />
          <TimeInput {...common} data-testid="period-vibrant-input" variant="vibrant" />
          <TimeScroll {...common} data-testid="period-contained-scroll" />
          <TimeScroll {...common} data-testid="period-uncontained-scroll" toggle={<TextButton>Input</TextButton>} />
        </div>
      </UIProvider>
    </div>
  );
}
export const PeriodLabelSizing: Story = { render: () => <PeriodLabelSizingDemo /> };
