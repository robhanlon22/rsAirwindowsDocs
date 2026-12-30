import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { sources } from './sources.mjs';
import { guidePages } from '../src/lib/products.ts';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const { roots, versions } = await sources();
const { suite, consolidated, plus, meter } = roots;
const target = resolve('build/target');
const publicDir = resolve('.cache/public');

function cargo(args, cwd = suite) {
  return execFileSync('cargo', args, {
    cwd,
    env: { ...process.env, CARGO_TARGET_DIR: target, RUSTDOCFLAGS: '-D warnings' },
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
}

if (process.argv.includes('--api')) {
  // Remove stale pages when the selected suite version changes.
  rmSync(join(target, 'doc'), { recursive: true, force: true });
  cargo(['doc', '--locked', '--quiet', '--workspace', '--all-features', '--no-deps']);
  // Place Plus next to the suite types it re-exports. Keep a single /api/ tree.
  cargo(
    [
      'doc',
      '--locked',
      '--quiet',
      '-p',
      'airwindows-plus',
      '-p',
      'airwindows-texture',
      '--features',
      'manual',
      '--no-deps',
    ],
    plus
  );
}

rmSync(publicDir, { recursive: true, force: true });
rmSync('.cache/guide', { recursive: true, force: true });
for (const [key, path] of Object.entries(roots)) {
  const folder = join('.cache/guide', key);
  mkdirSync(folder, { recursive: true });
  for (const page of guidePages[key]) {
    copyFileSync(join(path, 'docs/manual', page + '.md'), join(folder, page + '.md'));
  }
  copyFileSync(join(path, 'CHANGELOG.md'), join(folder, 'CHANGELOG.md'));
  const assets = key === 'suite' ? publicDir : join(publicDir, key);
  mkdirSync(assets, { recursive: true });
  copyFileSync(join(path, 'LICENSE'), join(assets, 'LICENSE.txt'));
  const icons = key === 'suite' || key === 'plus' ? join(suite, 'packaging') : join(path, 'app');
  for (const file of ['icon-light.png', 'icon-dark.png']) {
    copyFileSync(join(icons, file), join(assets, file));
  }
}
writeFileSync(join(publicDir, 'sources.json'), JSON.stringify(versions, null, 2) + '\n');
copyFileSync(join(meter, 'docs/manual/rsMeter.png'), join(publicDir, 'meter/rsMeter.png'));
for (const asset of ['screens', 'presets']) {
  cpSync(join(consolidated, 'docs/manual', asset), join(publicDir, 'consolidated', asset), {
    recursive: true,
  });
}
// Keep each preview paired with the editor and release that produced it.
copyFileSync(join(meter, 'editor/rsMeter-light.png'), join(publicDir, 'meter/rsMeter-light.png'));
copyFileSync(
  join(consolidated, 'editor/Galactic-light.png'),
  join(publicDir, 'consolidated/screens/Galactic-light.png')
);
const run = ['run', '--locked', '--quiet', '-p', 'airwindows-manual', '--bin'];
cargo([...run, 'au_starts', '--', join(publicDir, 'presets')]);
const suiteEffects = JSON.parse(cargo([...run, 'export_catalog']));
const plusEffects = JSON.parse(
  cargo(
    [
      'run',
      '--locked',
      '--quiet',
      '-p',
      'airwindows-plus',
      '--features',
      'manual',
      '--example',
      'export_catalog',
    ],
    plus
  )
);
const effects = [
  ...suiteEffects.map((entry) => ({ ...entry, plus: false })),
  ...plusEffects.map((entry) => ({ ...entry, plus: true })),
];
const read = (file) => readFileSync(file, 'utf8').replaceAll('\r', '');
const names = new Set(effects.map((e) => e.name));
const slugs = new Set(effects.map((e) => e.name.toLowerCase()));
assert.equal(slugs.size, effects.length, 'Each plug-in needs a unique URL');
assert.equal(new Set(effects.map((e) => e.id)).size, effects.length, 'Duplicate plug-in ID');

function editorial(file) {
  const data = JSON.parse(read(join(suite, 'docs/manual', file + '.json')));
  for (const name of Object.keys(data)) assert(names.has(name), 'Unknown ' + file + ' key ' + name);
  return data;
}

const posts = editorial('posts');
const auStarts = editorial('au-starts');
// A ledger row can cover a whole family, or several unrelated fixes can
// affect one processor. Keep the listening notes explicit for each member.
const differences = new Map(effects.map(({ name }) => [name, []]));
const ledger = new Set(
  [...read(join(suite, 'validation/provenance.csv')).matchAll(/^([UI]\d+),/gm)].map(
    (match) => match[1]
  )
);
for (const [root, entries] of [
  [suite, suiteEffects],
  [plus, plusEffects],
]) {
  const owned = new Set(entries.map((entry) => entry.name));
  const comparisons = JSON.parse(read(join(root, 'docs/manual/differences.json')));
  for (const { records, effects: targets, note } of comparisons) {
    assert(targets.length && note.trim(), 'Empty upstream comparison');
    for (const id of records) assert(ledger.has(id), 'Unknown provenance record: ' + id);
    for (const name of targets) {
      assert(owned.has(name), 'Unknown effect in upstream comparisons: ' + name);
      const notes = differences.get(name);
      assert(!notes.includes(note), 'Duplicate upstream comparison for ' + name);
      notes.push(note);
    }
  }
}
const plugins = new Set(effects.map((e) => e.plugin));
const catalog = effects.map((effect) => {
  const { name, mono, parent, category, guide } = effect;
  assert(
    existsSync(join(effect.plus ? plus : suite, 'plugins', effect.module, 'src/lib.rs')),
    'Missing Rust source for ' + name
  );
  const base = parent ?? (mono ? name.replace(/mono$/i, '') : name);
  const post = posts[name] ?? posts[base];
  const changes = differences.get(name);
  if (parent) assert(changes.length, 'Missing fork comparison: ' + name);
  assert(category && names.has(base), 'Missing category or parent: ' + name);
  for (const mention of guide.match(/\brs[A-Za-z0-9]+\b/g) ?? []) {
    assert(plugins.has(mention), 'Unknown plug-in in ' + name + ' guide: ' + mention);
  }
  if (post) {
    assert(
      new URL(post.url).origin === 'https://www.airwindows.com' && post.title,
      'Check ' + name
    );
  }
  return {
    ...effect,
    post,
    auStart: auStarts[name],
    changes,
    base,
    slug: name.toLowerCase(),
  };
});
catalog.sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
writeFileSync('.cache/catalog.json', JSON.stringify(catalog));
console.log(
  catalog.length,
  'effects,',
  new Set(catalog.map((e) => e.category)).size,
  'categories,',
  Object.keys(posts).length,
  'blog matches'
);
