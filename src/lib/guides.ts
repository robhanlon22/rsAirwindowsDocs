import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Marked, type Token } from 'marked';
import type { Product } from './products';

// The same Markdown links work on GitHub and inside a local preview.
const home = new URL('https://robhanlon22.github.io/rsAirwindows/');
function checkLink(token: Token) {
  if (token.type === 'link') {
    assert(/^(https:\/\/|#)/.test(token.href), 'Expected a public link or anchor: ' + token.href);
    if (token.href.startsWith(home.href)) token.href = token.href.slice(home.origin.length);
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

export function guide(edition: Product, page: 'start' | 'developers' | 'rack' | 'index') {
  const path = `.cache/guide/${edition}/${page}.md`;
  const source = readFileSync(path, 'utf8').replaceAll('\r', '').trim();
  const [heading, intro, ...paragraphs] = source.split(/\n{2,}/);
  assert(/^# .+$/u.test(heading) && intro, 'Missing title or lead in ' + path);
  const title = heading.slice(2);
  const lead = markdown.parseInline(intro, { async: false });

  // Standalone comments mark where shared instructions belong. Check order so
  // that a misspelling cannot quietly omit a section or move it to another OS.
  const [body, ...parts] = paragraphs.join('\n\n').split(/^<!-- ([^<>\n]+) -->$/gm);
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
  const markers = parts.filter((_, index) => index % 2 === 0);
  assert.deepEqual(markers, expected[page], 'Check shared sections in ' + path);
  const after = Object.fromEntries(markers.map((marker, i) => [marker, parts[2 * i + 1]]));
  return { title, lead, body, after };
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
