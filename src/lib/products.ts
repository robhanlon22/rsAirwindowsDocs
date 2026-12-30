// Routes are relative to the suite manual. Each product owns its source,
// release sequence, issue tracker and Rust API reference.
export const names = {
  suite: 'rsAirwindows',
  consolidated: 'rsAirwindowsConsolidated',
  plus: 'rsAirwindowsPlus',
  meter: 'rsMeter',
};
export type Product = keyof typeof names;
export const products = Object.keys(names) as Product[];
export const labels = {
  suite: 'Individual plug-ins',
  consolidated: 'Consolidated',
  plus: 'Plus',
  meter: 'Meter',
};

// Source pages to check in product PRs and copy from the published release.
const standardPages = ['start', 'developers', 'rack'] as const;
export const guidePages = {
  suite: standardPages,
  consolidated: standardPages,
  plus: ['index', 'developers'],
  meter: [...standardPages, 'index'],
} as const satisfies Record<Product, readonly string[]>;

export function product(key: Product) {
  const name = names[key];
  const prefix = key === 'suite' ? '' : key + '/';
  const base = import.meta.env.BASE_URL.replace(/\/$/, '') + '/';
  const repo = 'https://github.com/robhanlon22/' + name;
  return {
    key,
    name,
    repo,
    api:
      key === 'suite'
        ? base + 'api/'
        : key === 'plus'
          ? base + 'api/airwindows_plus/'
          : 'https://robhanlon22.github.io/' + name + '/api/',
    source: (path: string) => repo + '/blob/main/' + path,
    url: (path = '') => base + prefix + path,
  };
}

// The same guide keys appear in the Pagefind index and the directory results.
export const guides = {
  'start/': 'Build and install individual plug-ins',
  'developers/': 'Plug-in development and validation',
  'rack/': 'Individual modules for VCV Rack, CV and routing',
  'consolidated/': 'Consolidated browser, controls, favorites and WAV playback',
  'consolidated/start/': 'Build and install Consolidated',
  'consolidated/rack/': 'Consolidated for VCV Rack',
  'consolidated/developers/': 'Consolidated development and validation',
  'plus/': 'Install Plus and try its effects in Consolidated',
  'plus/developers/': 'Develop and test a Plus processor',
  'meter/': 'Read the sweep and compare Meter scores',
  'meter/rack/': 'Meter for VCV Rack, polyphonic signals and CV hold',
  'meter/start/': 'Meter setup, WAV analysis and live input',
  'meter/developers/': 'Meter development and comparison tests',
};
