/** Longest side the photo is scaled to before reading: sharp enough for small print, small enough to be quick. */
const MAX_SIDE = 2000;
/** The side used to tell which way up the photo is: only the amount of readable text matters there. */
const PROBE_SIDE = 900;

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
  const histogram = new Uint32Array(256);
  for (let i = 0; i < px.length; i += 4) {
    const grey = (px[i]! * 299 + px[i + 1]! * 587 + px[i + 2]! * 114) / 1000;
    px[i] = grey;
    histogram[Math.round(grey)]!++;
  }
  // Stretch between the 2nd and 98th percentile so a dim or shadowed receipt gets full contrast.
  const total = px.length / 4;
  let low = 0;
  let high = 255;
  for (let sum = 0; low < 255 && (sum += histogram[low]!) < total * 0.02; low++);
  for (let sum = 0; high > 0 && (sum += histogram[high]!) < total * 0.02; high--);
  const range = Math.max(high - low, 1);
  for (let i = 0; i < px.length; i += 4) {
    const v = Math.max(0, Math.min(255, ((px[i]! - low) * 255) / range));
    px[i] = px[i + 1] = px[i + 2] = v;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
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
 * so each of the four turns is tried quickly, and only the best one is read at full size.
 */
export async function readPhoto(file: Blob): Promise<string> {
  const { createWorker } = (await import('tesseract.js')).default;
  const worker = (await createWorker('mkd+eng')) as unknown as Worker;
  try {
    const bitmap = await load(file);
    let best = 0;
    let bestScore = -1;
    for (let quarter = 0; quarter < 4; quarter++) {
      const { data } = await worker.recognize(draw(bitmap, PROBE_SIDE, quarter));
      const s = score(data.text, data.confidence);
      if (s > bestScore) {
        bestScore = s;
        best = quarter;
      }
    }
    const { data } = await worker.recognize(draw(bitmap, MAX_SIDE, best));
    bitmap.close();
    return data.text;
  } finally {
    void worker.terminate();
  }
}
