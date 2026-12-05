import { useCallback, useMemo, useRef, useState } from 'react';
import {
  calculatePaneScaffoldDirective,
  type PaneScaffoldDirective,
  type WindowAdaptiveInfo,
} from './paneScaffoldDirective';
import {
  calculateThreePaneScaffoldValueFromDirective,
  ListDetailPaneScaffoldRole,
  listDetailPaneScaffoldAdaptStrategies,
  type ThreePaneScaffoldValue,
} from './threePaneScaffold';
import {
  useWindowAdaptiveInfo,
  type UseWindowAdaptiveInfoOptions,
} from './useWindowAdaptiveInfo';

export type ListDetailKey = string | number;

type ListDetailSelectionOptions<Key extends ListDetailKey> =
  | {
      /** Parent-owned selection. null means the list destination. */
      selectedKey: Key | null;
      defaultSelectedKey?: never;
      onSelectionChange: (key: Key | null) => void;
    }
  | {
      selectedKey?: never;
      /** Used only when the controller first mounts. */
      defaultSelectedKey?: Key | null;
      onSelectionChange?: (key: Key | null) => void;
    };

export type UseListDetailOptions<Key extends ListDetailKey = ListDetailKey> =
  ListDetailSelectionOptions<Key> &
    UseWindowAdaptiveInfoOptions & {
      /** Optional application-owned adaptive information; defaults to the viewport. */
      adaptiveInfo?: WindowAdaptiveInfo;
    };

export interface ListDetailController<
  Key extends ListDetailKey = ListDetailKey,
> {
  selectedKey: Key | null;
  /** True when back can request a return to the list destination. */
  canGoBack: boolean;
  open: (key: Key) => void;
  back: () => void;
  /** Spread onto ListDetailPaneScaffold; the renderer owns transition lifecycle. */
  scaffoldProps: {
    directive: PaneScaffoldDirective;
    value: ThreePaneScaffoldValue;
  };
}

/**
 * Common list/detail selection and adaptive layout without a router dependency.
 * open replaces the detail selection; back clears it. For multi-destination
 * history, extra panes, or predictive back, use the advanced navigator interface.
 * A scalar default infers string or number keys; an explicit generic argument
 * preserves a narrower application key domain.
 */
export function useListDetail(
  options: UseListDetailOptions<string> & { defaultSelectedKey: string },
): ListDetailController<string>;
export function useListDetail(
  options: UseListDetailOptions<number> & { defaultSelectedKey: number },
): ListDetailController<number>;
export function useListDetail<Key extends ListDetailKey = ListDetailKey>(
  options?: UseListDetailOptions<Key>,
): ListDetailController<Key>;
export function useListDetail<Key extends ListDetailKey = ListDetailKey>(
  options: UseListDetailOptions<Key> = {},
): ListDetailController<Key> {
  const {
    selectedKey: controlledKey,
    defaultSelectedKey = null,
    onSelectionChange,
    adaptiveInfo,
    serverSize,
    posture,
  } = options;
  const [uncontrolledKey, setUncontrolledKey] = useState<Key | null>(
    defaultSelectedKey,
  );
  // Only actions write this ref. It records pending uncontrolled requests even
  // when React batches them or keeps a concurrent render uncommitted. Syncing it
  // from a render/effect could rewind newer requests to an older visible value.
  const requestedKey = useRef(uncontrolledKey);
  const isControlled = controlledKey !== undefined;
  const selectedKey = isControlled ? controlledKey : uncontrolledKey;
  const measuredInfo = useWindowAdaptiveInfo({ serverSize, posture });
  const resolvedInfo = adaptiveInfo ?? measuredInfo;
  const directive = useMemo(
    () => calculatePaneScaffoldDirective(resolvedInfo),
    [resolvedInfo],
  );
  const value = useMemo(
    () =>
      calculateThreePaneScaffoldValueFromDirective(directive, {
        adaptStrategies: listDetailPaneScaffoldAdaptStrategies,
        destinationHistory:
          selectedKey === null
            ? [{ pane: ListDetailPaneScaffoldRole.List }]
            : [
                { pane: ListDetailPaneScaffoldRole.List },
                {
                  pane: ListDetailPaneScaffoldRole.Detail,
                  contentKey: selectedKey,
                },
              ],
      }),
    [directive, selectedKey],
  );
  const requestSelection = useCallback(
    (key: Key | null) => {
      const previousKey = isControlled ? selectedKey : requestedKey.current;
      if (Object.is(key, previousKey)) return;
      if (!isControlled) {
        requestedKey.current = key;
        setUncontrolledKey(key);
      }
      onSelectionChange?.(key);
    },
    [isControlled, onSelectionChange, selectedKey],
  );
  const open = useCallback(
    (key: Key) => requestSelection(key),
    [requestSelection],
  );
  const back = useCallback(() => requestSelection(null), [requestSelection]);
  const scaffoldProps = useMemo(
    () => ({ directive, value }),
    [directive, value],
  );

  return useMemo(
    () => ({
      selectedKey,
      canGoBack: selectedKey !== null,
      open,
      back,
      scaffoldProps,
    }),
    [selectedKey, open, back, scaffoldProps],
  );
}
