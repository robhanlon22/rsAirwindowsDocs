import assert from 'node:assert/strict';
import test from 'node:test';
import { launch, savedCommands } from '../src/lib/commands.ts';

const suite = { name: 'rsGalactic', plus: false };
const fork = { name: 'rsMadoggy', plus: true };
const original = { name: 'rsSpectralRuin', plus: true };

test('offer only the relevant source folders for a saved list', () => {
  assert.deepEqual(savedCommands([]), { suite: '', plus: '', favorites: '' });
  assert.deepEqual(savedCommands([suite]), {
    suite: 'cargo xtask package all rsGalactic',
    plus: '',
    favorites: 'favorite=Galactic',
  });
  assert.deepEqual(savedCommands([fork, original]), {
    suite: '',
    plus: 'cargo xtask package all',
    favorites: 'favorite=Madoggy\nfavorite=SpectralRuin',
  });
});

test('keep both build commands and a single favorites list in directory order', () => {
  assert.deepEqual(savedCommands([fork, suite, original]), {
    suite: 'cargo xtask package all rsGalactic',
    plus: 'cargo xtask package all',
    favorites: 'favorite=Madoggy\nfavorite=Galactic\nfavorite=SpectralRuin',
  });
});

test('pass the Plus feature to Cargo only when the selected effect needs it', () => {
  const app = 'cargo run --locked --release -p rs-consolidated-app';
  assert.equal(launch('Galactic'), app + ' -- --effect Galactic');
  assert.equal(launch('SpectralRuin', true), app + ' --features plus -- --effect SpectralRuin');
});
