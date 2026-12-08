import { describe, expect, it } from 'vitest';
import { findPaper } from './paper';

/** A dark photo with a bright rectangle of "paper" (and some dark text marks on it). */
function photo(width: number, height: number, box: [number, number, number, number]) {
  const grey = new Float32Array(width * height).fill(40);
  const [x0, y0, x1, y1] = box;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) grey[y * width + x] = y % 6 < 2 ? 120 : 230;
  }
  return grey;
}

describe('findPaper', () => {
  it('finds a strip of paper on a dark table, with a little margin', () => {
    const area = findPaper(photo(100, 200, [40, 20, 70, 180]), 100, 200)!;
    expect(area.x0).toBeLessThan(0.4);
    expect(area.x0).toBeGreaterThan(0.3);
    expect(area.x1).toBeGreaterThan(0.7);
    expect(area.x1).toBeLessThan(0.8);
    expect(area.y0).toBeLessThan(0.1);
    expect(area.y1).toBeGreaterThan(0.9);
  });

  it('leaves a photo that is nearly all paper alone', () => {
    expect(findPaper(photo(100, 100, [2, 2, 98, 98]), 100, 100)).toBeNull();
  });

  it('finds nothing in an evenly dark photo', () => {
    expect(findPaper(new Float32Array(50 * 50).fill(30), 50, 50)).toBeNull();
  });
});
