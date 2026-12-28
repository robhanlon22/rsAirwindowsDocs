import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export function checkPreview(path, width, height, images) {
  const png = readFileSync(path);
  assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a', 'Expected a PNG at ' + path);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [width, height], path);
  const digest = createHash('sha256').update(png).digest('hex');
  assert(!images.has(digest), 'Duplicate editor preview ' + path);
  images.add(digest);
}

// Both appearances must show the same window, whether the selected release
// opens at the full height or with just the controls visible.
export function galacticHeight(path) {
  const height = readFileSync(path).readUInt32BE(20);
  assert(height === 500 || height === 750, 'Unexpected Galactic preview size at ' + path);
  return height;
}
