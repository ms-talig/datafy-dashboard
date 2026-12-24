// FR-21, FR-25, NFR-9.
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Select } from '../Select/Select.tsx';
import { ModalDrawer } from './ModalDrawer.tsx';

interface HarnessProps {
  dismissDisabled?: boolean;
  /** 'prop' closes with open={false}; 'unmount' removes the drawer. */
  closeBy?: 'prop' | 'unmount';
  useTarget?: boolean;
  onClose?(): void;
}

function Harness({ dismissDisabled = false, closeBy = 'prop', useTarget = false, onClose }: HarnessProps) {
  const [open, setOpen] = useState(false);
  const drawer = (
    <ModalDrawer
      open={open}
      title="Volume details"
      dismissDisabled={dismissDisabled}
      onClose={() => {
        onClose?.();
        setOpen(false);
      }}
      getReturnFocusTarget={useTarget ? () => document.getElementById('table') : undefined}
    >
      <button type="button">First</button>
      <Select
        label="Time range"
        value="3h"
        options={[
          { value: '3h', label: 'Last 3 hours' },
          { value: '24h', label: 'Last 24 hours' },
        ]}
        onChange={() => {}}
      />
      <button type="button">Last</button>
    </ModalDrawer>
  );

  return (
    <StrictMode>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <div id="table" tabIndex={-1}>
        Table
      </div>
      {closeBy === 'unmount' ? open && drawer : drawer}
    </StrictMode>
  );
}

async function openDrawer(props: HarnessProps = {}) {
  // The overlay disables pointer events on the page behind it.
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  render(<Harness {...props} />);
  const opener = screen.getByRole('button', { name: 'Open' });
  await user.click(opener);
  const dialog = screen.getByRole('dialog', { name: 'Volume details' });
  return { user, opener, dialog };
}

describe('ModalDrawer (FR-21, FR-25, NFR-9)', () => {
  it('is closed until opened', () => {
    render(<Harness />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('is named by its title and adds no heading, close button or warning', async () => {
    const warn = vi.spyOn(console, 'warn');
    const error = vi.spyOn(console, 'error');

    await openDrawer();

    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['First', 'Last']);
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  it('moves focus inside and keeps it there', async () => {
    const { user, dialog } = await openDrawer();
    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();

    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });

  it('closes on Escape', async () => {
    const onClose = vi.fn();
    const { user } = await openDrawer({ onClose });

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('ignores Escape while dismissal is disabled', async () => {
    const onClose = vi.fn();
    const { user, dialog } = await openDrawer({ onClose, dismissDisabled: true });

    await user.keyboard('{Escape}');

    expect(onClose).not.toHaveBeenCalled();
    expect(dialog).toBeInTheDocument();
  });

  it('closes on an outside click and returns focus', async () => {
    const onClose = vi.fn();
    const { user, opener } = await openDrawer({ onClose });

    await user.click(document.body);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(opener).toHaveFocus());
  });

  it('stays open on a click inside', async () => {
    const onClose = vi.fn();
    const { user, dialog } = await openDrawer({ onClose });

    await user.click(dialog);

    expect(onClose).not.toHaveBeenCalled();
    expect(dialog).toBeInTheDocument();
  });

  it('ignores outside clicks while dismissal is disabled', async () => {
    const onClose = vi.fn();
    const { user, opener, dialog } = await openDrawer({ onClose, dismissDisabled: true });

    await user.click(opener);
    await user.click(document.querySelector('[data-drawer-overlay]') as HTMLElement);

    expect(onClose).not.toHaveBeenCalled();
    expect(dialog).toBeInTheDocument();
  });

  it('closes only an open list on Escape', async () => {
    const onClose = vi.fn();
    const { user, dialog } = await openDrawer({ onClose });

    await user.tab();
    await user.keyboard('{Enter}');
    await screen.findByRole('listbox');
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(dialog).toBeInTheDocument();
  });

  describe.each(['prop', 'unmount'] as const)('focus return when closed by %s', (closeBy) => {
    it('goes back to the opening element', async () => {
      const { user, opener } = await openDrawer({ closeBy });

      await user.keyboard('{Escape}');

      await waitFor(() => expect(opener).toHaveFocus());
    });

    it('goes to the return target when one is given', async () => {
      const { user } = await openDrawer({ closeBy, useTarget: true });

      await user.keyboard('{Escape}');

      await waitFor(() => expect(screen.getByText('Table')).toHaveFocus());
    });
  });
});
