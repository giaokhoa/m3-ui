import { useEffect, useState, type ReactNode } from 'react';
import { useUI } from '../../provider/UIContext';
import { DatePicker, DateRangePicker } from '../DatePicker';
import type { DatePickerDate, DatePickerRangeValue } from '../DatePicker/DatePicker.types';
import { TimeInput, TimePicker, TimeScroll } from '../TimePicker';
import type { TimeOfDay } from '../TimePicker/TimePicker.types';
import { Dialog, DialogAction, DialogActions, DialogOverlay, DialogTitle } from './Dialog';

type CommonPickerDialogProps = {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  title?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
};

export type DatePickerDialogProps = CommonPickerDialogProps & (
  | { selectionMode?: 'single'; value?: DatePickerDate | null; defaultValue?: DatePickerDate | null; onConfirm: (value: DatePickerDate | null) => void }
  | { selectionMode: 'range'; value?: DatePickerRangeValue | null; defaultValue?: DatePickerRangeValue | null; onConfirm: (value: DatePickerRangeValue | null) => void }
);

/** Compose-style transactional picker: the caller's value changes only on confirm. */
export function DatePickerDialog(props: DatePickerDialogProps) {
  const { isOpen, onOpenChange, title, confirmLabel, cancelLabel } = props;
  const { messages } = useUI();
  const [committed, setCommitted] = useState<DatePickerDate | DatePickerRangeValue | null>(props.value ?? props.defaultValue ?? null);
  const [draft, setDraft] = useState<DatePickerDate | DatePickerRangeValue | null>(props.value ?? props.defaultValue ?? null);
  useEffect(() => { if (isOpen) setDraft(props.value === undefined ? committed : props.value); }, [isOpen, props.value]);
  const dismiss = () => { setDraft(props.value === undefined ? committed : props.value); onOpenChange(false); };
  const confirm = () => {
    const next = props.selectionMode === 'range'
      ? (draft !== null && typeof draft === 'object' ? draft : null)
      : (typeof draft === 'string' ? draft : null);
    if (props.value === undefined) setCommitted(next);
    if (props.selectionMode === 'range') {
      props.onConfirm(next !== null && typeof next === 'object' ? next : null);
    } else {
      props.onConfirm(typeof next === 'string' ? next : null);
    }
    onOpenChange(false);
  };
  return (
    <DialogOverlay isOpen={isOpen} onOpenChange={(open) => { if (!open) dismiss(); else onOpenChange(open); }}>
      <Dialog aria-label={typeof title === 'string' ? title : props.selectionMode === 'range' ? messages.dialog.selectDates : messages.dialog.selectDate}>
        <DialogTitle>{title ?? (props.selectionMode === 'range' ? messages.dialog.selectDates : messages.dialog.selectDate)}</DialogTitle>
        {props.selectionMode === 'range' ? (
          <DateRangePicker value={draft !== null && typeof draft === 'object' ? draft : null} onChange={setDraft} />
        ) : (
          <DatePicker value={typeof draft === 'string' ? draft : null} onChange={setDraft} />
        )}
        <DialogActions>
          <DialogAction onPress={dismiss}>{cancelLabel ?? messages.dialog.cancel}</DialogAction>
          <DialogAction onPress={confirm}>{confirmLabel ?? messages.dialog.confirm}</DialogAction>
        </DialogActions>
      </Dialog>
    </DialogOverlay>
  );
}

export interface TimePickerDialogProps extends CommonPickerDialogProps {
  value?: TimeOfDay;
  defaultValue?: TimeOfDay;
  onConfirm: (value: TimeOfDay) => void;
  is24Hour?: boolean;
  defaultInputMode?: 'picker' | 'scroll' | 'input';
}

/** Switch between the dial, scroll and numeric editors without committing a draft. */
export function TimePickerDialog({
  isOpen, onOpenChange, value, defaultValue, onConfirm, title, is24Hour = false,
  defaultInputMode = 'picker', confirmLabel, cancelLabel,
}: TimePickerDialogProps) {
  const { messages } = useUI();
  const [committed, setCommitted] = useState<TimeOfDay>(value ?? defaultValue ?? { hour: 0, minute: 0 });
  const [draft, setDraft] = useState<TimeOfDay>(value ?? defaultValue ?? { hour: 0, minute: 0 });
  const [mode, setMode] = useState(defaultInputMode);
  useEffect(() => { if (isOpen) { setDraft(value ?? committed); setMode(defaultInputMode); } }, [isOpen, value, defaultInputMode]);
  const dismiss = () => { setDraft(value ?? committed); onOpenChange(false); };
  const confirm = () => { if (value === undefined) setCommitted(draft); onConfirm(draft); onOpenChange(false); };
  return (
    <DialogOverlay isOpen={isOpen} onOpenChange={(open) => { if (!open) dismiss(); else onOpenChange(open); }}>
      <Dialog aria-label={typeof title === 'string' ? title : messages.dialog.selectTime}>
        <DialogTitle>{title ?? messages.dialog.selectTime}</DialogTitle>
        {mode === 'picker' ? <TimePicker value={draft} onChange={setDraft} is24Hour={is24Hour} />
          : mode === 'scroll' ? <TimeScroll value={draft} onChange={setDraft} is24Hour={is24Hour} />
          : <TimeInput value={draft} onChange={setDraft} is24Hour={is24Hour} />}
        <DialogActions>
          <DialogAction onPress={() => setMode(mode === 'picker' ? 'input' : mode === 'input' ? 'scroll' : 'picker')}>
            {mode === 'picker' ? messages.dialog.switchToInput : messages.dialog.switchToPicker}
          </DialogAction>
          <DialogAction onPress={dismiss}>{cancelLabel ?? messages.dialog.cancel}</DialogAction>
          <DialogAction onPress={confirm}>{confirmLabel ?? messages.dialog.confirm}</DialogAction>
        </DialogActions>
      </Dialog>
    </DialogOverlay>
  );
}
