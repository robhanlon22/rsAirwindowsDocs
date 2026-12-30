// Maintainer and CI checks. Readers can build with public downloads and SHA-256 alone.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { archive } from './sources.mjs';
import {
  checkPins,
  latestPins,
  localPins,
  products,
  release,
  sourcePin,
  writePins,
} from './releases.mjs';

async function verify(key, pin) {
  const file = await archive(key, pin);
  execFileSync(
    'gh',
    ['release', 'verify-asset', 'v' + pin.build, file, '--repo', 'robhanlon22/' + products[key]],
    { stdio: 'inherit' }
  );
}

const [key, number] = process.argv.slice(2);
const check = process.argv.length === 3 && key === '--verify';
assert(
  check || (process.argv.length === 4 && Object.hasOwn(products, key) && /^[1-9]\d*$/.test(number)),
  'Usage: npm run pin -- ' + Object.keys(products).join('|') + ' BUILD'
);
const pins = localPins() ?? (await latestPins());
if (!check) {
  const repo = products[key];
  pins[key] = sourcePin(repo, await release(repo, 'v' + number));
}
checkPins(pins);
for (const product of Object.keys(products)) await verify(product, pins[product]);
if (!check) {
  writePins(pins);
  console.log('Pinned local preview to', pins);
}
