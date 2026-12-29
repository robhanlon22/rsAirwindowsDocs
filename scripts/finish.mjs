import { cpSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { checkPreview, galacticHeight } from './preview.mjs';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';
import { ELEMENT_NODE, TEXT_NODE, parse, walkSync } from 'ultrahtml';

const escapeText = (text) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll("'", '&#39;')
    .replaceAll('"', '&quot;');
const catalog = JSON.parse(readFileSync('.cache/catalog.json', 'utf8'));
const presetBlobs = new Set();
const assets = new Set();
const images = new Set();
function checkImage(path, width, height) {
  checkPreview('dist/' + path, width, height, images);
  assets.add(path);
}
const icons = new Set();
for (const prefix of ['', 'consolidated/', 'meter/']) {
  for (const mode of ['light', 'dark']) {
    checkPreview('dist/' + prefix + 'icon-' + mode + '.png', 180, 180, icons);
  }
}
const height = galacticHeight('dist/consolidated/screens/Galactic.png');
for (const suffix of ['.png', '-light.png']) {
  checkImage('meter/rsMeter' + suffix, 2560, 1440);
  checkImage('consolidated/screens/Galactic' + suffix, 1200, height);
}
function checkPreset(path, subtype) {
  const xml = readFileSync('dist/' + path, 'utf8');
  assert.equal(
    Number(xml.match(/<key>subtype<\/key>\s*<integer>(\d+)<\/integer>/)?.[1]),
    subtype,
    path
  );
  assert(!presetBlobs.has(xml), 'Duplicate preset ' + path);
  presetBlobs.add(xml);
  assets.add(path);
}
for (const {
  slug,
  name,
  plugin,
  id,
  module,
  signalPath,
  article,
  changes,
  parent,
  auStart,
  auSubtype,
  auv3Subtype,
  console: desk,
} of catalog) {
  const html = readFileSync('dist/plugins/' + slug + '/index.html', 'utf8');
  assert(html.includes(plugin), 'Missing ' + plugin);
  assert(
    html.includes('CLAP / VST3') && html.includes('cargo xtask package all ' + plugin),
    'Missing native formats or build command for ' + plugin
  );
  assert.equal(
    html.includes('Differences from ' + (parent ?? 'Airwindows')),
    changes.length > 0,
    'Comparison section does not match the notes for ' + plugin
  );
  assert(html.includes(escapeText(signalPath)), 'Missing signal path for ' + plugin);
  assert(
    html.includes(id) && html.includes('rsAirwindows.Consolidated'),
    'Check both plug-in identities for ' + name
  );
  assert(html.includes('href="/rsAirwindows/start/#lv2">LV2</a>'), slug);
  const command = 'cargo run --locked --release -p rs-consolidated-app -- ';
  if (name === 'DCVoltage' || name === 'DitherFloat') {
    assert(html.includes('Never play the test output.'), slug);
    const settings = name === 'DCVoltage' ? 'dc-test.wav 1=0.01' : 'dither-test.wav 1=0 2=100';
    assert(html.includes(command + '--render ' + name + ' silence.wav ' + settings), slug);
    assert(!html.includes(command + '--effect ') && !html.includes('Patch ' + plugin), slug);
  } else {
    assert(html.includes('href="/rsAirwindows/rack/">Patch ' + plugin + ' in VCV Rack</a>'), slug);
    assert(html.includes(command + '--effect ' + name), slug);
  }
  assert.equal(
    html.includes('id="airwindopedia"'),
    Boolean(article),
    'Check original notes for ' + name
  );
  assert.equal(
    html.includes('consolidated/screens/' + name + '.png'),
    desk,
    'Check desk image for ' + name
  );
  if (article) {
    const opening = escapeText(article.replace(/^# /, '').split(/\n\s*\n/)[0]);
    assert(html.includes('<p>' + opening + '</p>'), 'Missing Airwindopedia opening for ' + name);
    assert(html.indexOf('id="airwindopedia"') < html.indexOf('id="controls"'), name);
  }
  if (changes.length) {
    assert(html.indexOf('id="controls"') < html.indexOf('<summary>Differences from '), name);
  }
  if (desk) checkImage('consolidated/screens/' + name + '.png', 1200, 750);
  const preset = 'presets/' + plugin + '.aupreset';
  assert.equal(html.includes(preset), Boolean(auStart), 'Check the AU preset link for ' + plugin);
  if (auStart) {
    assert(html.includes(escapeText(auStart)), 'Missing AU settings for ' + plugin);
    for (const [path, subtype] of [
      [preset, auSubtype],
      ['presets/auv3/' + plugin + '-AUv3.aupreset', auv3Subtype],
      ['consolidated/' + preset, Buffer.from('Z3OG').readUInt32BE()],
      [
        'consolidated/presets/auv3/' + plugin + '-AUv3.aupreset',
        Buffer.from('Z3O3').readUInt32BE(),
      ],
    ]) {
      assert(html.includes('href="/rsAirwindows/' + path + '"'), 'Missing preset ' + path);
      checkPreset(path, subtype);
    }
  }
  for (const note of changes) {
    assert(html.includes(escapeText(note)), 'Missing comparison text for ' + plugin);
  }
  const source = 'plugins/' + module + '/src/lib.rs';
  assert(html.includes('/blob/main/' + source), 'Missing Rust source link for ' + plugin);
  assert(
    html.includes('data-pagefind-body') && html.includes('data-slug="' + slug + '"'),
    'Missing search metadata for ' + plugin
  );
}
// Stale or misnamed files must not become untested downloads.
for (const dir of ['presets', 'consolidated/presets', 'consolidated/screens']) {
  for (const file of readdirSync('dist/' + dir, { recursive: true, withFileTypes: true })) {
    if (file.isDirectory()) continue;
    const path = file.parentPath.replaceAll('\\', '/').replace(/^dist\//, '') + '/' + file.name;
    assert(assets.has(path), 'Unexpected manual asset ' + path);
  }
}
console.log(
  'Verified',
  images.size,
  'native screenshots,',
  icons.size,
  'app icons and',
  presetBlobs.size,
  'Audio Unit presets.'
);
assert(existsSync('dist/pagefind/pagefind.js'));
assert(
  existsSync('build/target/doc/airwindows_manual/struct.Entry.html') &&
    existsSync('build/target/doc/airwindows_dsp/index.html') &&
    existsSync('build/target/doc/airwindows_catalog/static.CATALOG.html'),
  'The selected suite is missing part of its Rust API'
);
cpSync('build/target/doc', 'dist/api', {
  recursive: true,
  filter: (path) => !path.endsWith('.lock'),
});
cpSync('node_modules/@fontsource-variable/inter/LICENSE', 'dist/Inter-LICENSE.txt');
cpSync('node_modules/@lucide/astro/LICENSE', 'dist/Lucide-LICENSE.txt');
writeFileSync(
  'dist/api/index.html',
  '<!doctype html><html lang="en"><meta charset="utf-8"><title>Rust API</title><meta http-equiv="refresh" content="0;url=airwindows_dsp/"><a href="airwindows_dsp/">rsAirwindows DSP library</a></html>'
);
// Rustdoc can emit source paths derived from OUT_DIR and included Rust files.
// A link into a dot directory works locally but disappears on GitHub Pages.
let sourceLinks = 0;
for (const item of readdirSync('dist/api', { recursive: true, withFileTypes: true })) {
  const path = join(item.parentPath, item.name);
  if (process.env.CI) assert(!item.name.startsWith('.'), 'Pages would omit ' + path);
  if (!item.isFile() || !item.name.endsWith('.html')) continue;
  const html = readFileSync(path, 'utf8');
  for (const [, href] of html.matchAll(/href="((?:\.\.\/)+src\/[^"#]+\.rs\.html)[#"]/g)) {
    assert(
      existsSync(join(dirname(path), decodeURIComponent(href))),
      path + ' links to missing ' + href
    );
    sourceLinks++;
  }
}
assert(sourceLinks > 0, 'Missing Rust source links');
console.log('Verified', catalog.length, 'plug-in pages and', sourceLinks, 'Rust source links.');

// Check the HTML that Pages will serve, including links into the Rust reference.
// Reading every generated effect page also catches a moved public asset or slug.
const root = new URL('/rsAirwindows/', 'https://robhanlon22.github.io');
const files = [
  'index.html',
  '404.html',
  'start/index.html',
  'rack/index.html',
  'developers/index.html',
  'changelog/index.html',
  'consolidated/index.html',
  'consolidated/start/index.html',
  'consolidated/developers/index.html',
  'consolidated/changelog/index.html',
  'consolidated/rack/index.html',
  'meter/index.html',
  'meter/start/index.html',
  'meter/rack/index.html',
  'meter/developers/index.html',
  'meter/changelog/index.html',
  ...catalog.map(({ slug }) => 'plugins/' + slug + '/index.html'),
  ...['cliponly3mod', 'madoggy', 'slew4mod']
    .filter((slug) => !catalog.some((e) => e.slug === slug))
    .map((slug) => {
      const path = 'plugins/' + slug + '/index.html';
      const html = readFileSync('dist/' + path, 'utf8');
      assert(html.includes('https://github.com/robhanlon22/rsAirwindowsPlus'), path);
      return path;
    }),
];
// Inspect actual elements, including external script sources. Text embedded
// in a script or style is not part of the page's links or visible prose.
const pages = new Map();
// In the response HTML, the links must work before any script runs. The
// disclosure precedes its links so Tab enters the expanded list.
function checkNavigation(path, controls) {
  const { menu, nav, theme } = controls;
  assert(menu && nav && theme, 'Missing manual header in ' + path);
  assert('hidden' in menu.attributes && 'hidden' in theme.attributes, 'Inert button in ' + path);
  assert.equal(menu.attributes['aria-controls'], nav.attributes.id);
  assert(menu.loc[0].start < nav.loc[0].start, 'Menu follows its links in ' + path);
  assert(!('hidden' in nav.attributes), 'Navigation needs scripts in ' + path);
  const links = nav.children.filter((node) => node.name === 'a');
  const routes = [
    ['Effects', ''],
    ['Individual plug-ins', 'start/', ''],
    ['Consolidated', 'consolidated/', 'consolidated/'],
    ['Meter', 'meter/', 'meter/'],
    ['Developers', 'developers/'],
    ['Changelog', 'changelog/'],
  ];
  const here = path.slice('dist/'.length).replace(/index\.html$/, '');
  const section = here.endsWith('developers/')
    ? 'developers/'
    : here.endsWith('changelog/')
      ? 'changelog/'
      : here.startsWith('consolidated/')
        ? 'consolidated/'
        : here.startsWith('meter/')
          ? 'meter/'
          : here === 'start/' || here === 'rack/'
            ? 'start/'
            : here === '404.html'
              ? null
              : '';
  assert.equal(links.length, routes.length, 'Incomplete navigation in ' + path);
  for (const [i, link] of links.entries()) {
    const [label, route, artwork] = routes[i];
    const text = link.children
      .filter((node) => node.type === TEXT_NODE)
      .map((n) => n.value)
      .join('');
    assert.equal(text.trim(), label, path);
    assert.equal(link.attributes.href, root.pathname + route, path);
    assert.equal('aria-current' in link.attributes, section === route, path);
    const marks = link.children.filter((node) => node.name === 'img');
    assert.deepEqual(
      marks.map((img) => img.attributes.src),
      artwork === undefined
        ? []
        : ['light', 'dark'].map((mode) => root.pathname + artwork + 'icon-' + mode + '.png'),
      'Wrong product artwork in ' + path
    );
  }
}

// The individual plug-in guide chooses the effect. Both architectures must
// build that same effect and offer one copy button per example.
function checkBuildCommands(path, document) {
  const commands = [];
  let section;
  walkSync(document, (node) => {
    if (node.type !== ELEMENT_NODE) return;
    if (node.name === 'h2' || node.name === 'h3') section = node.attributes.id;
    if (!['build', 'i686'].includes(section) || node.name !== 'div') return;
    if (!node.attributes.class?.split(' ').includes('command')) return;
    const pre = node.children.find((child) => child.name === 'pre');
    const code = pre?.children.find((child) => child.name === 'code');
    assert(code && node.children.some((child) => child.name === 'button'), path);
    commands.push([section, code.children.map((text) => text.value).join('')]);
  });
  const pkg = 'cargo xtask package';
  if (path === 'dist/start/index.html') {
    const effect = catalog.find(({ plugin }) => commands[0]?.[1] === pkg + ' all ' + plugin);
    assert(effect, 'Build one catalog effect in ' + path);
    assert.deepEqual(
      commands,
      [
        ['build', pkg + ' all ' + effect.plugin],
        ['i686', pkg + ' all --i686 ' + effect.plugin],
      ],
      path
    );
  } else {
    assert.deepEqual(
      commands,
      [
        ['build', pkg + ' app'],
        ['i686', pkg + ' --i686'],
      ],
      path
    );
  }
}

function inspect(path) {
  if (pages.has(path)) return pages.get(path);
  const html = readFileSync(path, 'utf8');
  const links = [];
  const anchors = new Set();
  const controls = {};
  const document = parse(html);
  walkSync(document, (node) => {
    if (node.type !== ELEMENT_NODE) return;
    const { id, src, href } = node.attributes;
    if (id) {
      assert(!anchors.has(id), 'Repeated ID ' + id + ' in ' + path);
      anchors.add(id);
      if (['nav', 'menu', 'theme'].includes(id)) controls[id] = node;
    }
    if (node.name === 'nav' && node.attributes.class?.split(' ').includes('topics')) {
      controls.topics = node;
    }
    if (src) links.push(src);
    if (href) links.push(href);
    if (node.name !== 'p' && node.name !== 'li') return;
    // A newline across an inline Astro tag can remove the only space between words.
    const paragraph = html.slice(node.loc[0].end, node.loc[1].start);
    const glued = paragraph.match(
      /.{0,16}(?:[\p{L}\d]<(?:a |strong>|code>|em>)|<\/(?:a|strong|code|em)>[\p{L}\d]).{0,32}/u
    );
    assert(!glued, 'Check spacing in ' + path + ' near ' + glued?.[0]);
  });
  if (!path.startsWith('dist/api/')) {
    checkNavigation(path, controls);
    assert.equal(anchors.has('catalog'), path === 'dist/index.html', path);
    if (path === 'dist/index.html') {
      assert(
        anchors.has('build-list') &&
          html.includes('Copy favorites') &&
          html.includes('Copy build command')
      );
      assert.deepEqual(
        links.filter((href) => href.startsWith(root.pathname + 'plugins/')),
        catalog.map(({ slug }) => root.pathname + 'plugins/' + slug + '/'),
        'The directory should list each effect exactly once'
      );
    }
  }
  if (
    /^dist\/(?:consolidated\/|meter\/)?(?:start\/|rack\/|developers\/|changelog\/)?index\.html$/.test(
      path
    ) &&
    path !== 'dist/index.html'
  ) {
    assert(controls.topics, 'Missing section links in ' + path);
    const siblings = controls.topics.children.filter((node) => node.name === 'a');
    const section = path.match(/\/(developers|changelog)\/index\.html$/)?.[1];
    const prefix = path.match(/^dist\/(meter\/|consolidated\/)/)?.[1] ?? '';
    const destinations = section
      ? ['', 'consolidated/', 'meter/'].map((product) => product + section + '/')
      : [...(prefix ? [prefix] : []), prefix + 'start/', prefix + 'rack/'];
    assert.deepEqual(
      siblings.map((a) => a.attributes.href),
      destinations.map((route) => root.pathname + route),
      path
    );
    const current = siblings.filter((a) => a.attributes['aria-current'] === 'page');
    assert.equal(current.length, 1, 'Missing current guide in ' + path);
    assert.equal(current[0].attributes.href, root.pathname + path.slice(5, -'index.html'.length));
  }
  if (path.endsWith('/start/index.html')) {
    checkBuildCommands(path, document);
    assert(
      links.some((href) => href.endsWith('/releases/latest')),
      'Missing source release in ' + path
    );
    assert(
      !links.some(
        (href) => href.includes('/actions/workflows/') || href.includes('/actions/runs/')
      ),
      'Use source builds in the setup guide ' + path
    );
  }
  const info = { anchors, links };
  pages.set(path, info);
  return info;
}

let checked = 0;
for (const file of files) {
  const page = new URL(file, root);
  for (const attr of inspect('dist/' + file).links) {
    const link = new URL(attr.replaceAll('&amp;', '&'), page);
    if (link.origin !== root.origin || !link.pathname.startsWith(root.pathname)) continue;
    assert(!link.searchParams.has('product'), 'Product-specific effect link in ' + file);
    assert(
      link.pathname !== root.pathname + 'consolidated/' || !link.searchParams.has('category'),
      'Category outside the shared directory in ' + file
    );
    let target = 'dist/' + decodeURIComponent(link.pathname.slice(root.pathname.length));
    if (target.endsWith('/')) target += 'index.html';
    assert(existsSync(target), file + ' links to missing ' + target);
    if (link.hash && target.endsWith('.html')) {
      assert(
        inspect(target).anchors.has(decodeURIComponent(link.hash.slice(1))),
        file + ' has a broken anchor ' + attr
      );
    }
    checked++;
  }
}
console.log('Checked', checked, 'internal links across', files.length, 'manual pages.');
