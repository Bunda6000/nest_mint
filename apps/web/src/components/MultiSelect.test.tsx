import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { MultiSelect } from './MultiSelect';

const options = ['A', 'B', 'C', 'D'].map((x) => ({ value: x.toLowerCase(), label: x }));

function Harness({ start = [] as string[] }) {
  const [value, setValue] = useState(start);
  return (
    <MultiSelect
      label="Pick"
      options={options}
      value={value}
      onChange={setValue}
      emptyText="Nothing"
      manyText={(n) => `${n} picked`}
      removeLabel={(name) => `Remove ${name}`}
    />
  );
}

describe('MultiSelect', () => {
  afterEach(cleanup);

  it('shows the empty text, then names, then a count', async () => {
    render(<Harness />);
    const button = screen.getByRole('button', { name: 'Pick' });
    expect(button.textContent).toContain('Nothing');
    await userEvent.click(button);
    await userEvent.click(screen.getByRole('checkbox', { name: 'A' }));
    expect(button.textContent).toContain('A');
    await userEvent.click(screen.getByRole('checkbox', { name: 'B' }));
    expect(button.textContent).toContain('A, B');
    await userEvent.click(screen.getByRole('checkbox', { name: 'C' }));
    expect(button.textContent).toContain('3 picked');
  });

  it('opens and closes with the button, Escape and a tap outside', async () => {
    render(
      <>
        <Harness />
        <p>outside</p>
      </>,
    );
    const button = screen.getByRole('button', { name: 'Pick' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    await userEvent.keyboard('{Escape}');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(button);
    await userEvent.click(screen.getByText('outside'));
    expect(screen.queryByRole('checkbox', { name: 'A' })).toBeNull();
  });

  it('removes a choice with its chip', async () => {
    render(<Harness start={['a', 'b']} />);
    await userEvent.click(screen.getByRole('button', { name: 'Remove A' }));
    expect(screen.queryByRole('button', { name: 'Remove A' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Remove B' })).toBeTruthy();
  });
});
