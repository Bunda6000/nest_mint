import { describe, expect, it } from 'vitest';
import { parseBudgetGrid } from './budget-sheet.js';
import { sampleGrid } from './budget-sheet.test-data.js';

describe('parseBudgetGrid', () => {
  const parsed = parseBudgetGrid(sampleGrid(), 2025);

  it('reads income lines by month, leaving empty cells out', () => {
    expect(parsed.income.map((l) => [l.name, l.totalMinor])).toEqual([
      ['Плата', 38_126_400],
      ['Друго', 1_922_000],
    ]);
    expect(parsed.income[0]!.amountsMinor).toEqual({
      '2025-01': 12_708_800,
      '2025-02': 12_708_800,
      '2025-03': 12_708_800,
    });
    expect(parsed.incomeTotalMinor).toBe(40_048_400);
  });

  it('reads expense lines with their block and skips labels with nothing entered', () => {
    expect(parsed.expenses.map((l) => [l.section, l.name, l.totalMinor])).toEqual([
      ['Банки', 'Станбен', 3_093_700],
      ['Банки', 'Кеш', 190_000],
      ['Транспорт', 'Гориво', 420_000],
    ]);
    expect(parsed.monthlyExpensesMinor).toEqual({ '2025-01': 2_153_700, '2025-03': 1_550_000 });
  });

  it('lists a blank month between filled ones and an error cell for review', () => {
    expect(parsed.anomalies).toEqual([
      expect.objectContaining({ kind: 'gap', lineKey: 'Банки|Станбен', month: '2025-02' }),
      expect.objectContaining({
        kind: 'error_cell',
        lineKey: 'Транспорт|Гориво',
        month: '2025-02',
      }),
    ]);
    expect(parsed.expenses.map((l) => l.key)).toEqual([
      'Банки|Станбен',
      'Банки|Кеш',
      'Транспорт|Гориво',
    ]);
  });

  it('flags a negative amount instead of importing it', () => {
    const grid = sampleGrid().map((row) => [...row]);
    grid[11]![2] = -5; // Кеш, January
    const result = parseBudgetGrid(grid, 2025);
    expect(result.anomalies).toContainEqual(expect.objectContaining({ kind: 'negative' }));
    expect(result.expenses.find((l) => l.name === 'Кеш')!.amountsMinor).toEqual({});
  });

  it('accepts the sheet totals when they match its lines', () => {
    expect(parsed.warnings).toEqual([]);
  });

  it('warns, without correcting, when a total row disagrees with its lines', () => {
    const grid = sampleGrid().map((row) => [...row]);
    grid[5]![2] = 999; // January income "Вкупно"
    const result = parseBudgetGrid(grid, 2025);
    expect(result.warnings).toEqual([
      "Прилив, 2025-01: the sheet's total is 999 but its lines add up to 146,308",
    ]);
    expect(result.incomeTotalMinor).toBe(40_048_400);
  });

  it('returns nothing for a sheet without month headers', () => {
    expect(parseBudgetGrid([['x', 'y']], 2025)).toMatchObject({ income: [], expenses: [] });
  });
});
