import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useUndoable } from './useUndoable';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function Probe({ commit, id = 'a' }: { commit: () => void; id?: string }) {
  const u = useUndoable();
  return (
    <div>
      <button onClick={() => u.defer({ id, message: `${id} deleted`, commit })}>go</button>
      <p data-testid="hidden">{u.hiddenId ?? 'none'}</p>
      {u.toast}
    </div>
  );
}

describe('useUndoable', () => {
  it('hides the item at once and commits only after the wait', async () => {
    vi.useFakeTimers();
    const commit = vi.fn();
    render(<Probe commit={commit} />);
    act(() => screen.getByText('go').click());
    expect(screen.getByTestId('hidden').textContent).toBe('a');
    expect(screen.getByText('a deleted')).toBeTruthy();
    expect(commit).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(6100));
    expect(commit).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('hidden').textContent).toBe('none');
  });

  it('Undo cancels the change and shows the item again', async () => {
    const commit = vi.fn();
    render(<Probe commit={commit} />);
    await userEvent.click(screen.getByText('go'));
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByTestId('hidden').textContent).toBe('none');
    expect(commit).not.toHaveBeenCalled();
  });

  it('sends a waiting change when the page is left', async () => {
    const commit = vi.fn();
    const view = render(<Probe commit={commit} />);
    await userEvent.click(screen.getByText('go'));
    view.unmount();
    expect(commit).toHaveBeenCalledTimes(1);
  });
});
