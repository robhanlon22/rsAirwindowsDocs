export const build = (names: string[]) => 'cargo xtask package all ' + names.join(' ');
// The Plus packager always includes its entire collection.
export const buildPlus = 'cargo xtask package all';
const app = (plus = false) =>
  'cargo run --locked --release -p rs-consolidated-app' + (plus ? ' --features plus' : '') + ' -- ';
export const launch = (name: string, plus = false) => app(plus) + '--effect ' + name;

export function offlineTest(name: string) {
  if (name === 'DCVoltage') return app() + '--render DCVoltage silence.wav dc-test.wav 1=0.01';
  if (name === 'DitherFloat')
    return app() + '--render DitherFloat silence.wav dither-test.wav 1=0 2=100';
}

export function savedCommands(saved: { name: string; plus: boolean }[]) {
  const suite = saved.filter((e) => !e.plus).map((e) => e.name);
  return {
    suite: suite.length ? build(suite) : '',
    plus: saved.some((e) => e.plus) ? buildPlus : '',
    favorites: saved.map((e) => 'favorite=' + e.name.replace(/^rs/, '')).join('\n'),
  };
}
