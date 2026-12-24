// FR-12, FR-24, FR-40 to FR-45, FR-65.
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { calls, failSave, resetFake, setState, succeedSave } from '../test-support/fakeClient.ts';
import { volumeId } from '../test-support/fixtures.ts';
import { mockLayout } from '../test-support/layout.ts';
import { VolumeReviewPanel } from '../volumes/VolumeReviewPanel.tsx';

vi.mock('../../client/index.ts', async () => (await import('../test-support/fakeClient.ts')).clientModule);
vi.mock('../../ui/index.ts', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...(await import('../test-support/uiDoubles.tsx')),
}));

const note = () => screen.getByRole('textbox', { name: 'Review note' });
const save = () => screen.getByRole('button', { name: 'Save review' });
const close = () => screen.getByRole('button', { name: 'Close volume details' });
const drawer = () => within(screen.getByRole('dialog'));
const announcement = () =>
  drawer()
    .getAllByRole('status')
    .map((status) => status.textContent)
    .join('');

async function openAndType(text = 'Looks idle') {
  const user = userEvent.setup();
  render(<VolumeReviewPanel />);
  await user.click(screen.getByRole('button', { name: volumeId(0) }));
  await user.type(note(), text);
  return user;
}

describe('review submission', () => {
  beforeEach(() => {
    resetFake();
    mockLayout();
  });

  it('states below the action that only the review is saved (FR-65)', async () => {
    await openAndType();
    expect(save().closest('[data-drawer-footer]')).toHaveTextContent(
      'Only your review is saved. Nothing changes in AWS.',
    );
  });

  it('locks the controls and ignores repeat submits while saving (FR-44)', async () => {
    const user = await openAndType();
    await user.click(save());
    expect(save()).toBeDisabled();
    expect(save()).toHaveAttribute('aria-busy', 'true');
    expect(note()).toBeDisabled();
    expect(note()).toHaveValue('Looks idle');
    expect(close()).toBeDisabled();
    await user.click(save());
    await user.keyboard('{Escape}');
    expect(calls.submit).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('shows a failure with Retry, keeps the note and retries (FR-39, FR-45)', async () => {
    const user = await openAndType();
    await user.click(save());
    act(() => failSave({ code: 'SERVER_ERROR', message: 'Could not save your review.' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Could not save your review.');
    expect(note()).toHaveValue('Looks idle');
    expect(note()).toBeEnabled();
    expect(close()).toBeEnabled();
    expect(save()).toBeEnabled();
    expect(drawer().getByText('Needs review')).toBeInTheDocument();
    expect(announcement()).toBe('');

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(calls.submit).toHaveBeenLastCalledWith(volumeId(0), 'Looks idle');
    expect(calls.submit).toHaveBeenCalledTimes(2);
  });

  it('shows INVALID_NOTE beside the input without Retry (FR-40)', async () => {
    const user = await openAndType();
    await user.click(save());
    act(() => failSave({ code: 'INVALID_NOTE', message: 'The note was rejected.' }));
    expect(note()).toBeInvalid();
    expect(note()).toHaveAccessibleDescription('The note was rejected. 10/500');
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
  });

  it('keeps the drawer open on the saved record, focused and announced (FR-24, FR-43)', async () => {
    const user = await openAndType();
    await user.click(save());
    // The live region exists before the save completes.
    expect(announcement()).toBe('');
    act(() => succeedSave());

    const heading = drawer().getByRole('heading', { name: 'Review status' });
    expect(heading).toHaveFocus();
    expect(announcement()).toBe('Review saved.');
    const record = within(heading.closest('section') as HTMLElement);
    expect(record.getByText('Reviewed')).toBeInTheDocument();
    expect(record.getByText('Looks idle')).toBeInTheDocument();
    expect(record.getAllByRole('definition').map((value) => value.textContent)).toEqual([
      'Review',
      'Automation',
      '15 Dec 2026, 09:21 UTC',
    ]);
    expect(drawer().queryByRole('textbox')).not.toBeInTheDocument();
    expect(drawer().queryByRole('button', { name: /save|edit|retry/i })).not.toBeInTheDocument();
    expect(close()).toBeEnabled();
  });

  it('updates the table row without replacing the table (FR-12)', async () => {
    const user = await openAndType();
    const container = screen.getByRole('region', { name: 'Volumes table' });
    await user.click(save());
    act(() => succeedSave());
    await user.click(close());
    expect(screen.getByRole('region', { name: 'Volumes table' })).toBe(container);
    const row = screen.getByRole('button', { name: volumeId(0) }).closest('tr');
    expect(row).toHaveTextContent('Reviewed');
  });

  it('neither focuses nor announces when a reviewed volume is opened', async () => {
    const user = userEvent.setup();
    setState({ selectedId: null });
    render(<VolumeReviewPanel />);
    await user.click(screen.getByRole('button', { name: volumeId(10) }));
    expect(drawer().getByRole('heading', { name: 'Review status' })).not.toHaveFocus();
    expect(announcement()).toBe('');
  });
});

// jsdom, unlike a browser, keeps focus on a button that becomes disabled, so these
// assert where focus is moved to (NFR-7, NFR-9).
describe('focus during and after a save', () => {
  beforeEach(() => {
    resetFake();
    mockLayout();
  });

  const heading = () => drawer().getByRole('heading', { name: 'Review status' });
  const retry = () => screen.getByRole('button', { name: 'Retry' });
  const errorContainer = () => screen.getByRole('alert').parentElement;

  it('moves to the review status heading while saving', async () => {
    const user = await openAndType();
    await user.click(save());
    expect(heading()).toHaveFocus();
  });

  it('moves to the Retry container after a failure, also after a failed Retry (FR-45)', async () => {
    const user = await openAndType();
    await user.click(save());
    act(() => failSave());
    expect(errorContainer()).toContainElement(retry());
    expect(errorContainer()).toHaveFocus();

    await user.click(retry());
    expect(heading()).toHaveFocus();
    act(() => failSave());
    expect(errorContainer()).toHaveFocus();
  });

  it('moves to the note input when the server rejects the note (FR-40)', async () => {
    const user = await openAndType();
    await user.click(save());
    act(() => failSave({ code: 'INVALID_NOTE', message: 'The note was rejected.' }));
    expect(note()).toHaveFocus();
  });

  it('does not show a failure from before the drawer was reopened (FR-26)', async () => {
    const user = userEvent.setup();
    setState({ errors: { [volumeId(0)]: { code: 'SERVER_ERROR', message: 'Could not save.' } } });
    render(<VolumeReviewPanel />);
    await user.click(screen.getByRole('button', { name: volumeId(0) }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveFocus();
  });
});
