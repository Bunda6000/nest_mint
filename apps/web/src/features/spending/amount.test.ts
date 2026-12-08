import { describe, expect, it } from 'vitest';
import { editableAmount, parseAmount } from './amount';

describe('parseAmount', () => {
  it.each([
    ['450', 45_000],
    ['  450  ', 45_000],
    ['1250', 125_000],
    ['1,250', 125_000],
    ['1.250', 125_000],
    ['1 250', 125_000],
    ['1,250,000', 125_000_000],
    ['1.250.000', 125_000_000],
    ['12.5', 1_250],
    ['12,5', 1_250],
    ['12.50', 1_250],
    ['0.99', 99],
    ['.5', 50],
    ['1,250.50', 125_050],
    ['1.250,50', 125_050],
    ['1 250,05', 125_005],
    ['12.', 1_200],
    ['007', 700],
    ['0', 0],
  ])('reads %j as %d hundredths', (text, value) => {
    expect(parseAmount(text)).toEqual({ status: 'ok', value });
  });

  it('treats a blank box as empty', () => {
    expect(parseAmount('')).toEqual({ status: 'empty' });
    expect(parseAmount('   ')).toEqual({ status: 'empty' });
  });

  it.each(['abc', '12 euros', '-5', '1e3', '€5', '5-', '1.2345', '1,2,3', '1.5,2', '..'])(
    'refuses %j and asks for digits',
    (text) => {
      expect(parseAmount(text)).toEqual({
        status: 'invalid',
        message: 'Use digits only, for example 1250.50',
      });
    },
  );
});

describe('editableAmount', () => {
  it.each([
    [125_000, '1250'],
    [125_050, '1250.50'],
    [5, '0.05'],
    [0, '0'],
    [-125_050, '-1250.50'],
  ])('writes %d as %j', (minor, text) => {
    expect(editableAmount(minor)).toBe(text);
  });

  it('round-trips through parseAmount', () => {
    for (const minor of [1, 99, 100, 101, 12_345, 99_999_999]) {
      expect(parseAmount(editableAmount(minor))).toEqual({ status: 'ok', value: minor });
    }
  });
});
