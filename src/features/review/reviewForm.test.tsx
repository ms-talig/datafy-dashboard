// FR-26, FR-27 (footer structure), FR-37 to FR-40, NFR-8.
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { calls, resetFake, setState } from '../test-support/fakeClient.ts';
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

async function openDrawer(index = 0) {
  const user = userEvent.setup();
  render(<VolumeReviewPanel />);
  await user.click(screen.getByRole('button', { name: volumeId(index) }));
  return user;
}

describe('review form', () => {
  beforeEach(() => {
    resetFake();
    mockLayout();
  });

  it('keeps the action in a footer that is a direct child of the scrolling body (FR-27)', async () => {
    await openDrawer();
    const footer = save().closest('[data-drawer-footer]');
    expect(footer?.parentElement).toHaveAttribute('data-drawer-body');
    expect(footer).not.toContainElement(note());
  });

  it('has a labelled input and a character counter (FR-37, NFR-8)', async () => {
    const user = await openDrawer();
    expect(note()).toHaveAccessibleDescription('0/500');
    await user.type(note(), 'abc');
    expect(note()).toHaveAccessibleDescription('3/500');
  });

  it('shows a blank-note error beside the input only after a submit (FR-40)', async () => {
    const user = await openDrawer();
    await user.type(note(), '   ');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await user.click(save());
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a review note.');
    expect(note()).toBeInvalid();
    expect(note()).toHaveFocus();
    expect(calls.submit).not.toHaveBeenCalled();
  });

  it('does not submit more than 500 characters (FR-38)', async () => {
    const user = await openDrawer();
    act(() => setState({ drafts: { [volumeId(0)]: 'x'.repeat(501) } }));
    await user.click(save());
    expect(screen.getByRole('alert')).toHaveTextContent('at most 500 characters');
    expect(calls.submit).not.toHaveBeenCalled();
  });

  it('submits the trimmed note (FR-38)', async () => {
    const user = await openDrawer();
    await user.type(note(), '  Looks idle  ');
    await user.click(save());
    expect(calls.submit).toHaveBeenCalledExactlyOnceWith(volumeId(0), 'Looks idle');
  });

  it('discards an unsaved note on closing (FR-26)', async () => {
    const user = await openDrawer(0);
    const close = () => user.click(screen.getByRole('button', { name: 'Close volume details' }));
    const openVolume = (index: number) => user.click(screen.getByRole('button', { name: volumeId(index) }));

    await user.type(note(), 'unsaved');
    await close();
    await openVolume(1);
    expect(note()).toHaveValue('');
    await close();
    await openVolume(0);
    expect(note()).toHaveValue('');
  });

  it('does not rerender the table while a note is typed', async () => {
    const user = await openDrawer();
    calls.useVolumeList.mockClear();
    await user.type(note(), 'typing');
    expect(calls.useVolumeList).not.toHaveBeenCalled();
    expect(within(screen.getByRole('table')).getAllByRole('button').length).toBeGreaterThan(0);
  });
});
