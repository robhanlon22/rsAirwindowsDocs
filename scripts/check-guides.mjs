import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { blocks, guide } from '../src/lib/guides.ts';
import { guidePages, names } from '../src/lib/products.ts';
import { checkPreview, galacticHeight } from './preview.mjs';

// A product PR supplies only Markdown and screenshots. It never overrides
// the release pins used to build and publish the complete site.
export function checkGuides(product, directory) {
  assert(Object.hasOwn(guidePages, product), 'Unknown product');
  for (const page of guidePages[product]) {
    const { title, body, after } = guide(product, page, directory);
    if (page === 'index') assert.equal(title, names[product]);
    const content = [body, ...Object.values(after)].flatMap((section) => blocks(section, product));
    if (product === 'plus' && page === 'index') {
      // Effect pages link directly to these sections of the Plus guide.
      const headings = content.map((part) => part.html?.match(/^<h[23] id="([a-z0-9-]+)">/)?.[1]);
      for (const id of ['download', 'install', 'consolidated', 'lv2']) {
        assert(headings.includes(id), 'Missing Plus heading #' + id);
      }
    }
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
