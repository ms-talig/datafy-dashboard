// NFR-12, NFR-13.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { KeyValueList } from './KeyValueList.tsx';

describe('KeyValueList (NFR-12, NFR-13)', () => {
  it('renders each key with its value in order, including long and empty values', () => {
    const long = 'team-'.repeat(60);
    render(
      <KeyValueList
        items={[
          { key: 'Name', value: 'orders-db-data' },
          { key: 'owner', value: long },
          { key: 'empty', value: '' },
        ]}
      />,
    );
    expect(screen.getAllByRole('term').map((node) => node.textContent)).toEqual(['Name', 'owner', 'empty']);
    expect(screen.getAllByRole('definition').map((node) => node.textContent)).toEqual(['orders-db-data', long, '']);
  });

  it('keeps the row of an item when another item is added before it', () => {
    const second = { id: 'b', key: 'Note', value: 'second' };
    const { rerender } = render(<KeyValueList items={[second]} />);
    const row = screen.getByText('second');

    rerender(<KeyValueList items={[{ id: 'a', key: 'Note', value: 'first' }, second]} />);

    expect(screen.getAllByRole('definition').map((node) => node.textContent)).toEqual(['first', 'second']);
    expect(screen.getByText('second')).toBe(row);
  });

  it('renders no rows for an empty list', () => {
    render(<KeyValueList items={[]} />);
    expect(screen.queryByRole('term')).not.toBeInTheDocument();
  });
});
