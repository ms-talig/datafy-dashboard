// FR-11, FR-21, FR-25, FR-44, NFR-9.
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { calls, getState, listOf, resetFake, setState } from '../test-support/fakeClient.ts';
import { makeVolumes, volumeId } from '../test-support/fixtures.ts';
import { mockLayout } from '../test-support/layout.ts';
import { VolumeReviewPanel } from '../volumes/VolumeReviewPanel.tsx';

vi.mock('../../client/index.ts', async () => (await import('../test-support/fakeClient.ts')).clientModule);
vi.mock('../../ui/index.ts', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...(await import('../test-support/uiDoubles.tsx')),
}));

const openButton = (index: number) => screen.getByRole('button', { name: volumeId(index) });
const drawer = () => screen.queryByRole('dialog');
const closeButton = () => screen.getByRole('button', { name: 'Close volume details' });

describe('volume selection and drawer shell', () => {
  beforeEach(() => {
    resetFake();
    mockLayout();
  });

  it('is closed initially and opens by click and by keyboard (FR-11, FR-21)', async () => {
    const user = userEvent.setup();
    render(<VolumeReviewPanel />);
    expect(drawer()).not.toBeInTheDocument();

    await user.click(openButton(0));
    expect(drawer()).toHaveAccessibleName('Volume details: data-0');
    expect(within(screen.getByRole('dialog')).getByRole('heading', { level: 2 })).toHaveTextContent('data-0');
    expect(within(screen.getByRole('dialog')).getAllByRole('button', { name: /close/i })).toHaveLength(1);

    await user.click(closeButton());
    openButton(1).focus();
    await user.keyboard('{Enter}');
    expect(drawer()).toHaveAccessibleName('Volume details: data-1');
  });

  it.each(['close button', 'Escape'])('closes by %s and returns focus to the trigger (NFR-9)', async (way) => {
    const user = userEvent.setup();
    render(<VolumeReviewPanel />);
    await user.click(openButton(2));
    if (way === 'Escape') await user.keyboard('{Escape}');
    else await user.click(closeButton());
    expect(drawer()).not.toBeInTheDocument();
    expect(openButton(2)).toHaveFocus();
  });

  it('returns focus to the table when the trigger no longer exists (NFR-9)', async () => {
    const user = userEvent.setup();
    render(<VolumeReviewPanel />);
    await user.click(openButton(2));
    act(() => setState({ lists: { all: listOf(makeVolumes().slice(5)) } }));
    await user.click(closeButton());
    expect(screen.getByRole('region', { name: 'Volumes table' })).toHaveFocus();
  });

  it('ignores opening, switching and closing while a review is saved (FR-25, FR-44)', async () => {
    const user = userEvent.setup();
    render(<VolumeReviewPanel />);
    await user.click(openButton(0));
    act(() => setState({ savingId: volumeId(0) }));
    calls.selectVolume.mockClear();

    expect(closeButton()).toBeDisabled();
    await user.keyboard('{Escape}');
    await user.click(openButton(1));
    expect(calls.selectVolume).not.toHaveBeenCalled();
    expect(getState().selectedId).toBe(volumeId(0));
    expect(drawer()).toBeInTheDocument();
  });
});
