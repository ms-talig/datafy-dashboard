// NFR-1: typing a note does not rerender the table (OPTIMIZATIONS.md, section 3).
import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type * as VolumeRowModule from '../../src/features/volumes/VolumeRow.tsx';
import { mockLayout } from '../../src/features/test-support/layout.ts';
import { openApp, openVolume, startServer, type TestServer } from './harness.tsx';

const rowRendered = vi.hoisted(() => vi.fn());

vi.mock('../../src/features/volumes/VolumeRow.tsx', async (importOriginal) => {
  const { VolumeRow } = await importOriginal<typeof VolumeRowModule>();
  const CountedRow: typeof VolumeRow = (props) => {
    rowRendered();
    return VolumeRow(props);
  };
  return { VolumeRow: CountedRow };
});

let server: TestServer;

beforeEach(async () => {
  mockLayout();
  server = await startServer();
});
afterEach(() => server.close());

it('typing a note rerenders no table row', async () => {
  const { user, idle } = openApp(server);
  const drawer = await openVolume(user, 'vol-test-01');
  await idle();
  expect(rowRendered).toHaveBeenCalled();
  rowRendered.mockClear();

  await user.type(drawer.getByRole('textbox', { name: 'Review note' }), 'Checked');

  expect(screen.getByDisplayValue('Checked')).toBeInTheDocument();
  expect(rowRendered).not.toHaveBeenCalled();
});
