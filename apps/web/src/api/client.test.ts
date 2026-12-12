import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiSend } from './client';

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const sent = () => fetchMock.mock.calls[0]![1] as RequestInit;

describe('apiSend', () => {
  it('sends the body of a DELETE when it has one (deleting the account needs the password)', async () => {
    await apiSend('DELETE', '/me', { password: 'secret' }, 'token');
    expect(sent().method).toBe('DELETE');
    expect(sent().body).toBe(JSON.stringify({ password: 'secret' }));
    expect((sent().headers as Record<string, string>)['Content-Type']).toBe('application/json');
  });

  it('sends nothing with a plain DELETE', async () => {
    await apiSend('DELETE', '/bills/b1', undefined, 'token');
    expect(sent().body).toBeUndefined();
    expect((sent().headers as Record<string, string>)['Content-Type']).toBeUndefined();
  });

  it('sends an empty object when a POST has no body', async () => {
    await apiSend('POST', '/auth/refresh');
    expect(sent().body).toBe('{}');
  });
});
