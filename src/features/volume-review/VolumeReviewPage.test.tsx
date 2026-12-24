// FR-2.
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetFake } from '../test-support/fakeClient.ts';
import { mockLayout } from '../test-support/layout.ts';
import { VolumeReviewPage } from './VolumeReviewPage.tsx';

vi.mock('../../client/index.ts', async () => (await import('../test-support/fakeClient.ts')).clientModule);
vi.mock('../../ui/index.ts', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...(await import('../test-support/uiDoubles.tsx')),
}));

describe('VolumeReviewPage composition (FR-2)', () => {
  beforeEach(() => {
    resetFake();
    mockLayout();
  });

  it('shows stat cards, fleet section, tab strip and table in order', () => {
    render(<VolumeReviewPage />);
    const inOrder = [
      screen.getByRole('region', { name: 'Total volumes' }),
      screen.getByRole('region', { name: 'Needs review' }),
      screen.getByRole('heading', { name: 'Utilization over time' }),
      screen.getByRole('tablist'),
      screen.getByRole('table'),
    ];
    inOrder.slice(1).forEach((element, index) => {
      expect(inOrder[index]?.compareDocumentPosition(element)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });
  });

  it('has one active Volume Review tab', () => {
    render(<VolumeReviewPage />);
    expect(screen.getAllByRole('tab')).toHaveLength(1);
    expect(screen.getByRole('tab', { name: 'Volume Review' })).toHaveAttribute('aria-selected', 'true');
  });
});
