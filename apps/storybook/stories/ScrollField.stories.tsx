import { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ScrollField, ThemeProvider } from '@m3-ui/ui';

const meta = { title: 'Components/ScrollField', component: ScrollField } satisfies Meta<typeof ScrollField>;
export default meta;
type Story = StoryObj<typeof meta>;

const values = ['00', '01', '02', '03', '04', '05'];

export const Uncontrolled: Story = {
  args: { items: values, defaultSelectedIndex: 2, 'aria-label': 'Minutes' },
};

export function Controlled() {
  const [selected, setSelected] = useState(1);
  const [changes, setChanges] = useState<number[]>([]);
  const [clicks, setClicks] = useState(0);
  return (
    <div>
      <div data-testid="controlled-value">{selected}</div>
      <output data-testid="selection-changes">{changes.join(',')}</output>
      <output data-testid="click-count">{clicks}</output>
      <ScrollField
        data-testid="scroll-field"
        items={values}
        selectedIndex={selected}
        onSelectionChange={(next) => { setSelected(next); setChanges((previous) => [...previous, next]); }}
        aria-label="Controlled minutes"
        onClick={() => setClicks((count) => count + 1)}
      />
    </div>
  );
}

export const Disabled: Story = {
  args: { items: values, defaultSelectedIndex: 3, isDisabled: true, 'aria-label': 'Disabled minutes' },
};

export const CustomLabels: Story = {
  args: {
    itemCount: 4,
    defaultSelectedIndex: 1,
    renderItem: (index) => ['Mercury', 'Venus', 'Earth', 'Mars'][index],
    getItemText: (index) => `Planet ${['Mercury', 'Venus', 'Earth', 'Mars'][index]}`,
    'aria-label': 'Planet',
  },
};

export const LongLabels: Story = {
  args: {
    items: ['A very long option label that must stay centered', 'Second long option label for resizing', 'Third option'],
    defaultSelectedIndex: 0,
    'aria-label': 'Long labels',
    style: { width: 280 },
  },
};

export const ReducedMotion: Story = {
  args: { items: values, defaultSelectedIndex: 4, 'aria-label': 'Reduced motion minutes' },
  parameters: { chromatic: { prefersReducedMotion: 'reduce' } },
};

export const Rtl: Story = {
  args: { items: values, defaultSelectedIndex: 2, 'aria-label': 'RTL minutes', dir: 'rtl' },
};

export const FocusModes: Story = {
  args: { items: values },
  render: () => (
    <div style={{ display: 'grid', gap: 24 }}>
      <ThemeProvider rippleFocus="opacity">
        <ScrollField
          data-testid="scroll-field-opacity-focus"
          items={values}
          defaultSelectedIndex={2}
          aria-label="Opacity focus minutes"
        />
      </ThemeProvider>
      <ThemeProvider rippleFocus="inset-ring">
        <ScrollField
          data-testid="scroll-field-inset-focus"
          items={values}
          defaultSelectedIndex={2}
          aria-label="Inset ring focus minutes"
        />
      </ThemeProvider>
    </div>
  ),
};

/** A controlled consumer can reject a proposal without scheduling a React render. */
export function ControlledRejection() {
  const journal = useRef<HTMLOutputElement>(null);
  return (
    <div>
      <ScrollField
        items={values}
        selectedIndex={1}
        aria-label="Locked minutes"
        onSelectionChange={(next) => {
          if (journal.current) journal.current.value += `${next},`;
        }}
      />
      <output ref={journal} data-testid="selection-changes" />
    </div>
  );
}

export function DisableDuringInteraction() {
  const [disabled, setDisabled] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setDisabled(true)}>Disable picker</button>
      <ScrollField items={values} defaultSelectedIndex={2} isDisabled={disabled} aria-label="Minutes" />
    </div>
  );
}

export const TallCustomContent: Story = {
  args: {
    itemCount: 10000,
    defaultSelectedIndex: 10,
    'aria-label': 'Large collection',
    style: { height: 360, width: 220 },
    renderItem: (index, { selected }) => (
      <span data-testid={selected ? 'selected-custom-content' : undefined} style={{ display: 'block', lineHeight: '80px' }}>
        Option {index}
      </span>
    ),
    getItemText: (index) => `Option ${index}`,
  },
};

export const ScrollableContainer: Story = {
  args: { items: values },
  render: () => (
    <div data-testid="scroll-container" style={{ height: 200, width: 240, overflow: 'auto' }}>
      <ScrollField items={values} defaultSelectedIndex={2} aria-label="Minutes" />
      <div style={{ height: 500 }}>Scrollable consumer content</div>
    </div>
  ),
};
