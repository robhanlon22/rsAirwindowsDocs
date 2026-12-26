// Maintainer and CI checks. Readers can build with public downloads and SHA-256 alone.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { archive, pins, products } from './sources.mjs';

async function verify(key, pin) {
  const file = await archive(key, pin);
  execFileSync(
    'gh',
    ['release', 'verify-asset', 'v' + pin.build, file, '--repo', 'robhanlon22/' + products[key]],
    { stdio: 'inherit' }
  );
}

if (process.argv.length === 3 && process.argv[2] === '--verify') {
  for (const key of Object.keys(products)) await verify(key, pins[key]);
} else {
  const [key, number] = process.argv.slice(2);
  assert(
    process.argv.length === 4 && Object.hasOwn(products, key) && /^[1-9]\d*$/.test(number),
    'Usage: npm run pin -- suite|consolidated|meter BUILD'
  );
  const name = products[key];
  const tag = 'v' + number;
  const repo = 'robhanlon22/' + name;
  const json = execFileSync('gh', [
    'release',
    'view',
    tag,
    '--repo',
    repo,
    '--json',
    'assets,isDraft,isPrerelease,isImmutable',
  ]);
  const release = JSON.parse(json);
  assert(
    release.isImmutable && !release.isDraft && !release.isPrerelease,
    'Expected a published immutable release'
  );
  const asset = release.assets.find((a) => a.name === `${name}-${number}.tar.gz`);
  assert(asset?.digest?.startsWith('sha256:'), 'Missing numbered source archive or digest');
  const pin = { build: Number(number), sha256: asset.digest.slice(7) };

  await verify(key, pin);
  pins[key] = pin;
  writeFileSync('sources.json', JSON.stringify(pins, null, 2) + '\n');
  console.log('Pinned', repo, tag);
}
