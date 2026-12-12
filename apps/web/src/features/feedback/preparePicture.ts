import { FEEDBACK_ATTACHMENT_MAX_BYTES } from '@pennypeak/shared';

/** Longest side to try, biggest first: a screenshot stays readable down to the last one. */
const SIDES = [1600, 1280, 1024, 800];
const QUALITIES = [0.85, 0.7, 0.55];

async function load(file: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return await createImageBitmap(file);
  }
}

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
}

function base64Of(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * Turns a picked photo or screenshot into a JPEG small enough to send, as base64. Drawing it onto a
 * canvas also drops hidden data such as the place a photo was taken. Throws when the file is not
 * a picture the browser can read.
 */
export async function preparePicture(file: Blob): Promise<string> {
  const bitmap = await load(file);
  try {
    for (const side of SIDES) {
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('No canvas');
      // JPEG has no transparency: a transparent PNG would turn black without this.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const quality of QUALITIES) {
        const blob = await toJpeg(canvas, quality);
        if (blob && blob.size <= FEEDBACK_ATTACHMENT_MAX_BYTES) return await base64Of(blob);
      }
    }
  } finally {
    bitmap.close();
  }
  throw new Error('Picture too large');
}
