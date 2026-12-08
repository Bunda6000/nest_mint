import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { resetLanguage, setLanguage } from '../../i18n/language';
import { routes } from '../../routes';
import { mockApi, session } from '../../testing/mock-api';
import { AuthProvider } from '../auth/AuthContext';

afterEach(() => {
  cleanup();
  resetLanguage();
});

const bill = {
  id: 'b1',
  obligationId: 'o1',
  obligationName: 'Phone',
  payee: 'Telekom',
  categoryId: 'c1',
  categoryName: 'Phone',
  period: '2026-12',
  dueDate: '2026-12-21',
  expectedAmountMinor: 400_000,
  actualAmountMinor: null,
  invoiceRef: null,
  amountMinor: 400_000,
  status: 'due',
  paidOn: null,
  transactionId: null,
};

const item = (over: Record<string, unknown> = {}) => ({
  id: 'e1',
  receivedAt: '2026-12-08T12:00:00.000Z',
  from: 'e-smetka@smetki.telekom.mk',
  subject: 'Сметка',
  kind: 'invoice',
  sender: 'telekom',
  amountMinor: 452_000,
  dueDate: '2026-12-21',
  paidOn: null,
  reference: '100000000001',
  hasInterest: false,
  paidItems: [],
  suggestedBillIds: ['b1'],
  ...over,
});

type Handlers = Parameters<typeof mockApi>[0];

function start(handlers: Handlers) {
  const api = mockApi({
    'POST /auth/refresh': { status: 200, body: session },
    ...handlers,
  });
  const router = createMemoryRouter(routes, { initialEntries: ['/inbox'] });
  render(
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>,
  );
  return api;
}

const billsInbox = (tab: string, bills: unknown[]) => ({
  status: 200,
  body: { tab, bills, counts: { due: bills.length, overdue: 0, paid: 0 } },
});

describe('Review inbox', () => {
  it('shows the card with what will happen and confirms it', async () => {
    setLanguage('en');
    let items: unknown[] = [item()];
    const handlers: Handlers = {
      'GET /inbox': () => ({ status: 200, body: { items, address: 'bills-abc@example.test' } }),
      'POST /inbox/e1/confirm': () => {
        items = [];
        return { status: 200, body: { items, address: null } };
      },
    };
    const today = new Date();
    const asOf = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0'),
    ].join('-');
    handlers[`GET /bills/inbox?tab=due&asOf=${asOf}`] = billsInbox('due', [bill]);
    handlers[`GET /bills/inbox?tab=overdue&asOf=${asOf}`] = billsInbox('overdue', []);
    const api = start(handlers);

    expect(await screen.findByText(/Set the real amount on: Phone/)).toBeTruthy();
    expect(screen.getByText(/bills-abc@example.test/)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() => expect(screen.getByText('Nothing to review.')).toBeTruthy());
    const [, init] = api.calls('POST /inbox/e1/confirm')[0]!;
    expect(JSON.parse(String(init?.body))).toEqual({ billIds: ['b1'] });
  });

  it('lets the person pick another bill with Fix, and ignore an email', async () => {
    setLanguage('en');
    let items: unknown[] = [item({ suggestedBillIds: [] })];
    const asOf = (() => {
      const d = new Date();
      return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, '0'),
        String(d.getDate()).padStart(2, '0'),
      ].join('-');
    })();
    const api = start({
      'GET /inbox': () => ({ status: 200, body: { items, address: null } }),
      [`GET /bills/inbox?tab=due&asOf=${asOf}`]: billsInbox('due', [bill]),
      [`GET /bills/inbox?tab=overdue&asOf=${asOf}`]: billsInbox('overdue', []),
      'POST /inbox/e1/ignore': () => {
        items = [];
        return { status: 200, body: { items, address: null } };
      },
    });

    expect(await screen.findByText(/No bill matches yet/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Confirm' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Fix' }));
    await userEvent.click(screen.getByRole('radio'));
    expect((screen.getByRole('button', { name: 'Confirm' }) as HTMLButtonElement).disabled).toBe(
      false,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Ignore' }));
    await waitFor(() => expect(screen.getByText('Nothing to review.')).toBeTruthy());
    expect(api.calls('POST /inbox/e1/ignore')).toHaveLength(1);
  });
});
