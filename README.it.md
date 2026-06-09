# ED Mining Assistant Desktop

ED Mining Assistant Desktop e un companion locale desktop e overlay per il mining
in Elite Dangerous. La versione **1.0.1** comprende l'applicazione Electron
installabile, la dashboard e l'overlay sempre in primo piano.

## Requisito Importante Per L'Overlay

Elite Dangerous deve essere eseguito in modalita **Borderless** oppure **Finestra**
per mantenere visibile l'overlay sopra il gioco. Un normale overlay Electron non
puo rimanere visibile sopra il fullscreen esclusivo.

Usare `Ctrl+Shift+O` per mostrare o nascondere l'overlay.

## Funzioni Principali

- Dashboard desktop per commander, nave, cargo, mercati e telemetria mining.
- Overlay trasparente, ridimensionabile e sempre in primo piano.
- Indicazioni Prospector live: `MINE`, `CONSIDER` oppure `SKIP`.
- Piano mining che combina Journal locale, mercati EDDN e dati Spansh.
- Migliore destinazione di vendita entro limiti configurabili di distanza e pad.
- Tracciamento automatico e manuale delle Mining run.
- Storico vendite e Mining run con esportazione CSV e JSON.
- Interfaccia applicativa in italiano, inglese, francese e tedesco.

## Installazione

Eseguire:

```text
ED-Mining-Assistant-Setup-1.0.1.exe
```

Windows SmartScreen puo mostrare un avviso perche la build corrente non e firmata
con un certificato commerciale di firma del codice.

Requisiti:

- Windows 10 o Windows 11 a 64 bit.
- Elite Dangerous in modalita Borderless o Finestra per usare l'overlay.
- Accesso alla cartella Journal predefinita:

```text
%USERPROFILE%\Saved Games\Frontier Developments\Elite Dangerous
```

I dati dell'applicazione sono salvati in:

```text
%APPDATA%\ED Mining Assistant\.runtime
```

Le esportazioni sono salvate in:

```text
%USERPROFILE%\Documents\ED Mining Assistant\Exports
```

## Dati E Privacy

L'applicazione legge localmente Journal, `Cargo.json` e `Market.json` di Elite
Dangerous. Non richiede le credenziali dell'account Frontier.

I dati community opzionali provengono da:

- [EDDN](https://eddn.edcd.io/) per i messaggi mercato live della community.
- [Spansh](https://spansh.co.uk/) per dati ricercabili su corpi, anelli, riserve e hotspot.

Le informazioni su mercati e hotspot possono essere incomplete, ritardate o
inesatte. L'applicazione offre solo supporto alla pianificazione e non garantisce
prezzi, domanda, rotte, resa degli hotspot o profitti.

## Sviluppo

```powershell
npm.cmd install
npm.cmd run test:integration
npm.cmd run package
```

Per creare l'installer NSIS:

```powershell
npm.cmd run dist
```

## Codice Sorgente E Licenza

Il codice sorgente e pubblicamente visibile con licenza
[PolyForm Noncommercial 1.0.0](LICENSE.md). Si tratta di una licenza
source-available, non di una licenza open source approvata OSI.

Uso, studio, modifica, fork e redistribuzione non commerciali sono consentiti nei
limiti della licenza. Uso commerciale, fork commerciali, redistribuzione a
pagamento o inclusione in prodotti commerciali richiedono il previo consenso
scritto di Fudus OÜ. Copyright, licenza e attribuzione obbligatoria devono essere
mantenuti.

Consultare:

- [Informazioni legali](LEGAL.it.md)
- [Ringraziamenti e avvisi](NOTICE.md)
- [Software di terze parti](THIRD_PARTY_NOTICES.md)

Copyright 2026 [Fudus OÜ](https://fudus.net).
