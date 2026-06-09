import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { AppSnapshot, CargoItem, CommanderState, MarketState, MiningHotspot } from './types.js';

type SnapshotListener = (snapshot: AppSnapshot) => void;

type CoreModules = {
  findLatestJournalFile: (directory: string) => string;
  readJournalFile: (filePath: string) => Promise<CommanderState>;
  readCargoJson: (directory: string) => Promise<CargoItem[] | null>;
  readMarketJson: (directory: string) => Promise<MarketState | null>;
  analyzeLocalCargoMarket: (cargo: CargoItem[], market: MarketState) => MarketState;
  EddnMarketCache: new () => {
    loadSnapshot: (snapshot: unknown) => void;
    buildCandidates: (starPos: [number, number, number] | null, maxDistanceLy: number) => unknown[] | null;
    stats: () => { stationMarkets: number; systemCoordinates: number };
    snapshot: () => unknown;
    pruneStationMarketsOlderThan: (hours: number) => { removedStationMarkets: number; keptStationMarkets: number };
  };
  buildNearbySellAdvisor: (...args: any[]) => CommanderState['nearbySellAdvisor'];
  buildProspectorAssessment: (...args: any[]) => CommanderState['prospectorAssessment'];
  buildMiningRecommendations: (...args: any[]) => AppSnapshot['miningPlan'];
  mergeHotspots: (existing: MiningHotspot[], incoming: MiningHotspot[]) => MiningHotspot[];
  listenToEddn: (options: {
    cache: InstanceType<CoreModules['EddnMarketCache']>;
    onUpdate: () => void;
    onError: (error: Error) => void;
  }) => Promise<void>;
  searchSpanshMiningZones: (...args: any[]) => Promise<any>;
  buildSpanshMiningZoneAdvice: (...args: any[]) => AppSnapshot['spansh']['advice'];
  parseJournalLine: (line: string) => any | null;
  applySaleEventToLedger: (...args: any[]) => any;
  repriceSalesLedger: (...args: any[]) => any;
  applyMiningRunEvent: (...args: any[]) => { runs: AppSnapshot['history']['runs'] };
  applyMiningRunSale: (...args: any[]) => { runs: AppSnapshot['history']['runs'] };
  ensureCargoDetectedMiningRun: (...args: any[]) => { runs: AppSnapshot['history']['runs'] };
  startManualMiningRun: (...args: any[]) => { runs: AppSnapshot['history']['runs'] };
  closeOpenMiningRun: (...args: any[]) => { runs: AppSnapshot['history']['runs'] };
  isNewPilotZoneSystem: (system: string | null | undefined) => boolean;
  normalizeCommodityName: (value: string) => string;
};

export class DesktopDataService {
  private snapshot: AppSnapshot;
  private listeners = new Set<SnapshotListener>();
  private watcher: fs.FSWatcher | null = null;
  private refreshTimer: NodeJS.Timeout | null = null;
  private journalPollTimer: NodeJS.Timeout | null = null;
  private lastJournalSignature: string | null = null;
  private miningRunJournalFile: string | null = null;
  private miningRunJournalOffset = 0;
  private pendingMiningSaleClose = false;
  private pendingMiningSaleTimestamp: string | null = null;
  private runtimeMigrated = false;
  private refreshQueued = false;
  private core: CoreModules | null = null;
  private sellRangeLy = 30;
  private miningRangeLy = 30;
  private spanshRangeLy = 30;
  private language: AppSnapshot['settings']['language'] = 'it';
  private refreshSeconds = 30;
  private hideNewbieSystems = false;
  private marketMaxAgeHours = 72;
  private journalDirectory: string;
  private readonly consoleRoot: string;
  private marketCache: InstanceType<CoreModules['EddnMarketCache']> | null = null;
  private latestJournalState: CommanderState | null = null;
  private cacheSaveTimer: NodeJS.Timeout | null = null;
  private eddnRefreshTimer: NodeJS.Timeout | null = null;
  private eddnEmitTimer: NodeJS.Timeout | null = null;
  private stopped = false;

  constructor(
    private readonly projectRoot: string,
    consoleRoot?: string,
    private readonly eddnEnabled = true
  ) {
    this.consoleRoot = consoleRoot ?? path.resolve(projectRoot, '..', 'ed-mining-assistant');
    this.migrateRuntimeFromConsoleIfNeeded();
    const preferences = this.readDesktopPreferences();
    this.sellRangeLy = this.normalizeRange(preferences.sellRangeLy);
    this.miningRangeLy = this.normalizeRange(preferences.miningRangeLy);
    this.spanshRangeLy = this.normalizeRange(preferences.spanshRangeLy);
    this.language = this.normalizeLanguage(preferences.language);
    this.refreshSeconds = this.normalizeRefreshSeconds(preferences.refreshSeconds);
    this.hideNewbieSystems = Boolean(preferences.hideNewbieSystems);
    this.marketMaxAgeHours = this.normalizeMaxAge(preferences.marketMaxAgeHours);
    const defaultJournalDirectory = path.join(
      process.env.USERPROFILE ?? os.homedir(),
      'Saved Games',
      'Frontier Developments',
      'Elite Dangerous'
    );
    this.journalDirectory = typeof preferences.journalDirectory === 'string' && preferences.journalDirectory.length > 0
      ? preferences.journalDirectory
      : defaultJournalDirectory;

    this.snapshot = {
      status: 'loading',
      updatedAt: new Date().toISOString(),
      journalDirectory: this.journalDirectory,
      error: null,
      sellRangeLy: this.sellRangeLy,
      miningRangeLy: this.miningRangeLy,
      spanshRangeLy: this.spanshRangeLy,
      settings: this.buildSettings(false),
      marketCache: { stationMarkets: 0, systemCoordinates: 0, fileSizeBytes: 0, maxAgeHours: this.marketMaxAgeHours },
      eddn: { status: 'connecting', updates: 0, lastUpdateAt: null, error: null },
      miningPlan: { status: 'not-configured', shipReady: false, missingTools: [], recommended: [] },
      hotspots: [],
      spansh: { status: 'idle', fetchedAt: null, originSystem: null, rangeLy: 30, error: null, advice: [] },
      history: { totalRevenue: 0, totalExtraVsReference: 0, transactions: [], runs: [] },
      state: null
    };
  }

  getSnapshot(): AppSnapshot {
    return this.snapshot;
  }

  subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => this.listeners.delete(listener);
  }

  async start(): Promise<void> {
    this.core = await this.loadCore();
    this.migrateRuntimeFromConsoleIfNeeded();
    this.marketCache = new this.core.EddnMarketCache();
    const cacheSnapshot = this.readConsoleMarketCache();
    if (cacheSnapshot) this.marketCache.loadSnapshot(cacheSnapshot);
    await this.refresh();
    if (this.eddnEnabled) this.startEddn();

    this.restartWatcher();
    this.restartRefreshTimer();
    this.restartJournalPoller();
  }

  stop(): void {
    this.stopped = true;
    this.watcher?.close();
    if (this.refreshTimer) clearInterval(this.refreshTimer);
    if (this.journalPollTimer) clearInterval(this.journalPollTimer);
    if (this.cacheSaveTimer) clearTimeout(this.cacheSaveTimer);
    if (this.eddnRefreshTimer) clearTimeout(this.eddnRefreshTimer);
    if (this.eddnEmitTimer) clearTimeout(this.eddnEmitTimer);
  }

  async refresh(): Promise<void> {
    if (!this.core) return;

    try {
      const journalFile = this.core.findLatestJournalFile(this.snapshot.journalDirectory);
      const [journalState, cargo, market] = await Promise.all([
        this.core.readJournalFile(journalFile),
        this.core.readCargoJson(this.snapshot.journalDirectory),
        this.core.readMarketJson(this.snapshot.journalDirectory)
      ]);

      const activeCargo = cargo ?? journalState.cargo;
      this.latestJournalState = journalState;
      const analyzedMarket = market
        ? this.core.analyzeLocalCargoMarket(activeCargo, market)
        : journalState.market;
      this.updatePersistentLedgers(journalFile, journalState, activeCargo, analyzedMarket);
      const rawCandidates = this.marketCache!.buildCandidates(journalState.starPos, this.sellRangeLy);
      const candidates = rawCandidates && this.hideNewbieSystems
        ? rawCandidates.filter((candidate: any) => !this.core!.isNewPilotZoneSystem(candidate.starSystem))
        : rawCandidates;
      const localUnitPrices = this.buildLocalUnitPriceMap(analyzedMarket);
      const referenceUnitPrices = this.buildReferenceUnitPriceMap(analyzedMarket);
      const nearbySellAdvisor = this.core.buildNearbySellAdvisor(activeCargo, candidates, {
        maxDistanceLy: this.sellRangeLy,
        requiredLandingPad: journalState.ship.landingPadRequired,
        localCargoValue: this.isMarketAtCurrentDock(journalState, analyzedMarket) ? analyzedMarket.cargoLocalValue : null,
        localUnitPrices: this.isMarketAtCurrentDock(journalState, analyzedMarket) ? localUnitPrices : {}
      });
      const prospectorAssessment = this.core.buildProspectorAssessment(
        journalState.lastProspectedAsteroid,
        candidates,
        this.sellRangeLy,
        referenceUnitPrices
      );
      const history = this.readConsoleHistory();
      const hotspots = this.loadHotspots(journalState.miningHotspots ?? []);
      const rawMiningCandidates = this.marketCache!.buildCandidates(journalState.starPos, this.miningRangeLy);
      const miningCandidates = rawMiningCandidates && this.hideNewbieSystems
        ? rawMiningCandidates.filter((candidate: any) => !this.core!.isNewPilotZoneSystem(candidate.starSystem))
        : rawMiningCandidates;
      const baseMiningPlan = this.core.buildMiningRecommendations(journalState.ship.miningTools, miningCandidates, {
        maxDistanceLy: this.miningRangeLy,
        currentSystem: journalState.currentSystem,
        knownHotspots: hotspots
      });
      const spansh = this.buildSpanshState(journalState);
      const miningPlan = this.buildUnifiedMiningPlan(baseMiningPlan, spansh);

      this.snapshot = {
        ...this.snapshot,
        status: 'ready',
        updatedAt: new Date().toISOString(),
        error: null,
        sellRangeLy: this.sellRangeLy,
        miningRangeLy: this.miningRangeLy,
        spanshRangeLy: this.spanshRangeLy,
        settings: { ...this.snapshot.settings, ...this.buildSettings(this.snapshot.settings.launchAtLogin) },
        marketCache: this.buildCacheStats(),
        history,
        miningPlan,
        hotspots,
        spansh,
        state: {
          ...journalState,
          cargo: activeCargo,
          market: analyzedMarket,
          nearbySellAdvisor,
          prospectorAssessment
        }
      };
    } catch (error) {
      this.snapshot = {
        ...this.snapshot,
        status: 'error',
        updatedAt: new Date().toISOString(),
        error: error instanceof Error ? error.message : String(error)
      };
    }

    this.emit();
  }

  async setSellRange(value: number): Promise<AppSnapshot> {
    this.sellRangeLy = this.normalizeRange(value);
    this.saveDesktopPreferences();
    await this.refresh();
    return this.snapshot;
  }

  async setMiningRange(value: number): Promise<AppSnapshot> {
    this.miningRangeLy = this.normalizeRange(value);
    this.saveDesktopPreferences();
    await this.refresh();
    return this.snapshot;
  }

  async setSpanshRange(value: number): Promise<AppSnapshot> {
    this.spanshRangeLy = this.normalizeRange(value);
    this.saveDesktopPreferences();
    this.snapshot = {
      ...this.snapshot,
      spanshRangeLy: this.spanshRangeLy,
      spansh: {
        status: 'idle',
        fetchedAt: null,
        originSystem: this.latestJournalState?.currentSystem ?? null,
        rangeLy: this.spanshRangeLy,
        error: null,
        advice: []
      }
    };
    this.emit();
    return this.snapshot;
  }

  async updateSettings(settings: Partial<AppSnapshot['settings']>): Promise<AppSnapshot> {
    const previousDirectory = this.journalDirectory;
    this.language = this.normalizeLanguage(settings.language ?? this.language);
    this.refreshSeconds = this.normalizeRefreshSeconds(settings.refreshSeconds ?? this.refreshSeconds);
    this.hideNewbieSystems = typeof settings.hideNewbieSystems === 'boolean'
      ? settings.hideNewbieSystems
      : this.hideNewbieSystems;
    this.marketMaxAgeHours = this.normalizeMaxAge(settings.marketMaxAgeHours ?? this.marketMaxAgeHours);
    if (typeof settings.journalDirectory === 'string' && settings.journalDirectory.length > 0) {
      this.journalDirectory = settings.journalDirectory;
    }
    this.saveDesktopPreferences();
    if (this.journalDirectory !== previousDirectory) {
      this.restartWatcher();
      this.restartJournalPoller();
    }
    this.restartRefreshTimer();
    this.snapshot = {
      ...this.snapshot,
      journalDirectory: this.journalDirectory,
      settings: {
        ...this.buildSettings(settings.launchAtLogin ?? this.snapshot.settings.launchAtLogin)
      }
    };
    await this.refresh();
    return this.snapshot;
  }

  async pruneMarketCache(): Promise<{ snapshot: AppSnapshot; removed: number; kept: number }> {
    if (!this.marketCache) return { snapshot: this.snapshot, removed: 0, kept: 0 };
    const result = this.marketCache.pruneStationMarketsOlderThan(this.marketMaxAgeHours);
    this.writeJsonAtomic(this.runtimePath('market-cache.json'), this.marketCache.snapshot());
    await this.refresh();
    return { snapshot: this.snapshot, removed: result.removedStationMarkets, kept: result.keptStationMarkets };
  }

  async refreshSpansh(): Promise<AppSnapshot> {
    if (!this.core || !this.latestJournalState?.currentSystem || !this.latestJournalState.starPos) {
      this.snapshot = {
        ...this.snapshot,
        spansh: { ...this.snapshot.spansh, status: 'error', error: 'Posizione corrente non disponibile.' }
      };
      this.emit();
      return this.snapshot;
    }

    this.snapshot = { ...this.snapshot, spansh: { ...this.snapshot.spansh, status: 'loading', error: null } };
    this.emit();
    try {
      const result = await this.core.searchSpanshMiningZones(
        this.latestJournalState.currentSystem,
        this.latestJournalState.starPos,
        this.spanshRangeLy
      );
      this.writeJsonAtomic(this.runtimePath('spansh-mining-zones.json'), result);
      await this.refresh();
    } catch (error) {
      this.snapshot = {
        ...this.snapshot,
        spansh: {
          ...this.snapshot.spansh,
          status: 'error',
          error: error instanceof Error ? error.message : String(error)
        }
      };
      this.emit();
    }
    return this.snapshot;
  }

  async closeCurrentMiningRun(): Promise<AppSnapshot> {
    if (!this.core || !this.latestJournalState) return this.snapshot;
    const history = this.readConsoleHistory();
    const hasOpenRun = history.runs.some(run => run.status === 'open');
    if (!hasOpenRun) return this.snapshot;

    const closedLedger = this.core.closeOpenMiningRun(
      { runs: history.runs },
      'manual',
      new Date().toISOString(),
      this.latestJournalState
    );
    this.writeJsonAtomic(this.runtimePath('mining-runs.json'), closedLedger);
    await this.refresh();
    return this.snapshot;
  }

  async startCurrentMiningRun(): Promise<AppSnapshot> {
    if (!this.core || !this.latestJournalState) return this.snapshot;
    const history = this.readConsoleHistory();
    const ledger = this.core.startManualMiningRun(
      { runs: history.runs },
      this.latestJournalState,
      new Date().toISOString()
    );
    this.writeJsonAtomic(this.runtimePath('mining-runs.json'), ledger);
    await this.refresh();
    return this.snapshot;
  }

  exportHistory(exportDirectory?: string): { csvPath: string; jsonPath: string } {
    const history = this.readConsoleHistory();
    const exportRoot = exportDirectory ?? path.join(this.consoleRoot, '.runtime');
    const jsonPath = path.join(exportRoot, 'sales-export.json');
    const csvPath = path.join(exportRoot, 'sales-export.csv');
    const exportValue = {
      totalRevenue: history.totalRevenue,
      totalExtraVsReference: history.totalExtraVsReference,
      transactions: history.transactions
    };
    this.writeJsonAtomic(jsonPath, exportValue);
    fs.writeFileSync(csvPath, this.salesToCsv(history.transactions), 'utf8');

    if (exportDirectory) {
      const runtimeRoot = path.join(this.consoleRoot, '.runtime');
      this.writeJsonAtomic(path.join(runtimeRoot, 'sales-export.json'), exportValue);
      fs.writeFileSync(path.join(runtimeRoot, 'sales-export.csv'), this.salesToCsv(history.transactions), 'utf8');
    }
    return { csvPath, jsonPath };
  }

  private queueRefresh(): void {
    if (this.refreshQueued) return;
    this.refreshQueued = true;
    setTimeout(() => {
      this.refreshQueued = false;
      void this.refresh();
    }, 350);
  }

  private emit(): void {
    for (const listener of this.listeners) listener(this.snapshot);
  }

  private async loadCore(): Promise<CoreModules> {
    const coreRoot = path.join(this.projectRoot, 'vendor', 'core');
    const load = async <T>(relativePath: string): Promise<T> => {
      const modulePath = path.join(coreRoot, relativePath);
      return import(pathToFileURL(modulePath).href) as Promise<T>;
    };

    const [locator, reader, eventParser, cargo, market, analyzer, cache, sellAdvisor, prospectorAdvisor, miningAdvisor, hotspotStore, eddnListener, spanshSearch, spanshAdvisor, salesLedgerStore, miningRunStore, restrictedSystems] = await Promise.all([
      load<{ findLatestJournalFile: CoreModules['findLatestJournalFile'] }>('journal/journalLocator.js'),
      load<{ readJournalFile: CoreModules['readJournalFile'] }>('journal/journalReader.js'),
      load<{ parseJournalLine: CoreModules['parseJournalLine'] }>('journal/eventParser.js'),
      load<{ readCargoJson: CoreModules['readCargoJson'] }>('cargo/cargoFileReader.js'),
      load<{ readMarketJson: CoreModules['readMarketJson'] }>('market/marketFileReader.js'),
      load<{
        analyzeLocalCargoMarket: CoreModules['analyzeLocalCargoMarket'];
        normalizeCommodityName: CoreModules['normalizeCommodityName'];
      }>('market/marketAnalyzer.js'),
      load<{ EddnMarketCache: CoreModules['EddnMarketCache'] }>('market/eddnMarketCache.js'),
      load<{ buildNearbySellAdvisor: CoreModules['buildNearbySellAdvisor'] }>('market/sellAdvisor.js'),
      load<{ buildProspectorAssessment: CoreModules['buildProspectorAssessment'] }>('market/prospectorAdvisor.js'),
      load<{ buildMiningRecommendations: CoreModules['buildMiningRecommendations'] }>('market/miningAdvisor.js'),
      load<{ mergeHotspots: CoreModules['mergeHotspots'] }>('market/hotspotCacheStore.js'),
      load<{ listenToEddn: CoreModules['listenToEddn'] }>('market/eddnListener.js'),
      load<{ searchSpanshMiningZones: CoreModules['searchSpanshMiningZones'] }>('spansh/spanshMiningSearch.js'),
      load<{ buildSpanshMiningZoneAdvice: CoreModules['buildSpanshMiningZoneAdvice'] }>('spansh/spanshMiningAdvisor.js'),
      load<{
        applySaleEventToLedger: CoreModules['applySaleEventToLedger'];
        repriceSalesLedger: CoreModules['repriceSalesLedger'];
      }>('market/salesLedgerStore.js'),
      load<{
        applyMiningRunEvent: CoreModules['applyMiningRunEvent'];
        applyMiningRunSale: CoreModules['applyMiningRunSale'];
        ensureCargoDetectedMiningRun: CoreModules['ensureCargoDetectedMiningRun'];
        startManualMiningRun: CoreModules['startManualMiningRun'];
        closeOpenMiningRun: CoreModules['closeOpenMiningRun'];
      }>('mining/miningRunStore.js'),
      load<{ isNewPilotZoneSystem: CoreModules['isNewPilotZoneSystem'] }>('market/restrictedSystems.js')
    ]);

    return {
      findLatestJournalFile: locator.findLatestJournalFile,
      readJournalFile: reader.readJournalFile,
      parseJournalLine: eventParser.parseJournalLine,
      readCargoJson: cargo.readCargoJson,
      readMarketJson: market.readMarketJson,
      analyzeLocalCargoMarket: analyzer.analyzeLocalCargoMarket,
      normalizeCommodityName: analyzer.normalizeCommodityName,
      EddnMarketCache: cache.EddnMarketCache,
      buildNearbySellAdvisor: sellAdvisor.buildNearbySellAdvisor,
      buildProspectorAssessment: prospectorAdvisor.buildProspectorAssessment,
      buildMiningRecommendations: miningAdvisor.buildMiningRecommendations,
      mergeHotspots: hotspotStore.mergeHotspots,
      listenToEddn: eddnListener.listenToEddn,
      searchSpanshMiningZones: spanshSearch.searchSpanshMiningZones,
      buildSpanshMiningZoneAdvice: spanshAdvisor.buildSpanshMiningZoneAdvice,
      applySaleEventToLedger: salesLedgerStore.applySaleEventToLedger,
      repriceSalesLedger: salesLedgerStore.repriceSalesLedger,
      applyMiningRunEvent: miningRunStore.applyMiningRunEvent,
      applyMiningRunSale: miningRunStore.applyMiningRunSale,
      ensureCargoDetectedMiningRun: miningRunStore.ensureCargoDetectedMiningRun,
      startManualMiningRun: miningRunStore.startManualMiningRun,
      closeOpenMiningRun: miningRunStore.closeOpenMiningRun,
      isNewPilotZoneSystem: restrictedSystems.isNewPilotZoneSystem
    };
  }

  private readConsoleMarketCache(): unknown | null {
    const cachePath = this.runtimePath('market-cache.json');
    try {
      return JSON.parse(fs.readFileSync(cachePath, 'utf8'));
    } catch {
      return null;
    }
  }

  private readConsoleHistory(): AppSnapshot['history'] {
    const runtimeRoot = path.join(this.consoleRoot, '.runtime');
    const sales = this.readJson(path.join(runtimeRoot, 'sales-ledger.json')) as Partial<AppSnapshot['history']> | null;
    const miningRuns = this.readJson(path.join(runtimeRoot, 'mining-runs.json')) as { runs?: AppSnapshot['history']['runs'] } | null;

    return {
      totalRevenue: typeof sales?.totalRevenue === 'number' ? sales.totalRevenue : 0,
      totalExtraVsReference: typeof sales?.totalExtraVsReference === 'number' ? sales.totalExtraVsReference : 0,
      transactions: Array.isArray(sales?.transactions) ? sales.transactions : [],
      runs: Array.isArray(miningRuns?.runs) ? miningRuns.runs : []
    };
  }

  private updatePersistentLedgers(
    journalFile: string,
    state: CommanderState,
    cargo: CargoItem[],
    market: MarketState
  ): void {
    if (!this.core) return;
    const stat = fs.statSync(journalFile);
    const history = this.readConsoleHistory();
    let runLedger = { runs: history.runs };
    let salesLedger = this.readSalesLedger();
    const previousSalesIds = new Set((salesLedger.seenTransactionIds ?? []) as string[]);
    const referenceUnitPrices = this.buildReferenceUnitPriceMap(market);
    const applyEvent = (event: any): void => {
      runLedger = this.core!.applyMiningRunEvent(runLedger, event, state);
      if (event.event !== 'MarketSell') return;

      salesLedger = this.core!.applySaleEventToLedger(salesLedger, event, referenceUnitPrices);
      const transactions = Array.isArray(salesLedger.transactions) ? salesLedger.transactions : [];
      const newTransaction = transactions.find((transaction: any) => !previousSalesIds.has(transaction.id)) ?? null;
      if (newTransaction) {
        previousSalesIds.add(newTransaction.id);
        runLedger = this.core!.applyMiningRunSale(runLedger, newTransaction, state);
        this.pendingMiningSaleClose = true;
        this.pendingMiningSaleTimestamp = newTransaction.timestamp ?? event.timestamp ?? null;
      }
    };

    if (this.miningRunJournalFile !== journalFile) {
      this.miningRunJournalFile = journalFile;
      this.miningRunJournalOffset = stat.size;
      salesLedger = this.backfillLatestJournalSales(journalFile, salesLedger, referenceUnitPrices);
    } else if (stat.size > this.miningRunJournalOffset) {
      const fd = fs.openSync(journalFile, 'r');
      try {
        const buffer = Buffer.alloc(stat.size - this.miningRunJournalOffset);
        fs.readSync(fd, buffer, 0, buffer.length, this.miningRunJournalOffset);
        for (const line of buffer.toString('utf8').split(/\r?\n/)) {
          const event = this.core.parseJournalLine(line);
          if (event) applyEvent(event);
        }
      } finally {
        fs.closeSync(fd);
      }
      this.miningRunJournalOffset = stat.size;
    } else if (stat.size < this.miningRunJournalOffset) {
      this.miningRunJournalOffset = stat.size;
    }

    salesLedger = this.core.repriceSalesLedger(salesLedger, referenceUnitPrices);
    runLedger = this.core.ensureCargoDetectedMiningRun(runLedger, { ...state, cargo });
    if (this.pendingMiningSaleClose && !this.hasMiningCargo(cargo)) {
      runLedger = this.core.closeOpenMiningRun(
        runLedger,
        'cargo-sold-empty',
        this.pendingMiningSaleTimestamp ?? state.lastTimestamp,
        state
      );
      this.pendingMiningSaleClose = false;
      this.pendingMiningSaleTimestamp = null;
    }
    if (JSON.stringify(runLedger.runs) !== JSON.stringify(history.runs)) {
      this.writeJsonAtomic(this.runtimePath('mining-runs.json'), runLedger);
    }
    if (JSON.stringify(salesLedger) !== JSON.stringify(this.readSalesLedger())) {
      this.writeJsonAtomic(this.runtimePath('sales-ledger.json'), salesLedger);
    }
  }

  private backfillLatestJournalSales(
    journalFile: string,
    salesLedger: any,
    referenceUnitPrices: Record<string, number>
  ): any {
    let nextLedger = salesLedger;
    try {
      const content = fs.readFileSync(journalFile, 'utf8');
      for (const line of content.split(/\r?\n/)) {
        const event = this.core!.parseJournalLine(line);
        if (event?.event === 'MarketSell') {
          nextLedger = this.core!.applySaleEventToLedger(nextLedger, event, referenceUnitPrices);
        }
      }
      nextLedger = this.core!.repriceSalesLedger(nextLedger, referenceUnitPrices);
      if (JSON.stringify(nextLedger) !== JSON.stringify(salesLedger)) {
        this.writeJsonAtomic(this.runtimePath('sales-ledger.json'), nextLedger);
      }
    } catch {
      // The live watcher will handle later events when the Journal becomes available.
    }
    return nextLedger;
  }

  private hasMiningCargo(cargo: CargoItem[]): boolean {
    return cargo.some(item => {
      const names = [item.name, item.localisedName].map(value => this.core!.normalizeCommodityName(value));
      return !names.some(name => name === 'drones' || name === 'limpet' || name === 'limpets');
    });
  }

  private readLastJournalLine(filePath: string): string | null {
    const content = fs.readFileSync(filePath, 'utf8').trimEnd();
    if (!content) return null;
    const separator = content.lastIndexOf('\n');
    return content.slice(separator + 1).replace(/\r$/, '');
  }

  private readJson(filePath: string): unknown | null {
    try {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch {
      return null;
    }
  }

  private readSalesLedger(): any {
    const value = this.readJson(this.runtimePath('sales-ledger.json'));
    return value && typeof value === 'object'
      ? value
      : { totalRevenue: 0, totalExtraVsReference: 0, transactions: [], seenTransactionIds: [] };
  }

  private runtimePath(fileName: string): string {
    return path.join(this.consoleRoot, '.runtime', fileName);
  }

  private migrateRuntimeFromConsoleIfNeeded(): void {
    if (this.runtimeMigrated) return;
    this.runtimeMigrated = true;
    const targetRuntime = path.join(this.consoleRoot, '.runtime');

    const candidates = [
      path.resolve(this.projectRoot, '..', 'ed-mining-assistant', '.runtime'),
      path.resolve('C:\\EliteTools\\ed-mining-assistant\\.runtime')
    ].filter(candidate => path.resolve(candidate) !== path.resolve(targetRuntime));
    const sourceRuntime = candidates.find(candidate => fs.existsSync(candidate));
    if (!sourceRuntime) return;

    fs.mkdirSync(targetRuntime, { recursive: true });
    this.mergeSalesLedgers(
      path.join(sourceRuntime, 'sales-ledger.json'),
      path.join(targetRuntime, 'sales-ledger.json')
    );
    this.mergeMiningRunLedgers(
      path.join(sourceRuntime, 'mining-runs.json'),
      path.join(targetRuntime, 'mining-runs.json')
    );

    for (const fileName of ['market-cache.json', 'hotspot-cache.json', 'spansh-mining-zones.json']) {
      const source = path.join(sourceRuntime, fileName);
      const target = path.join(targetRuntime, fileName);
      if (!fs.existsSync(source)) continue;
      const sourceSize = fs.statSync(source).size;
      const targetSize = fs.existsSync(target) ? fs.statSync(target).size : 0;
      if (sourceSize > targetSize) fs.copyFileSync(source, target);
    }

    const sourcePreferences = path.join(sourceRuntime, 'desktop-preferences.json');
    const targetPreferences = path.join(targetRuntime, 'desktop-preferences.json');
    if (fs.existsSync(sourcePreferences) && !fs.existsSync(targetPreferences)) {
      fs.copyFileSync(sourcePreferences, targetPreferences);
    }
  }

  private mergeSalesLedgers(sourcePath: string, targetPath: string): void {
    const source = this.readJson(sourcePath) as any;
    if (!source || !Array.isArray(source.transactions)) return;
    const target = this.readJson(targetPath) as any;
    const transactions = new Map<string, any>();
    for (const transaction of [
      ...(Array.isArray(target?.transactions) ? target.transactions : []),
      ...source.transactions
    ]) {
      if (transaction?.id) transactions.set(transaction.id, transaction);
    }
    const mergedTransactions = [...transactions.values()]
      .sort((left, right) => String(left.timestamp ?? '').localeCompare(String(right.timestamp ?? '')))
      .slice(-100);
    const seenTransactionIds = [...new Set([
      ...(Array.isArray(target?.seenTransactionIds) ? target.seenTransactionIds : []),
      ...(Array.isArray(source.seenTransactionIds) ? source.seenTransactionIds : []),
      ...mergedTransactions.map(transaction => transaction.id)
    ])].slice(-500);
    this.writeJsonAtomic(targetPath, {
      totalRevenue: mergedTransactions.reduce((sum, transaction) => sum + Number(transaction.totalSale ?? 0), 0),
      totalExtraVsReference: mergedTransactions.reduce((sum, transaction) => sum + Number(transaction.extraVsReference ?? 0), 0),
      transactions: mergedTransactions,
      seenTransactionIds
    });
  }

  private mergeMiningRunLedgers(sourcePath: string, targetPath: string): void {
    const source = this.readJson(sourcePath) as any;
    if (!source || !Array.isArray(source.runs)) return;
    const target = this.readJson(targetPath) as any;
    const runs = new Map<string, any>();
    for (const run of [
      ...(Array.isArray(target?.runs) ? target.runs : []),
      ...source.runs
    ]) {
      if (!run?.id) continue;
      if (this.isEmptyClosedCargoRun(run)) continue;
      const existing = runs.get(run.id);
      if (!existing || this.miningRunScore(run) >= this.miningRunScore(existing)) runs.set(run.id, run);
    }
    this.writeJsonAtomic(targetPath, {
      runs: [...runs.values()]
        .sort((left, right) => String(left.startedAt ?? '').localeCompare(String(right.startedAt ?? '')))
        .slice(-50)
    });
  }

  private miningRunScore(run: any): number {
    const refined = Array.isArray(run?.refined)
      ? run.refined.reduce((sum: number, item: any) => sum + Number(item?.count ?? 0), 0)
      : 0;
    const sold = Array.isArray(run?.sold)
      ? run.sold.reduce((sum: number, item: any) => sum + Number(item?.count ?? 0), 0)
      : 0;
    return Number(run?.prospectedAsteroids ?? 0)
      + refined * 10
      + sold * 10
      + Number(run?.revenue ?? 0) / 1000
      + (run?.status === 'closed' || run?.status === 'manual-closed' ? 100 : 0);
  }

  private isEmptyClosedCargoRun(run: any): boolean {
    return run?.status === 'closed'
      && run?.startReason === 'cargo-detected'
      && Number(run?.prospectedAsteroids ?? 0) === 0
      && Number(run?.revenue ?? 0) === 0
      && (!Array.isArray(run?.refined) || run.refined.length === 0)
      && (!Array.isArray(run?.sold) || run.sold.length === 0)
      && (!Array.isArray(run?.sales) || run.sales.length === 0);
  }

  private loadHotspots(journalHotspots: MiningHotspot[]): MiningHotspot[] {
    const cached = this.readJson(this.runtimePath('hotspot-cache.json'));
    const hotspots = this.core!.mergeHotspots(Array.isArray(cached) ? cached : [], journalHotspots);
    return this.hideNewbieSystems
      ? hotspots.filter(hotspot => !this.core!.isNewPilotZoneSystem(hotspot.starSystem))
      : hotspots;
  }

  private buildSpanshState(state: CommanderState): AppSnapshot['spansh'] {
    const cached = this.readJson(this.runtimePath('spansh-mining-zones.json')) as any;
    if (!cached || !Array.isArray(cached.zones)) {
      return { status: 'idle', fetchedAt: null, originSystem: null, rangeLy: this.spanshRangeLy, error: null, advice: [] };
    }
    if (cached.rangeLy !== this.spanshRangeLy) {
      return {
        status: 'idle',
        fetchedAt: cached.fetchedAt ?? null,
        originSystem: cached.originSystem ?? null,
        rangeLy: this.spanshRangeLy,
        error: null,
        advice: []
      };
    }

    const zones = this.hideNewbieSystems
      ? cached.zones.filter((zone: any) => !this.core!.isNewPilotZoneSystem(zone.systemName))
      : cached.zones;
    const advice = this.core!.buildSpanshMiningZoneAdvice(
      zones,
      (zone: any) => this.marketCache!.buildCandidates(zone.systemPosition, this.sellRangeLy) ?? [],
      state.ship.landingPadRequired
    );
    return {
      status: 'ready',
      fetchedAt: cached.fetchedAt ?? null,
      originSystem: cached.originSystem ?? null,
      rangeLy: cached.rangeLy ?? this.spanshRangeLy,
      error: null,
      advice: advice.slice(0, 6)
    };
  }

  private buildUnifiedMiningPlan(
    basePlan: AppSnapshot['miningPlan'],
    spansh: AppSnapshot['spansh']
  ): AppSnapshot['miningPlan'] {
    const advice = spansh.advice ?? [];
    const recommendations = basePlan.recommended.map(item => {
      if (item.miningLocation) return item;
      const match = this.findSpanshMiningTarget(item.commodityName, advice);
      if (!match) return item;
      return {
        ...item,
        miningLocation: {
          commodityName: item.commodityName,
          starSystem: match.advice.zone.systemName,
          bodyName: match.advice.zone.bodyName,
          ringName: match.advice.ring.name,
          timestamp: spansh.fetchedAt
        }
      };
    });

    if (recommendations.length > 0) {
      return { ...basePlan, recommended: recommendations };
    }

    const fallback = [];
    const seen = new Set<string>();
    for (const item of advice) {
      for (const target of item.targets) {
        const key = this.core!.normalizeCommodityName(target.commodityName);
        if (seen.has(key)) continue;
        seen.add(key);
        fallback.push({
          commodityName: target.commodityName,
          bestUnitPrice: target.unitPrice,
          demand: target.demand ?? null,
          stationName: target.stationName,
          starSystem: target.marketSystem,
          distanceLy: target.marketDistanceLy,
          dataFreshness: target.freshness,
          miningLocation: {
            commodityName: target.commodityName,
            starSystem: item.zone.systemName,
            bodyName: item.zone.bodyName,
            ringName: item.ring.name,
            timestamp: spansh.fetchedAt
          }
        });
        if (fallback.length >= 5) break;
      }
      if (fallback.length >= 5) break;
    }

    return fallback.length > 0
      ? { ...basePlan, status: 'ready', recommended: fallback }
      : basePlan;
  }

  private findSpanshMiningTarget(
    commodityName: string,
    advice: AppSnapshot['spansh']['advice']
  ): { advice: AppSnapshot['spansh']['advice'][number] } | null {
    const key = this.core!.normalizeCommodityName(commodityName);
    const match = advice.find(item =>
      item.targets.some(target => this.core!.normalizeCommodityName(target.commodityName) === key)
    );
    return match ? { advice: match } : null;
  }

  private startEddn(): void {
    if (!this.core || !this.marketCache) return;
    void this.core.listenToEddn({
      cache: this.marketCache,
      onUpdate: () => {
        if (this.stopped) return;
        this.snapshot = {
          ...this.snapshot,
          eddn: {
            status: 'live',
            updates: this.snapshot.eddn.updates + 1,
            lastUpdateAt: new Date().toISOString(),
            error: null
          },
          marketCache: this.buildCacheStats()
        };
        this.queueEddnRefresh();
        this.queueCacheSave();
        this.queueEddnEmit();
      },
      onError: error => {
        this.snapshot = {
          ...this.snapshot,
          eddn: { ...this.snapshot.eddn, status: 'error', error: error.message }
        };
        this.emit();
      }
    }).catch(error => {
      this.snapshot = {
        ...this.snapshot,
        eddn: { ...this.snapshot.eddn, status: 'error', error: error.message }
      };
      this.emit();
    });
  }

  private queueEddnRefresh(): void {
    if (this.eddnRefreshTimer) return;
    this.eddnRefreshTimer = setTimeout(() => {
      this.eddnRefreshTimer = null;
      void this.refresh();
    }, 15_000);
  }

  private queueEddnEmit(): void {
    if (this.eddnEmitTimer) return;
    this.eddnEmitTimer = setTimeout(() => {
      this.eddnEmitTimer = null;
      this.emit();
    }, 1_000);
  }

  private queueCacheSave(): void {
    if (this.cacheSaveTimer) return;
    this.cacheSaveTimer = setTimeout(() => {
      this.cacheSaveTimer = null;
      if (!this.marketCache) return;
      this.writeJsonAtomic(
        this.runtimePath('market-cache.json'),
        this.marketCache.snapshot()
      );
    }, 120_000);
  }

  private writeJsonAtomic(filePath: string, value: unknown): void {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const temporaryPath = `${filePath}.desktop.tmp`;
    fs.writeFileSync(temporaryPath, JSON.stringify(value), 'utf8');
    fs.copyFileSync(temporaryPath, filePath);
    fs.unlinkSync(temporaryPath);
  }

  private readDesktopPreferences(): Partial<AppSnapshot['settings']> & {
    sellRangeLy?: number;
    miningRangeLy?: number;
    spanshRangeLy?: number;
  } {
    const value = this.readJson(this.runtimePath('desktop-preferences.json'));
    return value && typeof value === 'object'
      ? value as Partial<AppSnapshot['settings']> & {
        sellRangeLy?: number;
        miningRangeLy?: number;
        spanshRangeLy?: number;
      }
      : {};
  }

  private saveDesktopPreferences(): void {
    this.writeJsonAtomic(this.runtimePath('desktop-preferences.json'), {
      sellRangeLy: this.sellRangeLy,
      miningRangeLy: this.miningRangeLy,
      spanshRangeLy: this.spanshRangeLy,
      language: this.language,
      journalDirectory: this.journalDirectory,
      refreshSeconds: this.refreshSeconds,
      hideNewbieSystems: this.hideNewbieSystems,
      marketMaxAgeHours: this.marketMaxAgeHours
    });
  }

  private normalizeRange(value: unknown): number {
    const parsed = Number(value);
    return [30, 50, 100, 200].includes(parsed) ? parsed : 30;
  }

  private normalizeLanguage(value: unknown): AppSnapshot['settings']['language'] {
    return value === 'en' || value === 'fr' || value === 'de' ? value : 'it';
  }

  private normalizeRefreshSeconds(value: unknown): number {
    const parsed = Number(value);
    return [10, 30, 60, 300].includes(parsed) ? parsed : 30;
  }

  private normalizeMaxAge(value: unknown): number {
    const parsed = Number(value);
    return [24, 48, 72, 168].includes(parsed) ? parsed : 72;
  }

  private buildSettings(launchAtLogin: boolean): AppSnapshot['settings'] {
    return {
      language: this.language,
      journalDirectory: this.journalDirectory,
      refreshSeconds: this.refreshSeconds,
      hideNewbieSystems: this.hideNewbieSystems,
      marketMaxAgeHours: this.marketMaxAgeHours,
      launchAtLogin
    };
  }

  private restartWatcher(): void {
    this.watcher?.close();
    this.watcher = null;
    if (fs.existsSync(this.journalDirectory)) {
      this.watcher = fs.watch(this.journalDirectory, () => this.queueRefresh());
    }
  }

  private restartRefreshTimer(): void {
    if (this.refreshTimer) clearInterval(this.refreshTimer);
    this.refreshTimer = setInterval(() => void this.refresh(), this.refreshSeconds * 1_000);
  }

  private restartJournalPoller(): void {
    if (this.journalPollTimer) clearInterval(this.journalPollTimer);
    this.lastJournalSignature = this.readJournalSignature();
    this.journalPollTimer = setInterval(() => {
      const signature = this.readJournalSignature();
      if (!signature || signature === this.lastJournalSignature) return;
      this.lastJournalSignature = signature;
      this.queueRefresh();
    }, 1_000);
  }

  private readJournalSignature(): string | null {
    if (!this.core || !fs.existsSync(this.journalDirectory)) return null;
    try {
      const journalFile = this.core.findLatestJournalFile(this.journalDirectory);
      const stat = fs.statSync(journalFile);
      return `${journalFile}:${stat.size}:${stat.mtimeMs}`;
    } catch {
      return null;
    }
  }

  private buildCacheStats(): AppSnapshot['marketCache'] {
    const stats = this.marketCache?.stats() ?? { stationMarkets: 0, systemCoordinates: 0 };
    const cachePath = this.runtimePath('market-cache.json');
    let fileSizeBytes = 0;
    try {
      fileSizeBytes = fs.statSync(cachePath).size;
    } catch {
      fileSizeBytes = 0;
    }
    return { ...stats, fileSizeBytes, maxAgeHours: this.marketMaxAgeHours };
  }

  private salesToCsv(transactions: AppSnapshot['history']['transactions']): string {
    const rows = [
      ['timestamp', 'marketId', 'commodity', 'localisedName', 'count', 'unitPrice', 'totalSale', 'referenceUnitPrice', 'extraVsReference'],
      ...transactions.map(transaction => [
        transaction.timestamp ?? '',
        transaction.marketId ?? '',
        transaction.commodityName,
        transaction.localisedName,
        transaction.count,
        transaction.unitPrice,
        transaction.totalSale,
        transaction.referenceUnitPrice ?? '',
        transaction.extraVsReference ?? ''
      ])
    ];
    return rows.map(row => row.map(value => this.csvCell(String(value))).join(',')).join('\n');
  }

  private csvCell(value: string): string {
    return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  }

  private buildLocalUnitPriceMap(market: MarketState): Record<string, number> {
    const prices: Record<string, number> = {};
    for (const line of market.cargoLines) {
      if (!line.sellable || line.unitSellPrice <= 0) continue;
      prices[this.core!.normalizeCommodityName(line.cargo.name)] = line.unitSellPrice;
      prices[this.core!.normalizeCommodityName(line.cargo.localisedName)] = line.unitSellPrice;
    }
    return prices;
  }

  private buildReferenceUnitPriceMap(market: MarketState): Record<string, number> {
    const prices: Record<string, number> = {};
    for (const item of market.items as Array<{ name: string; localisedName: string; meanPrice: number | null }>) {
      if (!item.meanPrice || item.meanPrice <= 0) continue;
      prices[this.core!.normalizeCommodityName(item.name)] = item.meanPrice;
      prices[this.core!.normalizeCommodityName(item.localisedName)] = item.meanPrice;
    }
    return prices;
  }

  private isMarketAtCurrentDock(state: CommanderState, market: MarketState): boolean {
    if (!market.stationName || !market.starSystem) return false;
    if (state.docked && state.currentStation && state.currentSystem) {
      return market.stationName === state.currentStation && market.starSystem === state.currentSystem;
    }
    return Boolean(state.lastDockedStation && state.lastDockedSystem
      && market.stationName === state.lastDockedStation
      && market.starSystem === state.lastDockedSystem);
  }
}
