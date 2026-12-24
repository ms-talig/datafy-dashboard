// NFR-7, NFR-8.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Select } from './Select.tsx';

const OPTIONS = [
  { value: 'all', label: 'All Volumes' },
  { value: 'supported', label: 'Supported' },
  { value: 'unsupported', label: 'Unsupported' },
] as const;

type Value = (typeof OPTIONS)[number]['value'];

function setup(disabled = false) {
  const onChange = vi.fn<(value: Value) => void>();
  const user = userEvent.setup();
  render(<Select<Value> label="Volume view" value="all" options={OPTIONS} onChange={onChange} disabled={disabled} />);
  const trigger = screen.getByRole('combobox', { name: 'Volume view' });
  return { onChange, user, trigger };
}

describe('Select (NFR-7, NFR-8)', () => {
  it('has an accessible name and shows the selected label', () => {
    const { trigger } = setup();
    expect(trigger).toHaveTextContent('All Volumes');
  });

  it('opens and selects with the keyboard only', async () => {
    const { user, trigger, onChange } = setup();

    await user.tab();
    expect(trigger).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(await screen.findAllByRole('option')).toHaveLength(3);
    await user.keyboard('{ArrowDown}{Enter}');

    expect(onChange).toHaveBeenCalledExactlyOnceWith('supported');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('keeps the value when dismissed with Escape', async () => {
    const { user, trigger, onChange } = setup();

    await user.tab();
    await user.keyboard('{Enter}');
    await screen.findByRole('listbox');
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    expect(trigger).toHaveFocus();
  });

  it('does not open while disabled', async () => {
    const { user, trigger } = setup(true);

    await user.click(trigger);

    expect(trigger).toBeDisabled();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });
});
