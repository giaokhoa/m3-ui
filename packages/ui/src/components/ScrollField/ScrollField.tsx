import clsx from 'clsx';
import {
  Children,
  isValidElement,
  type CSSProperties,
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type WheelEvent as ReactWheelEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Ripple, useRipple } from '../../internal/ripple';
import { getScrollFieldStyle, scrollFieldRuntime, type ScrollFieldStyleOptions } from './ScrollField.defaults';
import { clampScrollFieldDrag, normalizeScrollFieldIndex, settleScrollFieldSteps } from './ScrollField.logic';
import './scroll-field.css';

export interface ScrollFieldRenderState {
  selected: boolean;
  isDisabled: boolean;
}

interface ScrollFieldCommonProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onChange' | 'color'>,
    ScrollFieldStyleOptions {
  selectedIndex?: number;
  defaultSelectedIndex?: number;
  onSelectionChange?: (index: number) => void;
  isDisabled?: boolean;
  getItemText?: (index: number) => string;
}

export type ScrollFieldProps = ScrollFieldCommonProps &
  (
    | {
        items: readonly ReactNode[];
        itemCount?: never;
        renderItem?: never;
      }
    | {
        items?: never;
        itemCount: number;
        renderItem: (index: number, state: ScrollFieldRenderState) => ReactNode;
      }
  );

function nodeText(node: ReactNode): string | undefined {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeText).filter(Boolean).join(' ');
  if (isValidElement<{ children?: ReactNode }>(node)) return nodeText(node.props.children);
  return undefined;
}

function itemIndexFromTarget(target: EventTarget | null): number | null {
  const item = target instanceof Element ? target.closest<HTMLElement>('[data-scroll-field-item]') : null;
  const index = item ? Number(item.dataset.index) : Number.NaN;
  return Number.isInteger(index) ? index : null;
}

type ActivePointer = {
  pointerId: number;
  startY: number;
  lastY: number;
  moved: boolean;
  targetIndex: number | null;
};

export function ScrollField({
  items,
  itemCount: explicitItemCount,
  renderItem,
  selectedIndex: controlledSelectedIndex,
  defaultSelectedIndex = 0,
  onSelectionChange,
  isDisabled = false,
  getItemText,
  containerColor,
  contentColor,
  selectedContentColor,
  disabledContainerColor,
  disabledContentColor,
  disabledSelectedContentColor,
  className,
  style,
  onBlur,
  onFocus,
  onKeyDown,
  onWheel,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onLostPointerCapture,
  onClick,
  onClickCapture,
  tabIndex,
  role,
  'aria-label': ariaLabel,
  'aria-valuetext': ariaValueText,
  ...props
}: ScrollFieldProps) {
  const itemCount = items?.length ?? Math.max(0, Math.floor(explicitItemCount ?? 0));
  if (itemCount <= 0) {
    throw new Error('ScrollField requires at least one item');
  }

  const [uncontrolledIndex, setUncontrolledIndex] = useState(() =>
    normalizeScrollFieldIndex(defaultSelectedIndex, itemCount),
  );
  const selectedIndex = normalizeScrollFieldIndex(
    controlledSelectedIndex ?? uncontrolledIndex,
    itemCount,
  );
  const optimisticIndexRef = useRef(selectedIndex);
  const rootRef = useRef<HTMLDivElement>(null);
  const selectedItemRef = useRef<HTMLDivElement>(null);
  const rowExtentRef = useRef(0);
  const rowScaleRef = useRef(1);
  const consumedWheelsRef = useRef(new WeakSet<Event>());
  const [visibleRadius, setVisibleRadius] = useState(2);
  const pointerRef = useRef<ActivePointer | null>(null);
  const wheelOffsetRef = useRef(0);
  const wheelTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressClickRef = useRef(false);
  const pendingClickIndexRef = useRef<number | null>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [isFocusVisible, setIsFocusVisible] = useState(false);
  const ripple = useRipple({ origin: 'center' });

  useLayoutEffect(() => {
    optimisticIndexRef.current = selectedIndex;
  });

  const measureSlot = useCallback(() => {
    const item = selectedItemRef.current;
    if (!item) return 0;
    const extent = item.getBoundingClientRect().height;
    if (extent <= 0) return 0;
    rowExtentRef.current = extent;
    const cssHeight = Number.parseFloat(getComputedStyle(item).height);
    rowScaleRef.current = cssHeight > 0 ? extent / cssHeight : 1;
    return extent;
  }, []);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const measure = () => {
      const extent = measureSlot();
      if (extent <= 0) return;
      const height = root.getBoundingClientRect().height;
      // Two extra slots cover the bounded drag preview at either end.
      setVisibleRadius(Math.max(2, Math.ceil(height / (2 * extent)) + 2));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    if (selectedItemRef.current) observer.observe(selectedItemRef.current);
    return () => observer.disconnect();
  }, [measureSlot, selectedIndex]);

  useEffect(() => {
    const eventRoot = rootRef.current?.getRootNode();
    if (!eventRoot) return;
    // React delegates wheel events passively. Cancel consumed native events
    // after React handlers run so a picker does not also scroll its container.
    const preventConsumedWheel = (event: Event) => {
      if (consumedWheelsRef.current.has(event)) event.preventDefault();
    };
    eventRoot.addEventListener('wheel', preventConsumedWheel, { passive: false });
    return () => eventRoot.removeEventListener('wheel', preventConsumedWheel);
  }, []);

  useEffect(() => {
    if (controlledSelectedIndex === undefined && uncontrolledIndex >= itemCount) {
      setUncontrolledIndex(normalizeScrollFieldIndex(uncontrolledIndex, itemCount));
    }
  }, [controlledSelectedIndex, itemCount, uncontrolledIndex]);

  useEffect(
    () => () => {
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
    },
    [],
  );

  useLayoutEffect(() => {
    if (!isDisabled) return;
    if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
    wheelTimerRef.current = null;
    wheelOffsetRef.current = 0;
    const pointer = pointerRef.current;
    pointerRef.current = null;
    pendingClickIndexRef.current = null;
    if (pointer && rootRef.current?.hasPointerCapture(pointer.pointerId)) {
      rootRef.current.releasePointerCapture(pointer.pointerId);
    }
    setDragOffset(0);
  }, [isDisabled]);

  const commitIndex = useCallback(
    (nextIndex: number) => {
      const next = normalizeScrollFieldIndex(nextIndex, itemCount);
      if (next === optimisticIndexRef.current) return;
      if (controlledSelectedIndex === undefined) {
        optimisticIndexRef.current = next;
        setUncontrolledIndex(next);
      }
      onSelectionChange?.(next);
    },
    [controlledSelectedIndex, itemCount, onSelectionChange],
  );

  const settleOffset = useCallback(
    (offset: number) => {
      const steps = settleScrollFieldSteps(offset, rowExtentRef.current);
      if (steps !== 0) commitIndex(optimisticIndexRef.current + steps);
      setDragOffset(0);
    },
    [commitIndex],
  );

  const render = useCallback(
    (index: number, selected: boolean) => {
      if (items) return items[index];
      return renderItem?.(index, { selected, isDisabled });
    },
    [isDisabled, items, renderItem],
  );

  const currentValueText = useMemo(() => {
    if (ariaValueText) return ariaValueText;
    if (getItemText) return getItemText(selectedIndex);
    if (items) return nodeText(items[selectedIndex]) ?? String(selectedIndex);
    return String(selectedIndex);
  }, [ariaValueText, getItemText, items, selectedIndex]);

  function handleWheel(event: ReactWheelEvent<HTMLDivElement>) {
    onWheel?.(event);
    if (event.defaultPrevented) {
      consumedWheelsRef.current.add(event.nativeEvent);
      return;
    }
    if (isDisabled) return;
    consumedWheelsRef.current.add(event.nativeEvent);
    // CSS zoom does not necessarily trigger a ResizeObserver notification.
    measureSlot();
    const unit = event.deltaMode === 1
      ? rowExtentRef.current
      : event.deltaMode === 2
        ? event.currentTarget.getBoundingClientRect().height
        : 1;
    wheelOffsetRef.current += event.deltaY * unit;
    setDragOffset(
      clampScrollFieldDrag(-wheelOffsetRef.current, rowExtentRef.current) / rowScaleRef.current,
    );
    if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current);
    wheelTimerRef.current = setTimeout(() => {
      const offset = wheelOffsetRef.current;
      wheelOffsetRef.current = 0;
      settleOffset(offset);
    }, scrollFieldRuntime.wheelSettleDelay);
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    onPointerDown?.(event);
    if (event.defaultPrevented || isDisabled || event.button !== 0 || !event.isPrimary) return;
    measureSlot();
    suppressClickRef.current = false;
    pendingClickIndexRef.current = null;
    pointerRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      lastY: event.clientY,
      moved: false,
      targetIndex: itemIndexFromTarget(event.target),
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    onPointerMove?.(event);
    const pointer = pointerRef.current;
    if (event.defaultPrevented || isDisabled || !pointer || pointer.pointerId !== event.pointerId) return;
    pointer.lastY = event.clientY;
    const delta = event.clientY - pointer.startY;
    if (Math.abs(delta) >= scrollFieldRuntime.dragThreshold) pointer.moved = true;
    setDragOffset(clampScrollFieldDrag(delta, rowExtentRef.current) / rowScaleRef.current);
  }

  function finishPointer(event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) {
    const pointer = pointerRef.current;
    if (!pointer || pointer.pointerId !== event.pointerId) return;
    pointerRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (cancelled) {
      pendingClickIndexRef.current = null;
      suppressClickRef.current = true;
      setDragOffset(0);
      return;
    }

    if (!pointer.moved) {
      suppressClickRef.current = false;
      setDragOffset(0);
      // Let the native click finish before changing the virtual rows. This also
      // preserves the caller's click handler when a controlled value changes.
      pendingClickIndexRef.current = pointer.targetIndex;
      return;
    }

    const delta = pointer.lastY - pointer.startY;
    suppressClickRef.current = true;
    settleOffset(-delta);
  }

  const slotOffsets = useMemo(
    () => Array.from({ length: visibleRadius * 2 + 1 }, (_, slot) => slot - visibleRadius),
    [visibleRadius],
  );
  const classes = clsx('scroll-field', className);
  const componentStyle = {
    ...getScrollFieldStyle({
      containerColor,
      contentColor,
      selectedContentColor,
      disabledContainerColor,
      disabledContentColor,
      disabledSelectedContentColor,
    }),
    '--scroll-field-drag-offset': `${dragOffset}px`,
    ...style,
  } as CSSProperties;

  return (
    <div
      {...props}
      ref={rootRef}
      className={classes}
      style={componentStyle}
      role={role ?? 'spinbutton'}
      tabIndex={isDisabled ? -1 : (tabIndex ?? 0)}
      aria-label={ariaLabel}
      aria-disabled={isDisabled || undefined}
      aria-valuemin={0}
      aria-valuemax={itemCount - 1}
      aria-valuenow={selectedIndex}
      aria-valuetext={currentValueText}
      data-selected-index={selectedIndex}
      data-disabled={isDisabled || undefined}
      onBlur={(event) => {
        setIsFocusVisible(false);
        onBlur?.(event);
      }}
      onFocus={(event) => {
        setIsFocusVisible(event.currentTarget.matches(':focus-visible'));
        onFocus?.(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || isDisabled) return;
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          commitIndex(optimisticIndexRef.current + 1);
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          commitIndex(optimisticIndexRef.current - 1);
        }
      }}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(event) => {
        onPointerUp?.(event);
        finishPointer(event, event.defaultPrevented || isDisabled);
      }}
      onPointerCancel={(event) => {
        onPointerCancel?.(event);
        finishPointer(event, true);
      }}
      onLostPointerCapture={(event) => {
        onLostPointerCapture?.(event);
        finishPointer(event, true);
      }}
      onClick={(event) => {
        onClick?.(event);
        const index = pendingClickIndexRef.current ?? itemIndexFromTarget(event.target);
        pendingClickIndexRef.current = null;
        if (!event.defaultPrevented && !isDisabled && index !== null) commitIndex(index);
      }}
      onClickCapture={(event) => {
        onClickCapture?.(event);
        if (suppressClickRef.current) {
          suppressClickRef.current = false;
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      <Ripple
        controller={ripple}
        focusRingRadius="var(--_sf-container-shape)"
        state={{ isFocusVisible }}
      />
      <div className="scroll-field__viewport" aria-hidden="true">
        {slotOffsets.map((offset) => {
          const index = normalizeScrollFieldIndex(selectedIndex + offset, itemCount);
          const selected = offset === 0;
          return (
            <div
              key={`${offset}:${index}`}
              ref={selected ? selectedItemRef : undefined}
              className="scroll-field__item"
              data-scroll-field-item=""
              data-index={index}
              data-offset={offset}
              data-selected={selected || undefined}
              data-disabled={isDisabled || undefined}
              style={{ '--scroll-field-slot': offset } as CSSProperties}
            >
              <div className="scroll-field__content">{render(index, selected)}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
