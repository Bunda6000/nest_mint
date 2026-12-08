import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from './AppShell';

const auth = vi.hoisted(() => ({ logout: vi.fn() }));
vi.mock('../features/auth/AuthContext', () => ({
  useAuth: () => ({
    state: { status: 'authenticated', user: { id: '1', email: 'a@b.com', displayName: 'Filip' } },
    logout: auth.logout,
  }),
}));

function renderShell() {
  return render(
    <MemoryRouter initialEntries={['/goals']}>
      <AppShell>
        <p>Page content</p>
      </AppShell>
    </MemoryRouter>,
  );
}

afterEach(cleanup);

describe('AppShell', () => {
  it('shows every screen in the main menu and marks the current one', () => {
    renderShell();
    const nav = screen.getByRole('navigation', { name: 'Main menu' });
    expect(nav.querySelectorAll('a')).toHaveLength(10);
    expect(within(nav).getByRole('link', { name: 'Goals' }).getAttribute('aria-current')).toBe(
      'page',
    );
    expect(screen.getByText('Page content')).toBeTruthy();
    expect(screen.getByText('Filip')).toBeTruthy();
  });

  it('draws an icon above every label in the phone bar and beside every label in the menu', () => {
    const { container } = renderShell();
    const bar = screen.getByRole('navigation', { name: 'Quick menu' });
    for (const link of within(bar).getAllByRole('link')) {
      expect(link.querySelector('svg path')).toBeTruthy();
    }
    const menu = container.querySelector('#main-menu')!;
    const menuLinks = menu.querySelectorAll('nav a');
    expect(menuLinks).toHaveLength(10);
    for (const link of menuLinks) expect(link.querySelector('svg path')).toBeTruthy();
  });

  it('has a bar of four main screens and a More button for phones, marking the current one', () => {
    renderShell();
    const bar = screen.getByRole('navigation', { name: 'Quick menu' });
    const links = within(bar).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'Home',
      'Bills',
      'Goals',
      'Coach',
    ]);
    expect(within(bar).getByRole('button', { name: 'More' })).toBeTruthy();
    expect(within(bar).getByRole('link', { name: 'Goals' }).getAttribute('aria-current')).toBe(
      'page',
    );
  });

  it('opens and closes the menu on small screens', async () => {
    renderShell();
    const toggle = screen.getByRole('button', { name: 'Menu' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Close' }).getAttribute('aria-expanded')).toBe(
      'true',
    );
  });

  it('opens the full list from the More button', async () => {
    renderShell();
    const more = screen.getByRole('button', { name: 'More' });
    expect(more.getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(more);
    expect(more.getAttribute('aria-expanded')).toBe('true');
  });

  it('offers Add expense on every screen except the add screen itself', () => {
    renderShell();
    expect(screen.getByRole('link', { name: 'Add expense' }).getAttribute('href')).toBe(
      '/expenses/new',
    );
    cleanup();
    render(
      <MemoryRouter initialEntries={['/expenses/new']}>
        <AppShell>
          <p>x</p>
        </AppShell>
      </MemoryRouter>,
    );
    expect(screen.queryByRole('link', { name: 'Add expense' })).toBeNull();
  });

  it('logs out', async () => {
    renderShell();
    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));
    expect(auth.logout).toHaveBeenCalled();
  });
});
