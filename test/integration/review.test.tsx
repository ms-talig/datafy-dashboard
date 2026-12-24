// I-4, I-5, I-6 and the review scenario of I-8.
import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useVolumeReviewActions } from '../../src/client/index.ts';
import { mockLayout, scrollTableTo } from '../../src/features/test-support/layout.ts';
import { callApi, openApp, openVolume, rowOf, startServer, stat, type TestServer } from './harness.tsx';

let server: TestServer;

beforeEach(async () => {
  mockLayout();
  server = await startServer();
});
afterEach(() => server.close());

const isReview = (request: string) => request.startsWith('POST') && request.includes('/review');

describe('I-4 successful review (FR-5, FR-12, FR-41, FR-43, FR-44, D3-11)', () => {
  it('updates the row, the drawer and Needs review without another request', async () => {
    const { user, idle } = openApp(server);
    const drawer = await openVolume(user, 'vol-test-01');
    await waitFor(() => expect(drawer.getAllByRole('region', { name: 'Usage' })).toHaveLength(1));
    await idle();
    const before = server.requests.length;
    const held = server.holdRequest(isReview);

    await user.type(drawer.getByRole('textbox', { name: 'Review note' }), '  Size is fine  ');
    await user.click(drawer.getByRole('button', { name: 'Save review' }));
    await held.arrived;

    // The save lock.
    expect(drawer.getByRole('button', { name: 'Save review' })).toBeDisabled();
    expect(drawer.getByRole('textbox', { name: 'Review note' })).toBeDisabled();
    expect(drawer.getByRole('button', { name: 'Close volume details' })).toBeDisabled();
    await user.keyboard('{Escape}');
    await user.click(document.querySelector('[data-drawer-overlay]') as HTMLElement);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(drawer.getByRole('heading', { name: 'Review status' })).toHaveFocus();

    held.release();

    // The record first: until it appears, the note is also the text of the input.
    expect(await drawer.findByText('Automation')).toBeInTheDocument();
    expect(drawer.getByText('Size is fine')).toBeInTheDocument();
    expect(drawer.queryByRole('textbox')).not.toBeInTheDocument();
    expect(drawer.getByRole('heading', { name: 'Review status' })).toHaveFocus();
    expect(stat('Needs review')).toHaveTextContent('9');
    expect(stat('Total volumes')).toHaveTextContent('12');
    expect(within(rowOf('vol-test-01')).getByText('Reviewed')).toBeInTheDocument();
    await idle();
    expect(server.requests.slice(before)).toHaveLength(1);

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.getByRole('button', { name: 'vol-test-01' })).toHaveFocus());
  });
});

describe('I-5 rejected reviews (FR-38 to FR-40)', () => {
  it.each([
    ['a blank note', '   '],
    ['a note over 500 characters', 'x'.repeat(501)],
    ['a missing note', null],
  ])('the server rejects %s and changes nothing', async (_name, note) => {
    const answer = await callApi(server, '/api/volumes/vol-test-01/review', note);

    expect(answer.status).toBe(400);
    expect(answer.body.code).toBe('INVALID_NOTE');
    expect((await callApi(server, '/api/volumes/vol-test-01')).body.reviewed).toBe(false);
    expect((await callApi(server, '/api/fleet/statistics')).body.needsReview).toBe(10);
  });

  it('shows the rejection of a volume that was reviewed elsewhere, and keeps the first review', async () => {
    const { user } = openApp(server);
    const drawer = await openVolume(user, 'vol-test-01');
    await callApi(server, '/api/volumes/vol-test-01/review', 'First review');

    const input = drawer.getByRole('textbox', { name: 'Review note' });
    await user.type(input, 'Second review');
    await user.click(drawer.getByRole('button', { name: 'Save review' }));

    expect(await drawer.findByText('This volume has already been reviewed.')).toBeInTheDocument();
    expect(input).toHaveValue('Second review');
    expect(stat('Needs review')).toHaveTextContent('10');
    expect((await callApi(server, '/api/volumes/vol-test-01')).body.reviewNote).toBe('First review');
  });
});

describe('I-6 reads that overlap a save (NFR-4, NFR-5, D6-6)', () => {
  function FilterProbe() {
    const { setFilter } = useVolumeReviewActions();
    return (
      <button type="button" onClick={() => setFilter('Supported')}>
        Probe filter
      </button>
    );
  }

  it('a filter read answered from before the save does not undo the review', async () => {
    const { user } = openApp(server, {}, <FilterProbe />);
    const drawer = await openVolume(user, 'vol-test-01');
    const save = server.holdRequest(isReview);
    const read = server.holdResponse((request) => request.includes('filter=supported'));

    await user.type(drawer.getByRole('textbox', { name: 'Review note' }), 'Checked');
    await user.click(drawer.getByRole('button', { name: 'Save review' }));
    await save.arrived;
    // The drawer covers the toolbar, so the read is started through the client API.
    await user.click(screen.getByRole('button', { name: 'Probe filter', hidden: true }));
    // The server has answered with the volume still unreviewed.
    await read.arrived;
    save.release();
    await waitFor(() => expect(stat('Needs review')).toHaveTextContent('9'));
    read.release();

    expect(await screen.findByText('1 - 4 out of 4 volumes')).toBeInTheDocument();
    expect(within(rowOf('vol-test-01')).getByText('Reviewed')).toBeInTheDocument();
    expect(within(rowOf('vol-test-04')).getByText('Needs review')).toBeInTheDocument();
  });

  it('a next page requested before the save does not restore the old row', async () => {
    const { user } = openApp(server, { dataset: 'scale' });
    await screen.findByText('1 - 100 out of 5000 volumes');
    const page = server.holdResponse((request) => request.includes('cursor='));
    const table = screen.getByRole('region', { name: 'Volumes table' });
    scrollTableTo(table, 45 * 58);
    await page.arrived;
    scrollTableTo(table, 0);

    const drawer = await openVolume(user, 'vol-scale-00001');
    await user.type(drawer.getByRole('textbox', { name: 'Review note' }), 'Checked');
    await user.click(drawer.getByRole('button', { name: 'Save review' }));
    await waitFor(() => expect(within(rowOf('vol-scale-00001')).getByText('Reviewed')).toBeInTheDocument());
    page.release();

    expect(await screen.findByText('1 - 150 out of 5000 volumes')).toBeInTheDocument();
    expect(within(rowOf('vol-scale-00001')).getByText('Reviewed')).toBeInTheDocument();
  });
});

describe('I-8 error-review (FR-26, FR-45)', () => {
  it('keeps the drawer, the note and the status, and offers Retry', async () => {
    const { user } = openApp(server, { scenario: 'error-review' });
    const drawer = await openVolume(user, 'vol-test-01');
    const input = drawer.getByRole('textbox', { name: 'Review note' });

    await user.type(input, 'Checked');
    await user.click(drawer.getByRole('button', { name: 'Save review' }));

    const retry = await drawer.findByRole('button', { name: 'Retry' });
    // On the failure, one Tab before Retry (NFR-9).
    expect(drawer.getByRole('alert').parentElement).toHaveFocus();
    expect(input).toHaveValue('Checked');
    expect(input).toBeEnabled();
    expect(drawer.getByRole('button', { name: 'Save review' })).toBeEnabled();
    expect(drawer.getByRole('button', { name: 'Close volume details' })).toBeEnabled();
    expect(stat('Needs review')).toHaveTextContent('10');
    expect(within(rowOf('vol-test-01')).getByText('Needs review')).toBeInTheDocument();

    await user.click(retry);

    await waitFor(() => expect(server.requests.filter(isReview)).toHaveLength(2));
    expect((await callApi(server, '/api/volumes/vol-test-01')).body.reviewed).toBe(false);

    // Closing discards the note, and with it the failure (FR-26).
    expect(await drawer.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(input).toHaveValue('Checked');
    await user.keyboard('{Escape}');
    const reopened = await openVolume(user, 'vol-test-01');
    expect(reopened.getByRole('textbox', { name: 'Review note' })).toHaveValue('');
    expect(reopened.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
  });
});
