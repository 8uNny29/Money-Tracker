import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOTS = ['src', 'app'];
const SOURCE_EXT = /\.(tsx?|jsx?)$/;

function listSources(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry.startsWith('.')) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      listSources(full, out);
    } else if (SOURCE_EXT.test(entry)) {
      out.push(full);
    }
  }
  return out;
}

function readAll(): { file: string; source: string }[] {
  return ROOTS.flatMap((root) =>
    listSources(root).map((file) => ({ file, source: readFileSync(file, 'utf8') }))
  );
}

test('never cssInterop Reanimated components', () => {
  const offenders = readAll()
    .filter(({ source }) => /\bcssInterop\s*\(/.test(source))
    .map(({ file }) => file);

  assert.deepEqual(
    offenders,
    [],
    'cssInterop on Reanimated components breaks native styling; style Animated.* via inline style only'
  );
});

test('Animated.* elements never take className', () => {
  const offenders: string[] = [];
  const pattern = /<Animated\.[A-Za-z]+\b[^>]*?className\s*=/gs;

  for (const { file, source } of readAll()) {
    const matches = source.match(pattern);
    if (matches) {
      offenders.push(`${file}: ${matches[0].replace(/\s+/g, ' ').slice(0, 120)}`);
    }
  }

  assert.deepEqual(
    offenders,
    [],
    'className on Animated.* is merged into the animated style object on native and dropped by Reanimated'
  );
});
