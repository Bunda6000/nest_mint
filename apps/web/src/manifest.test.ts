import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createMemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { routes } from './routes';

const publicDir = resolve(__dirname, '../public');
const manifest = JSON.parse(readFileSync(resolve(publicDir, 'manifest.webmanifest'), 'utf8')) as {
  shortcuts?: { name: string; url: string; icons: { src: string }[] }[];
};

describe('app icon shortcuts', () => {
  it('offers Scan a bill, which opens the same screen as the camera button', () => {
    const scan = manifest.shortcuts?.find((s) => s.name === 'Scan a bill');
    expect(scan?.url).toBe('/bills/scan');
    const router = createMemoryRouter(routes, { initialEntries: [scan!.url] });
    expect(router.state.matches.at(-1)?.route.path).toBe('/bills/scan');
  });

  it('points every shortcut icon at a file that exists', () => {
    for (const shortcut of manifest.shortcuts ?? []) {
      for (const icon of shortcut.icons) {
        expect(existsSync(resolve(publicDir, `.${icon.src}`))).toBe(true);
      }
    }
  });
});
