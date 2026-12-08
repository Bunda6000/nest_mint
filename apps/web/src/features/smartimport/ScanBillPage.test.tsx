import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { resetLanguage, setLanguage } from '../../i18n/language';
import { routes } from '../../routes';
import { mockApi, session } from '../../testing/mock-api';
import { AuthProvider } from '../auth/AuthContext';

vi.mock('./readPdf', () => ({
  readPdf: vi.fn(async () =>
    [
      'Makedonski Telekom',
      'Број на сметка: 100000000001',
      'Рок за плаќање: 21.12.2026',
      'Износ: 4520 ден.',
    ].join('\n'),
  ),
}));

afterEach(() => {
  cleanup();
  resetLanguage();
  vi.unstubAllGlobals();
});

describe('Scan a bill or invoice: PDF', () => {
  it('reads a PDF invoice and saves the expense with the invoice number in its note', async () => {
    setLanguage('en');
    const api = mockApi({
      'POST /auth/refresh': { status: 200, body: session },
      'GET /categories': {
        status: 200,
        body: {
          groups: [
            {
              id: 'g1',
              name: 'Home',
              categories: [{ id: 'c1', name: 'Phone', archived: false }],
            },
          ],
        },
      },
      'GET /smart-import/rules': { status: 200, body: { rules: [] } },
      'POST /smart-import/commit': {
        status: 200,
        body: { expensesAdded: 1, incomeAdded: 0, duplicatesSkipped: 0, rulesSaved: 0 },
      },
    });
    const router = createMemoryRouter(routes, { initialEntries: ['/bills/scan'] });
    render(
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>,
    );

    const input = (await screen.findByTestId('bill-gallery')) as HTMLInputElement;
    expect(input.accept).toContain('application/pdf');
    await userEvent.upload(
      input,
      new File(['%PDF-1.4'], 'invoice.pdf', { type: 'application/pdf' }),
    );

    expect(await screen.findByText(/File: invoice\.pdf/)).toBeTruthy();
    expect(screen.getByText(/Invoice number 100000000001/)).toBeTruthy();
    expect((screen.getByLabelText('Total') as HTMLInputElement).value).toBe('4520');

    await userEvent.selectOptions(screen.getByLabelText(/which category/i), 'c1');
    await userEvent.click(screen.getByRole('button', { name: /save/i }));
    await waitFor(() => expect(api.calls('POST /smart-import/commit')).toHaveLength(1));
    const body = JSON.parse(String(api.calls('POST /smart-import/commit')[0]![1]?.body));
    expect(body.expenses[0]).toMatchObject({ categoryId: 'c1', amountMinor: 452_000 });
    expect(body.expenses[0].note).toContain('100000000001');
  });
});
