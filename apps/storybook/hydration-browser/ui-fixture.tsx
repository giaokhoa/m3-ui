import { useEffect, useState } from 'react';
import { Button, DatePicker, Dialog, DialogOverlay, DialogTitle, DialogTrigger, ThemeProvider, TimeInput, UIProvider } from '@m3-ui/ui';

export function UIFixture() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return <UIProvider locale="vi-VN" messages={{ datePicker: { selectDate: 'Chọn ngày', calendar: 'Lịch chọn ngày' }, timePicker: { hour: 'Giờ', minute: 'Phút' } }}>
    <ThemeProvider>
      <output data-testid="hydration-status">{hydrated ? 'hydrated' : 'server'}</output>
      <DatePicker value="2026-08-26" />
      <TimeInput value={{ hour: 13, minute: 5 }} />
      <UIProvider locale="ar-EG"><ThemeProvider><DialogTrigger>
        <Button>Open Arabic dialog</Button>
        <DialogOverlay><Dialog><DialogTitle>Arabic calendar</DialogTitle><DatePicker value="2026-08-26" /></Dialog></DialogOverlay>
      </DialogTrigger></ThemeProvider></UIProvider>
    </ThemeProvider>
  </UIProvider>;
}
