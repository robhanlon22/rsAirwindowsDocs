import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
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
  const file = join(process.cwd(), '.cache/archives/rsMeter-42.tar.gz');
  const sha256 = createHash('sha256').update('fixture').digest('hex');
  writeFileSync(file, 'fixture');
  assert.equal(await archive('meter', { build: 42, sha256 }), file);
  writeFileSync(file, 'changed');
  await assert.rejects(archive('meter', { build: 42, sha256 }), /Unexpected SHA-256/);
});

test('CI cannot replace a release with a local directory', async () => {
  await assert.rejects(
    sources({ CI: 'true', SUITE_SOURCE: '.' }),
    /SUITE_SOURCE is only for local previews/
  );
});
