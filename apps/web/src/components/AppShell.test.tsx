import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from './AppShell';

const auth = vi.hoisted(() => ({ logout: vi.fn(), send: vi.fn(() => Promise.resolve(null)) }));
vi.mock('../features/auth/AuthContext', () => ({
  useAuth: () => ({
    state: {
      status: 'authenticated',
      user: { id: '1', email: 'a@b.com', displayName: 'Filip', navBar: [] },
    },
    logout: auth.logout,
    authedSend: auth.send,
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

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('AppShell', () => {
  it('puts a feedback button beside the app name that opens the form from the current screen', () => {
    renderShell();
    const links = screen.getAllByRole('link', { name: 'Send feedback' });
    // One in the phone's top bar, one beside the wordmark in the side menu.
    expect(links).toHaveLength(2);
    for (const link of links) expect(link.getAttribute('href')).toBe('/feedback');
  });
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
    expect(links.map((link) => link.textContent)).toEqual(['Home', 'Bills', 'Goals', 'Coach']);
    expect(within(bar).getByRole('button', { name: 'More' })).toBeTruthy();
    expect(within(bar).getByRole('link', { name: 'Goals' }).getAttribute('aria-current')).toBe(
      'page',
    );
  });

  it('lets you pin your own screens to the bottom bar, up to four', async () => {
    renderShell();
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    await userEvent.click(screen.getByRole('button', { name: 'Customise bottom bar' }));
    // The bar is full: nothing else can be added until one is removed.
    expect(
      (screen.getByRole('button', { name: 'Add Income to the bar' }) as HTMLButtonElement).disabled,
    ).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Remove Coach from the bar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Add Income to the bar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Done' }));

    const bar = screen.getByRole('navigation', { name: 'Quick menu' });
    expect(
      within(bar)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Home', 'Bills', 'Goals', 'Income']);
    expect(JSON.parse(localStorage.getItem('pennypeak-bar')!)).toEqual([
      '/',
      '/bills',
      '/goals',
      '/income',
    ]);
  });

  it('lists the bar first with drag handles, and saves changes to your account', async () => {
    renderShell();
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    await userEvent.click(screen.getByRole('button', { name: 'Customise bottom bar' }));
    expect(screen.getByRole('button', { name: 'Drag to reorder Coach' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Drag to reorder Income' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Remove Coach from the bar' }));
    expect(auth.send).toHaveBeenLastCalledWith('PUT', '/me/nav-bar', {
      items: ['/', '/bills', '/goals'],
    });
  });

  it('keeps at least one screen on the bar', async () => {
    localStorage.setItem('pennypeak-bar', JSON.stringify(['/goals']));
    renderShell();
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    await userEvent.click(screen.getByRole('button', { name: 'Customise bottom bar' }));
    expect(
      (screen.getByRole('button', { name: 'Remove Goals from the bar' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });

  it('opens the full list from the More button', async () => {
    renderShell();
    const more = screen.getByRole('button', { name: 'More' });
    expect(more.getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(more);
    expect(more.getAttribute('aria-expanded')).toBe('true');
  });

  it('offers the camera on every screen except the add and scan screens themselves', () => {
    renderShell();
    expect(screen.getByRole('link', { name: 'Scan a bill' }).getAttribute('href')).toBe(
      '/bills/scan',
    );
    cleanup();
    render(
      <MemoryRouter initialEntries={['/expenses/new']}>
        <AppShell>
          <p>x</p>
        </AppShell>
      </MemoryRouter>,
    );
    expect(screen.queryByRole('link', { name: 'Scan a bill' })).toBeNull();
  });

  it('logs out', async () => {
    renderShell();
    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));
    expect(auth.logout).toHaveBeenCalled();
  });
});
