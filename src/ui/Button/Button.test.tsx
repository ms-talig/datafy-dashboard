// NFR-7, NFR-8.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button.tsx';

describe('Button (NFR-7, NFR-8)', () => {
  it('is a labelled button that does not submit forms by default', () => {
    render(<Button>Save review</Button>);
    expect(screen.getByRole('button', { name: 'Save review' })).toHaveAttribute('type', 'button');
  });

  it('is activated by click, Enter and Space', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Go</Button>);

    await user.click(screen.getByRole('button'));
    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it('cannot be activated while disabled', async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Go
      </Button>,
    );

    await userEvent.click(screen.getByRole('button'));

    expect(screen.getByRole('button')).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('reports loading as busy, keeps its name and does not disable itself', () => {
    render(<Button loading>Saving review...</Button>);
    const button = screen.getByRole('button', { name: 'Saving review...' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toBeEnabled();
  });

  it('is not busy when not loading', () => {
    render(<Button>Go</Button>);
    expect(screen.getByRole('button')).not.toHaveAttribute('aria-busy');
  });
});
