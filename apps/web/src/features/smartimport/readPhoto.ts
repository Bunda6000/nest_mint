/** Longest side the photo is scaled to before reading: sharp enough for small print, small enough to be quick. */
const MAX_SIDE = 2000;
/** The side used to tell which way up the photo is: only the amount of readable text matters there. */
const PROBE_SIDE = 1400;
/** Below this, a pass found hardly any readable words. */
const MIN_SCORE = 600;

async function load(file: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return await createImageBitmap(file);
  }
}

/** The photo as grey, contrast-stretched pixels on a canvas, turned `quarter` × 90° clockwise. */
function draw(bitmap: ImageBitmap, side: number, quarter: number): HTMLCanvasElement {
  const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const turned = quarter % 2 === 1;
  const canvas = document.createElement('canvas');
  canvas.width = turned ? h : w;
  canvas.height = turned ? w : h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((quarter * Math.PI) / 2);
  ctx.drawImage(bitmap, -w / 2, -h / 2, w, h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = image.data;
  const { width, height } = canvas;
  const grey = new Float32Array(width * height);
  for (let i = 0; i < grey.length; i++) {
    grey[i] = (px[i * 4]! * 299 + px[i * 4 + 1]! * 587 + px[i * 4 + 2]! * 114) / 1000;
  }
  // Adaptive black and white: a pixel is ink when clearly darker than its surroundings. Printed
  // letters pass; the soft grain of a table under the receipt does not.
  const radius = Math.max(8, Math.round(Math.max(width, height) / 80));
  const stride = width + 1;
  const sums = new Float64Array(stride * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += grey[y * width + x]!;
      sums[(y + 1) * stride + x + 1] = sums[y * stride + x + 1]! + row;
    }
  }
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(height, y + radius + 1);
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(width, x + radius + 1);
      const sum =
        sums[y1 * stride + x1]! -
        sums[y0 * stride + x1]! -
        sums[y1 * stride + x0]! +
        sums[y0 * stride + x0]!;
      const mean = sum / ((x1 - x0) * (y1 - y0));
      const v = grey[y * width + x]! < mean * 0.82 ? 0 : 255;
      const i = (y * width + x) * 4;
      px[i] = px[i + 1] = px[i + 2] = v;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

/**
 * Which way the lines of text run, from the photo alone. Text lines make the edge strength jump up
 * and down from row to row (when horizontal) or from column to column (when vertical).
 */
function textRunsVertically(bitmap: ImageBitmap): boolean {
  const canvas = draw(bitmap, 480, 0);
  const { width, height } = canvas;
  const { data } = canvas
    .getContext('2d', { willReadFrequently: true })!
    .getImageData(0, 0, width, height);
  const rows = new Float64Array(height);
  const cols = new Float64Array(width);
  for (let y = 1; y < height; y++) {
    for (let x = 1; x < width; x++) {
      const i = (y * width + x) * 4;
      const dx = Math.abs(data[i]! - data[i - 4]!);
      const dy = Math.abs(data[i]! - data[i - width * 4]!);
      // Vertical strokes (dx) fill the rows of horizontal text; so a row/column rhythm shows in both.
      rows[y]! += dy;
      cols[x]! += dx;
    }
  }
  const spread = (values: Float64Array) => {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length;
    return Math.sqrt(variance) / (mean || 1);
  };
  // Measured on real receipts: upright ones swing more across columns than down rows.
  return spread(rows) > spread(cols);
}

interface Worker {
  recognize(image: HTMLCanvasElement): Promise<{ data: { text: string; confidence: number } }>;
  terminate(): Promise<unknown>;
}

/** How much readable text a pass found: upright photos give many confident words, sideways ones few. */
function score(text: string, confidence: number): number {
  const words = text.match(/\p{L}{3,}/gu)?.length ?? 0;
  return words * confidence;
}

/**
 * Reads the text of a bill photo on this device. Phones often hand over a photo lying on its side,
 * so the direction of the text lines is measured first, then the two turns that fit are tried and the better one is read at full size.
 */
export async function readPhoto(file: Blob): Promise<string> {
  const { createWorker } = (await import('tesseract.js')).default;
  const worker = (await createWorker('mkd+eng')) as unknown as Worker;
  try {
    const bitmap = await load(file);
    let best = 0;
    let bestScore = -1;
    // Only the two turns that put the lines level are tried; they differ by upside-down.
    const likely = textRunsVertically(bitmap) ? [1, 3] : [0, 2];
    const unlikely = [0, 1, 2, 3].filter((q) => !likely.includes(q));
    const tryTurns = async (turns: number[]) => {
      for (const quarter of turns) {
        const { data } = await worker.recognize(draw(bitmap, PROBE_SIDE, quarter));
        const s = score(data.text, data.confidence);
        if (s > bestScore) {
          bestScore = s;
          best = quarter;
        }
      }
    };
    await tryTurns(likely);
    // Little readable text: the line direction guess was probably wrong, so try the other turns too.
    if (bestScore < MIN_SCORE) await tryTurns(unlikely);
    const { data } = await worker.recognize(draw(bitmap, MAX_SIDE, best));
    bitmap.close();
    return data.text;
  } finally {
    void worker.terminate();
  }
}
