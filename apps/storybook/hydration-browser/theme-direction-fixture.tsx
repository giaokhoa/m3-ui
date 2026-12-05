import { useEffect, useState } from 'react';
import {
  Button,
  Dialog,
  DialogOverlay,
  DialogTitle,
  DialogTrigger,
  NavigationBar,
  NavigationBarItem,
  NavigationPanel,
  ThemeProvider,
  UIProvider,
} from '@m3-ui/ui';

const icon = <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 4h16v16H4z" /></svg>;

export function ThemeDirectionFixture() {
  const [hydrated, setHydrated] = useState(false);
  const [wrapperDirection, setWrapperDirection] = useState<'ltr' | 'rtl'>('rtl');
  const [locale, setLocale] = useState('ar-EG');
  useEffect(() => setHydrated(true), []);
  return (
    <>
      <output data-testid="hydration-status">{hydrated ? 'hydrated' : 'server'}</output>
      <ThemeProvider data-testid="document-theme"><Button>Document scope</Button></ThemeProvider>
      <button onClick={() => setWrapperDirection((direction) => direction === 'rtl' ? 'ltr' : 'rtl')}>Toggle wrapper direction</button>
      <div dir={wrapperDirection}>
        <ThemeProvider data-testid="wrapper-theme"><Button>Wrapper scope</Button></ThemeProvider>
        <ThemeProvider data-testid="explicit-theme" dir="rtl" lang="he-IL"><Button>Explicit scope</Button></ThemeProvider>
      </div>
      <UIProvider locale={locale}>
        <ThemeProvider data-testid="ui-theme">
          <DialogTrigger>
            <Button>Open scoped dialog</Button>
            <DialogOverlay><Dialog>
              <DialogTitle>Scoped navigation</DialogTitle>
              <Button onPress={() => setLocale('en-US')}>Use English</Button>
              <NavigationBar aria-label="Dialog sections" defaultSelectedKey="first" keyboardActivation="automatic" panels={<>
                <NavigationPanel id="first">First content</NavigationPanel>
                <NavigationPanel id="second">Second content</NavigationPanel>
              </>}>
                <NavigationBarItem id="first" icon={icon} label="First" />
                <NavigationBarItem id="second" icon={icon} label="Second" />
              </NavigationBar>
            </Dialog></DialogOverlay>
          </DialogTrigger>
        </ThemeProvider>
      </UIProvider>
    </>
  );
}
