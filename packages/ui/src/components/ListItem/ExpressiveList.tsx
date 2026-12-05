import { useId, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { ListBox, ListBoxItem } from 'react-aria-components';
import { DropIndicator, useDragAndDrop } from 'react-aria-components/useDragAndDrop';
import { useUI } from '../../provider/UIContext';
import { ListItem } from './ListItem';
import '@m3-ui/tokens/expressive-list.css';

/** A semantic disclosure whose content is removed from focus order when collapsed. */
export interface ExpandableListItemProps {
  title: ReactNode;
  children: ReactNode;
  isExpanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  isDisabled?: boolean;
}
export function ExpandableListItem({ title, children, isExpanded, defaultExpanded = false, onExpandedChange, isDisabled }: ExpandableListItemProps) {
  const [inner, setInner] = useState(defaultExpanded);
  const expanded = isExpanded ?? inner;
  const contentId = useId();
  const toggle = () => {
    if (isDisabled) return;
    if (isExpanded === undefined) setInner(!expanded);
    onExpandedChange?.(!expanded);
  };
  return (
    <div className="expressive-list-expanded" data-expanded={expanded || undefined}>
      <button type="button" className="expressive-list-expanded__trigger" aria-expanded={expanded} aria-controls={contentId} disabled={isDisabled} onClick={toggle}>
        <ListItem trailing={<span className="expressive-list-expanded__chevron" aria-hidden="true">⌄</span>}>{title}</ListItem>
      </button>
      <div id={contentId} role="region" aria-hidden={!expanded} inert={!expanded} className="expressive-list-expanded__content">
        <div className="expressive-list-expanded__content-inner">{children}</div>
      </div>
    </div>
  );
}

export interface RevealListItemProps {
  children: ReactNode;
  actions: ReactNode;
  revealLabel: string;
  isRevealed?: boolean;
  defaultRevealed?: boolean;
  onRevealedChange?: (revealed: boolean) => void;
}
/** Swipe in the logical end-to-start direction; a visible button supplies keyboard access. */
export function RevealListItem({ children, actions, revealLabel, isRevealed, defaultRevealed = false, onRevealedChange }: RevealListItemProps) {
  const [inner, setInner] = useState(defaultRevealed);
  const revealed = isRevealed ?? inner;
  const [dragOffset, setDragOffset] = useState<number | null>(null);
  const start = useRef<{
    id: number; x: number; y: number; latestOffset: number; dragging: boolean;
  } | null>(null);
  const { direction } = useUI();
  const sign = direction === 'rtl' ? 1 : -1;
  const setRevealed = (value: boolean) => {
    if (isRevealed === undefined) setInner(value);
    onRevealedChange?.(value);
  };
  const finish = (event: PointerEvent<HTMLDivElement>, cancel = false) => {
    const session = start.current;
    if (!session || session.id !== event.pointerId) return;
    start.current = null;
    if (!cancel && session.dragging) {
      // Read the latest pointer position rather than an asynchronously batched
      // React state snapshot. Works for either direction and either initial state.
      setRevealed(session.latestOffset * sign >= 56);
    }
    setDragOffset(null);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };
  return (
    <div className="expressive-list-reveal" data-revealed={revealed || undefined} dir={direction}>
      <div className="expressive-list-reveal__actions" aria-hidden={!revealed}>
        {revealed ? actions : null}
      </div>
      <div className="expressive-list-reveal__foreground"
        style={{ transform: `translateX(${dragOffset ?? (revealed ? sign * 112 : 0)}px)` }}
        onPointerDown={(event) => {
          if (event.isPrimary && event.button === 0) {
            start.current = { id: event.pointerId, x: event.clientX, y: event.clientY,
              latestOffset: revealed ? sign * 112 : 0, dragging: false };
          }
        }}
        onPointerMove={(event) => {
          const initial = start.current;
          if (!initial || initial.id !== event.pointerId) return;
          const deltaX = event.clientX - initial.x;
          const deltaY = event.clientY - initial.y;
          if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 8) {
            start.current = null;
            setDragOffset(null);
            return;
          }
          if (Math.abs(deltaX) > 8) {
            initial.dragging = true;
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId);
            const origin = revealed ? sign * 112 : 0;
            initial.latestOffset = Math.max(-112, Math.min(112, origin + deltaX));
            setDragOffset(initial.latestOffset);
          }
        }}
        onPointerUp={(event) => finish(event)}
        onPointerCancel={(event) => finish(event, true)}
        onLostPointerCapture={(event) => { if (start.current?.id === event.pointerId) finish(event, true); }}
      >
        <ListItem trailing={<button type="button" className="expressive-list-reveal__toggle" aria-expanded={revealed} onClick={() => setRevealed(!revealed)}>{revealLabel}</button>}>{children}</ListItem>
      </div>
    </div>
  );
}

export interface ReorderableListProps<T> {
  items: readonly T[];
  getKey: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  onReorder: (items: T[]) => void;
  /** Accessible per-item description; defaults to the text value. */
  moveLabel?: (item: T) => string;
  /** Text used for typeahead and screen readers when items render rich content. */
  getTextValue?: (item: T) => string;
}

/**
 * RAC ListBox owns mouse/touch/keyboard/screen-reader DnD, cancellation,
 * focus restoration, and drop targets. This adapter only reorders caller data
 * and applies Material row visuals; no competing pointer state machine.
 */
export function ReorderableList<T>({
  items, getKey, renderItem, onReorder, moveLabel, getTextValue,
}: ReorderableListProps<T>) {
  const { messages } = useUI();
  const rows = items.map((item) => ({ id: getKey(item), item }));
  const { dragAndDropHooks } = useDragAndDrop({
    getItems: (keys) => [...keys].map((key) => ({ 'text/plain': String(key) })),
    onReorder({ keys, target }) {
      const movedKeys = new Set([...keys].map(String));
      const moved = items.filter((item) => movedKeys.has(getKey(item)));
      const remainder = items.filter((item) => !movedKeys.has(getKey(item)));
      const targetIndex = remainder.findIndex((item) => getKey(item) === String(target.key));
      if (targetIndex === -1 || moved.length === 0) return;
      const insertion = targetIndex + (target.dropPosition === 'after' ? 1 : 0);
      const reordered = [
        ...remainder.slice(0, insertion), ...moved, ...remainder.slice(insertion),
      ];
      if (reordered.some((item, index) => item !== items[index])) onReorder(reordered);
    },
    renderDropIndicator: (target) => (
      <DropIndicator target={target} className="expressive-reorder-list__drop-indicator" />
    ),
  });
  return (
    <ListBox
      aria-label={messages.list.reorderLabel}
      className="expressive-reorder-list"
      selectionMode="none"
      items={rows}
      dragAndDropHooks={dragAndDropHooks}
    >
      {({ id, item }) => (
        <ListBoxItem id={id} textValue={getTextValue?.(item) ?? (typeof item === 'string' ? item : id)}
          aria-label={moveLabel?.(item)} className="expressive-reorder-list__item">
          {({ isDragging }) => (
            <ListItem isDragged={isDragging}
              trailing={<span className="expressive-reorder-list__handle" aria-hidden="true">☰</span>}>
              {renderItem(item)}
            </ListItem>
          )}
        </ListBoxItem>
      )}
    </ListBox>
  );
}
