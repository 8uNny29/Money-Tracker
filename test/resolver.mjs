import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export async function resolve(specifier, context, nextResolve) {
  const isRelative = specifier.startsWith('./') || specifier.startsWith('../');
  const hasExtension = /\.[cm]?[jt]sx?$/.test(specifier);

  if (isRelative && !hasExtension) {
    const base = new URL(specifier, context.parentURL);
    for (const candidate of ['.ts', '.tsx', '/index.ts']) {
      const url = new URL(base.href + candidate);
      if (existsSync(fileURLToPath(url))) {
        // Do not force a format: node must keep its TypeScript transform for .ts.
        return { url: url.href, shortCircuit: true };
      }
    }
  }

  return nextResolve(specifier, context);
}
