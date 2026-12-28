import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { blocks, guide } from '../src/lib/guides.ts';
import { checkPreview, galacticHeight } from './preview.mjs';

// A product PR supplies only Markdown and screenshots. It never overrides
// the release pins used to build and publish the complete site.
export function checkGuides(product, directory) {
  assert(['suite', 'consolidated', 'meter'].includes(product), 'Unknown product');
  const pages = ['start', 'developers', 'rack'];
  if (product === 'meter') pages.push('index');
  for (const page of pages) {
    const { title, body, after } = guide(product, page, directory);
    if (page === 'index') assert.equal(title, 'rsMeter');
    for (const section of [body, ...Object.values(after)]) blocks(section, product);
  }

  const images = new Set();
  if (product === 'meter') checkPreview(join(directory, 'rsMeter.png'), 2560, 1440, images);
  if (product === 'consolidated') {
    const screens = join(directory, 'screens');
    const files = readdirSync(screens);
    assert(files.includes('Galactic.png'), 'Missing Galactic preview');
    for (const file of files) {
      const path = join(screens, file);
      checkPreview(path, 1200, file === 'Galactic.png' ? galacticHeight(path) : 750, images);
    }
  }
}

if (import.meta.main) {
  const [product, directory] = process.argv.slice(2);
  checkGuides(product, directory);
  console.log('Verified guides and screenshots for', product);
}
