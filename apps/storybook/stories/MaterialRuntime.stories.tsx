import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ShapeFull, ShapeNone } from '@m3-ui/tokens';
import {
  Button,
  Checkbox,
  CircularWavyProgressIndicator,
  IconButton,
  LinearWavyProgressIndicator,
  OutlinedTextField,
  PlainTooltip,
  RangeSlider,
  RichTooltip,
  RichTooltipTrigger,
  Slider,
  Surface,
  Switch,
  TextField,
  TooltipTrigger,
} from '@m3-ui/ui';

const meta = {
  title: 'Material/Runtime review',
  parameters: { layout: 'fullscreen' },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function IntegerStepDemo() {
  const [emitted, setEmitted] = useState<number[]>([]);
  const [committed, setCommitted] = useState(2);
  return (
    <div style={{ padding: 40, width: 720 }}>
      <Slider
        label="Integer steps"
        style={{ width: '100%' }}
        defaultValue={2}
        minValue={2}
        maxValue={16}
        step={1}
        onChange={(value) => setEmitted((previous) => [...previous, value])}
        onChangeEnd={setCommitted}
      />
      <output data-testid="emitted-values">{JSON.stringify(emitted)}</output>
      <output data-testid="committed-value">{committed}</output>
    </div>
  );
}

export const SliderIntegerSteps: Story = { render: () => <IntegerStepDemo /> };

export const SliderOverlap: Story = {
  render: () => (
    <div style={{ padding: 40, width: 720 }}>
      <RangeSlider
        label="Overlapping range"
        style={{ width: '100%' }}
        defaultValue={[50, 80]}
        thumbLabels={['Range minimum', 'Range maximum']}
      />
    </div>
  ),
};

export const SliderInsideScroller: Story = {
  render: () => (
    <div style={{ padding: 40 }}>
      <div data-testid="horizontal-scroller" style={{ width: 300, overflowX: 'auto' }}>
        <div style={{ display: 'flex', width: 900 }}>
          <RangeSlider
            aria-label="Scrollable range"
            defaultValue={[0, 100]}
            thumbLabels={['Scrolled minimum', 'Scrolled maximum']}
            style={{ width: 300, flexShrink: 0 }}
          />
          <div style={{ width: 600 }}>Scrollable content</div>
        </div>
      </div>
    </div>
  ),
};

const corners = ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const;
function CornerTooltipDemo({ rich = false, sides = false, shape, arrowBoundaryOffset }: {
  rich?: boolean;
  sides?: boolean;
  shape?: number | string;
  arrowBoundaryOffset?: number;
}) {
  return (
    <div style={{ minHeight: '100vh' }}>
      {corners.map((corner) => {
        const position = {
          position: 'fixed' as const,
          [corner.startsWith('top') ? 'top' : 'bottom']: 4,
          [corner.endsWith('left') ? 'left' : 'right']: 4,
        };
        const trigger = <Button aria-label={corner} style={{ width: 24, minWidth: 0, padding: 0 }}>?</Button>;
        const placement = sides
          ? (corner.endsWith('left') ? 'left' : 'right')
          : (corner.startsWith('top') ? 'top' : 'bottom');
        return (
          <div key={corner} style={position}>
            {rich ? (
              <RichTooltipTrigger isPersistent={false} delay={0} closeDelay={0}>
                {trigger}
                <RichTooltip data-testid={`corner-${corner}`} caret shape={shape} arrowBoundaryOffset={arrowBoundaryOffset} placement={placement} title="Corner help">
                  A longer description keeps the caret clear of rounded corners.
                </RichTooltip>
              </RichTooltipTrigger>
            ) : (
              <TooltipTrigger delay={0} closeDelay={0}>
                {trigger}
                <PlainTooltip data-testid={`corner-${corner}`} caret shape={shape} arrowBoundaryOffset={arrowBoundaryOffset} placement={placement}>
                  A longer tooltip at the viewport corner.
                </PlainTooltip>
              </TooltipTrigger>
            )}
          </div>
        );
      })}
    </div>
  );
}
export const TooltipCorners: Story = { render: () => <CornerTooltipDemo /> };
export const RichTooltipCorners: Story = { render: () => <CornerTooltipDemo rich /> };

export const TooltipCornerSides: Story = { render: () => <CornerTooltipDemo sides /> };
export const RichTooltipCornerSides: Story = { render: () => <CornerTooltipDemo rich sides /> };
export const TooltipCornerShape: Story = { render: () => <CornerTooltipDemo shape="8px" /> };
export const TooltipCornerOverride: Story = { render: () => <CornerTooltipDemo shape={8} arrowBoundaryOffset={20} /> };

function WavyModeDemo() {
  const [progress, setProgress] = useState({ value: Number.NaN, isIndeterminate: false });
  return (
    <div style={{ display: 'grid', gap: 24, padding: 40 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => setProgress({ value: Number.NaN, isIndeterminate: true })}>Unknown progress</button>
        <button onClick={() => setProgress({ value: 15, isIndeterminate: false })}>Known progress</button>
        <button onClick={() => setProgress({ value: Number.NaN, isIndeterminate: false })}>Invalid progress</button>
        <button onClick={() => setProgress({ value: 20, isIndeterminate: false })}>Complete progress</button>
      </div>
      <LinearWavyProgressIndicator aria-label="Linear mode transitions" minValue={10} maxValue={20} {...progress} />
      <CircularWavyProgressIndicator aria-label="Circular mode transitions" minValue={10} maxValue={20} {...progress} />
    </div>
  );
}
export const WavyModes: Story = { render: () => <WavyModeDemo /> };

function LiveTextFieldDemo() {
  const [decorated, setDecorated] = useState(false);
  return (
    <div style={{ display: 'grid', gap: 24, padding: 40, maxWidth: 360 }}>
      <button onMouseDown={(event) => event.preventDefault()} onClick={() => setDecorated((value) => !value)}>
        Toggle decoration
      </button>
      {[TextField, OutlinedTextField].map((Field, index) => (
        <Field
          key={index}
          label={index === 0 ? 'Filled amount' : 'Outlined amount'}
          isMultiline={false}
          placeholder={decorated ? 'Enter amount' : undefined}
          prefix={decorated ? <span data-testid={`prefix-${index}`}>$</span> : undefined}
          suffix={decorated ? <span data-testid={`suffix-${index}`}>kg</span> : undefined}
        />
      ))}
    </div>
  );
}
export const TextFieldLiveDecoration: Story = { render: () => <LiveTextFieldDemo /> };

function ShapeCapabilityDemo() {
  const [shape, setShape] = useState<string>(ShapeNone);
  return (
    <div style={{ display: 'grid', gap: 24, padding: 40, width: 320 }}>
      <Surface data-testid="full-shape" shape={ShapeFull} style={{ height: 64 }}>Full shape</Surface>
      <Surface data-testid="none-shape" shape={ShapeNone} style={{ height: 64 }}>No corners</Surface>
      <Surface data-testid="custom-shape" shape={10} style={{ height: 64 }}>Product shape</Surface>
      <button onClick={() => setShape((current) => current === ShapeNone ? ShapeFull : ShapeNone)}>Toggle shape</button>
      <Surface data-testid="live-shape" shape={shape} style={{ height: 64 }}>Live shape override</Surface>
    </div>
  );
}
export const ShapeCapability: Story = { render: () => <ShapeCapabilityDemo /> };

function AccessibleDescriptionDemo() {
  const [description, setDescription] = useState('Applies to this example.');
  const [linked, setLinked] = useState(true);
  const describedBy = linked ? 'runtime-control-description' : undefined;
  return (
    <div style={{ display: 'grid', gap: 16, padding: 24, maxWidth: 480 }}>
      {linked ? <p id="runtime-control-description">{description}</p> : null}
      <Button aria-describedby={describedBy}>Save changes</Button>
      <IconButton aria-label="Open details" aria-describedby={describedBy}>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M11 4h2v16h-2zM4 11h16v2H4z" /></svg>
      </IconButton>
      <Checkbox aria-describedby={describedBy}>Receive updates</Checkbox>
      <Switch aria-describedby={describedBy}>Enable alerts</Switch>
      <Slider aria-label="Playback volume" aria-describedby={describedBy} defaultValue={50} />
      <Slider label="Media position" aria-describedby={describedBy} defaultValue={40} />
      <Slider
        aria-label="Playback speed"
        thumbLabels={['Fine adjustment']}
        aria-describedby={describedBy}
        defaultValue={60}
      />
      <RangeSlider
        label="Playback range"
        thumbLabels={['Range start', 'Range end']}
        aria-describedby={describedBy}
        defaultValue={[25, 75]}
      />
      <TextField
        label="Short note"
        isMultiline={false}
        supportingText="Short note helper"
        aria-describedby={describedBy}
      />
      <TextField
        label="Long note"
        isMultiline
        supportingText="Long note helper"
        aria-describedby={describedBy}
      />
      <button onClick={() => setDescription('Updated explanation.')}>Update description</button>
      <button onClick={() => setLinked((previous) => !previous)}>
        {linked ? 'Remove description' : 'Restore description'}
      </button>
    </div>
  );
}

export const AccessibleDescriptions: Story = { render: () => <AccessibleDescriptionDemo /> };
