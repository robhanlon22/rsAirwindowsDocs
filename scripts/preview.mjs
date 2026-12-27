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
