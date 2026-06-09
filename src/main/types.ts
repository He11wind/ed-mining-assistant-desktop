export interface CargoItem {
  name: string;
  localisedName: string;
  count: number;
}

export interface MarketLine {
  cargo: CargoItem;
  unitSellPrice: number;
  meanPrice: number | null;
  priceVsMeanPercent: number | null;
  demand: number | null;
  totalValue: number;
  sellable: boolean;
  miningPriority: string;
  localAdvice: string;
}

export interface MarketState {
  stationName: string | null;
  starSystem: string | null;
  timestamp: string | null;
  cargoLocalValue: number | null;
  cargoLines: MarketLine[];
  items: unknown[];
}

export interface MiningTools {
  miningLaser: boolean;
  abrasionBlaster: boolean;
  subSurfaceDisplacementMissile: boolean;
  seismicChargeLauncher: boolean;
  prospectorLimpetController: boolean;
  collectorLimpetController: boolean;
  detailedSurfaceScanner: boolean;
  refinery: boolean;
}

export interface CommanderState {
  commander: string | null;
  currentSystem: string | null;
  starPos: [number, number, number] | null;
  currentStation: string | null;
  lastDockedStation: string | null;
  lastDockedSystem: string | null;
  stationType: string | null;
  docked: boolean;
  ship: {
    shipType: string | null;
    shipLocalised: string | null;
    shipName: string | null;
    cargoCapacity: number | null;
    landingPadRequired: string;
    miningTools: MiningTools;
  };
  cargo: CargoItem[];
  market: MarketState;
  miningHotspots: MiningHotspot[];
  lastProspectedAsteroid: {
    content: string | null;
    motherlodeMaterial: string | null;
    remaining: number | null;
    materials: Array<{ localisedName: string; proportion: number }>;
  } | null;
  nearbySellAdvisor: {
    maxDistanceLy: number;
    status: 'not-configured' | 'no-cargo' | 'no-candidates' | 'ready';
    candidateCount: number;
    results: Array<{
      candidate: {
        stationName: string;
        starSystem: string;
        distanceLy: number;
        landingPad: string;
        updatedAt: string | null;
      };
      totalValue: number;
      matchedTons: number;
      totalTons: number;
      dataAgeHours: number | null;
      dataFreshness: 'fresh' | 'stale' | 'old' | 'unknown';
      gainVsLocal: number | null;
    }>;
  };
  prospectorAssessment: {
    status: 'none' | 'no-market-data' | 'ready';
    action: 'mine' | 'consider' | 'skip' | 'unknown';
    score: number | null;
    reason: string | null;
    bestLines: Array<{
      commodityName: string;
      action: 'mine' | 'consider' | 'skip' | 'unknown';
      proportion: number;
      referenceUnitPrice: number | null;
      bestUnitPrice: number | null;
      stationName: string | null;
      starSystem: string | null;
      distanceLy: number | null;
    }>;
  };
  lastEvent: string | null;
  lastTimestamp: string | null;
  journalFile: string | null;
}

export interface AppSnapshot {
  status: 'loading' | 'ready' | 'error';
  updatedAt: string;
  journalDirectory: string;
  error: string | null;
  sellRangeLy: number;
  miningRangeLy: number;
  spanshRangeLy: number;
  settings: {
    language: 'it' | 'en' | 'fr' | 'de';
    journalDirectory: string;
    refreshSeconds: number;
    hideNewbieSystems: boolean;
    marketMaxAgeHours: number;
    launchAtLogin: boolean;
  };
  marketCache: {
    stationMarkets: number;
    systemCoordinates: number;
    fileSizeBytes: number;
    maxAgeHours: number;
  };
  eddn: {
    status: 'connecting' | 'live' | 'error' | 'stopped';
    updates: number;
    lastUpdateAt: string | null;
    error: string | null;
  };
  miningPlan: {
    status: string;
    shipReady: boolean;
    missingTools: string[];
    recommended: Array<{
      commodityName: string;
      bestUnitPrice: number;
      demand: number | null;
      stationName: string;
      starSystem: string;
      distanceLy: number;
      dataFreshness: string;
      miningLocation: MiningHotspot | null;
    }>;
  };
  hotspots: MiningHotspot[];
  spansh: {
    status: 'idle' | 'loading' | 'ready' | 'error';
    fetchedAt: string | null;
    originSystem: string | null;
    rangeLy: number;
    error: string | null;
    advice: Array<{
      zone: {
        systemName: string;
        bodyName: string;
        distanceLy: number;
        distanceToArrivalLs: number | null;
        reserveLevel: string;
      };
      ring: {
        name: string;
        type: string;
        signalCount: number;
      };
      targets: Array<{
        commodityName: string;
        hotspotCount: number;
        unitPrice: number;
        demand: number | null;
        stationName: string;
        marketSystem: string;
        marketDistanceLy: number;
        freshness: string;
      }>;
      rating: string;
      score: number;
    }>;
  };
  history: {
    totalRevenue: number;
    totalExtraVsReference: number;
    transactions: Array<{
      id: string;
      timestamp: string | null;
      marketId: number | null;
      commodityName: string;
      localisedName: string;
      count: number;
      unitPrice: number;
      totalSale: number;
      referenceUnitPrice: number | null;
      extraVsReference: number | null;
    }>;
    runs: Array<{
      id: string;
      status: 'open' | 'closed' | 'manual-closed';
      startedAt: string | null;
      endedAt: string | null;
      startSystem: string | null;
      lastSystem: string | null;
      bodyName: string | null;
      prospectedAsteroids: number;
      coreFinds: string[];
      refined: Array<{ localisedName: string; count: number }>;
      sold: Array<{ localisedName: string; count: number }>;
      revenue: number;
      extraVsReference: number;
      activeMiningMs: number;
      firstMiningActivityAt: string | null;
      lastMiningActivityAt: string | null;
    }>;
  };
  state: CommanderState | null;
}

export interface MiningHotspot {
  commodityName: string;
  bodyName: string;
  ringName: string | null;
  starSystem: string | null;
  timestamp: string | null;
}
