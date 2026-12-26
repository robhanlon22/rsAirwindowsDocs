# rsAirwindowsDocs

The [rsAirwindows manual](https://robhanlon22.github.io/rsAirwindows/) brings
three projects together. Use the directory to [build individual plug-ins](https://robhanlon22.github.io/rsAirwindows/start/),
[browse effects in Consolidated](https://robhanlon22.github.io/rsAirwindows/consolidated/start/),
or [read a sweep in rsMeter](https://robhanlon22.github.io/rsAirwindows/meter/).

The projects are independent Rust ports of work by
[Chris Johnson](https://www.airwindows.com/) and
[Paul Walker](https://github.com/baconpaul/airwin2rack).
[Support Chris on Patreon](https://www.patreon.com/airwindows).

[Preview](#preview) · [Where to edit](#where-to-edit) ·
[Update a product](#update-a-product) · [Publish](#publish)

## Preview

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

Open `/rsAirwindows/` at the address Astro prints. The build downloads
the three numbered source archives in [sources.json](sources.json),
checks their SHA-256 digests, and stages the guides, editor images and
presets. Cargo exports the catalog and builds the suite’s Rust reference.
Astro renders the pages and Pagefind indexes them. The
[final checks](scripts/finish.mjs) follow links into the reference and
verify anchors, navigation, effect identities and every preset subtype.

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
| Directory, search labels and effect pages | [Directory](src/components/Directory.astro), [routes](src/lib/products.ts) and [effect template](src/pages/plugins/%5Bslug%5D.astro) |

Compare [PurestGain](https://robhanlon22.github.io/rsAirwindows/plugins/purestgain/)
with [the same effect in Consolidated](https://robhanlon22.github.io/rsAirwindows/plugins/purestgain/?product=consolidated).
One page describes the controls and signal path. The query selects
the product’s navigation, plug-in identity, commands and preset links.
The [offline browser](https://github.com/robhanlon22/rsAirwindows/tree/main/manual)
uses the same editorial data. Shipping new text in Consolidated’s offline
browser requires updating that app’s rsAirwindows dependency.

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

After the product publishes a source release, use an authenticated
[GitHub CLI](https://cli.github.com/) to select it. For example, these
commands select Meter build 123, verify all three release assets and
build a preview.

```sh
npm run pin -- meter 123
npm run verify
npm run build
```

Use `suite` or `consolidated` for the other products. The
[pin command](scripts/pin.mjs) verifies GitHub’s attestation before it
writes the new build number and digest. Review the diff in
`sources.json`. A one-product update should change just that entry.
Commit the pins and open a pull request. Keep archives and generated
pages out of Git.

### Check the result

1. Search for `Madoggy`, bookmark it, and open **Saved**. With just that
   effect saved, the command should be `cargo xtask package all rsMadoggy`.
2. Switch to Consolidated. **Saved** should offer `favorite=Madoggy`
   for `browser.txt`. Open a console page and check the desk image,
   launch command, and link back to the individual plug-in.
3. Search for `schematic` with **Search notes** on. Try `ribbon` to
   find the Meter guide. Open **Developers** in each product and follow
   the link to its Rust API.
4. At 320, 360, 768, and 1,440 pixels wide, reload each product with
   JavaScript disabled and again with scripts blocked. Tab to
   **Developers** and follow it. Try a tap. Check that the links fit,
   and that the menu and theme buttons stay hidden.
5. With scripts enabled on a phone, open the menu with Enter or Space.
   Tab reaches the first link. Escape returns focus to the button.
   Widen the page and check that the desktop links stay visible.

## Publish

The [manual workflow](.github/workflows/manual.yml) verifies all three
release assets and tests the site on Linux. After a merge, Linux and
CodeQL must pass before the workflow publishes an immutable
[manual release](https://github.com/robhanlon22/rsAirwindowsDocs/releases/latest).
The build number counts commits on this repository’s first-parent history.

The public URL belongs to rsAirwindows. Once the intended manual is the
latest release, a maintainer with workflow access to rsAirwindows runs
the following command.

```sh
gh workflow run manual.yml --repo robhanlon22/rsAirwindows --ref main
```

That [Pages workflow](https://github.com/robhanlon22/rsAirwindows/blob/main/.github/workflows/manual.yml)
verifies the release and its static archive before deployment. Compare
[the live pins](https://robhanlon22.github.io/rsAirwindows/sources.json)
with the reviewed file. Check the three start pages, search and
[Rust reference](https://robhanlon22.github.io/rsAirwindows/api/).
This step needs no product commit or shared write token.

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
