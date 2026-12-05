import { useId, useRef, useState, type PointerEvent, type ReactNode } from 'react';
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
  const [drag, setDrag] = useState(0);
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const { direction } = useUI();
  const sign = direction === 'rtl' ? 1 : -1;
  const setRevealed = (value: boolean) => {
    if (isRevealed === undefined) setInner(value);
    onRevealedChange?.(value);
  };
  const finish = (event: PointerEvent<HTMLDivElement>, cancel = false) => {
    if (!start.current || start.current.id !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!cancel && Math.abs(drag) > 48) setRevealed(drag * sign > 0);
    start.current = null;
    setDrag(0);
  };
  return (
    <div className="expressive-list-reveal" data-revealed={revealed || undefined} dir={direction}>
      <div className="expressive-list-reveal__actions" aria-hidden={!revealed}>
        {revealed ? actions : null}
      </div>
      <div className="expressive-list-reveal__foreground"
        style={{ transform: `translateX(${drag || (revealed ? sign * 112 : 0)}px)` }}
        onPointerDown={(event) => { if (event.isPrimary && event.button === 0) start.current = { id: event.pointerId, x: event.clientX, y: event.clientY }; }}
        onPointerMove={(event) => {
          const initial = start.current;
          if (!initial || initial.id !== event.pointerId) return;
          const deltaX = event.clientX - initial.x;
          const deltaY = event.clientY - initial.y;
          if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 8) { start.current = null; return; }
          if (Math.abs(deltaX) > 8) {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId);
            setDrag(Math.max(-112, Math.min(112, deltaX)));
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
  moveLabel?: (item: T) => string;
}
/** Native pointer HTML drag/drop plus ArrowUp/ArrowDown keyboard reordering. */
export function ReorderableList<T>({ items, getKey, renderItem, onReorder, moveLabel }: ReorderableListProps<T>) {
  const [dragged, setDragged] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<number | null>(null);
  const touchDrag = useRef<{ pointerId: number; origin: number; key: string } | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const move = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0 || to >= items.length) return;
    const copy = [...items];
    const [item] = copy.splice(from, 1);
    copy.splice(to, 0, item);
    onReorder(copy);
    setAnnouncement(`Moved item ${from + 1} to position ${to + 1} of ${items.length}`);
  };
  return (
    <div className="expressive-reorder-list" role="list" aria-label="Reorderable list">
      {items.map((item, index) => {
        const key = getKey(item);
        return (
          <div key={key} role="listitem" className="expressive-reorder-list__item" data-reorder-key={key} data-drop-target={dropTarget === index || undefined} draggable
            onDragStart={(event) => { setDragged(key); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', key); }}
            onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; }}
            onDrop={(event) => {
              event.preventDefault();
              const source = items.findIndex((candidate) => getKey(candidate) === (dragged ?? event.dataTransfer.getData('text/plain')));
              move(source, index);
              setDragged(null);
              setDropTarget(null);
            }}
            onDragEnter={() => setDropTarget(index)}
            onDragEnd={() => { setDragged(null); setDropTarget(null); }}
          >
            <ListItem isDragged={dragged === key} trailing={<button
              className="expressive-reorder-list__handle" type="button"
              aria-label={moveLabel?.(item) ?? `Move item ${index + 1}`}
              aria-keyshortcuts="ArrowUp ArrowDown"
              onPointerDown={(event) => {
                if (!event.isPrimary || event.button !== 0 || event.pointerType === 'mouse') return;
                touchDrag.current = { pointerId: event.pointerId, origin: event.clientY, key };
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                const session = touchDrag.current;
                if (!session || session.pointerId !== event.pointerId || Math.abs(event.clientY - session.origin) < 8) return;
                setDragged(session.key);
                const node = event.currentTarget.ownerDocument.elementFromPoint(event.clientX, event.clientY);
                const target = node?.closest<HTMLElement>('[data-reorder-key]');
                const targetIndex = items.findIndex((candidate) => getKey(candidate) === target?.dataset.reorderKey);
                if (targetIndex >= 0) setDropTarget(targetIndex);
              }}
              onPointerUp={(event) => {
                const session = touchDrag.current;
                if (session?.pointerId !== event.pointerId) return;
                if (dragged === session.key && dropTarget !== null) {
                  move(items.findIndex((candidate) => getKey(candidate) === session.key), dropTarget);
                }
                touchDrag.current = null;
                setDragged(null);
                setDropTarget(null);
                if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
              }}
              onPointerCancel={() => { touchDrag.current = null; setDragged(null); setDropTarget(null); }}
              onLostPointerCapture={() => { touchDrag.current = null; setDragged(null); setDropTarget(null); }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                  event.preventDefault();
                  move(index, index + (event.key === 'ArrowUp' ? -1 : 1));
                }
              }}
            ><span aria-hidden="true">☰</span></button>}>{renderItem(item)}</ListItem>
          </div>
        );
      })}
      <div className="expressive-reorder-list__announcement" role="status" aria-live="polite" aria-atomic="true">{announcement}</div>
    </div>
  );
}
