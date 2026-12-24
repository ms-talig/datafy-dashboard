// NFR-7, NFR-8.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RangeSelector } from './RangeSelector.tsx';

describe('RangeSelector (NFR-7, NFR-8)', () => {
  it('offers both ranges under its label and selects one by keyboard', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<RangeSelector label="Time range" value="3h" onChange={onChange} />);
    expect(screen.getByRole('combobox', { name: 'Time range' })).toHaveTextContent('Last 3 hours');

    await user.tab();
    await user.keyboard('{Enter}');
    const options = await screen.findAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual(['Last 3 hours', 'Last 24 hours']);
    await user.keyboard('{ArrowDown}{Enter}');

    expect(onChange).toHaveBeenCalledExactlyOnceWith('24h');
  });
});
