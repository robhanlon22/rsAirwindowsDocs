import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import { checkPins, latestPins, products, release, releaseNumber, writePins } from './releases.mjs';

// One manual revision can cover many product releases. Only a change to
// the inputs or the templates needs a new immutable archive.
export function nextTag(previous, commit, pins, published) {
  const number = releaseNumber(previous);
  checkPins(pins);
  let changed = previous.target_commitish !== commit || published === null;
  if (published !== null) {
    checkPins(published, { allowLegacy: true });
    for (const key of Object.keys(products)) {
      if (!Object.hasOwn(published, key)) {
        // The first Plus release adds a pin. Still check every existing product.
        changed = true;
        continue;
      }
      const old = published[key];
      const next = pins[key];
      assert(next.build >= old.build, 'Refusing to roll back ' + key);
      if (next.build === old.build) {
        assert.equal(next.sha256, old.sha256, 'Digest changed for ' + key);
      } else {
        changed = true;
      }
    }
  }
  return changed ? 'v' + (number + 1) : '';
}

async function publishedPins(previous) {
  const asset = previous.assets.find((item) => item.name === 'sources.json');
  if (!asset) return null;
  const url = `https://github.com/robhanlon22/rsAirwindowsDocs/releases/download/${previous.tag_name}/sources.json`;
  const response = await fetch(url);
  assert(response.ok, url + ': HTTP ' + response.status);
  const bytes = await response.bytes();
  assert.equal('sha256:' + createHash('sha256').update(bytes).digest('hex'), asset.digest);
  const pins = JSON.parse(new TextDecoder().decode(bytes));
  assert(pins, 'Empty published sources.json');
  return pins;
}

if (import.meta.main) {
  const pins = await latestPins();
  const review = process.env.GITHUB_EVENT_NAME === 'pull_request';
  let tag = '';
  if (!review) {
    const previous = await release('rsAirwindowsDocs');
    tag = nextTag(previous, process.env.GITHUB_SHA, pins, await publishedPins(previous));
  }
  const build = review || Boolean(tag);
  if (build) writePins(pins);
  console.log(review ? 'Testing the latest sources' : tag || 'Manual is current', pins);
  appendFileSync(process.env.GITHUB_OUTPUT, `build=${build}\ntag=${tag}\n`);
}
