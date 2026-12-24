// FR-46, FR-48.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RetryState } from './RetryState.tsx';

describe('RetryState (FR-46, FR-48)', () => {
  it('announces the message as an alert', () => {
    render(<RetryState message="Unable to load volumes" onRetry={() => {}} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Unable to load volumes');
  });

  it('announces an optional title together with the message (NFR-12)', () => {
    render(<RetryState title="Unable to load volumes" message="Please try again." onRetry={() => {}} />);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Unable to load volumes');
    expect(alert).toHaveTextContent('Please try again.');
  });

  it('calls onRetry by click and by keyboard', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<RetryState message="Failed" onRetry={onRetry} />);

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    await user.keyboard('{Enter}');
    expect(onRetry).toHaveBeenCalledTimes(2);
  });
});
