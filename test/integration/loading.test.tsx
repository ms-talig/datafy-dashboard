// I-1, I-2, I-3 and the read scenarios of I-8.
import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useSelectedFilter, useVolumeList } from '../../src/client/index.ts';
import { mockLayout, scrollTableTo } from '../../src/features/test-support/layout.ts';
import { chooseFilter, openApp, rowOf, startServer, stat, volumeView, type TestServer } from './harness.tsx';

let server: TestServer;

beforeEach(async () => {
  mockLayout();
  server = await startServer();
});
afterEach(() => server.close());

const listRequests = () => server.requests.filter((request) => request.startsWith('GET /api/volumes?'));
const cursorOf = (request: string) => new URL(request.slice(4), server.baseUrl).searchParams.get('cursor');
const panels = (name: string) => screen.getAllByRole('region', { name });

describe('I-1 initial load (FR-2 to FR-4, FR-7, FR-10, FR-28)', () => {
  it('shows counts, rows, the result line and the fleet charts from three requests', async () => {
    openApp(server);

    expect(await screen.findByText('1 - 12 out of 12 volumes')).toBeInTheDocument();
    expect(stat('Total volumes')).toHaveTextContent('12');
    expect(stat('Needs review')).toHaveTextContent('10');
    expect(volumeView()).toHaveTextContent('All Volumes 12');
    expect(screen.getByText('11 of 12 volumes with utilization data')).toBeInTheDocument();
    expect(within(rowOf('vol-test-02')).getByText('Reviewed')).toBeInTheDocument();
    expect(within(rowOf('vol-test-12')).getByText('No Name tag')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^vol-test-/ }).map((button) => button.textContent)).toEqual(
      Array.from({ length: 12 }, (_, index) => `vol-test-${String(index + 1).padStart(2, '0')}`),
    );
    expect(server.requests).toHaveLength(3);
  });

  it('lists the fleet count of every filter', async () => {
    const { user } = openApp(server);
    await screen.findByText('1 - 12 out of 12 volumes');

    volumeView().focus();
    await user.keyboard('{Enter}');

    const options = await screen.findAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      'All Volumes 12',
      'Supported 4',
      'Pending Setup 3',
      'Unsupported 5',
    ]);
  });
});

describe('I-2 filter change (FR-8, FR-17, FR-31)', () => {
  it('restarts the list and leaves statistics and fleet charts alone', async () => {
    const { user } = openApp(server);
    await screen.findByText('1 - 12 out of 12 volumes');
    const before = server.requests.length;

    await chooseFilter(user, /^Supported/);

    expect(await screen.findByText('1 - 4 out of 4 volumes')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'vol-test-02' })).not.toBeInTheDocument();
    expect(stat('Total volumes')).toHaveTextContent('12');
    expect(stat('Needs review')).toHaveTextContent('10');
    expect(screen.getByText('11 of 12 volumes with utilization data')).toBeInTheDocument();

    await chooseFilter(user, /^All Volumes/);

    expect(await screen.findByText('1 - 12 out of 12 volumes')).toBeInTheDocument();
    // One first page per change, and nothing else.
    const later = server.requests.slice(before);
    expect(later).toHaveLength(2);
    expect(later[0]).toContain('filter=supported');
    expect(later[1]).toContain('filter=all');
    expect(later.map(cursorOf)).toEqual([null, null]);
  });
});

describe('I-3 incremental loading in Scale Mode (FR-16, FR-18, NFR-2, NFR-3)', () => {
  const loaded: { ids: string[]; hasMore: boolean } = { ids: [], hasMore: true };

  /** Reads the whole loaded list, of which the table mounts only a part. */
  function ListProbe() {
    const list = useVolumeList(useSelectedFilter());
    if (list.status !== 'ready') return null;
    loaded.ids = list.data.rows.map((row) => row.id);
    loaded.hasMore = list.data.hasMore;
    return null;
  }

  it('loads every page once, in order, until the last cursor', async () => {
    const { user } = openApp(server, { dataset: 'scale' }, <ListProbe />);
    await screen.findByText(/out of 5000 volumes/);
    // 3 of the 12 source volumes: 417 + 416 + 417 of the 5,000.
    await chooseFilter(user, /^Pending Setup/);
    await screen.findByText(/out of 1250 volumes/);
    const table = screen.getByRole('region', { name: 'Volumes table' });

    while (loaded.hasMore) {
      const count = loaded.ids.length;
      scrollTableTo(table, count * 58);
      await waitFor(() => expect(loaded.ids.length).toBeGreaterThan(count));
    }

    expect(screen.getByText('1 - 1250 out of 1250 volumes')).toBeInTheDocument();
    expect(new Set(loaded.ids).size).toBe(1250);
    expect(loaded.ids).toEqual([...loaded.ids].sort());
    const pages = listRequests().filter((request) => request.includes('filter=pending-setup'));
    expect(pages).toHaveLength(25);
    expect(new Set(pages.map(cursorOf)).size).toBe(25);
    expect(pages.every((request) => request.includes('limit=50'))).toBe(true);
    // Rows stay virtualized however many are loaded.
    expect(table.querySelectorAll('[data-volume-id]').length).toBeLessThan(50);
  }, 30_000);
});

describe('I-8 page scenarios (FR-46 to FR-48)', () => {
  it('error-initial: one error with one Retry, and no request without a click', async () => {
    const { user, idle } = openApp(server, { scenario: 'error-initial' });

    const retry = await screen.findByRole('button', { name: 'Retry' });
    expect(stat('Total volumes')).toHaveTextContent('Unknown');
    expect(stat('Needs review')).toHaveTextContent('Unknown');
    expect(screen.queryByRole('region', { name: 'Utilization' })).not.toBeInTheDocument();
    await waitFor(() => expect(server.requests).toHaveLength(3));
    // A remounted view would have started its own request by now.
    await idle();
    expect(server.requests).toHaveLength(3);

    await user.click(retry);

    await waitFor(() => expect(server.requests).toHaveLength(6));
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
    await idle();
    expect(server.requests).toHaveLength(6);
  });

  it('empty: zero counts, "No Results" and the empty account message', async () => {
    openApp(server, { scenario: 'empty' });

    expect(await screen.findByText('No volumes are available in this account.')).toBeInTheDocument();
    expect(stat('Total volumes')).toHaveTextContent('0');
    expect(stat('Needs review')).toHaveTextContent('0');
    expect(volumeView()).toHaveTextContent('All Volumes 0');
    for (const name of ['Utilization', 'Usage']) {
      expect(panels(name)).toHaveLength(1);
      expect(panels(name)[0]).toHaveTextContent('No Results');
    }
  });
});
