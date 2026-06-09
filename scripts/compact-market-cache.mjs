import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cachePath = path.resolve(projectRoot, '..', 'ed-mining-assistant', '.runtime', 'market-cache.json');
const temporaryPath = `${cachePath}.compact.tmp`;
const miningNames = new Set([
  'alexandrite', 'benitoite', 'bertrandite', 'bromellite', 'cobalt', 'coltan',
  'gallite', 'gold', 'grandidierite', 'hydrogenperoxide', 'indite', 'lepidolite',
  'liquidoxygen', 'lithiumhydroxide', 'lowtemperaturediamond',
  'lowtemperaturediamonds', 'methaneclathrate', 'methanolmonohydratecrystals',
  'monazite', 'musgravite', 'osmium', 'painite', 'palladium', 'platinum',
  'praseodymium', 'rhodplumsite', 'rutile', 'samarium', 'serendibite', 'silver',
  'tritium', 'uraninite', 'voidopal', 'voidopals', 'water'
]);

const normalize = value => String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

if (!fs.existsSync(cachePath)) {
  console.log('No market cache found.');
  process.exit(0);
}

const before = fs.statSync(cachePath).size;
const snapshot = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
snapshot.stationMarkets = (snapshot.stationMarkets ?? [])
  .map(market => ({
    ...market,
    commodities: (market.commodities ?? []).filter(commodity =>
      miningNames.has(normalize(commodity.name))
      || miningNames.has(normalize(commodity.localisedName))
    )
  }))
  .filter(market => market.commodities.length > 0);

fs.writeFileSync(temporaryPath, JSON.stringify(snapshot), 'utf8');
fs.copyFileSync(temporaryPath, cachePath);
fs.unlinkSync(temporaryPath);

const after = fs.statSync(cachePath).size;
console.log(JSON.stringify({
  markets: snapshot.stationMarkets.length,
  coordinates: snapshot.systemCoordinates?.length ?? 0,
  beforeBytes: before,
  afterBytes: after
}));
