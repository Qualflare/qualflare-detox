import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The oldest version of each library we accept in our own development and test
// install, one per major line. None of these are part of the published package.
const floors: Record<string, string[]> = {
  'cross-spawn': ['7.1.1'],
  'shell-quote': ['1.11.0'],
  'source-map-js': ['1.2.2'],
  tinypool: ['2.1.2'],
  vite: ['7.3.8'],
  vitest: ['4.1.11'],
  ws: ['7.5.14', '8.23.0'],
};

const lock = JSON.parse(
  readFileSync(new URL('../../package-lock.json', import.meta.url), 'utf8'),
) as { packages: Record<string, { version: string }> };

const parts = (version: string) => version.split('.').map((n) => parseInt(n, 10));

const isOlder = (version: string, floor: string) => {
  const [a, b] = [parts(version), parts(floor)];
  const i = a.findIndex((n, k) => n !== b[k]);
  return i >= 0 && a[i]! < b[i]!;
};

describe('package-lock.json', () => {
  it.each(Object.entries(floors))('locks no flawed copy of %s', (name, accepted) => {
    const flawed = Object.entries(lock.packages)
      .filter(([path]) => path.endsWith(`node_modules/${name}`))
      .filter(([, { version }]) => {
        const floor = accepted.find((f) => parts(f)[0] === parts(version)[0]);
        // A major line newer than every floor is fine; an older one is not.
        return floor ? isOlder(version, floor) : isOlder(version, accepted[0]!);
      })
      .map(([path, { version }]) => `${path}@${version}`);
    expect(flawed).toEqual([]);
  });
});
