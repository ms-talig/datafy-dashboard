// I-7 and I-9: dataset isolation and persistence across sessions.
import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mockLayout } from '../../src/features/test-support/layout.ts';
import { callApi, openApp, openVolume, rowOf, startServer, stat, type TestServer } from './harness.tsx';

let server: TestServer;

beforeEach(async () => {
  mockLayout();
  server = await startServer();
});
afterEach(async () => {
  await server.close();
});

describe('I-9 persistence (FR-50)', () => {
  it('shows a saved review in a new session', async () => {
    const first = openApp(server);
    const drawer = await openVolume(first.user, 'vol-test-01');
    await first.user.type(drawer.getByRole('textbox', { name: 'Review note' }), 'Checked');
    await first.user.click(drawer.getByRole('button', { name: 'Save review' }));
    await waitFor(() => expect(stat('Needs review')).toHaveTextContent('9'));
    first.unmount();

    const { user } = openApp(server);

    await screen.findByText('1 - 12 out of 12 volumes');
    expect(stat('Needs review')).toHaveTextContent('9');
    expect(within(rowOf('vol-test-01')).getByText('Reviewed')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'vol-test-01' }));
    const reopened = within(await screen.findByRole('dialog'));
    expect(await reopened.findByText('Checked')).toBeInTheDocument();
    expect(reopened.queryByRole('textbox')).not.toBeInTheDocument();
  });
});

describe('I-7 dataset isolation (FR-52, FR-66)', () => {
  it('shows a review only in the dataset it was saved in', async () => {
    await callApi(server, '/api/volumes/vol-test-01/review?dataset=default', 'Default review');
    const before = server.requests.length;

    const scale = openApp(server, { dataset: 'scale' });
    await screen.findByText(/out of 5,?000 volumes/);
    expect(within(rowOf('vol-scale-00001')).getByText('Needs review')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'vol-test-01' })).not.toBeInTheDocument();
    const requests = server.requests.slice(before);
    expect(requests.filter((request) => !request.includes('dataset=scale'))).toEqual([]);
    await callApi(server, '/api/volumes/vol-scale-00001/review?dataset=scale', 'Scale review');
    scale.unmount();

    openApp(server);
    await screen.findByText('1 - 12 out of 12 volumes');
    expect(stat('Needs review')).toHaveTextContent('9');
    expect(within(rowOf('vol-test-01')).getByText('Reviewed')).toBeInTheDocument();
  });
});
