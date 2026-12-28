# rsAirwindowsDocs

The [rsAirwindows manual](https://robhanlon22.github.io/rsAirwindows/)
is a listening guide and reference for the Airwindows effects. Search by
sound or control name. Each effect has a short listening exercise, its
controls and signal path, and Chris Johnson’s original Airwindopedia
entry when available.

- [Individual plug-ins](https://robhanlon22.github.io/rsAirwindows/start/)
  put each effect in your recording software’s plug-in list. You can
  chain several on a track and automate them separately.
- [Consolidated](https://robhanlon22.github.io/rsAirwindows/consolidated/)
  lets you switch effects in one plug-in or try them on a WAV file in
  the standalone app.
- [rsMeter](https://robhanlon22.github.io/rsAirwindows/meter/) shows the
  level and attack of a stereo signal as it changes over time.

The projects are independent Rust ports of work by
[Chris Johnson](https://www.airwindows.com/) and
[Paul Walker](https://github.com/baconpaul/airwin2rack).
[Support Chris on Patreon](https://www.patreon.com/airwindows).

[Preview](#preview) · [Where to edit](#where-to-edit) ·
[Update a product](#update-a-product) · [Publish](#publish)

## Preview

This repository builds the website. The three projects supply their
own guides and screenshots. To check an edit before publishing it,
[preview a local checkout](#try-an-unpublished-guide).

Use Node.js 26 with npm, `tar`, [rustup](https://rustup.rs/), and the
[rsAirwindows build tools](https://github.com/robhanlon22/rsAirwindows#build)
for your platform. The selected suite release provides its Rust toolchain
file. Run these commands in a checkout of **this repository**.

```sh
npm ci --ignore-scripts
npm test
npm run build
npm run preview
```

Open `/rsAirwindows/` at the address Astro prints. Search for **Galactic**
in the local directory. Open **Read full entry** on its effect page
to check the catalog and the Airwindopedia article together.

By default, the build downloads each project’s latest numbered source
archive, verifies its SHA-256 digest, and collects the guides, editor
images, and presets. Cargo exports the catalog and builds the suite’s
Rust reference. Astro renders the pages and Pagefind indexes them.
The [final checks](scripts/finish.mjs) follow links into the reference
and verify anchors, navigation, effect identities, and every preset subtype.

Use `npm run dev` for layout work. Restart after changing guide sources.
Use the full build for search, license files and the Rust API. If an
archive in `.cache/archives/` fails verification, remove that file and
retry. If the download still differs, check the release before changing
a pin. Generated pages go to `dist/`. The build uses `build/` for
extracted sources and Cargo output, and `.cache/` for downloads and
staged content. Rustdoc copies parts of source paths into links, so keep
the published build outside hidden directories.

### Try an unpublished guide

Use an absolute path to a product checkout. For example, to preview a
change to Meter’s controls table on macOS or Linux, run this from the
manual repository.

```sh
METER_SOURCE="$HOME/Developer/rsMeter" npm run build
npm run preview
```

`SUITE_SOURCE` and `CONSOLIDATED_SOURCE` work the same way. You can set
more than one. Each override applies to the whole product, including
its assets. The generated `dist/sources.json` labels overrides as
`local`. CI accepts only numbered releases.

## Where to edit

Product guides travel with their code. This repository owns the common
instructions, navigation, templates and search. Each product can build
and release independently.

| Change | Source |
| --- | --- |
| Individual plug-ins, listening notes, comparisons, AU starts | [rsAirwindows editorial guide](https://github.com/robhanlon22/rsAirwindows/blob/main/docs/manual/README.md) |
| Browser, app, console previews, Consolidated presets | [Consolidated site guide](https://github.com/robhanlon22/rsAirwindowsConsolidated/blob/main/site/README.md) |
| Sweep, score, WAV analysis, Meter preview | [Meter guide and screenshot](https://github.com/robhanlon22/rsMeter/blob/main/CONTRIBUTING.md#edit-the-meter-guide) |
| Source builds and installation | [Build steps](src/components/Downloads.astro), [folders](src/components/PluginFolders.astro) and [32-bit hosts](src/components/HostWidth.astro) |
| Listening tests, console routing and Rack | [Listening](src/components/Listening.astro), [Rack setup](src/components/RackGuide.astro) and [Rack routing](src/content/rack.md) |
| Product links, appearance and section navigation | [Header](src/layouts/Manual.astro), [guide layout](src/layouts/GuidePage.astro) and [shared styles](src/styles/global.css) |
| Directory, search labels and effect pages | [Directory](src/components/Directory.astro), [routes](src/lib/products.ts) and [effect template](src/pages/plugins/%5Bslug%5D.astro) |

### How readers find a page

| Task | Route | What belongs here |
| --- | --- | --- |
| Look up a sound | [Effects](https://robhanlon22.github.io/rsAirwindows/) → [PurestGain](https://robhanlon22.github.io/rsAirwindows/plugins/purestgain/) | One page per effect, including the listening exercise, Chris Johnson’s Airwindopedia entry when available, controls and signal path. Keep plug-in IDs, commands and presets distinct. |
| Install or use a product | **Individual plug-ins**, **Consolidated** or **Meter** | Product instructions, setup and VCV Rack 2. Consolidated’s `start.md` supplies both the editor guide and setup. The install heading separates usage from installation. |
| Find a Rust API or test procedure | **Developers** → product | Each project’s developer guide and link to its Rust reference. |
| Check what changed | **Changelog** → product | The `CHANGELOG.md` in the same numbered archive as that product’s guide. |

The [offline browser](https://github.com/robhanlon22/rsAirwindows/tree/main/manual)
uses the same editorial data. Shipping new text in Consolidated’s offline
browser requires updating that app’s rsAirwindows dependency.

The [catalog build](scripts/catalog.mjs) copies the light and dark app icons
from `packaging/` in rsAirwindows and `app/` in each standalone app.
It pairs the Galactic and Meter screenshots in `docs/manual/` with the
light previews in each product’s `editor/` directory. Update the artwork
in the product that ships it.

### Check one product

The product workflows pin the [guide check](.github/actions/check-guides/action.yml)
to a reviewed commit of this repository. It parses each section with the
site renderer and checks the screenshots without building the catalog.
From this checkout after `npm ci --ignore-scripts`, run the corresponding
command against the product you edited.

```sh
node scripts/check-guides.mjs suite ../rsAirwindows/docs/manual
node scripts/check-guides.mjs consolidated ../rsAirwindowsConsolidated/docs/manual
node scripts/check-guides.mjs meter ../rsMeter/docs/manual
```

When the guide format changes, update the pinned action in the products
that use it. The full site still checks links, catalog coverage and presets
against the published archives.

### Guide format

Each product ships `docs/manual/start.md`, `developers.md` and `rack.md`.
Meter also ships `index.md`. Start with a title and a short opening
paragraph. Keep a blank line between blocks. Use absolute links, local
fragments and relative image paths. Write explicit section IDs as
`<h2 id="install">Install a plug-in</h2>` on their own line. A fenced
`sh` block becomes a copyable command.

The [reader](src/lib/guides.ts) checks the order of standalone comments
that mark shared content. On a start page, `<!-- downloads -->` inserts
the build steps. The two `folders` comments enclose product-specific
macOS instructions. `<!-- i686 -->` adds 32-bit builds. The two effects
guides finish with `<!-- listening -->`. On a Rack page,
`<!-- patch -->` starts the product’s patch after the shared installation
steps. Meter’s `<!-- credits -->` supplies its own attribution.

## Update a product

Publish a numbered source release in the product repository. The
[manual workflow](.github/workflows/manual.yml) is scheduled to check all three
projects every ten minutes. It combines releases it finds together into one build.
The [live source list](https://robhanlon22.github.io/rsAirwindows/sources.json)
records each build number and the SHA-256 of its archive.

### Reproduce a published build

Check out the [manual release](https://github.com/robhanlon22/rsAirwindowsDocs/releases)
tag and download its `sources.json` asset into the checkout root. For
example, to use the latest release’s sources with your current templates,
run these commands with an authenticated [GitHub CLI](https://cli.github.com/).

```sh
gh release download --repo robhanlon22/rsAirwindowsDocs --pattern sources.json
npm run verify
npm run build
```

To test a particular product release, run `npm run pin -- meter 128`,
then rebuild. Use `suite` or `consolidated` for the other products.
The [pin command](scripts/pin.mjs) keeps the other selections, or picks
their latest releases if there is no local file. It checks all three
attestations before writing `sources.json`. Git ignores this file.
Remove it to follow the latest releases again.

### Check the result

1. Search for `Madoggy`, bookmark it, and open **Saved**. With just that
   effect saved, the command should be `cargo xtask package all rsMadoggy`.
2. In that same list, **Use in Consolidated** should offer
   `favorite=Madoggy` for `browser.txt`. Open a console page and check
   the desk image, build command and launch command.
3. Search for `schematic` with **Search notes** on. Open a result and
   expand the Airwindopedia entry. Try `ribbon` to find the Meter guide.
   In **Developers**, select each product and follow its Rust API link.
   In **Changelog**, check the same three products against their releases.
4. At 320, 360, 768, and 1,440 pixels wide, reload each product with
   JavaScript disabled and again with scripts blocked. Tab to
   **Developers** and follow it. Try a tap. Check that the links fit,
   and that the menu and theme buttons stay hidden.
5. With scripts enabled on a phone, open the menu with Enter or Space.
   Tab reaches the first link. Escape returns focus to the button.
   Widen the page and check that the desktop links stay visible.
6. Switch between products in both themes. The header should stay aligned,
   and the tab icon should match the active product. Open a guide and use
   **On this page** to jump to a section.

## Publish

Pull requests require `verify` and CodeQL. A push to this repository’s
`main` starts a build. Scheduled checks pick up new product releases.
With unchanged inputs the scheduled check stops before installing
dependencies. Each build verifies the three archive digests and GitHub
attestations, tests the site on Linux and runs CodeQL. A lower product
build number or a different digest for the same number stops publication.

Each successful publication gets the next
[manual release](https://github.com/robhanlon22/rsAirwindowsDocs/releases/latest)
number. Two releases can use the same templates with different product
sources. Each immutable release includes `sources.json` and the static
site in `manual.tar.gz`.

The [Pages workflow](https://github.com/robhanlon22/rsAirwindows/blob/main/.github/workflows/manual.yml)
in rsAirwindows has a separate ten-minute schedule offset by five minutes.
GitHub can delay either check. The Pages job verifies the release, archive
and site before replacing the public manual. Each workflow uses its own
repository’s built-in token. A failed build leaves the previous site online.

Compare the [live manual version](https://robhanlon22.github.io/rsAirwindows/manual.json)
and [source list](https://robhanlon22.github.io/rsAirwindows/sources.json)
with the release. Check the three start pages, search and
[Rust reference](https://robhanlon22.github.io/rsAirwindows/api/).

GitHub can [delay or disable scheduled runs](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)
after periods of high load or repository inactivity. To retry a check,
run the corresponding workflow on `main`. If both need to run, wait for
the manual release before checking Pages.

```sh
gh workflow run manual.yml --repo robhanlon22/rsAirwindowsDocs --ref main
gh workflow run manual.yml --repo robhanlon22/rsAirwindows --ref main
```

## Credits

The original [shared site](https://github.com/robhanlon22/rsAirwindows/tree/2b1f086e08590dacb9fe4c840e0261e5e5f67597/site)
includes work from [Consolidated](https://github.com/robhanlon22/rsAirwindowsConsolidated)
and [Meter](https://github.com/robhanlon22/rsMeter). The deployed manual
carries the [suite](https://robhanlon22.github.io/rsAirwindows/LICENSE.txt),
[Consolidated](https://robhanlon22.github.io/rsAirwindows/consolidated/LICENSE.txt),
[Meter](https://robhanlon22.github.io/rsAirwindows/meter/LICENSE.txt),
[Inter](https://robhanlon22.github.io/rsAirwindows/Inter-LICENSE.txt) and
[Lucide](https://robhanlon22.github.io/rsAirwindows/Lucide-LICENSE.txt) notices.

[MIT license](LICENSE)
