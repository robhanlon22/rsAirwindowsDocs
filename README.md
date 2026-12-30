# rsAirwindowsDocs

The [rsAirwindows manual](https://robhanlon22.github.io/rsAirwindows/)
covers the individual plug-ins, Consolidated, Plus, and Meter. Search by sound
or control name to find an effect. On its page you can read Chris
Johnson’s original Airwindopedia entry where available, see what the
controls change, and find the plug-in in your recording software.

- [Individual plug-ins](https://robhanlon22.github.io/rsAirwindows/start/)
  put each effect in your recording software’s plug-in list. You can
  chain several on a track and automate them separately.
- [Consolidated](https://robhanlon22.github.io/rsAirwindows/consolidated/)
  lets you switch effects in one plug-in or try them on a WAV file in
  the standalone app.
- [Plus](https://robhanlon22.github.io/rsAirwindows/plus/) adds variations
  on Airwindows effects and original processors such as SpectralRuin.
  Install them individually or build Consolidated with Plus enabled.
- [rsMeter](https://robhanlon22.github.io/rsAirwindows/meter/) shows the
  level and attack of a stereo signal as it changes over time.

The Rust ports build on work by
[Chris Johnson](https://www.airwindows.com/) and
[Paul Walker](https://github.com/baconpaul/airwin2rack).
[Support Chris on Patreon](https://www.patreon.com/airwindows).

[Preview](#preview) · [Contributing](CONTRIBUTING.md) ·
[Manual releases](https://github.com/robhanlon22/rsAirwindowsDocs/releases)

## Preview

This repository builds the website. Each product supplies its own
guides. By default, a local build uses the latest numbered source release
of each of the four projects.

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

Open `/rsAirwindows/` at the address Astro prints. The finished site
in `dist/` includes the effect directory, full-text search, and the
rsAirwindows Rust API. For layout changes, run `npm run dev`.

## Check one product

You can [check one product’s guides](CONTRIBUTING.md#check-one-product)
without building the catalog. To see your changes in the full site,
[preview a local checkout](CONTRIBUTING.md#try-an-unpublished-guide)
of that product. See [where to edit](CONTRIBUTING.md#where-to-edit)
for the source of each page, illustration, and preset.

## Publish

The manual checks for new product releases every ten minutes. A change
to this repository’s `main` branch also starts a build. The rsAirwindows
repository publishes the verified site to GitHub Pages. See the
[live source list](https://robhanlon22.github.io/rsAirwindows/sources.json)
or [check a deployment](CONTRIBUTING.md#publish).

## Credits

The original [shared site](https://github.com/robhanlon22/rsAirwindows/tree/2b1f086e08590dacb9fe4c840e0261e5e5f67597/site)
includes work from [Consolidated](https://github.com/robhanlon22/rsAirwindowsConsolidated)
and [Meter](https://github.com/robhanlon22/rsMeter). The deployed manual
carries the [suite](https://robhanlon22.github.io/rsAirwindows/LICENSE.txt),
[Consolidated](https://robhanlon22.github.io/rsAirwindows/consolidated/LICENSE.txt),
[Plus](https://robhanlon22.github.io/rsAirwindows/plus/LICENSE.txt),
[Meter](https://robhanlon22.github.io/rsAirwindows/meter/LICENSE.txt),
[Inter](https://robhanlon22.github.io/rsAirwindows/Inter-LICENSE.txt) and
[Lucide](https://robhanlon22.github.io/rsAirwindows/Lucide-LICENSE.txt) notices.

[MIT license](LICENSE)
