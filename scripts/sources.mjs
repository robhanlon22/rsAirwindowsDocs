import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { names as products } from '../src/lib/products.ts';

// Only these three release publishers supply inputs. The lock records the digest
// of the numbered tarball, which includes the stamped Rust package versions.
export { products };
export const pins = JSON.parse(readFileSync(new URL('../sources.json', import.meta.url), 'utf8'));

function check(bytes, name, expected) {
  const digest = createHash('sha256').update(bytes).digest('hex');
  assert.equal(digest, expected, 'Unexpected SHA-256 for ' + name);
}

export async function archive(key, { build, sha256 }) {
  const repo = products[key];
  assert(repo && Number.isSafeInteger(build) && build > 0 && /^[a-f0-9]{64}$/.test(sha256));
  const name = `${repo}-${build}.tar.gz`;
  const file = resolve('.cache/archives', name);
  if (existsSync(file)) {
    check(readFileSync(file), name, sha256);
  } else {
    const url = `https://github.com/robhanlon22/${repo}/releases/download/v${build}/${name}`;
    console.log('Fetching', url);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
    const bytes = await response.bytes();
    check(bytes, name, sha256);
    mkdirSync('.cache/archives', { recursive: true });
    writeFileSync(file, bytes);
  }
  return file;
}

export async function sources(env = process.env) {
  const roots = {};
  for (const key of Object.keys(products)) {
    const variable = key.toUpperCase() + '_SOURCE';
    const local = env[variable];
    if (local) {
      assert(!env.CI, variable + ' is only for local previews');
      roots[key] = resolve(local);
      console.log('Previewing', key, 'from', roots[key]);
      continue;
    }
    const file = await archive(key, pins[key]);
    // Rustdoc includes these path components in its generated Source links.
    // Keep them visible to the GitHub Pages uploader.
    const root = resolve('build/sources', key);
    rmSync(root, { recursive: true, force: true });
    mkdirSync(root, { recursive: true });
    execFileSync('tar', ['-xzf', file, '--strip-components', '1', '-C', root]);
    roots[key] = root;
  }
  return roots;
}
