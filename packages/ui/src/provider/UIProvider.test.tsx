import { renderToStaticMarkup } from 'react-dom/server';
import { I18nProvider } from 'react-aria-components';
import { describe, expect, it } from 'vitest';
import { DatePicker, DateRangePicker } from '../components/DatePicker';
import { TimeInput, TimeScroll } from '../components/TimePicker';
import { AppBarRow } from '../components/AppBarRow';
import { AppBarColumn } from '../components/AppBarColumn';
import { ExposedDropdownMenu } from '../components/ExposedDropdownMenu';
import { NavigationBar } from '../components/NavigationBar';
import { ThemeProvider } from '../theme/ThemeProvider';
import { UIProvider, useUI, type UIMessageOverrides } from './index';

const vietnamese: UIMessageOverrides = {
  datePicker: { selectDate: 'Chọn ngày', selectDates: 'Chọn khoảng ngày', nextMonth: 'Tháng sau', calendar: 'Lịch chọn ngày' },
  timePicker: { hour: 'Giờ', minute: 'Phút', period: 'Buổi' },
  navigation: { primary: 'Điều hướng chính' },
};

function Scope() {
  const { locale, direction, motion, messages } = useUI();
  return <p>{locale}|{direction}|{motion}|{messages.datePicker.selectDate}|{messages.timePicker.hour}</p>;
}

describe('UIProvider public locale and policy contract', () => {
  it('inherits omitted nested preferences and merges only supplied message entries', () => {
    const html = renderToStaticMarkup(
      <UIProvider locale="vi-VN" messages={vietnamese} motion="reduced">
        <UIProvider messages={{ datePicker: { selectDate: 'Chọn ngày khác' }, timePicker: { hour: undefined } }}><Scope /></UIProvider>
        <UIProvider locale="en-US" motion="full" messages={{ timePicker: { hour: 'Hours' } }}><Scope /></UIProvider>
      </UIProvider>,
    );
    expect(html).toContain('vi-VN|ltr|reduced|Chọn ngày khác|Giờ');
    expect(html).toContain('en-US|ltr|full|Chọn ngày|Hours');
  });

  it('inherits typed pane formatter functions through partial nested overrides', () => {
    function PaneDescriptions() {
      const { messages } = useUI();
      return <p>{messages.paneExpansion.currentSplit(messages.paneExpansion.proportionAnchor(50))}|{messages.paneResize.expandAction}</p>;
    }
    const html = renderToStaticMarkup(<UIProvider messages={{ paneExpansion: { proportionAnchor: (value) => `${value} phần trăm` }, paneResize: { expandAction: 'Mở rộng' } }}>
      <UIProvider messages={{ paneExpansion: { currentSplit: (value) => `Tỉ lệ hiện tại: ${value}` } }}><PaneDescriptions /></UIProvider>
    </UIProvider>);
    expect(html).toContain('Tỉ lệ hiện tại: 50 phần trăm|Mở rộng');
  });

  it('inherits an application React Aria locale and remains deterministic on the server', () => {
    const app = <I18nProvider locale="ar-EG"><UIProvider><Scope /></UIProvider></I18nProvider>;
    const html = renderToStaticMarkup(app);
    expect(html).toContain('ar-EG|rtl|auto|Select date|Hour');
    expect(renderToStaticMarkup(app)).toBe(html);
  });

  it('localizes visible and accessible library labels without overriding caller labels', () => {
    const html = renderToStaticMarkup(
      <UIProvider locale="vi-VN" messages={vietnamese}>
        <ThemeProvider>
          <DatePicker value="2026-08-26" />
          <TimeInput value={{ hour: 13, minute: 5 }} />
          <NavigationBar />
          <NavigationBar aria-label="Account destinations" />
        </ThemeProvider>
      </UIProvider>,
    );
    expect(html).toContain('Chọn ngày');
    expect(html).toContain('aria-label="Tháng sau"');
    expect(html).toContain('aria-label="Giờ"');
    expect(html).toContain('aria-label="Điều hướng chính"');
    expect(html).toContain('aria-label="Account destinations"');
    expect(html).toContain(new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', calendar: 'gregory', timeZone: 'UTC' }).format(new Date('2026-08-26T00:00:00Z')));
  });

  it.each(['ar-SA', 'fa-IR', 'th-TH-u-ca-buddhist'])('keeps the Gregorian ISO month and selection consistent for %s', (locale) => {
    const html = renderToStaticMarkup(<UIProvider locale={locale}><ThemeProvider><DatePicker value="2026-08-26" /><DateRangePicker value={{ start: '2026-08-26', end: '2026-08-29' }} /></ThemeProvider></UIProvider>);
    expect(html).toContain(new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', calendar: 'gregory', timeZone: 'UTC' }).format(new Date('2026-08-26T00:00:00Z')));
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain(new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', calendar: 'gregory', timeZone: 'UTC' }).format(new Date('2026-08-01T00:00:00Z')));
  });

  it('formats time periods and accessible units in the inherited locale and accepts a local override', () => {
    const html = renderToStaticMarkup(<UIProvider locale="vi-VN"><ThemeProvider>
      <TimeScroll value={{ hour: 13, minute: 5 }} />
      <TimeScroll locale="en-US" value={{ hour: 13, minute: 5 }} />
    </ThemeProvider></UIProvider>);
    const minutes = new Intl.NumberFormat('vi-VN', { style: 'unit', unit: 'minute', unitDisplay: 'long', minimumIntegerDigits: 2 }).format(5);
    const hour = new Intl.DateTimeFormat('vi-VN', { hour: 'numeric', hour12: true, timeZone: 'UTC' }).format(new Date('2000-01-01T13:00:00Z'));
    expect(html).toContain(`aria-valuetext="${minutes}"`);
    expect(html).toContain(`aria-valuetext="${hour}"`);
    expect(html).toContain('aria-valuetext="05 minutes"');
  });

  it('applies shared app-bar and dropdown labels while preserving explicit component overrides', () => {
    const items = [
      { type: 'action' as const, id: 'save', label: 'Save', icon: <span />, onPress() {} },
      { type: 'action' as const, id: 'delete', label: 'Delete', icon: <span />, onPress() {} },
    ];
    const html = renderToStaticMarkup(<UIProvider messages={{ common: { moreActions: 'Thêm thao tác', toggleOptions: 'Mở lựa chọn' } }}><ThemeProvider>
      <AppBarRow items={items} maxItemCount={1} />
      <AppBarColumn items={items} maxItemCount={1} overflowLabel="Extra actions" />
      <ExposedDropdownMenu label="Choice" secondaryTrigger={<span>⌄</span>} isReadOnly={false} inputValue="" onInputChange={() => {}} items={[]} value="" isOpen={false} onSelectionChange={() => {}} onOpenChange={() => {}} />
    </ThemeProvider></UIProvider>);
    expect(html).toContain('aria-label="Thêm thao tác"');
    expect(html).toContain('aria-label="Extra actions"');
    expect(html).toContain('aria-label="Mở lựa chọn"');
  });

  it('lets the date component locale override provider formatting', () => {
    const html = renderToStaticMarkup(<UIProvider locale="vi-VN" messages={vietnamese}><ThemeProvider><DatePicker locale="en-US" title="Birthday" value="2026-08-26" /></ThemeProvider></UIProvider>);
    expect(html).toContain('Aug 26, 2026');
    expect(html).toContain('Birthday');
    expect(html).not.toContain('Chọn ngày</div>');
  });
});
