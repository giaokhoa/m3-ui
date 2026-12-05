import type { ReactNode } from 'react';
import { Dialog as AriaDialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { useUI } from '../../provider/UIContext';
import { TextButton } from '../Button';
import '@m3-ui/tokens/full-screen-dialog.css';

export interface FullScreenDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: ReactNode;
  children: ReactNode;
  onSave: () => void;
  saveLabel?: string;
  closeLabel?: string;
  isSaveDisabled?: boolean;
}

/** Full-viewport RAC modal: focus trap, Escape, portal routing and restoration are owned by React Aria. */
export function FullScreenDialog({ isOpen, onOpenChange, title, children, onSave, saveLabel, closeLabel, isSaveDisabled }: FullScreenDialogProps) {
  const { messages } = useUI();
  return (
    <ModalOverlay isOpen={isOpen} onOpenChange={onOpenChange} isDismissable={false} className="full-screen-dialog-overlay">
      <Modal className="full-screen-dialog-modal">
        <AriaDialog className="full-screen-dialog" aria-label={typeof title === 'string' ? title : undefined}>
          <header className="full-screen-dialog__header">
            <TextButton aria-label={closeLabel ?? messages.dialog.close} onPress={() => onOpenChange(false)}>
              <span aria-hidden="true">×</span>
            </TextButton>
            <Heading slot="title" className="full-screen-dialog__title">{title}</Heading>
            <TextButton isDisabled={isSaveDisabled} onPress={onSave}>{saveLabel ?? messages.dialog.save}</TextButton>
          </header>
          <section className="full-screen-dialog__content">{children}</section>
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );
}
