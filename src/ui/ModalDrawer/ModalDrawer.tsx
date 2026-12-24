import * as Dialog from '@radix-ui/react-dialog';
import { useRef } from 'react';
import type { ModalDrawerProps } from '../../contracts/ui.ts';
import hidden from '../visuallyHidden.module.css';
import styles from './ModalDrawer.module.css';

export function ModalDrawer({
  open,
  title,
  dismissDisabled,
  children,
  onClose,
  getReturnFocusTarget,
}: ModalDrawerProps) {
  // The element focused before opening, used when no return target is given.
  const openerRef = useRef<Element | null>(null);

  const rememberOpener = () => {
    openerRef.current = document.activeElement;
  };

  // Runs on close and on unmount. Radix would otherwise look for a
  // Dialog.Trigger, which this controlled dialog does not have.
  const returnFocus = (event: Event) => {
    event.preventDefault();
    const opener = openerRef.current;
    const fallback = opener instanceof HTMLElement && opener.isConnected ? opener : null;
    (getReturnFocusTarget?.() ?? fallback)?.focus();
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay
          className={styles.overlay}
          data-drawer-overlay=""
          // A click here must not take focus out of a drawer that stays open (NFR-9).
          onMouseDown={(event) => event.preventDefault()}
        />
        <Dialog.Content
          className={styles.surface}
          // There is no description; this states so to Radix.
          aria-describedby={undefined}
          onOpenAutoFocus={rememberOpener}
          onCloseAutoFocus={returnFocus}
          onEscapeKeyDown={(event) => {
            if (dismissDisabled) event.preventDefault();
          }}
          onInteractOutside={(event) => {
            if (dismissDisabled) event.preventDefault();
          }}
        >
          {/* A span, so the drawer's visible heading stays the only one. */}
          <Dialog.Title asChild>
            <span className={hidden.visuallyHidden}>{title}</span>
          </Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
