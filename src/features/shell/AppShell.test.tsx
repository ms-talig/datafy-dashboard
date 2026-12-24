// FR-1.
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppShell } from './AppShell.tsx';

describe('AppShell (FR-1)', () => {
  it('shows the sidebar, the page name, the account chip and its content', () => {
    render(
      <AppShell>
        <p>page content</p>
      </AppShell>,
    );
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getAllByRole('listitem')).toHaveLength(4);
    expect(within(nav).getByText('Fleet Manager').closest('li')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Beta')).toBeInTheDocument();
    expect(screen.getByText('Help')).toBeInTheDocument();
    expect(screen.getByText('datafy')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Fleet Manager' })).toBeInTheDocument();
    expect(screen.getByText('Automation')).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveTextContent('page content');
  });

  it('keeps the decorative navigation out of the tab order', () => {
    render(<AppShell>content</AppShell>);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
