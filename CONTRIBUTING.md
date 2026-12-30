# Contributing to the rsAirwindows manual

For a product correction, [find the source](#where-to-edit) and
[check that product](#check-one-product). For a change to the site,
[build a preview](README.md#preview) and [check the result](#check-the-result).

## Preview a change

Open the local directory and search for **Galactic**. Choose **Read
full entry** to check that the reverb’s page includes the Airwindopedia
article.

By default, the build downloads each project’s latest numbered source
archive, verifies its SHA-256 digest, and collects the guides, editor
images, and presets. Cargo exports the suite and Plus catalogs and builds
their shared Rust reference. Astro renders the pages and Pagefind indexes them.
The [final checks](scripts/finish.mjs) follow links into the reference
and verify anchors, navigation, effect identities, and every preset subtype.

Restart `npm run dev` after changing guide sources.
Use the full build for search, license files and the Rust API. If an
archive in `.cache/archives/` fails verification, remove that file and
retry. If the download still differs, check the release before changing
a pin. Generated pages go to `dist/`. The build uses `build/` for
extracted sources and Cargo output, and `.cache/` for downloads and
staged content. Rustdoc copies parts of source paths into links, so keep
the published build outside hidden directories.

### Try an unpublished guide

Use an absolute path to a product checkout. For example, to preview a
change to the Plus listening notes on macOS or Linux, run this from the
manual repository.

```sh
PLUS_SOURCE="$HOME/Developer/rsAirwindowsPlus" npm run build
npm run preview
```

`SUITE_SOURCE`, `CONSOLIDATED_SOURCE` and `METER_SOURCE` work the same way.
You can set more than one. Each override applies to the whole product, including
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
| Plus installation, development and effect pages | [Plus guides](https://github.com/robhanlon22/rsAirwindowsPlus/tree/main/docs/manual) and [offline entries](https://github.com/robhanlon22/rsAirwindowsPlus/blob/main/processors/src/manual.rs) |
| Sweep, score, WAV analysis, Meter preview | [Meter guide and screenshot](https://github.com/robhanlon22/rsMeter/blob/main/CONTRIBUTING.md#edit-the-meter-guide) |
| Shared requirements and installation | [Build steps](src/components/Downloads.astro), [folders](src/components/PluginFolders.astro) and [32-bit hosts](src/components/HostWidth.astro) |
| Listening tests, console routing and Rack | [Listening](src/components/Listening.astro), [Rack setup](src/components/RackGuide.astro) and [Rack routing](src/content/rack.md) |
| Product links, appearance and section navigation | [Header](src/layouts/Manual.astro), [guide layout](src/layouts/GuidePage.astro) and [shared styles](src/styles/global.css) |
| Directory, search labels and effect pages | [Directory](src/components/Directory.astro), [routes](src/lib/products.ts) and [effect template](src/pages/plugins/%5Bslug%5D.astro) |

### How readers find a page

| Task | Route | What belongs here |
| --- | --- | --- |
| Look up a sound | [Effects](https://robhanlon22.github.io/rsAirwindows/) → [Galactic](https://robhanlon22.github.io/rsAirwindows/plugins/galactic/) | One page per effect with Chris Johnson’s Airwindopedia entry where available, listening notes, controls, and signal path. Keep plug-in IDs, commands and presets distinct. |
| Install or use a product | **Individual plug-ins**, **Consolidated**, **Plus** or **Meter** | Product instructions, setup and VCV Rack 2 where supported. Consolidated’s `start.md` supplies both the editor guide and setup. The install heading separates usage from installation. |
| Find a Rust API or test procedure | **Developers** → product | Each project’s developer guide and instructions for reading its Rust reference. |
| Check what changed | **Changelog** → product | The `CHANGELOG.md` in the same numbered archive as that product’s guide. |

The [offline browser](https://github.com/robhanlon22/rsAirwindows/tree/main/manual)
uses the same editorial data. To ship new text in Consolidated’s offline
browser, update the app’s dependency on the project that supplies the
entry, rsAirwindows or rsAirwindowsPlus.

The [catalog build](scripts/catalog.mjs) copies the light and dark app icons
from `packaging/` in rsAirwindows and `app/` in each standalone app.
It pairs the Galactic and Meter screenshots in `docs/manual/` with the
light previews in each product’s `editor/` directory. Update the artwork
in the product that ships it.

### Check one product

The [guide check](.github/actions/check-guides/action.yml) parses each
section with the site renderer and checks the screenshots without building
the catalog.
From this checkout after `npm ci --ignore-scripts`, run the corresponding
command against the product you edited.

```sh
node scripts/check-guides.mjs suite ../rsAirwindows/docs/manual
node scripts/check-guides.mjs consolidated ../rsAirwindowsConsolidated/docs/manual
node scripts/check-guides.mjs plus ../rsAirwindowsPlus/docs/manual
node scripts/check-guides.mjs meter ../rsMeter/docs/manual
```

When the guide format changes, update the pinned action in the products
that use it. The full site still checks links, catalog coverage and presets
against the published archives.

### Guide format

The suite, Consolidated and Meter ship `docs/manual/start.md`, `developers.md`
and `rack.md`. Meter also ships `index.md`. Plus ships `index.md` and
`developers.md`. Start with a title and a short opening
paragraph. Keep a blank line between blocks. Use absolute links, local
fragments and relative image paths. Write explicit section IDs as
`<h2 id="install">Install a plug-in</h2>` on their own line. A fenced
`sh` block becomes a copyable command.

The [reader](src/lib/guides.ts) checks the order of standalone comments
that mark shared content. On a start page, `<!-- downloads -->` inserts
shared build requirements and the standalone app command where applicable.
The two `folders` comments enclose product-specific macOS instructions.
`<!-- i686 -->` adds the 32-bit requirements. The individual plug-in guide
supplies the two effect-specific build commands after `downloads` and
`i686`. Use the same effect for both. The two effect guides finish
with `<!-- listening -->`. On a Rack page,
`<!-- patch -->` starts the product’s patch after the shared installation
steps. Meter’s `<!-- credits -->` supplies its own attribution.

## Update a product

Publish a numbered source release in the product repository. The
[manual workflow](.github/workflows/manual.yml) is scheduled to check all four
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

To try a particular release, run `npm run pin -- plus 5`, then rebuild.
Version 5 is the first Plus release with a catalog exporter and guides.
Use `suite`, `consolidated` or `meter` for the other products.
The [pin command](scripts/pin.mjs) keeps the other selections, or picks
their latest releases if there is no local file. It checks all four
attestations before writing `sources.json`. Git ignores this file.
Remove it to follow the latest releases again.

To preview current templates with an older three-product `sources.json`,
run `npm run pin -- plus 5` to add Plus before verification. To reproduce
that older manual exactly, use its own release tag and original source list.

### Check the result

1. Search for `Mackity`, bookmark it, and open **Saved**. With just that
   effect saved, the command should be `cargo xtask package all rsMackity`.
2. In that same list, **Use in Consolidated** should offer
   `favorite=Mackity` for `browser.txt`. Open a console page and check
   the desk image, build command and launch command.
3. Search for `schematic` with **Search notes** on. Open a result and
   expand the Airwindopedia entry. Try `ribbon` to find the Meter guide.
   In **Developers**, check how to open each product’s Rust reference.
   In **Changelog**, check all four products against their releases.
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
7. Select **Plus** in the directory. Open **SpectralRuin** and check the
   Tune default of 187.5 Hz. Save it alongside **Mackity**. In **Saved**,
   check that the suite and Plus have separate build commands and that
   the instructions for Consolidated include the `plus` feature.

## Publish

Pull requests require `verify` and CodeQL. A push to this repository’s
`main` starts a build. Scheduled checks pick up new product releases.
With unchanged inputs the scheduled check stops before installing
dependencies. Each build verifies the four archive digests and GitHub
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
with the release. Check all four product guides, search and
[Rust reference](https://robhanlon22.github.io/rsAirwindows/api/).

GitHub can [delay or disable scheduled runs](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)
after periods of high load or repository inactivity. To retry a check,
run the corresponding workflow on `main`. If both need to run, wait for
the manual release before checking Pages.

```sh
gh workflow run manual.yml --repo robhanlon22/rsAirwindowsDocs --ref main
gh workflow run manual.yml --repo robhanlon22/rsAirwindows --ref main
```
