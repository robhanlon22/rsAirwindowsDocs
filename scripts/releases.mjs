// Discover public source archives without granting the products access to each other.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { names as products } from '../src/lib/products.ts';

export { products };
const lock = new URL('../sources.json', import.meta.url);

export function releaseNumber(release) {
  const tag = release.tag_name;
  assert(
    release.immutable === true && release.draft === false && release.prerelease === false,
    'Expected a published immutable release: ' + tag
  );
  assert(
    /^v[1-9]\d*$/.test(tag) && Number.isSafeInteger(Number(tag.slice(1))),
    'Expected a numbered release: ' + tag
  );
  return Number(tag.slice(1));
}

export async function release(repo, tag = 'latest') {
  assert(Object.values(products).includes(repo) || repo === 'rsAirwindowsDocs');
  assert(tag === 'latest' || /^v[1-9]\d*$/.test(tag));
  const path = tag === 'latest' ? tag : 'tags/' + tag;
  const url = `https://api.github.com/repos/robhanlon22/${repo}/releases/${path}`;
  const token = process.env.GH_TOKEN;
  const response = await fetch(url, {
    headers: token ? { Authorization: 'Bearer ' + token } : {},
    redirect: 'error',
  });
  assert(response.ok, url + ': HTTP ' + response.status);
  const data = await response.json();
  releaseNumber(data);
  if (tag !== 'latest') assert.equal(data.tag_name, tag);
  return data;
}

export function sourcePin(repo, data) {
  const build = releaseNumber(data);
  const name = `${repo}-${build}.tar.gz`;
  const asset = data.assets.find((item) => item.name === name);
  assert(
    asset?.state === 'uploaded' && asset.size > 0 && /^sha256:[a-f0-9]{64}$/.test(asset.digest),
    'Missing source archive or digest: ' + name
  );
  return { build, sha256: asset.digest.slice(7) };
}

export async function latestPins() {
  return Object.fromEntries(
    await Promise.all(
      Object.entries(products).map(async ([key, repo]) => [
        key,
        sourcePin(repo, await release(repo)),
      ])
    )
  );
}

export function checkPin(key, pin) {
  assert(Object.hasOwn(products, key), 'Unknown product ' + key);
  assert(
    Number.isSafeInteger(pin?.build) &&
      pin.build > 0 &&
      typeof pin.sha256 === 'string' &&
      /^[a-f0-9]{64}$/.test(pin.sha256),
    'Expected a numbered source and SHA-256 for ' + key
  );
}

// Manuals released before Plus have exactly the other three pins.
export function checkPins(pins, { allowLegacy = false } = {}) {
  assert(pins && typeof pins === 'object' && !Array.isArray(pins), 'Expected source pins');
  for (const key of Object.keys(products)) {
    if (allowLegacy && key === 'plus' && !Object.hasOwn(pins, key)) continue;
    checkPin(key, pins[key]);
  }
  for (const key of Object.keys(pins)) {
    assert(Object.hasOwn(products, key), 'Unknown product ' + key);
  }
}

export function localPins() {
  return existsSync(lock) ? JSON.parse(readFileSync(lock, 'utf8')) : null;
}

export function writePins(pins) {
  checkPins(pins);
  writeFileSync(lock, JSON.stringify(pins, null, 2) + '\n');
}
