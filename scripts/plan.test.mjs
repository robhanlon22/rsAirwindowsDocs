import assert from 'node:assert/strict';
import test from 'node:test';
import { nextTag } from './plan.mjs';
import { latestPins, products, release, releaseNumber, sourcePin } from './releases.mjs';

const commit = 'a'.repeat(40);
const source = {
  tag_name: 'v41',
  target_commitish: commit,
  immutable: true,
  draft: false,
  prerelease: false,
  assets: [
    { name: 'rsMeter-41.tar.gz', state: 'uploaded', size: 120, digest: 'sha256:' + '1'.repeat(64) },
  ],
};
const productsNow = Object.fromEntries(
  Object.keys(products).map((key) => [key, sourcePin(products.meter, source)])
);

test('accept only numbered, published, immutable source archives with a SHA-256', () => {
  assert.equal(releaseNumber(source), 41);
  assert.deepEqual(sourcePin(products.meter, source), { build: 41, sha256: '1'.repeat(64) });
  for (const change of [
    { tag_name: 'latest' },
    { tag_name: 'v0' },
    { draft: true },
    { prerelease: true },
    { immutable: false },
  ]) {
    assert.throws(() => releaseNumber({ ...source, ...change }));
  }
  for (const change of [
    { name: 'rsMeter-40.tar.gz' },
    { state: 'open' },
    { size: 0 },
    { digest: 'sha256:11' },
  ]) {
    const assets = [{ ...source.assets[0], ...change }];
    assert.throws(() => sourcePin(products.meter, { ...source, assets }), /Missing source archive/);
  }
});

test('skip unchanged polls and publish a new manual for a template change or first snapshot', () => {
  assert.equal(nextTag(source, commit, productsNow, productsNow), '');
  assert.equal(nextTag(source, 'b'.repeat(40), productsNow, productsNow), 'v42');
  assert.equal(nextTag(source, commit, productsNow, null), 'v42');
});

test('resolve the latest Plus source independently and by release number', async (t) => {
  const repo = 'rsAirwindowsPlus';
  const urls = new Set();
  t.mock.method(globalThis, 'fetch', async (url) => {
    urls.add(url);
    const name = new URL(url).pathname.split('/')[3];
    const build = name === repo ? 5 : 41;
    const asset = { ...source.assets[0], name: `${name}-${build}.tar.gz` };
    return Response.json({ ...source, tag_name: 'v' + build, assets: [asset] });
  });
  const pins = await latestPins();
  const plus = { build: 5, sha256: '1'.repeat(64) };
  assert.deepEqual(pins, { ...productsNow, plus });
  assert.equal(urls.size, 4);
  const base = 'https://api.github.com/repos/robhanlon22/rsAirwindowsPlus/releases/';
  assert(urls.has(base + 'latest'));
  assert.deepEqual(sourcePin(repo, await release(repo, 'v5')), plus);
  assert(urls.has(base + 'tags/v5'));
});

test('add Plus to a three-product release without skipping the previous pins', () => {
  const legacy = structuredClone(productsNow);
  delete legacy.plus;
  const pins = { ...legacy, plus: { build: 5, sha256: '2'.repeat(64) } };
  assert.equal(nextTag(source, commit, pins, legacy), 'v42');
  assert.equal(nextTag({ ...source, tag_name: 'v42' }, commit, pins, pins), '');
  assert.throws(() => nextTag(source, commit, legacy, pins), /SHA-256 for plus/);
  for (const key of Object.keys(legacy)) {
    const changed = structuredClone(pins);
    changed[key].build--;
    assert.throws(() => nextTag(source, commit, changed, legacy), /roll back/);
    changed[key].build++;
    changed[key].sha256 = '3'.repeat(64);
    assert.throws(() => nextTag(source, commit, changed, legacy), /Digest changed/);
    const incomplete = { ...legacy };
    delete incomplete[key];
    assert.throws(() => nextTag(source, commit, pins, incomplete), /SHA-256/);
  }
});

test('a missing legacy Plus pin is different from an invalid pin', () => {
  for (const plus of [null, 'local', { build: 5 }, { build: 5, sha256: ['1'.repeat(64)] }]) {
    const broken = { ...productsNow, plus };
    assert.throws(() => nextTag(source, commit, productsNow, broken), /SHA-256 for plus/);
    assert.throws(() => nextTag(source, commit, broken, null), /SHA-256 for plus/);
  }
});

for (const key of Object.keys(products)) {
  test('a new ' + key + ' build alone publishes once', () => {
    const changed = { ...productsNow, [key]: { build: 42, sha256: '2'.repeat(64) } };
    assert.equal(nextTag(source, commit, changed, productsNow), 'v42');
    assert.equal(nextTag({ ...source, tag_name: 'v42' }, commit, changed, changed), '');
  });
  test('reject a rollback or replaced archive for ' + key, () => {
    const changed = structuredClone(productsNow);
    changed[key].build--;
    assert.throws(() => nextTag(source, commit, changed, productsNow), /roll back/);
    changed[key].build++;
    changed[key].sha256 = '2'.repeat(64);
    assert.throws(() => nextTag(source, commit, changed, productsNow), /Digest changed/);
  });
}

test('combine simultaneous releases but stop on a rollback or a replaced archive', () => {
  const changed = structuredClone(productsNow);
  changed.suite.build++;
  changed.meter.build++;
  assert.equal(nextTag(source, commit, changed, productsNow), 'v42');
  changed.consolidated.build--;
  assert.throws(() => nextTag(source, commit, changed, productsNow), /roll back consolidated/);
  changed.consolidated.build++;
  changed.consolidated.sha256 = '3'.repeat(64);
  assert.throws(
    () => nextTag(source, commit, changed, productsNow),
    /Digest changed for consolidated/
  );
});
