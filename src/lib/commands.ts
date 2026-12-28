export const build = (names: string[]) => 'cargo xtask package all ' + names.join(' ');
const app = 'cargo run --locked --release -p rs-consolidated-app -- ';
export const launch = (name: string) => app + '--effect ' + name;

export function offlineTest(name: string) {
  if (name === 'DCVoltage') return app + '--render DCVoltage silence.wav dc-test.wav 1=0.01';
  if (name === 'DitherFloat')
    return app + '--render DitherFloat silence.wav dither-test.wav 1=0 2=100';
}

export const favorites = (names: string[]) =>
  names.map((name) => 'favorite=' + name.replace(/^rs/, '')).join('\n');
