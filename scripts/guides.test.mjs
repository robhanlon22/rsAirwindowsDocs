import assert from 'node:assert/strict';
import test from 'node:test';
import { blocks, sections } from '../src/lib/guides.ts';

test('place only exact, ordered section markers between guide paragraphs', () => {
  const split = (...items) => sections(items, ['patch', 'credits'], 'meter/rack.md');
  const patch = '<!-- patch -->';
  const credits = '<!-- credits -->';
  assert.deepEqual(split('One', 'Two', patch, 'Patch', credits, 'Credit'), {
    body: 'One\n\nTwo',
    after: { patch: 'Patch', credits: 'Credit' },
  });
  assert.throws(() => split('<!-- patch\n-->', credits), /Unexpected section/);
  assert.throws(() => split(patch), /Missing shared section/);
  assert.throws(() => split(credits, patch), /Unexpected section/);
  assert.throws(() => split(patch, patch, credits), /Unexpected section/);
  assert.throws(() => split(patch, credits, '<!-- other -->'), /Unexpected section/);
});

test('keep the product and anchor when previewing a shared effect', () => {
  const [link, command] = blocks(
    '[Gain](https://robhanlon22.github.io/rsAirwindows/plugins/purestgain/?product=consolidated#controls)\n\n' +
      '```sh\ncargo xtask package\ncargo xtask verify --gui\n```',
    'consolidated'
  );
  assert.match(
    link.html,
    /href="\/rsAirwindows\/plugins\/purestgain\/\?product=consolidated#controls"/
  );
  assert.equal(command.command, 'cargo xtask package\ncargo xtask verify --gui');
});

test('keep Meter captions with the preview and preserve row and column headers', () => {
  const [image, controls] = blocks(
    '![Sweep](rsMeter.png)\n\nFollow the **peak**.\n\n| Control | Gesture |\n| --- | --- |\n| Hold | Click |',
    'meter'
  );
  assert.equal(image.alt, 'Sweep');
  assert.equal(image.caption, 'Follow the <strong>peak</strong>.');
  assert.match(controls.html, /<th scope="col">Gesture<\/th>/);
  assert.match(controls.html, /<th scope="row">Hold<\/th>/);
});

test('catch misplaced product assets and unsupported markup', () => {
  assert.throws(() => blocks('![Desk](screens/Galactic.png)', 'meter'));
  assert.throws(() => blocks('![](rsMeter.png)', 'meter'), /alt text/);
  assert.throws(() => blocks('Here is ![Desk](other.png)', 'suite'), /on its own line/);
  assert.throws(() => blocks('![Sweep](rsMeter.png)', 'meter'), /Missing Meter image caption/);
  assert.throws(() => blocks('<div>Only Astro owns the layout<\/div>', 'suite'), /Unexpected HTML/);
  assert.throws(() => blocks('[source](../lib.rs)', 'suite'), /public link or anchor/);
});
