import RuntimeProbe from './runtime-probe';
import { Button, ThemeProvider } from '@m3-ui/ui';
import { Button as SelectiveButton } from '@m3-ui/ui/button';
import { getBaselineColorScheme } from '@m3-ui/ui/core';
import { TimeScroll } from '@m3-ui/ui/time-picker';
import { ThreePaneScaffold } from '@m3-ui/ui/three-pane-scaffold';
import { getMaterialTypeCssProperties } from '@m3-ui/ui/typography';
import { calculateWindowAdaptiveInfo, calculatePaneScaffoldDirective, PaneAdaptedValue, supportingPaneScaffoldOrder } from '@m3-ui/ui/layout/core';
import '@m3-ui/ui/styles/button.css';
import '@m3-ui/ui/styles/time-picker.css';
import '@m3-ui/ui/styles/three-pane-scaffold.css';

export default function Page() {
  const primary = getBaselineColorScheme('light').primary;
  const adaptive = calculateWindowAdaptiveInfo({ width: 1024, height: 900 });
  const directive = calculatePaneScaffoldDirective(adaptive);
  const value = { primary: PaneAdaptedValue.Expanded, secondary: PaneAdaptedValue.Expanded, tertiary: PaneAdaptedValue.Hidden };
  return (
    <ThemeProvider loadExternalFonts={false}>
      <RuntimeProbe />
      <input aria-label="Pre-hydration input" defaultValue="Server value" />
      <p style={getMaterialTypeCssProperties('bodyMedium')}>Server core: {primary}</p>
      <p>Adaptive core: {JSON.stringify(adaptive)}</p>
      <Button>Direct root client boundary</Button>
      <SelectiveButton>Direct selective client boundary</SelectiveButton>
      <TimeScroll defaultValue={{hour:10, minute:30}} />
      <ThreePaneScaffold directive={directive} value={value} paneOrder={supportingPaneScaffoldOrder} primaryPane={<p>Primary</p>} secondaryPane={<p>Secondary</p>} style={{height:300}} />
    </ThemeProvider>
  );
}
