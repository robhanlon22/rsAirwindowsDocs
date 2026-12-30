import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
import { renderMarkdown } from '../src/lib/markdown.ts';
import { checkGuides } from './check-guides.mjs';
import { blocks, guide, sections } from '../src/lib/guides.ts';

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

test('share effect and collection links without losing filters or anchors', () => {
  const [link, command] = blocks(
    '[Gain](https://robhanlon22.github.io/rsAirwindows/plugins/purestgain/?product=consolidated#controls)\n\n' +
      '```sh\ncargo xtask package\ncargo xtask verify --gui\n```',
    'consolidated'
  );
  assert.match(link.html, /href="\/rsAirwindows\/plugins\/purestgain\/#controls"/);
  const [saved] = blocks(
    '[Saved](https://robhanlon22.github.io/rsAirwindows/consolidated/?category=saved)',
    'consolidated'
  );
  assert.match(saved.html, /href="\/rsAirwindows\/\?category=saved"/);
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

test('check unpublished guides with the same markers and renderer as the site', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'product-guides-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const write = (page, ...sections) =>
    writeFileSync(join(dir, page + '.md'), ['# Guide', 'Lead', ...sections].join('\n\n'));
  write(
    'start',
    ...['downloads', 'folders', '/folders', 'i686', 'listening'].map((s) => `<!-- ${s} -->`)
  );
  write('developers', 'Build locally.');
  write('rack', '<!-- patch -->', 'Connect a cable.');
  checkGuides('suite', dir);
  assert.throws(() => checkGuides('unknown', dir), /Unknown product/);
  assert.throws(() => checkGuides('meter', dir), /Unexpected section/);
  write('rack', '<!-- patch -->', '<div>Unsupported</div>');
  assert.throws(() => checkGuides('suite', dir), /Unexpected HTML/);
  write('rack', 'Missing marker');
  assert.throws(() => checkGuides('suite', dir), /Missing shared section/);
});

test('check the Plus setup and developer guides without a standalone app or Rack page', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'plus-guide-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const index = (title, lv2) =>
    writeFileSync(
      join(dir, 'index.md'),
      [
        '# ' + title,
        '[Browse Plus](https://robhanlon22.github.io/rsAirwindows/?category=plus).',
        '<h2 id="download">Get the source</h2>',
        '<h2 id="install">Install the plug-ins</h2>',
        lv2,
        '<h2 id="consolidated">Use Consolidated</h2>',
      ].join('\n\n')
    );
  const heading = '<h3 id="lv2">LV2</h3>';
  index('rsAirwindowsPlus', heading);
  assert.throws(() => checkGuides('plus', dir), /developers\.md/);
  writeFileSync(join(dir, 'developers.md'), '# Develop Plus\n\nUse Rust.\n\nBuild locally.');
  checkGuides('plus', dir);
  assert.match(guide('plus', 'index', dir).lead, /href="\/rsAirwindows\/\?category=plus"/);
  index('rsAirwindows', heading);
  assert.throws(() => checkGuides('plus', dir), /rsAirwindowsPlus/);
  index('rsAirwindowsPlus', '[LV2](#lv2)');
  assert.throws(() => checkGuides('plus', dir), /Missing Plus heading #lv2/);
});

test('separate using Consolidated from installation and share the listening exercises', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'consolidated-guide-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const start = (install) =>
    writeFileSync(
      join(dir, 'start.md'),
      [
        '# Set up Consolidated',
        '[Listen](#listen) or [mix](#console).',
        '<!-- downloads -->',
        '<h2 id="browser">Choose an effect</h2>',
        install,
        '<!-- folders -->',
        '<!-- /folders -->',
        '<!-- i686 -->',
        '<!-- listening -->',
      ].join('\n\n')
    );
  const install = '<h2 id="install">Install a plug-in</h2>';
  start(install);
  const { lead, after } = guide('consolidated', 'start', dir);
  assert.match(lead, /href="\/rsAirwindows\/start\/#listen"/);
  assert.match(lead, /href="\/rsAirwindows\/start\/#console"/);
  assert.equal(after.usage, '<h2 id="browser">Choose an effect</h2>');
  assert.equal(after.downloads, install);
  start('Missing heading');
  assert.throws(() => guide('consolidated', 'start', dir), /Missing Consolidated/);
});

test('changelog anchors use the visible version and retain its release link', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'manual-changelog-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'CHANGELOG.md');
  const heading = '## [v122](https://github.com/robhanlon22/rsMeter/releases/tag/v122)\n';
  writeFileSync(file, '# Changelog\n\n' + heading + '\n' + heading);
  const result = renderMarkdown(file, 'https://github.com/robhanlon22/rsMeter/', true);
  assert.match(result, /<h2 id="v122"><a href="[^"]+\/releases\/tag\/v122">v122<\/a>/);
  assert.match(result, /<h2 id="v122-1">/);
  assert(!result.includes('<h1'));
});
