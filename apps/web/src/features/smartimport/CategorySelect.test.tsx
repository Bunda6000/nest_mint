import type { CategoryGroupResponse } from '@pennypeak/shared';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { resetLanguage, setLanguage } from '../../i18n/language';
import { CategorySelect } from './CategorySelect';

afterEach(() => {
  cleanup();
  resetLanguage();
});

const groups: CategoryGroupResponse[] = [
  {
    id: 'g1',
    name: 'Home',
    archived: false,
    categories: [
      { id: 'c1', groupId: 'g1', name: 'Rent', archived: false },
      { id: 'c2', groupId: 'g1', name: 'Café bills', archived: false },
    ],
  },
  {
    id: 'g2',
    name: 'Food',
    archived: false,
    categories: [{ id: 'c3', groupId: 'g2', name: 'Groceries', archived: false }],
  },
];
const allGroups: CategoryGroupResponse[] = [
  ...groups,
  { id: 'g3', name: 'Fun', archived: false, categories: [] },
];

function Harness({
  onCreate,
  onCreateGroup,
  initial = '',
}: {
  onCreate?: (groupId: string, name: string) => Promise<never>;
  onCreateGroup?: (name: string) => Promise<never>;
  initial?: string;
}) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <label htmlFor="pick">Which category?</label>
      <CategorySelect
        id="pick"
        groups={groups}
        allGroups={allGroups}
        onCreate={onCreate as never}
        onCreateGroup={onCreateGroup as never}
        value={value}
        onChange={setValue}
        extra={[{ value: 'skip', label: 'Skip these' }]}
        placeholder="Choose…"
      />
      <output data-testid="value">{value}</output>
    </>
  );
}

describe('CategorySelect', () => {
  it('opens a list and picks a category', async () => {
    setLanguage('en');
    render(<Harness />);
    expect(screen.getByLabelText('Which category?').textContent).toContain('Choose…');
    await userEvent.click(screen.getByLabelText('Which category?'));
    await userEvent.click(screen.getByRole('option', { name: 'Groceries' }));
    expect(screen.getByTestId('value').textContent).toBe('c3');
    expect(screen.getByLabelText('Which category?').textContent).toContain('Groceries');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('narrows the list as you type, ignoring accents and case', async () => {
    setLanguage('en');
    render(<Harness />);
    await userEvent.click(screen.getByLabelText('Which category?'));
    await userEvent.type(screen.getByRole('searchbox'), 'CAFE');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Café bills']);
    await userEvent.clear(screen.getByRole('searchbox'));
    await userEvent.type(screen.getByRole('searchbox'), 'zzz');
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(screen.getByText(/No category matches “zzz”/)).toBeTruthy();
  });

  it('picks the first match with Enter, and the extra choices work too', async () => {
    setLanguage('en');
    render(<Harness />);
    await userEvent.click(screen.getByLabelText('Which category?'));
    await userEvent.type(screen.getByRole('searchbox'), 'gro{Enter}');
    expect(screen.getByTestId('value').textContent).toBe('c3');
    await userEvent.click(screen.getByLabelText('Which category?'));
    await userEvent.click(screen.getByRole('option', { name: 'Skip these' }));
    expect(screen.getByTestId('value').textContent).toBe('skip');
  });

  it('adds a new category inside the list, in the chosen group, and uses it', async () => {
    setLanguage('en');
    const onCreate = vi.fn(async (groupId: string, name: string) => ({
      id: 'new1',
      groupId,
      name,
      archived: false,
    }));
    render(<Harness onCreate={onCreate as never} />);
    await userEvent.click(screen.getByLabelText('Which category?'));
    await userEvent.type(screen.getByRole('searchbox'), 'Pets');
    await userEvent.click(screen.getByRole('button', { name: '+ Add new category' }));

    const name = screen.getByLabelText('New category name') as HTMLInputElement;
    expect(name.value).toBe('Pets');
    await userEvent.selectOptions(screen.getByLabelText('Group'), 'Fun');
    await userEvent.click(screen.getByRole('button', { name: 'Add and use' }));

    await waitFor(() => expect(screen.getByTestId('value').textContent).toBe('new1'));
    expect(onCreate).toHaveBeenCalledWith('g3', 'Pets');
  });

  it('creates a new group and puts the new category in it', async () => {
    setLanguage('en');
    const onCreateGroup = vi.fn(async (name: string) => ({ id: 'g9', name, archived: false }));
    const onCreate = vi.fn(async (groupId: string, name: string) => ({
      id: 'new2',
      groupId,
      name,
      archived: false,
    }));
    render(<Harness onCreate={onCreate as never} onCreateGroup={onCreateGroup as never} />);
    await userEvent.click(screen.getByLabelText('Which category?'));
    await userEvent.click(screen.getByRole('button', { name: '+ Add new category' }));
    await userEvent.type(screen.getByLabelText('New category name'), 'Vet');
    await userEvent.selectOptions(screen.getByLabelText('Group'), '+ New group…');
    const add = screen.getByRole('button', { name: 'Add and use' }) as HTMLButtonElement;
    expect(add.disabled).toBe(true);
    await userEvent.type(screen.getByLabelText('New group name'), 'Pets');
    await userEvent.click(add);

    await waitFor(() => expect(screen.getByTestId('value').textContent).toBe('new2'));
    expect(onCreateGroup).toHaveBeenCalledWith('Pets');
    expect(onCreate).toHaveBeenCalledWith('g9', 'Vet');
  });

  it('does not make a second group when retrying after the category failed', async () => {
    setLanguage('en');
    const onCreateGroup = vi.fn(async (name: string) => ({ id: 'g9', name, archived: false }));
    const onCreate = vi
      .fn()
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce({ id: 'new3', groupId: 'g9', name: 'Vet', archived: false });
    render(<Harness onCreate={onCreate as never} onCreateGroup={onCreateGroup as never} />);
    await userEvent.click(screen.getByLabelText('Which category?'));
    await userEvent.click(screen.getByRole('button', { name: '+ Add new category' }));
    await userEvent.type(screen.getByLabelText('New category name'), 'Vet');
    await userEvent.selectOptions(screen.getByLabelText('Group'), '+ New group…');
    await userEvent.type(screen.getByLabelText('New group name'), 'Pets');
    await userEvent.click(screen.getByRole('button', { name: 'Add and use' }));
    await screen.findByRole('alert');
    await userEvent.click(screen.getByRole('button', { name: 'Add and use' }));
    await waitFor(() => expect(screen.getByTestId('value').textContent).toBe('new3'));
    expect(onCreateGroup).toHaveBeenCalledTimes(1);
  });

  it('uses the existing category instead of adding a duplicate', async () => {
    setLanguage('en');
    const onCreate = vi.fn();
    render(<Harness onCreate={onCreate as never} />);
    await userEvent.click(screen.getByLabelText('Which category?'));
    await userEvent.click(screen.getByRole('button', { name: '+ Add new category' }));
    await userEvent.type(screen.getByLabelText('New category name'), 'rent');
    await userEvent.click(screen.getByRole('button', { name: 'Add and use' }));
    expect(screen.getByTestId('value').textContent).toBe('c1');
    expect(onCreate).not.toHaveBeenCalled();
  });

  it('says so when adding fails, and keeps the form open', async () => {
    setLanguage('en');
    const onCreate = vi.fn(async () => {
      throw new Error('boom');
    });
    render(<Harness onCreate={onCreate as never} />);
    await userEvent.click(screen.getByLabelText('Which category?'));
    await userEvent.click(screen.getByRole('button', { name: '+ Add new category' }));
    await userEvent.type(screen.getByLabelText('New category name'), 'Pets');
    await userEvent.click(screen.getByRole('button', { name: 'Add and use' }));
    expect((await screen.findByRole('alert', {}, { timeout: 4000 })).textContent).toMatch(
      /could not add the category/i,
    );
    expect(screen.getByLabelText('New category name')).toBeTruthy();
  }, 10000);

  it('closes on Escape', async () => {
    setLanguage('en');
    render(<Harness />);
    await userEvent.click(screen.getByLabelText('Which category?'));
    expect(screen.getByRole('listbox')).toBeTruthy();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});
