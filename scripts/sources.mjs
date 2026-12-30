import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { checkPin, checkPins, localPins, products, release, sourcePin } from './releases.mjs';

function check(bytes, name, expected) {
  const digest = createHash('sha256').update(bytes).digest('hex');
  assert.equal(digest, expected, 'Unexpected SHA-256 for ' + name);
}

export async function archive(key, pin) {
  checkPin(key, pin);
  const { build, sha256 } = pin;
  const repo = products[key];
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
  const versions = {};
  const pins = localPins();
  if (env.CI) {
    for (const key of Object.keys(products)) {
      const variable = key.toUpperCase() + '_SOURCE';
      assert(!env[variable], variable + ' is only for local previews');
    }
    assert(pins, 'CI requires sources.json from the release check');
  }
  if (pins) checkPins(pins, { allowLegacy: Boolean(env.PLUS_SOURCE) });
  for (const key of Object.keys(products)) {
    const variable = key.toUpperCase() + '_SOURCE';
    const local = env[variable];
    if (local) {
      versions[key] = 'local';
      roots[key] = resolve(local);
      console.log('Previewing', key, 'from', roots[key]);
      continue;
    }
    const repo = products[key];
    versions[key] = pins ? pins[key] : sourcePin(repo, await release(repo));
    const file = await archive(key, versions[key]);
    // Rustdoc includes these path components in its generated Source links.
    // Keep them visible to the GitHub Pages uploader.
    const root = resolve('build/sources', key);
    rmSync(root, { recursive: true, force: true });
    mkdirSync(root, { recursive: true });
    execFileSync('tar', ['-xzf', file, '--strip-components', '1', '-C', root]);
    roots[key] = root;
  }
  return { roots, versions };
}
