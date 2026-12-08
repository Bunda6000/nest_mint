import { screen } from '@testing-library/react';
import type userEvent from '@testing-library/user-event';

type User = ReturnType<typeof userEvent.setup>;

const options = (select: HTMLSelectElement) =>
  Array.from(select.options).filter((option) => option.value !== '');

/** Picks a subcategory by name: opens each category in turn until one holds it. */
export async function pickCategory(user: User, name: string): Promise<void> {
  const group = screen.getByLabelText('Category') as HTMLSelectElement;
  for (const candidate of options(group)) {
    await user.selectOptions(group, candidate.value);
    const item = screen.getByLabelText('Subcategory') as HTMLSelectElement;
    const found = options(item).find((option) => option.textContent === name);
    if (found) {
      await user.selectOptions(item, found.value);
      return;
    }
  }
  throw new Error(`No subcategory named "${name}"`);
}

/** The name of the selected subcategory, or '' when none is selected. */
export function chosenCategory(): string {
  const item = screen.getByLabelText('Subcategory') as HTMLSelectElement;
  return item.selectedOptions[0]?.value ? (item.selectedOptions[0].textContent ?? '') : '';
}
