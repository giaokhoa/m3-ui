import type { ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  DatePicker,
  DateRangePicker,
  ThemeProvider,
  TimeInput,
  TimePicker,
  TimeScroll,
} from './index';

function renderLane7(element: ReactElement) {
  return renderToString(
    <ThemeProvider mode="light" portalContainer={null}>
      {element}
    </ThemeProvider>,
  );
}

describe('Lane 7 picker SSR contracts', () => {
  it('renders the requested calendar grid and selected date before effects run', () => {
    const markup = renderLane7(
      <DatePicker value="2026-08-26" displayedMonth="2026-08-01" locale="en-US" />,
    );

    expect(markup).toContain('aria-label="Date picker calendar, August 2026"');
    const selectedDay = markup.match(/<[^>]+aria-label="[^"]*August 26, 2026[^"]*"[^>]*>/)?.[0];
    expect(selectedDay).toContain('data-selected="true"');
  });

  it('renders DatePicker deterministically from explicit calendar-date and locale inputs', () => {
    const tree = (
      <DatePicker
        defaultDisplayedMonth="2026-08-01"
        defaultValue="2026-08-26"
        locale="en-US"
      />
    );

    const first = renderLane7(tree);
    const second = renderLane7(tree);

    expect(second).toBe(first);
    expect(first).toContain('data-variant="modal"');
    expect(first).toContain('data-display-mode="calendar"');
    expect(first).toContain('data-testid="date-picker"');
    expect(first).toContain('Aug');
    expect(first).toContain('26');
    expect(first).not.toContain('NaN');
  });

  it('renders the requested range grid and selected endpoints before effects run', () => {
    const markup = renderLane7(
      <DateRangePicker
        value={{ start: '2026-08-20', end: '2026-08-25' }}
        displayedMonth="2026-08-01"
        locale="en-US"
      />,
    );

    expect(markup).toContain('aria-label="Date range picker calendar, August 2026"');
    for (const day of [20, 25]) {
      const selectedDay = markup.match(new RegExp(`<[^>]+aria-label="[^"]*August ${day}, 2026[^"]*"[^>]*>`))?.[0];
      expect(selectedDay).toContain('data-selected="true"');
    }
  });

  it('renders DateRangePicker deterministically without converting its ISO range through a timezone', () => {
    const tree = (
      <DateRangePicker
        defaultDisplayedMonth="2026-08-01"
        defaultValue={{ start: '2026-08-28', end: '2026-09-03' }}
        locale="en-US"
      />
    );

    const first = renderLane7(tree);
    const second = renderLane7(tree);

    expect(second).toBe(first);
    expect(first).toContain('date-picker--range');
    expect(first).toContain('data-testid="date-range-picker"');
    expect(first).toContain('data-display-mode="calendar"');
    expect(first).not.toContain('NaN');
  });

  it('renders fixed-layout TimePicker and TimeInput deterministically from time-of-day values', () => {
    const tree = (
      <>
        <TimePicker
          aria-label="Server time picker"
          defaultValue={{ hour: 10, minute: 30 }}
          layout="vertical"
        />
        <TimeInput defaultValue={{ hour: 10, minute: 30 }} />
        <TimeScroll defaultValue={{ hour: 10, minute: 30 }} />
      </>
    );

    const first = renderLane7(tree);
    const second = renderLane7(tree);

    expect(second).toBe(first);
    expect(first).toContain('data-layout="vertical"');
    expect(first).toContain('data-layout-requested="vertical"');
    expect(first).toContain('aria-label="Hour dial"');
    expect(first).toContain('aria-label="Hour"');
    expect(first).toContain('aria-label="Minute"');
    expect(first).toContain('class="time-scroll');
    expect(first).toContain('role="spinbutton"');
    expect(first).toContain('aria-valuetext="10 AM"');
    expect(first).toContain('aria-valuetext="30 minutes"');
    expect(first).toContain('10');
    expect(first).toContain('30');
    expect(first).not.toContain('NaN');
  });

  it('uses a deterministic vertical first render for auto TimePicker before browser measurement', () => {
    const tree = (
      <TimePicker
        aria-label="Server auto time picker"
        defaultValue={{ hour: 9, minute: 15 }}
        layout="auto"
      />
    );

    const first = renderLane7(tree);
    const second = renderLane7(tree);

    expect(second).toBe(first);
    expect(first).toContain('data-layout="vertical"');
    expect(first).toContain('data-layout-requested="auto"');
  });
});
