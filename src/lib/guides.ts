import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Marked, type Token } from 'marked';
import type { Product } from './products';

// The same Markdown links work on GitHub and inside a local preview.
const home = new URL('https://robhanlon22.github.io/rsAirwindows/');
function checkLink(token: Token) {
  if (token.type === 'link') {
    assert(/^(https:\/\/|#)/.test(token.href), 'Expected a public link or anchor: ' + token.href);
    if (token.href.startsWith(home.href)) {
      // A product release can link to its own view of the shared directory.
      const url = new URL(token.href);
      if (url.pathname.startsWith(home.pathname + 'plugins/')) url.searchParams.delete('product');
      if (url.pathname === home.pathname + 'consolidated/' && url.searchParams.has('category')) {
        url.pathname = home.pathname;
      }
      token.href = url.pathname + url.search + url.hash;
    }
  }
}

const markdown = new Marked({
  walkTokens: checkLink,
  renderer: {
    html({ text }) {
      // Product guides can name a section or mark up a key. Layout belongs here.
      assert(
        /^<h([23]) id="[a-z0-9-]+">[^<>]+<\/h\1>$|^<\/?kbd>$/.test(text.trim()),
        'Unexpected HTML in guide: ' + text
      );
      return text;
    },
    image() {
      // Standalone previews are handled by blocks() so their paths belong to the product.
      assert.fail('Put a preview on its own line');
    },
    table(token) {
      const row = (cells: typeof token.header) => {
        const columns = cells.map((cell, i) => {
          const text = this.parser.parseInline(cell.tokens);
          if (cell.header) return `<th scope="col">${text}</th>`;
          return i === 0 ? `<th scope="row">${text}</th>` : `<td>${text}</td>`;
        });
        return '<tr>' + columns.join('') + '</tr>';
      };
      return (
        '<table class="params"><thead>' +
        row(token.header) +
        '</thead><tbody>' +
        token.rows.map(row).join('') +
        '</tbody></table>'
      );
    },
  },
});

export function guide(
  edition: Product,
  page: 'start' | 'developers' | 'rack' | 'index',
  directory = `.cache/guide/${edition}`
) {
  const path = `${directory}/${page}.md`;
  const source = readFileSync(path, 'utf8').replaceAll('\r', '').trim();
  const [heading, intro, ...paragraphs] = source.split(/\n{2,}/);
  assert(/^# .+$/u.test(heading) && intro, 'Missing title or lead in ' + path);
  const title = heading.slice(2);
  const consolidated = edition === 'consolidated' && page === 'start';
  const lead = markdown.parseInline(
    consolidated
      ? intro.replace(/\]\(#(listen|console)\)/g, '](' + home.href + 'start/#$1)')
      : intro,
    { async: false }
  );

  const expected = {
    start: [
      'downloads',
      'folders',
      '/folders',
      'i686',
      ...(edition === 'meter' ? [] : ['listening']),
    ],
    rack: edition === 'meter' ? ['patch', 'credits'] : ['patch'],
    developers: [],
    index: [],
  };
  const { body, after } = sections(paragraphs, expected[page], path);
  if (consolidated) {
    // Keep using the app and installing the plug-in on separate pages.
    const install = after.downloads.search(/^<h2 id="install">/m);
    assert(install > 0, 'Missing Consolidated usage or install section in ' + path);
    after.usage = after.downloads.slice(0, install).trim();
    after.downloads = after.downloads.slice(install);
  }
  return { title, lead, body, after };
}

// A marker is a complete, named paragraph. Match the next one literally so
// that a typo cannot silently drop an instruction or move it to another OS.
export function sections(paragraphs: string[], order: string[], path: string) {
  const groups: string[][] = [[]];
  for (const paragraph of paragraphs) {
    if (paragraph.startsWith('<!--')) {
      const next = order[groups.length - 1];
      assert(
        next && paragraph === `<!-- ${next} -->`,
        'Unexpected section in ' + path + ': ' + paragraph
      );
      groups.push([]);
    } else {
      groups[groups.length - 1].push(paragraph);
    }
  }
  assert.equal(groups.length, order.length + 1, 'Missing shared section in ' + path);
  const [body, ...parts] = groups.map((group) => group.join('\n\n'));
  const after = Object.fromEntries(order.map((marker, i) => [marker, parts[i]]));
  return { body, after };
}

export function blocks(source: string, edition: Product) {
  const tokens = markdown.lexer(source);
  markdown.walkTokens(tokens, checkLink);
  const content = tokens.filter((token) => token.type !== 'space');
  const parts = [];
  for (let i = 0; i < content.length; i++) {
    const token = content[i];
    if (token.type === 'code') {
      assert.equal(token.lang, 'sh', 'Use sh for a command to copy');
      parts.push({ kind: 'command', command: token.text } as const);
    } else if (token.type === 'paragraph' && token.tokens[0]?.type === 'image') {
      assert.equal(token.tokens.length, 1, 'Put a preview on its own line');
      const { href, text: alt } = token.tokens[0];
      assert(alt.trim(), 'Describe the preview in the alt text');
      if (edition === 'meter') {
        assert.equal(href, 'rsMeter.png');
        const caption = content[++i];
        assert(caption?.type === 'paragraph', 'Missing Meter image caption');
        parts.push({
          kind: 'figure',
          href,
          alt,
          caption: markdown.parseInline(caption.text, { async: false }),
        } as const);
      } else {
        assert(edition === 'consolidated' && href === 'screens/Galactic.png');
        parts.push({ kind: 'image', href, alt } as const);
      }
    } else {
      parts.push({ kind: 'html', html: markdown.parser([token]) } as const);
    }
  }
  return parts;
}
