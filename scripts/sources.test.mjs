import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { products } from './releases.mjs';
import { archive, sources } from './sources.mjs';

test('reject a corrupted cache entry before extraction', async (t) => {
  const previous = process.cwd();
  const temp = mkdtempSync(join(tmpdir(), 'manual-'));
  t.after(() => {
    process.chdir(previous);
    rmSync(temp, { recursive: true, force: true });
  });
  process.chdir(temp);
  mkdirSync('.cache/archives', { recursive: true });
  const sha256 = createHash('sha256').update('fixture').digest('hex');
  for (const [key, name] of Object.entries(products)) {
    const file = resolve('.cache/archives', name + '-42.tar.gz');
    writeFileSync(file, 'fixture');
    assert.equal(await archive(key, { build: 42, sha256 }), file);
    writeFileSync(file, 'changed');
    await assert.rejects(archive(key, { build: 42, sha256 }), /Unexpected SHA-256/);
  }
});

test('CI cannot replace a release with a local directory', async () => {
  for (const key of Object.keys(products)) {
    const variable = key.toUpperCase() + '_SOURCE';
    await assert.rejects(
      sources({ CI: 'true', [variable]: '.' }),
      new RegExp(variable + ' is only for local previews')
    );
  }
});

test('local Plus preview uses its own checkout and marks its source as local', async () => {
  const { roots, versions } = await sources({
    SUITE_SOURCE: './suite',
    CONSOLIDATED_SOURCE: './consolidated',
    METER_SOURCE: './meter',
    PLUS_SOURCE: './plus',
  });
  assert.equal(roots.plus, resolve('plus'));
  assert.equal(versions.plus, 'local');
  assert.equal(new Set(Object.values(roots)).size, 4);
});

test('require a numbered Plus build and valid digest before fetching anything', async () => {
  await assert.rejects(archive('plus', { build: 5, sha256: 'bad' }), /SHA-256 for plus/);
  await assert.rejects(archive('plus', { build: 0, sha256: 'a'.repeat(64) }), /SHA-256 for plus/);
});
