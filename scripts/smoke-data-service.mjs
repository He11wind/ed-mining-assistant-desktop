import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DesktopDataService } from '../dist/main/dataService.js';

const projectRoot = path.resolve('.');
const sourceJournalDirectory = path.join(
  process.env.USERPROFILE ?? os.homedir(),
  'Saved Games',
  'Frontier Developments',
  'Elite Dangerous'
);
const testRoot = path.join(projectRoot, '.smoke-test');
const journalDirectory = path.join(testRoot, 'journal');
const runtimeRoot = path.join(testRoot, 'runtime');
const sourceJournal = fs.readdirSync(sourceJournalDirectory)
  .filter(name => name.startsWith('Journal.') && name.endsWith('.log'))
  .map(name => ({ name, modifiedAt: fs.statSync(path.join(sourceJournalDirectory, name)).mtimeMs }))
  .sort((left, right) => right.modifiedAt - left.modifiedAt)[0]?.name;

if (!sourceJournal) throw new Error('No Elite Dangerous Journal available for the smoke test.');

fs.rmSync(testRoot, { recursive: true, force: true });
fs.mkdirSync(journalDirectory, { recursive: true });
fs.mkdirSync(runtimeRoot, { recursive: true });

const journalName = 'Journal.2099-01-01T000000.01.log';
const journalPath = path.join(journalDirectory, journalName);
fs.copyFileSync(path.join(sourceJournalDirectory, sourceJournal), journalPath);
fs.copyFileSync(path.join(sourceJournalDirectory, 'Market.json'), path.join(journalDirectory, 'Market.json'));
writeCargo([{ Name: 'drones', Name_Localised: 'Limpet', Count: 40, Stolen: 0 }]);

const service = new DesktopDataService(projectRoot, runtimeRoot, false);
await service.start();
await service.updateSettings({
  ...service.getSnapshot().settings,
  journalDirectory
});

appendEvent({
  timestamp: '2099-01-01T00:01:00Z',
  event: 'ProspectedAsteroid',
  Materials: [{
    Name: '$platinum_name;',
    Name_Localised: 'Platinum',
    Proportion: 32.5
  }],
  Content: '$AsteroidMaterialContent_High;',
  Remaining: 100
});
await service.refresh();
let snapshot = service.getSnapshot();
assert(snapshot.history.runs.at(-1)?.status === 'open', 'Prospector did not open a Mining run.');
assert(snapshot.history.runs.at(-1)?.startReason === 'prospector', 'Mining run has the wrong start reason.');
assert(snapshot.history.runs.at(-1)?.prospectedAsteroids === 1, 'Prospector event was not counted.');

appendEvent({
  timestamp: '2099-01-01T00:02:00Z',
  event: 'MiningRefined',
  Type: '$platinum_name;',
  Type_Localised: 'Platinum'
});
writeCargo([
  { Name: 'drones', Name_Localised: 'Limpet', Count: 40, Stolen: 0 },
  { Name: 'platinum', Name_Localised: 'Platinum', Count: 1, Stolen: 0 }
]);
await service.refresh();
snapshot = service.getSnapshot();
assert(snapshot.history.runs.at(-1)?.refined.at(-1)?.count === 1, 'Refined cargo was not recorded.');

appendEvent({
  timestamp: '2099-01-01T00:03:00Z',
  event: 'MarketSell',
  MarketID: 4260916739,
  Type: 'platinum',
  Type_Localised: 'Platinum',
  Count: 1,
  SellPrice: 185884,
  TotalSale: 185884
});
writeCargo([{ Name: 'drones', Name_Localised: 'Limpet', Count: 40, Stolen: 0 }]);
await service.refresh();
snapshot = service.getSnapshot();
assert(snapshot.history.transactions.at(-1)?.totalSale === 185884, 'Sale was not written to history.');
assert(snapshot.history.runs.at(-1)?.status === 'closed', 'Mining run did not close after the final sale.');
assert(snapshot.history.runs.at(-1)?.endReason === 'cargo-sold-empty', 'Mining run has the wrong close reason.');
assert(snapshot.history.runs.at(-1)?.revenue === 185884, 'Sale was not linked to the Mining run.');

service.stop();
console.log(JSON.stringify({
  status: 'ok',
  sales: snapshot.history.transactions.length,
  runs: snapshot.history.runs.length,
  lastRun: snapshot.history.runs.at(-1)
}, null, 2));

function appendEvent(event) {
  fs.appendFileSync(journalPath, `${JSON.stringify(event)}\n`, 'utf8');
}

function writeCargo(inventory) {
  const cargo = {
    timestamp: '2099-01-01T00:00:00Z',
    event: 'Cargo',
    Vessel: 'Ship',
    Count: inventory.reduce((sum, item) => sum + item.Count, 0),
    Inventory: inventory
  };
  fs.writeFileSync(path.join(journalDirectory, 'Cargo.json'), JSON.stringify(cargo), 'utf8');
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
