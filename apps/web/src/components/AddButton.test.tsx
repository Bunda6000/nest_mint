import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ADD_CHOSEN_KEY, AddButton } from './AddButton';

function renderButton() {
  const router = createMemoryRouter([
    { path: '/', element: <AddButton icon={<span>+</span>} /> },
    { path: '/bills/scan', element: <p>Camera</p> },
    { path: '/expenses/new', element: <p>New expense</p> },
  ]);
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(() => localStorage.removeItem(ADD_CHOSEN_KEY));
afterEach(cleanup);

describe('AddButton', () => {
  it('asks the first time whether to scan or type, instead of opening the camera', async () => {
    const user = userEvent.setup();
    renderButton();
    await user.click(screen.getByRole('button', { name: 'What would you like to add?' }));
    const menu = screen.getByRole('dialog', { name: 'What would you like to add?' });
    expect(menu.textContent).toContain('Scan a bill');
    await user.click(screen.getByRole('link', { name: 'Type an expense' }));
    expect(await screen.findByText('New expense')).toBeTruthy();
    expect(localStorage.getItem(ADD_CHOSEN_KEY)).toBe('1');
  });

  it('closes the menu with Escape', async () => {
    const user = userEvent.setup();
    renderButton();
    await user.click(screen.getByRole('button', { name: 'What would you like to add?' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('goes straight to the camera once a choice was made', () => {
    localStorage.setItem(ADD_CHOSEN_KEY, '1');
    renderButton();
    expect(screen.getByRole('link', { name: 'Scan a bill' }).getAttribute('href')).toBe(
      '/bills/scan',
    );
  });
});
