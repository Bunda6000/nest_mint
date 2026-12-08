import type { BillResponse } from '@pennypeak/shared';
import { describe, expect, it } from 'vitest';
import { calendarCells } from './calendar';

const bill = (dueDate: string, status: BillResponse['status']): BillResponse =>
  ({ id: dueDate + status, dueDate, status }) as BillResponse;

describe('calendarCells', () => {
  it('starts weeks on Monday and pads to whole weeks (December 2026 starts on a Tuesday)', () => {
    const cells = calendarCells('2026-12', [], '2026-12-06');
    expect(cells).toHaveLength(35);
    expect(cells[0]!.day).toBeNull();
    expect(cells[1]!.day).toBe(1);
    expect(cells[31]!.day).toBe(31);
    expect(cells[32]!.day).toBeNull();
  });

  it('marks today', () => {
    const cells = calendarCells('2026-12', [], '2026-12-06');
    expect(cells.filter((c) => c.isToday).map((c) => c.day)).toEqual([6]);
  });

  it('has no today when today is in another month', () => {
    expect(calendarCells('2026-12', [], '2026-11-30').some((c) => c.isToday)).toBe(false);
  });

  it('shows the most pressing status of a day: overdue, then due, then paid', () => {
    const cells = calendarCells(
      '2026-12',
      [
        bill('2026-12-03', 'paid'),
        bill('2026-12-03', 'overdue'),
        bill('2026-12-10', 'paid'),
        bill('2026-12-10', 'due'),
        bill('2026-12-12', 'paid'),
      ],
      '2026-12-06',
    );
    const at = (day: number) => cells.find((c) => c.day === day)!;
    expect(at(3)).toMatchObject({ status: 'overdue', billCount: 2 });
    expect(at(10)).toMatchObject({ status: 'due', billCount: 2 });
    expect(at(12)).toMatchObject({ status: 'paid', billCount: 1 });
    expect(at(4)).toMatchObject({ status: null, billCount: 0 });
  });

  it('handles a month that fills exactly five weeks and one starting on Monday (June 2026)', () => {
    const cells = calendarCells('2026-06', [], '2026-06-01');
    expect(cells[0]!.day).toBe(1);
    expect(cells).toHaveLength(35);
  });
});
