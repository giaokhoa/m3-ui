import type { ReactNode } from 'react';
import { listDetailPaneScaffoldOrder } from '../../adaptive/threePaneScaffold';
import {
  ThreePaneScaffold,
  type ThreePaneScaffoldProps,
} from '../ThreePaneScaffold';

// Distribute over the state-owner union so slot replacement preserves its XOR.
type WithCanonicalPaneSlots<Props> = Props extends unknown
  ? Omit<Props, 'paneOrder' | 'primaryPane' | 'secondaryPane' | 'tertiaryPane'> & {
      listPane: ReactNode;
      detailPane: ReactNode;
      extraPane?: ReactNode;
    }
  : never;

export type ListDetailPaneScaffoldProps = WithCanonicalPaneSlots<ThreePaneScaffoldProps>;

/** Material canonical list-detail layout: List, Detail, Extra from start to end. */
export function ListDetailPaneScaffold({
  listPane,
  detailPane,
  extraPane,
  ...props
}: ListDetailPaneScaffoldProps) {
  return (
    <ThreePaneScaffold
      {...props}
      paneOrder={listDetailPaneScaffoldOrder}
      primaryPane={detailPane}
      secondaryPane={listPane}
      tertiaryPane={extraPane}
    />
  );
}
