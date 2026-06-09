const $ = id => document.getElementById(id);
let currentLanguage = 'it';
let credits = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0 });
let latestSnapshot = null;
let historySearch = '';
let historyResultFilter = 'all';
let settingsOpen = false;
let settingsDirty = false;
let overlayEnabled = false;
let overlaySettingsOpen = false;
const rangeControlState = {
  sell: { busy: false, pendingValue: null },
  mining: { busy: false, pendingValue: null },
  spansh: { busy: false, pendingValue: null },
  overlaySell: { busy: false, pendingValue: null },
  overlayMining: { busy: false, pendingValue: null },
  overlaySpansh: { busy: false, pendingValue: null }
};
const translations = {
  it: {
    settingsLabel: 'Configurazione', settingsTitle: 'Impostazioni app', settingsOpen: 'Apri impostazioni',
    settingsClose: 'Chiudi impostazioni', language: 'Lingua', transparency: 'Trasparenza', refreshInterval: 'Intervallo aggiornamento',
    cacheAge: 'Età massima mercati', hideNewbie: 'Nascondi sistemi newbie/permit-risk',
    launchAtLogin: 'Avvia con Windows', journalFolder: 'Cartella Journal', choose: 'Scegli',
    saveSettings: 'Salva impostazioni', refresh: 'Aggiorna dati', commander: 'Commander',
    activeShip: 'Nave attiva', cargoHold: 'Stiva', localCargoValue: 'Valore locale cargo',
    sellAdvisor: 'Advisor vendita', bestMarkets: 'Migliori mercati', range: 'Raggio',
    miningPlan: 'Piano mining', whatToMine: 'Cosa conviene estrarre', exploration: 'Notebook esplorazione',
    knownHotspots: 'Hotspot conosciuti', recommendedZones: 'Zone minerarie consigliate',
    searchZones: 'Cerca zone', cargoManifest: 'Manifest cargo', mineralsMaterials: 'Minerali e materiali',
    prospectorLive: 'Prospector live', lastAsteroid: 'Ultimo asteroide', loadout: 'Loadout',
    miningReadiness: 'Prontezza mining', limpetCheck: 'Controllo limpet', telemetry: 'Telemetria', sourceStatus: 'Stato sorgenti',
    cacheLabel: 'Manutenzione', cacheTitle: 'Cache mercati', cleanCache: 'Pulisci cache vecchia',
    markets: 'Mercati', coordinates: 'Coordinate', size: 'Dimensione', retention: 'Conservazione',
    consoleHistory: 'Storico console', recordedSales: 'Vendite registrate', export: 'Export CSV/JSON',
    miningSessions: 'Sessioni mining', recordedRuns: 'Mining run registrate', ready: 'Dati live',
    sourceError: 'Errore sorgente', initializing: 'Inizializzazione', settingsSaved: 'Impostazioni salvate.',
    cacheCleaned: 'Cache pulita: {removed} rimossi, {kept} mantenuti.', noCargo: 'Nessun cargo rilevato.',
    noRun: 'Nessuna Mining run attiva.', noSales: 'Nessuna vendita registrata.',
    miningRun: 'Mining run', startMiningRun: 'Avvia Mining run', closeMiningRun: 'Chiudi Mining run',
    bestSaleWithin: 'Miglior vendita entro {range} LY', cargoValueLabel: 'Valore cargo', localGainLabel: 'Extra locale',
    lastEventLabel: 'Ultimo evento', lastRefresh: 'Ultimo refresh', allSales: 'Tutte le vendite',
    positiveSales: 'Solo extra positivo', negativeSales: 'Solo sotto riferimento',
    totalRevenue: 'Ricavi totali', extraReference: 'Extra vs riferimento',
    copySystem: 'Copia sistema', copied: 'Copiato', saleDestination: 'Vendita', miningDestination: 'Estrazione',
    limpetsAvailable: '{count} limpet disponibili in stiva.', noLimpets: 'Nessun limpet in stiva.', absent: 'Assenti',
    coreDetected: 'Nucleo rilevato: {material}'
  },
  en: {
    settingsLabel: 'Configuration', settingsTitle: 'App settings', settingsOpen: 'Open settings',
    settingsClose: 'Close settings', language: 'Language', transparency: 'Transparency', refreshInterval: 'Refresh interval',
    cacheAge: 'Maximum market age', hideNewbie: 'Hide newbie/permit-risk systems',
    launchAtLogin: 'Start with Windows', journalFolder: 'Journal folder', choose: 'Choose',
    saveSettings: 'Save settings', refresh: 'Refresh data', commander: 'Commander',
    activeShip: 'Active ship', cargoHold: 'Cargo hold', localCargoValue: 'Local cargo value',
    sellAdvisor: 'Sell advisor', bestMarkets: 'Best markets', range: 'Range',
    miningPlan: 'Mining plan', whatToMine: 'What to mine', exploration: 'Exploration notebook',
    knownHotspots: 'Known hotspots', recommendedZones: 'Recommended mining zones',
    searchZones: 'Search zones', cargoManifest: 'Cargo manifest', mineralsMaterials: 'Minerals and materials',
    prospectorLive: 'Live prospector', lastAsteroid: 'Last asteroid', loadout: 'Loadout',
    miningReadiness: 'Mining readiness', limpetCheck: 'Limpet check', telemetry: 'Telemetry', sourceStatus: 'Source status',
    cacheLabel: 'Maintenance', cacheTitle: 'Market cache', cleanCache: 'Clean old cache',
    markets: 'Markets', coordinates: 'Coordinates', size: 'Size', retention: 'Retention',
    consoleHistory: 'Console history', recordedSales: 'Recorded sales', export: 'Export CSV/JSON',
    miningSessions: 'Mining sessions', recordedRuns: 'Recorded Mining runs', ready: 'Live data',
    sourceError: 'Source error', initializing: 'Initializing', settingsSaved: 'Settings saved.',
    cacheCleaned: 'Cache cleaned: {removed} removed, {kept} retained.', noCargo: 'No cargo detected.',
    noRun: 'No active Mining run.', noSales: 'No recorded sales.',
    miningRun: 'Mining run', startMiningRun: 'Start Mining run', closeMiningRun: 'Close Mining run',
    bestSaleWithin: 'Best sale within {range} LY', cargoValueLabel: 'Cargo value', localGainLabel: 'Local gain',
    lastEventLabel: 'Last event', lastRefresh: 'Last refresh', allSales: 'All sales',
    positiveSales: 'Positive extra only', negativeSales: 'Below reference only',
    totalRevenue: 'Total revenue', extraReference: 'Extra vs reference',
    copySystem: 'Copy system', copied: 'Copied', saleDestination: 'Sell', miningDestination: 'Mine',
    limpetsAvailable: '{count} limpets available in cargo.', noLimpets: 'No limpets in cargo.', absent: 'None',
    coreDetected: 'Core detected: {material}'
  },
  fr: {
    settingsLabel: 'Configuration', settingsTitle: "Paramètres de l'application", settingsOpen: 'Ouvrir les paramètres',
    settingsClose: 'Fermer les paramètres', language: 'Langue', transparency: 'Transparence', refreshInterval: 'Intervalle de mise à jour',
    cacheAge: 'Âge maximal des marchés', hideNewbie: 'Masquer les systèmes débutants/à permis',
    launchAtLogin: 'Démarrer avec Windows', journalFolder: 'Dossier Journal', choose: 'Choisir',
    saveSettings: 'Enregistrer', refresh: 'Actualiser', commander: 'Commandant',
    activeShip: 'Vaisseau actif', cargoHold: 'Soute', localCargoValue: 'Valeur locale de la cargaison',
    sellAdvisor: 'Conseiller de vente', bestMarkets: 'Meilleurs marchés', range: 'Rayon',
    miningPlan: 'Plan de minage', whatToMine: 'Que miner', exploration: "Carnet d'exploration",
    knownHotspots: 'Hotspots connus', recommendedZones: 'Zones minières recommandées',
    searchZones: 'Chercher des zones', cargoManifest: 'Manifeste de cargaison', mineralsMaterials: 'Minéraux et matériaux',
    prospectorLive: 'Prospecteur en direct', lastAsteroid: 'Dernier astéroïde', loadout: 'Équipement',
    miningReadiness: 'Préparation minage', limpetCheck: 'Contrôle des limpets', telemetry: 'Télémétrie', sourceStatus: 'État des sources',
    cacheLabel: 'Maintenance', cacheTitle: 'Cache des marchés', cleanCache: 'Nettoyer le cache',
    markets: 'Marchés', coordinates: 'Coordonnées', size: 'Taille', retention: 'Conservation',
    consoleHistory: 'Historique console', recordedSales: 'Ventes enregistrées', export: 'Exporter CSV/JSON',
    miningSessions: 'Sessions de minage', recordedRuns: 'Mining runs enregistrées', ready: 'Données en direct',
    sourceError: 'Erreur de source', initializing: 'Initialisation', settingsSaved: 'Paramètres enregistrés.',
    cacheCleaned: 'Cache nettoyé : {removed} supprimés, {kept} conservés.', noCargo: 'Aucune cargaison détectée.',
    noRun: 'Aucune Mining run active.', noSales: 'Aucune vente enregistrée.',
    miningRun: 'Mining run', startMiningRun: 'Démarrer la Mining run', closeMiningRun: 'Fermer la Mining run',
    bestSaleWithin: 'Meilleure vente dans un rayon de {range} AL', cargoValueLabel: 'Valeur cargaison', localGainLabel: 'Gain local',
    lastEventLabel: 'Dernier événement', lastRefresh: 'Dernière actualisation', allSales: 'Toutes les ventes',
    positiveSales: 'Extra positif uniquement', negativeSales: 'Sous la référence uniquement',
    totalRevenue: 'Revenus totaux', extraReference: 'Extra vs référence',
    copySystem: 'Copier le système', copied: 'Copié', saleDestination: 'Vente', miningDestination: 'Extraction',
    limpetsAvailable: '{count} limpets disponibles en soute.', noLimpets: 'Aucun limpet en soute.', absent: 'Absents',
    coreDetected: 'Noyau détecté : {material}'
  },
  de: {
    settingsLabel: 'Konfiguration', settingsTitle: 'App-Einstellungen', settingsOpen: 'Einstellungen öffnen',
    settingsClose: 'Einstellungen schließen', language: 'Sprache', transparency: 'Transparenz', refreshInterval: 'Aktualisierungsintervall',
    cacheAge: 'Maximales Marktalter', hideNewbie: 'Anfänger-/Permit-Systeme ausblenden',
    launchAtLogin: 'Mit Windows starten', journalFolder: 'Journal-Ordner', choose: 'Auswählen',
    saveSettings: 'Einstellungen speichern', refresh: 'Daten aktualisieren', commander: 'Commander',
    activeShip: 'Aktives Schiff', cargoHold: 'Frachtraum', localCargoValue: 'Lokaler Frachtwert',
    sellAdvisor: 'Verkaufsberater', bestMarkets: 'Beste Märkte', range: 'Reichweite',
    miningPlan: 'Mining-Plan', whatToMine: 'Was abbauen', exploration: 'Erkundungsnotizbuch',
    knownHotspots: 'Bekannte Hotspots', recommendedZones: 'Empfohlene Mining-Zonen',
    searchZones: 'Zonen suchen', cargoManifest: 'Frachtmanifest', mineralsMaterials: 'Mineralien und Materialien',
    prospectorLive: 'Prospektor live', lastAsteroid: 'Letzter Asteroid', loadout: 'Ausrüstung',
    miningReadiness: 'Mining-Bereitschaft', limpetCheck: 'Limpet-Kontrolle', telemetry: 'Telemetrie', sourceStatus: 'Quellenstatus',
    cacheLabel: 'Wartung', cacheTitle: 'Markt-Cache', cleanCache: 'Alten Cache löschen',
    markets: 'Märkte', coordinates: 'Koordinaten', size: 'Größe', retention: 'Aufbewahrung',
    consoleHistory: 'Konsolenverlauf', recordedSales: 'Gespeicherte Verkäufe', export: 'CSV/JSON exportieren',
    miningSessions: 'Mining-Sitzungen', recordedRuns: 'Gespeicherte Mining runs', ready: 'Live-Daten',
    sourceError: 'Quellenfehler', initializing: 'Initialisierung', settingsSaved: 'Einstellungen gespeichert.',
    cacheCleaned: 'Cache bereinigt: {removed} entfernt, {kept} behalten.', noCargo: 'Keine Fracht erkannt.',
    noRun: 'Keine aktive Mining run.', noSales: 'Keine Verkäufe gespeichert.',
    miningRun: 'Mining run', startMiningRun: 'Mining run starten', closeMiningRun: 'Mining run schließen',
    bestSaleWithin: 'Bester Verkauf innerhalb {range} LJ', cargoValueLabel: 'Frachtwert', localGainLabel: 'Lokaler Mehrerlös',
    lastEventLabel: 'Letztes Ereignis', lastRefresh: 'Letzte Aktualisierung', allSales: 'Alle Verkäufe',
    positiveSales: 'Nur positiver Extraertrag', negativeSales: 'Nur unter Referenz',
    totalRevenue: 'Gesamtertrag', extraReference: 'Extra vs Referenz',
    copySystem: 'System kopieren', copied: 'Kopiert', saleDestination: 'Verkauf', miningDestination: 'Abbau',
    limpetsAvailable: '{count} Limpets im Frachtraum.', noLimpets: 'Keine Limpets im Frachtraum.', absent: 'Keine',
    coreDetected: 'Kern erkannt: {material}'
  }
};

function tx(key, values = {}) {
  let text = translations[currentLanguage]?.[key] ?? translations.it[key] ?? key;
  for (const [name, value] of Object.entries(values)) text = text.replace(`{${name}}`, String(value));
  return text;
}

function applyLanguage(language) {
  currentLanguage = ['it', 'en', 'fr', 'de'].includes(language) ? language : 'it';
  document.documentElement.lang = currentLanguage;
  credits = new Intl.NumberFormat({ it: 'it-IT', en: 'en-US', fr: 'fr-FR', de: 'de-DE' }[currentLanguage], { maximumFractionDigits: 0 });
  document.querySelectorAll('[data-i18n]').forEach(element => {
    element.textContent = tx(element.dataset.i18n);
  });
  $('toggleSettings').textContent = tx(settingsOpen ? 'settingsClose' : 'settingsOpen');
  $('toggleOverlaySettings').textContent = tx(overlaySettingsOpen ? 'settingsClose' : 'settingsOpen');
  $('historySearch').placeholder = {
    it: 'Filtra materiale...', en: 'Filter commodity...', fr: 'Filtrer le matériau...', de: 'Material filtern...'
  }[currentLanguage];
}

function formatCredits(value) {
  return `${credits.format(value || 0)} CR`;
}

function formatDate(value, withDate = false) {
  if (!value) return '--';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '--';
  return new Intl.DateTimeFormat('it-IT', {
    dateStyle: withDate ? 'short' : undefined,
    timeStyle: 'medium'
  }).format(date);
}

function render(snapshot) {
  latestSnapshot = snapshot;
  applyLanguage(settingsDirty ? $('settingLanguage').value : snapshot?.settings?.language ?? 'it');
  const state = snapshot?.state;
  const connection = $('connection');
  connection.className = `connection ${snapshot?.status || ''}`;
  connection.innerHTML = `<span></span> ${snapshot?.status === 'ready' ? tx('ready') : snapshot?.status === 'error' ? tx('sourceError') : tx('initializing')}`;
  const eddn = $('eddnStatus');
  eddn.className = `connection ${snapshot?.eddn?.status === 'live' ? 'ready' : snapshot?.eddn?.status === 'error' ? 'error' : ''}`;
  eddn.innerHTML = `<span></span> ${snapshot?.eddn?.status === 'live' ? `EDDN LIVE ${snapshot.eddn.updates}` : snapshot?.eddn?.status === 'error' ? 'EDDN ERRORE' : 'EDDN CONNESSIONE'}`;
  eddn.title = snapshot?.eddn?.error || (snapshot?.eddn?.lastUpdateAt ? `Ultimo update ${formatDate(snapshot.eddn.lastUpdateAt)}` : '');

  $('refreshTime').textContent = formatDate(snapshot?.updatedAt);
  $('errorBox').classList.toggle('hidden', !snapshot?.error);
  $('errorBox').textContent = snapshot?.error || '';
  if (!state) return;

  const cargoTons = state.cargo.reduce((total, item) => total + item.count, 0);
  const capacity = state.ship.cargoCapacity;
  const commander = state.commander || 'Commander sconosciuto';
  $('commander').textContent = commander;
  $('commanderInitial').textContent = commander.slice(0, 1).toUpperCase();
  $('location').textContent = [state.currentSystem, state.currentStation].filter(Boolean).join(' // ') || 'Posizione sconosciuta';
  $('flightStatus').textContent = state.docked ? 'DOCKED' : 'IN FLIGHT';
  $('lastEvent').textContent = state.lastEvent || 'Nessun evento';

  $('shipName').textContent = state.ship.shipName || state.ship.shipLocalised || 'Nave non rilevata';
  $('shipType').textContent = state.ship.shipName ? (state.ship.shipLocalised || state.ship.shipType || '--') : (state.ship.shipType || '--');
  $('pad').textContent = `PAD ${state.ship.landingPadRequired?.slice(0, 1) || '-'}`;
  $('cargoUsage').textContent = `${cargoTons} / ${capacity ?? '--'} t`;
  $('cargoBar').style.width = `${capacity ? Math.min(100, cargoTons / capacity * 100) : 0}%`;

  $('cargoValue').textContent = formatCredits(state.market.cargoLocalValue);
  $('marketLocation').textContent = [state.market.starSystem, state.market.stationName].filter(Boolean).join(' // ') || 'Nessun mercato locale';
  $('marketAge').textContent = state.market.timestamp ? `DATI MERCATO ${formatDate(state.market.timestamp, true)}` : 'DATI NON DISPONIBILI';
  syncRangeControl('sell', $('sellRange'), snapshot.sellRangeLy);
  syncRangeControl('mining', $('miningRange'), snapshot.miningRangeLy);
  syncRangeControl('spansh', $('spanshRange'), snapshot.spanshRangeLy);
  syncRangeControl('overlaySell', $('overlaySellRange'), snapshot.sellRangeLy);
  syncRangeControl('overlayMining', $('overlayMiningRange'), snapshot.miningRangeLy);
  syncRangeControl('overlaySpansh', $('overlaySpanshRange'), snapshot.spanshRangeLy);
  if (!settingsDirty) renderSettings(snapshot.settings);
  renderCache(snapshot.marketCache);
  renderSection('advisor vendita', () => renderSellAdvisor(snapshot));
  renderSection('piano mining', () => renderMiningPlan(snapshot.miningPlan));
  renderSection('hotspot', () => renderHotspots(snapshot.hotspots));
  renderSection('Spansh', () => renderSpansh(snapshot.spansh));
  renderSection('cargo', () => renderCargo(state));
  renderSection('prospector', () => renderProspector(state.lastProspectedAsteroid, state.prospectorAssessment));
  renderSection('limpet', () => renderLimpets(state.cargo));
  renderSection('storico', () => renderHistory(snapshot.history));
  renderSection('overlay', () => renderOverlay(snapshot));

  $('journalFile').textContent = state.journalFile?.split(/[\\/]/).pop() || '--';
  $('journalFile').title = state.journalFile || '';
  $('eventTime').textContent = formatDate(state.lastTimestamp, true);
}

function syncRangeControl(name, element, snapshotValue) {
  const control = rangeControlState[name];
  if (!control.busy && control.pendingValue === null && document.activeElement !== element) {
    element.value = String(snapshotValue);
  }
}

function renderSection(name, renderFunction) {
  try {
    renderFunction();
  } catch (error) {
    console.error(`Errore rendering ${name}:`, error);
  }
}

function renderMiningPlan(plan) {
  $('planReadiness').textContent = `${plan.recommended?.length || 0} RISORSE`;
  $('planReadiness').className = 'tag';
  const container = $('miningPlan');
  const recommendations = plan.recommended || [];
  if (!recommendations.length) {
    container.className = 'plan-list empty-state';
    container.textContent = plan.status === 'not-configured'
      ? 'Cache mercati non disponibile.'
      : 'Nessuna opportunità mining utile nel raggio selezionato.';
    return;
  }
  container.className = 'plan-list';
  container.innerHTML = recommendations.map((item, index) => `
    <div class="plan-row">
      <span class="market-rank">${index + 1}</span>
      <div>
        <strong class="plan-primary-text">${escapeHtml(item.commodityName)}</strong>
        ${item.miningLocation
          ? `<small><b>${tx('miningDestination')}:</b> <span class="inline-system">${escapeHtml(item.miningLocation.starSystem || 'Sistema sconosciuto')}${item.miningLocation.starSystem ? copySystemButton(item.miningLocation.starSystem) : ''}</span> // ${escapeHtml(item.miningLocation.bodyName)}</small>`
          : '<small>Scansiona gli anelli per localizzare un hotspot</small>'}
      </div>
      <div class="plan-location">
        <small><b>${tx('saleDestination')}:</b></small>
        <strong class="inline-system plan-primary-text">${escapeHtml(item.stationName)} // ${escapeHtml(item.starSystem)}${copySystemButton(item.starSystem)}</strong>
        <small>${item.distanceLy.toFixed(1)} LY</small>
      </div>
      <strong class="plan-price">${credits.format(item.bestUnitPrice)} CR/t</strong>
    </div>
  `).join('');
}

function renderHotspots(hotspots) {
  $('hotspotsCount').textContent = `${hotspots.length} HOTSPOT`;
  const container = $('hotspotsList');
  if (!hotspots.length) {
    container.className = 'hotspots-list empty-state';
    container.textContent = 'Nessun hotspot memorizzato.';
    return;
  }
  container.className = 'hotspots-list';
  container.innerHTML = [...hotspots].reverse().slice(0, 12).map(hotspot => `
    <div class="hotspot-row">
      <strong>${escapeHtml(hotspot.commodityName)}</strong>
      <span class="inline-system">${escapeHtml(hotspot.starSystem || 'Sistema sconosciuto')}${hotspot.starSystem ? copySystemButton(hotspot.starSystem) : ''}</span>
      <span>${escapeHtml([hotspot.bodyName, hotspot.ringName].filter(Boolean).join(' // '))}</span>
      <small>${formatDate(hotspot.timestamp, true)}</small>
    </div>
  `).join('');
}

function renderSpansh(spansh) {
  const age = $('spanshAge');
  age.textContent = spansh.status === 'loading' ? 'RICERCA...' : spansh.fetchedAt ? formatDate(spansh.fetchedAt, true) : 'CACHE --';
  const container = $('spanshList');
  if (spansh.status === 'error') {
    container.className = 'spansh-list empty-state';
    container.textContent = `Errore Spansh: ${spansh.error}`;
    return;
  }
  if (!spansh.advice.length) {
    container.className = 'spansh-list empty-state';
    container.textContent = spansh.status === 'loading'
      ? `Ricerca zone Pristine entro ${spansh.rangeLy} LY in corso...`
      : `Seleziona il raggio e avvia una ricerca Spansh entro ${spansh.rangeLy} LY.`;
    return;
  }
  container.className = 'spansh-list';
  container.innerHTML = spansh.advice.map((item, index) => {
    const target = item.targets[0];
    return `
      <div class="spansh-card">
        <div class="spansh-rank">${index + 1}</div>
        <div>
          <strong><span class="inline-system">${escapeHtml(item.zone.systemName)}${copySystemButton(item.zone.systemName)}</span> // ${escapeHtml(item.zone.bodyName)}</strong>
          <small>${item.zone.distanceLy.toFixed(1)} LY // ${escapeHtml(item.ring.type)} // ${escapeHtml(item.ring.name)} // ${item.ring.signalCount} segnali</small>
        </div>
        <div class="spansh-target">
          ${target
            ? `<strong>${escapeHtml(target.commodityName)} x${target.hotspotCount}</strong><small>${credits.format(target.unitPrice)} CR/t // ${escapeHtml(target.stationName)}</small>`
            : '<small>Nessun mercato associato</small>'}
        </div>
        <span class="rating ${item.rating}">${escapeHtml(item.rating.toUpperCase())}</span>
      </div>
    `;
  }).join('');
}

function renderHistory(history) {
  const allTransactions = [...history.transactions].reverse();
  const transactions = allTransactions.filter(transaction => {
    const matchesSearch = transaction.localisedName.toLowerCase().includes(historySearch);
    const matchesResult = historyResultFilter === 'all'
      || (historyResultFilter === 'positive' && (transaction.extraVsReference ?? 0) >= 0)
      || (historyResultFilter === 'negative' && (transaction.extraVsReference ?? 0) < 0);
    return matchesSearch && matchesResult;
  });
  $('salesCount').textContent = `${transactions.length}/${allTransactions.length} VENDITE`;
  $('historyRevenue').textContent = formatCredits(history.totalRevenue);
  $('historyExtra').textContent = formatSignedCredits(history.totalExtraVsReference);
  $('historyExtra').className = history.totalExtraVsReference >= 0 ? 'positive' : 'negative';

  const salesList = $('salesHistory');
  if (!transactions.length) {
    salesList.className = 'history-list empty-state';
    salesList.textContent = tx('noSales');
  } else {
    salesList.className = 'history-list';
    salesList.innerHTML = transactions.map(transaction => `
      <details class="history-row">
        <summary>
        <div>
          <strong>${escapeHtml(transaction.localisedName)}</strong>
          <small>${formatDate(transaction.timestamp, true)} // ${transaction.count} t</small>
        </div>
        <div class="history-price">
          <strong>${formatCredits(transaction.totalSale)}</strong>
          <small>${credits.format(transaction.unitPrice)} CR/t</small>
        </div>
        <span class="${(transaction.extraVsReference ?? 0) >= 0 ? 'positive' : 'negative'}">${formatSignedCredits(transaction.extraVsReference)}</span>
        </summary>
        <div class="sale-detail">
          <span>Quantità <strong>${transaction.count} t</strong></span>
          <span>Prezzo unitario <strong>${formatCredits(transaction.unitPrice)}/t</strong></span>
          <span>Riferimento <strong>${transaction.referenceUnitPrice ? `${formatCredits(transaction.referenceUnitPrice)}/t` : 'n/d'}</strong></span>
          <span>Totale <strong>${formatCredits(transaction.totalSale)}</strong></span>
          <span>Extra <strong>${formatSignedCredits(transaction.extraVsReference)}</strong></span>
        </div>
      </details>
    `).join('');
  }

  const runs = [...history.runs].reverse();
  $('runsCount').textContent = `${runs.length} RUN`;
  renderLiveRun(runs.find(run => run.status === 'open') || null);
  const runsList = $('runsHistory');
  if (!runs.length) {
    runsList.className = 'runs-list empty-state';
    runsList.textContent = 'Nessun run registrato.';
    return;
  }

  runsList.className = 'runs-list';
  runsList.innerHTML = runs.slice(0, 6).map(run => {
    const refinedTons = run.refined.reduce((sum, item) => sum + item.count, 0);
    const soldTons = run.sold.reduce((sum, item) => sum + item.count, 0);
    const metrics = calculateRunMetrics(run, refinedTons);
    return `
      <div class="run-card">
        <div class="run-head">
          <div>
            <strong>${escapeHtml(run.bodyName || run.startSystem || 'Run mining')}</strong>
            <small>${formatDate(run.startedAt, true)} // ${escapeHtml(run.status.toUpperCase())}</small>
          </div>
          <strong class="run-revenue">${formatCredits(run.revenue)}</strong>
        </div>
        <div class="run-stats">
          <span>DURATA TOTALE <strong>${formatDuration(metrics.elapsedMs)}</strong></span>
          <span>MINING EFFETTIVO <strong>${formatDuration(metrics.activeMs)}</strong></span>
          <span>RICAVO/ORA <strong>${formatRate(metrics.revenuePerHour, 'CR')}</strong></span>
          <span>TON/ORA <strong>${formatRate(metrics.tonsPerHour, 't')}</strong></span>
          <span>PROSPECTOR <strong>${run.prospectedAsteroids}</strong></span>
          <span>RAFFINATO <strong>${refinedTons} t</strong></span>
          <span>VENDUTO <strong>${soldTons} t</strong></span>
          <span>EXTRA <strong class="${run.extraVsReference >= 0 ? 'positive' : 'negative'}">${formatSignedCredits(run.extraVsReference)}</strong></span>
        </div>
      </div>
    `;
  }).join('');
}

function renderLiveRun(run) {
  const container = $('liveRun');
  if (!run) {
    container.className = 'live-run';
    container.innerHTML = `
      <div class="live-run-head">
        <div><span class="panel-label">${escapeHtml(tx('miningRun'))}</span><strong>${escapeHtml(tx('noRun'))}</strong></div>
        <button id="startRun" type="button">${escapeHtml(tx('startMiningRun'))}</button>
      </div>
    `;
    $('startRun').addEventListener('click', startRun);
    return;
  }
  const refinedTons = run.refined.reduce((sum, item) => sum + item.count, 0);
  const soldTons = run.sold.reduce((sum, item) => sum + item.count, 0);
  const metrics = calculateRunMetrics(run, refinedTons);
  container.className = 'live-run';
  container.innerHTML = `
    <div class="live-run-head">
      <div><span class="panel-label">Run attivo</span><strong>${escapeHtml(run.bodyName || run.startSystem || 'Sessione mining')}</strong></div>
      <button id="closeRun" type="button">${escapeHtml(tx('closeMiningRun'))}</button>
    </div>
    <div class="live-run-stats">
      <span>DURATA <strong data-run-duration="${escapeHtml(run.startedAt || '')}">${formatDuration(run.startedAt ? Date.now() - Date.parse(run.startedAt) : 0)}</strong></span>
      <span>MINING ATTIVO <strong>${formatDuration(run.activeMiningMs || 0)}</strong></span>
      <span>RICAVO/ORA <strong>${formatRate(metrics.revenuePerHour, 'CR')}</strong></span>
      <span>TON/ORA <strong>${formatRate(metrics.tonsPerHour, 't')}</strong></span>
      <span>PROSPECTOR <strong>${run.prospectedAsteroids}</strong></span>
      <span>CORE <strong>${run.coreFinds?.length || 0}</strong></span>
      <span>RAFFINATO <strong>${refinedTons} t</strong></span>
      <span>VENDUTO <strong>${soldTons} t</strong></span>
      <span>RICAVO <strong>${formatCredits(run.revenue)}</strong></span>
      <span>EXTRA <strong>${formatSignedCredits(run.extraVsReference)}</strong></span>
    </div>
  `;
  $('closeRun').addEventListener('click', closeRun);
}

async function startRun(event) {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    const snapshot = await window.edMining.startMiningRun();
    if (snapshot) render(snapshot);
  } finally {
    button.disabled = false;
  }
}

function formatDuration(milliseconds) {
  const totalMinutes = Math.max(0, Math.floor(milliseconds / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

function calculateRunMetrics(run, refinedTons) {
  const startedAt = run.startedAt ? Date.parse(run.startedAt) : Number.NaN;
  const endedAt = run.status === 'open' || !run.endedAt ? Date.now() : Date.parse(run.endedAt);
  const elapsedMs = Number.isFinite(startedAt) && Number.isFinite(endedAt)
    ? Math.max(0, endedAt - startedAt)
    : 0;
  const activeMs = Math.max(0, run.activeMiningMs || 0);
  const effectiveMs = activeMs > 0 ? activeMs : elapsedMs;
  const hours = effectiveMs > 0 ? effectiveMs / 3_600_000 : 0;
  return {
    elapsedMs,
    activeMs,
    revenuePerHour: hours > 0 ? run.revenue / hours : null,
    tonsPerHour: hours > 0 ? refinedTons / hours : null
  };
}

function formatRate(value, unit) {
  if (value == null || !Number.isFinite(value)) return 'n/d';
  return `${credits.format(value)} ${unit}/h`;
}

function applyOverlayMode(enabled) {
  overlayEnabled = Boolean(enabled);
  document.body.classList.toggle('overlay-mode', overlayEnabled);
  $('toggleOverlay').textContent = overlayEnabled ? 'Chiudi overlay' : 'Overlay';
  if (latestSnapshot) renderOverlay(latestSnapshot);
}

function renderOverlay(snapshot) {
  if (!snapshot?.state) return;
  const state = snapshot.state;
  $('overlayLocation').textContent = state.currentSystem || 'Sistema non disponibile';
  const runs = snapshot.history?.runs || [];
  const run = [...runs].reverse().find(item => item.status === 'open') || null;
  if (run) {
    $('overlayStartRun').classList.add('hidden');
    $('overlayCloseRun').classList.remove('hidden');
    const refinedTons = run.refined.reduce((sum, item) => sum + item.count, 0);
    const metrics = calculateRunMetrics(run, refinedTons);
    $('overlayRunName').textContent = run.bodyName || run.startSystem || 'Sessione mining';
    $('overlayDuration').textContent = formatDuration(metrics.elapsedMs);
    $('overlayActiveMining').textContent = formatDuration(metrics.activeMs);
    $('overlayRefined').textContent = `${refinedTons} t`;
    $('overlayTonsHour').textContent = formatRate(metrics.tonsPerHour, 't');
  } else {
    $('overlayStartRun').classList.remove('hidden');
    $('overlayCloseRun').classList.add('hidden');
    $('overlayRunName').textContent = tx('noRun');
    $('overlayDuration').textContent = '0m';
    $('overlayActiveMining').textContent = '0m';
    $('overlayRefined').textContent = '0 t';
    $('overlayTonsHour').textContent = 'n/d';
  }

  const asteroid = state.lastProspectedAsteroid;
  const assessment = state.prospectorAssessment;
  $('overlayProspector').textContent = asteroid && assessment?.action === 'unknown'
    ? 'RILEVATO'
    : assessment?.action?.toUpperCase() || 'IN ATTESA';
  if (asteroid) {
    const materials = asteroid.materials?.length
      ? asteroid.materials.map(item => `${item.localisedName}: ${item.proportion.toFixed(1)}%`).join(' // ')
      : 'Nessun materiale rilevato';
    const core = asteroid.motherlodeMaterial ? ` // CORE: ${asteroid.motherlodeMaterial}` : '';
    const remaining = asteroid.remaining == null ? '' : ` // ${asteroid.remaining.toFixed(0)}% residuo`;
    $('overlayProspectorDetail').textContent = `${asteroid.content || 'Contenuto n/d'} // ${materials}${core}${remaining}`;
  } else {
    $('overlayProspectorDetail').textContent = 'Nessun asteroide analizzato.';
  }

  const best = state.nearbySellAdvisor?.results?.[0];
  $('overlayMarketLabel').textContent = tx('bestSaleWithin', { range: snapshot.sellRangeLy });
  $('overlayMarket').innerHTML = best
    ? `<span class="inline-system">${escapeHtml(best.candidate.starSystem)}${copySystemButton(best.candidate.starSystem)}</span>`
    : 'Nessun mercato disponibile';
  $('overlayMarketDetail').textContent = best
    ? [
      best.candidate.stationName,
      `${best.candidate.distanceLy.toFixed(1)} LY`,
      `${tx('cargoValueLabel')}: ${formatCredits(best.totalValue)}`,
      best.gainVsLocal == null ? null : `${tx('localGainLabel')}: ${formatSignedCredits(best.gainVsLocal)}`
    ].filter(Boolean).join(' // ')
    : '--';
  renderOverlayExtraCards(snapshot);
}

function renderOverlayExtraCards(snapshot) {
  const state = snapshot.state;
  const cargoTons = state.cargo.reduce((sum, item) => sum + item.count, 0);
  const capacity = state.ship.cargoCapacity;
  const markets = state.nearbySellAdvisor?.results?.slice(0, 5) || [];
  const mining = snapshot.miningPlan?.recommended?.slice(0, 5) || [];
  const hotspots = snapshot.hotspots?.slice(-5).reverse() || [];
  const zones = snapshot.spansh?.advice?.slice(0, 5) || [];
  const cargo = state.cargo.slice(0, 8);
  const limpetCount = getLimpetCount(state.cargo);

  $('overlayExtraCards').innerHTML = `
    ${overlayCard('Nave e stiva', `
      ${overlayRow(state.ship.shipName || state.ship.shipLocalised || 'Nave non rilevata', state.ship.shipLocalised || state.ship.shipType || '--')}
      ${overlayRow('Carico', `${cargoTons} / ${capacity ?? '--'} t`)}
      ${overlayRow('Limpet', limpetCount > 0 ? tx('limpetsAvailable', { count: limpetCount }) : tx('absent'))}
    `)}
    ${overlayCard('Migliori mercati', markets.length
      ? markets.map(item => overlaySystemRow(
        `${item.candidate.stationName} // ${item.candidate.starSystem}`,
        item.candidate.starSystem,
        `${item.candidate.distanceLy.toFixed(1)} LY // ${formatCredits(item.totalValue)}`
      )).join('')
      : overlayEmpty('Nessun mercato disponibile.'))}
    ${overlayCard('Piano mining', mining.length
      ? mining.map(item => overlayMiningRow(
        item.commodityName,
        item.miningLocation?.starSystem || null,
        item.starSystem,
        item.bestUnitPrice
      )).join('')
      : overlayEmpty('Nessuna opportunità nel raggio selezionato.'))}
    ${overlayCard('Cargo', cargo.length
      ? cargo.map(item => overlayRow(item.localisedName, `${item.count} t`)).join('')
      : overlayEmpty('Stiva vuota.'))}
    ${overlayCard('Hotspot conosciuti', hotspots.length
      ? hotspots.map(item => overlayRow(
        item.commodityName,
        `${item.starSystem || 'Sistema sconosciuto'} // ${item.bodyName}`
      )).join('')
      : overlayEmpty('Nessun hotspot memorizzato.'))}
    ${overlayCard('Zone minerarie consigliate', zones.length
      ? zones.map(item => overlayRow(
        `${item.zone.systemName} // ${item.zone.bodyName}`,
        `${item.zone.distanceLy.toFixed(1)} LY // ${item.rating}`
      )).join('')
      : overlayEmpty('Nessuna ricerca Spansh disponibile.'))}
  `;
}

function overlayCard(title, content) {
  return `<div class="overlay-block"><span class="panel-label">${escapeHtml(title)}</span><div class="overlay-list">${content}</div></div>`;
}

function overlayRow(label, value) {
  return `<div class="overlay-row"><strong>${escapeHtml(label)}</strong><small>${escapeHtml(value)}</small></div>`;
}

function overlaySystemRow(label, systemName, value) {
  const copyButton = systemName ? copySystemButton(systemName) : '';
  return `<div class="overlay-row">
    <strong class="inline-system">${escapeHtml(label)}${copyButton}</strong>
    <small>${escapeHtml(value)}</small>
  </div>`;
}

function overlayMiningRow(commodityName, miningSystem, marketSystem, unitPrice) {
  const miningDestination = miningSystem
    ? `<span class="inline-system">${escapeHtml(miningSystem)}${copySystemButton(miningSystem)}</span>`
    : 'Hotspot da trovare';
  return `<div class="overlay-row overlay-mining-row">
    <strong>${escapeHtml(commodityName)}</strong>
    <small>${miningDestination} → ${escapeHtml(marketSystem)} // ${credits.format(unitPrice)} CR/t</small>
  </div>`;
}

function overlayEmpty(message) {
  return `<div class="overlay-empty">${escapeHtml(message)}</div>`;
}

async function closeRun(event) {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    render(await window.edMining.closeMiningRun());
  } finally {
    button.disabled = false;
  }
}

function formatSignedCredits(value) {
  if (value == null) return 'n/d';
  return `${value >= 0 ? '+' : ''}${credits.format(value)} CR`;
}

function renderSellAdvisor(snapshot) {
  const advisor = snapshot.state.nearbySellAdvisor;
  const container = $('marketCandidates');
  if (advisor.status !== 'ready' || !advisor.results.length) {
    container.className = 'market-candidates empty-state';
    const cache = snapshot.marketCache;
    if (advisor.status === 'no-cargo') {
      const utilityTons = snapshot.state.cargo
        .filter(item => ['drones', 'limpet', 'limpets'].includes(item.name.toLowerCase()))
        .reduce((total, item) => total + item.count, 0);
      container.textContent = utilityTons > 0
        ? `Nessun minerale vendibile in stiva. ${utilityTons} limpets esclusi dall'analisi; ${advisor.candidateCount} mercati disponibili entro ${snapshot.sellRangeLy} LY.`
        : `Nessun minerale vendibile in stiva. ${advisor.candidateCount} mercati disponibili entro ${snapshot.sellRangeLy} LY.`;
    } else if (advisor.status === 'not-configured') {
      container.textContent = `Cache mercati non disponibile. Mercati caricati: ${cache.stationMarkets}.`;
    } else {
      container.textContent = `Nessun mercato compatibile entro ${snapshot.sellRangeLy} LY tra ${advisor.candidateCount} candidati.`;
    }
    return;
  }

  container.className = 'market-candidates';
  container.innerHTML = advisor.results.slice(0, 3).map((result, index) => `
    <div class="market-row ${index === 0 ? 'best' : ''}">
      <div class="market-rank">${index + 1}</div>
      <div class="market-name">
        <strong>${escapeHtml(result.candidate.stationName)}</strong>
        <small><span class="inline-system">${escapeHtml(result.candidate.starSystem)}${copySystemButton(result.candidate.starSystem)}</span> // ${result.candidate.distanceLy.toFixed(1)} LY // PAD ${escapeHtml(result.candidate.landingPad.slice(0, 1))}</small>
      </div>
      <div class="market-value">
        <strong>${formatCredits(result.totalValue)}</strong>
        <small class="${(result.gainVsLocal ?? 0) >= 0 ? 'positive' : 'negative'}">${formatGain(result.gainVsLocal)}</small>
      </div>
      <span class="freshness ${result.dataFreshness}">${freshnessLabel(result.dataFreshness, result.dataAgeHours)}</span>
    </div>
  `).join('');
}

function formatGain(value) {
  if (value == null) return 'confronto locale n/d';
  return `${value >= 0 ? '+' : ''}${credits.format(value)} CR vs locale`;
}

function freshnessLabel(freshness, age) {
  if (freshness === 'fresh') return age == null ? 'AGGIORNATO' : `${Math.round(age)}H`;
  if (freshness === 'stale') return age == null ? 'NON FRESCO' : `${Math.round(age)}H`;
  return 'ETÀ N/D';
}

function renderCargo(state) {
  const lines = state.market.cargoLines?.length
    ? state.market.cargoLines
    : state.cargo.map(cargo => ({ cargo, unitSellPrice: 0, demand: null, totalValue: 0, miningPriority: 'Unknown' }));
  $('cargoCount').textContent = `${lines.length} TIPI`;
  const list = $('cargoList');

  if (!lines.length) {
    list.className = 'cargo-list empty-state';
    list.textContent = tx('noCargo');
    return;
  }

  list.className = 'cargo-list';
  list.innerHTML = lines
    .sort((a, b) => b.totalValue - a.totalValue)
    .map(line => `
      <div class="cargo-row">
        <div class="cargo-name">
          <strong>${escapeHtml(line.cargo.localisedName)}</strong>
          <small>${escapeHtml(line.miningPriority)} priority</small>
        </div>
        <div class="cargo-tons">${line.cargo.count} t</div>
        <div class="cargo-price">${line.unitSellPrice ? `${credits.format(line.unitSellPrice)} /t` : '--'}</div>
        <div>
          <div class="cargo-total">${line.totalValue ? formatCredits(line.totalValue) : '--'}</div>
          <div class="cargo-demand">${line.demand == null ? 'demand --' : `demand ${credits.format(line.demand)}`}</div>
        </div>
      </div>
    `).join('');
}

function renderProspector(prospector, assessment) {
  const content = $('prospectorContent');
  const action = $('prospectorAction');
  if (!prospector) {
    content.className = 'prospector-content empty-state';
    content.textContent = 'Nessuna scansione prospector nella sessione corrente.';
    action.className = 'action-tag neutral';
    action.textContent = 'IN ATTESA';
    return;
  }

  const decision = (assessment?.action || 'unknown').toUpperCase();
  action.className = `action-tag ${decision.toLowerCase()}`;
  action.textContent = decision;
  content.className = 'prospector-content';
  content.innerHTML = `
    <div class="prospector-summary">
      <span>${escapeHtml(formatAsteroidContent(prospector.content))}</span>
      <strong>${prospector.motherlodeMaterial ? escapeHtml(tx('coreDetected', { material: prospector.motherlodeMaterial })) : `${prospector.remaining ?? '--'}% ASTEROIDE RESIDUO`}</strong>
    </div>
    ${(assessment?.bestLines?.length ? assessment.bestLines : prospector.materials)
      .map(material => `<div class="prospector-material">
        <span>${escapeHtml(material.commodityName || material.localisedName)}</span>
        <strong>${material.proportion.toFixed(1)}%${material.bestUnitPrice ? ` // ${credits.format(material.bestUnitPrice)} CR/t` : ''}</strong>
      </div>`)
      .join('')}
  `;
}

function formatAsteroidContent(value) {
  if (!value) return 'Contenuto materiale non classificato';

  const normalized = String(value)
    .replace(/^\$/, '')
    .replace(/;$/, '')
    .replace(/^AsteroidMaterialContent_?/i, '')
    .replace(/^Material Content\s*:\s*/i, '')
    .replace(/^Contenuto materiale\s*:\s*/i, '')
    .toLowerCase();

  const labels = {
    high: 'Contenuto materiale alto',
    medium: 'Contenuto materiale medio',
    low: 'Contenuto materiale basso'
  };

  return labels[normalized] || `Contenuto materiale: ${normalized}`;
}

function getLimpetCount(cargo) {
  return cargo
    .filter(item => ['drones', 'limpet', 'limpets'].includes(item.name.toLowerCase()))
    .reduce((total, item) => total + item.count, 0);
}

function renderLimpets(cargo) {
  const count = getLimpetCount(cargo);
  $('limpetCount').textContent = `${count} LIMPET`;
  $('limpetCount').className = `tag ${count > 0 ? 'positive' : 'negative'}`;
  const status = $('limpetStatus');
  status.className = `limpet-status ${count > 0 ? 'available' : 'empty'}`;
  status.textContent = count > 0 ? tx('limpetsAvailable', { count }) : tx('noLimpets');
}

function renderSettings(settings) {
  $('settingLanguage').value = settings.language;
  $('settingRefresh').value = String(settings.refreshSeconds);
  $('settingCacheAge').value = String(settings.marketMaxAgeHours);
  $('settingHideNewbie').checked = settings.hideNewbieSystems;
  $('settingLaunchAtLogin').checked = settings.launchAtLogin;
  $('settingJournal').value = settings.journalDirectory;
  $('overlayLanguage').value = settings.language;
  $('overlayHideNewbie').checked = settings.hideNewbieSystems;
}

function markSettingsDirty() {
  settingsDirty = true;
}

function renderCache(cache) {
  $('cacheMarkets').textContent = credits.format(cache.stationMarkets);
  $('cacheCoordinates').textContent = credits.format(cache.systemCoordinates);
  $('cacheSize').textContent = `${(cache.fileSizeBytes / 1024 / 1024).toFixed(1)} MB`;
  $('cacheRetention').textContent = `${cache.maxAgeHours} h`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function copySystemButton(systemName) {
  const label = tx('copySystem');
  return `<button class="copy-system" type="button" data-copy-system="${escapeHtml(systemName)}" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}">
    <span aria-hidden="true"></span>
  </button>`;
}

document.addEventListener('click', async event => {
  const button = event.target.closest('[data-copy-system]');
  if (!button) return;
  const systemName = button.getAttribute('data-copy-system');
  const copied = await window.edMining.copyText(systemName);
  if (!copied) return;
  button.classList.add('copied');
  button.title = tx('copied');
  button.setAttribute('aria-label', tx('copied'));
  setTimeout(() => {
    button.classList.remove('copied');
    button.title = tx('copySystem');
    button.setAttribute('aria-label', tx('copySystem'));
  }, 1_500);
});

$('refresh').addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    render(await window.edMining.refresh());
  } finally {
    button.disabled = false;
  }
});

$('toggleSettings').addEventListener('click', () => {
  const panel = $('settingsPanel');
  settingsOpen = !settingsOpen;
  panel.classList.toggle('hidden', !settingsOpen);
  $('toggleSettings').textContent = tx(settingsOpen ? 'settingsClose' : 'settingsOpen');
});

$('toggleOverlay').addEventListener('click', async () => {
  applyOverlayMode(await window.edMining.setOverlayMode(true));
});

$('closeOverlay').addEventListener('click', async () => {
  applyOverlayMode(await window.edMining.setOverlayMode(false));
});

$('overlayStartRun').addEventListener('click', startRun);
$('overlayCloseRun').addEventListener('click', closeRun);

$('toggleOverlaySettings').addEventListener('click', () => {
  overlaySettingsOpen = !overlaySettingsOpen;
  $('overlaySettings').classList.toggle('hidden', !overlaySettingsOpen);
  $('toggleOverlaySettings').textContent = tx(overlaySettingsOpen ? 'settingsClose' : 'settingsOpen');
});

$('overlayLanguage').addEventListener('change', event => {
  markSettingsDirty();
  applyLanguage(event.currentTarget.value);
});

$('overlayHideNewbie').addEventListener('change', markSettingsDirty);

$('overlayOpacity').addEventListener('input', async event => {
  const percent = Number(event.currentTarget.value);
  $('overlayOpacityValue').textContent = `${percent}%`;
  await window.edMining.setOverlayOpacity(percent / 100);
});

$('saveOverlaySettings').addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  const status = $('overlaySettingsStatus');
  try {
    const current = latestSnapshot.settings;
    const snapshot = await window.edMining.updateSettings({
      ...current,
      language: $('overlayLanguage').value,
      hideNewbieSystems: $('overlayHideNewbie').checked
    });
    settingsDirty = false;
    render(snapshot);
    status.className = 'positive';
    status.textContent = tx('settingsSaved');
    overlaySettingsOpen = false;
    $('overlaySettings').classList.add('hidden');
    $('toggleOverlaySettings').textContent = tx('settingsOpen');
  } catch (error) {
    status.className = 'negative';
    status.textContent = error?.message || String(error);
  } finally {
    button.disabled = false;
  }
});

$('settingLanguage').addEventListener('change', event => {
  markSettingsDirty();
  applyLanguage(event.currentTarget.value);
});

['settingRefresh', 'settingCacheAge', 'settingHideNewbie', 'settingLaunchAtLogin'].forEach(id => {
  $(id).addEventListener('change', markSettingsDirty);
});

$('chooseJournal').addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    const directory = await window.edMining.chooseJournalDirectory();
    if (directory) {
      $('settingJournal').value = directory;
      markSettingsDirty();
    }
  } finally {
    button.disabled = false;
  }
});

$('saveSettings').addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  const status = $('settingsStatus');
  try {
    const snapshot = await window.edMining.updateSettings({
      language: $('settingLanguage').value,
      journalDirectory: $('settingJournal').value,
      refreshSeconds: Number($('settingRefresh').value),
      hideNewbieSystems: $('settingHideNewbie').checked,
      marketMaxAgeHours: Number($('settingCacheAge').value),
      launchAtLogin: $('settingLaunchAtLogin').checked
    });
    settingsDirty = false;
    render(snapshot);
    status.className = 'positive';
    status.textContent = tx('settingsSaved');
  } catch (error) {
    status.className = 'negative';
    status.textContent = error?.message || String(error);
  } finally {
    button.disabled = false;
  }
});

$('pruneCache').addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  const status = $('cacheStatus');
  try {
    const result = await window.edMining.pruneMarketCache();
    if (result) {
      render(result.snapshot);
      status.className = 'maintenance-status positive';
      status.textContent = tx('cacheCleaned', { removed: result.removed, kept: result.kept });
    }
  } catch (error) {
    status.className = 'maintenance-status negative';
    status.textContent = error?.message || String(error);
  } finally {
    button.disabled = false;
  }
});

function installRangeControl(name, elementId, updateFunction, afterUpdate) {
  const element = $(elementId);
  element.addEventListener('change', () => {
    rangeControlState[name].pendingValue = Number(element.value);
    void processRangeChange(name, element, updateFunction, afterUpdate);
  });
}

async function processRangeChange(name, element, updateFunction, afterUpdate) {
  const control = rangeControlState[name];
  if (control.busy) return;
  control.busy = true;
  element.classList.add('busy');

  try {
    while (control.pendingValue !== null) {
      const value = control.pendingValue;
      control.pendingValue = null;
      const snapshot = await updateFunction(value);
      if (afterUpdate) {
        const nextSnapshot = await afterUpdate(snapshot);
        render(nextSnapshot);
      } else {
        render(snapshot);
      }
    }
  } catch (error) {
    console.error(`Range update failed for ${name}:`, error);
  } finally {
    control.busy = false;
    element.classList.remove('busy');
  }
}

installRangeControl('sell', 'sellRange', value => window.edMining.setSellRange(value));
installRangeControl('mining', 'miningRange', value => window.edMining.setMiningRange(value));
installRangeControl(
  'spansh',
  'spanshRange',
  value => window.edMining.setSpanshRange(value),
  () => window.edMining.refreshSpansh()
);
installRangeControl('overlaySell', 'overlaySellRange', value => window.edMining.setSellRange(value));
installRangeControl('overlayMining', 'overlayMiningRange', value => window.edMining.setMiningRange(value));
installRangeControl(
  'overlaySpansh',
  'overlaySpanshRange',
  value => window.edMining.setSpanshRange(value),
  () => window.edMining.refreshSpansh()
);

$('historySearch').addEventListener('input', event => {
  historySearch = event.currentTarget.value.trim().toLowerCase();
  if (latestSnapshot) renderHistory(latestSnapshot.history);
});

$('historyResultFilter').addEventListener('change', event => {
  historyResultFilter = event.currentTarget.value;
  if (latestSnapshot) renderHistory(latestSnapshot.history);
});

$('exportHistory').addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  const status = $('exportStatus');
  status.className = '';
  status.textContent = 'Esportazione in corso...';
  try {
    const result = await window.edMining.exportHistory();
    if (result?.ok) {
      status.className = 'positive';
      status.textContent = 'Export completato. Cartella aperta.';
    } else {
      status.className = 'negative';
      status.textContent = `Export non riuscito: ${result?.error || 'errore sconosciuto'}`;
    }
  } catch (error) {
    status.className = 'negative';
    status.textContent = `Export non riuscito: ${error?.message || error}`;
  } finally {
    button.disabled = false;
  }
});

setInterval(() => {
  const duration = document.querySelector('[data-run-duration]');
  if (duration) {
    const startedAt = duration.getAttribute('data-run-duration');
    duration.textContent = formatDuration(startedAt ? Date.now() - Date.parse(startedAt) : 0);
  }
  if (overlayEnabled && latestSnapshot) renderOverlay(latestSnapshot);
}, 30_000);

window.edMining.onSnapshot(render);
window.edMining.onOverlayMode(applyOverlayMode);
window.edMining.getOverlayMode().then(applyOverlayMode);
window.edMining.getOverlayOpacity().then(value => {
  const percent = Math.round(value * 100);
  $('overlayOpacity').value = String(percent);
  $('overlayOpacityValue').textContent = `${percent}%`;
});
window.edMining.getSnapshot().then(render);
