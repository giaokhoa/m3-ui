import type { ReactNode } from 'react';
import { supportingPaneScaffoldOrder } from '../../adaptive/threePaneScaffold';
import {
  ThreePaneScaffold,
  type ThreePaneScaffoldProps,
} from '../ThreePaneScaffold';

// Distribute over the state-owner union so slot replacement preserves its XOR.
type WithCanonicalPaneSlots<Props> = Props extends unknown
  ? Omit<Props, 'paneOrder' | 'primaryPane' | 'secondaryPane' | 'tertiaryPane'> & {
      mainPane: ReactNode;
      supportingPane: ReactNode;
      extraPane?: ReactNode;
    }
  : never;

export type SupportingPaneScaffoldProps = WithCanonicalPaneSlots<ThreePaneScaffoldProps>;

/** Material canonical supporting-pane layout: Main, Supporting, Extra from start to end. */
export function SupportingPaneScaffold({
  mainPane,
  supportingPane,
  extraPane,
  ...props
}: SupportingPaneScaffoldProps) {
  return (
    <ThreePaneScaffold
      {...props}
      paneOrder={supportingPaneScaffoldOrder}
      primaryPane={mainPane}
      secondaryPane={supportingPane}
      tertiaryPane={extraPane}
    />
  );
}
