# ED Mining Assistant Desktop

ED Mining Assistant Desktop is a local desktop and overlay companion for mining
in Elite Dangerous. Version **1.0.1** includes the installable Electron application,
dashboard, and always-on-top overlay.

## Important Overlay Requirement

Elite Dangerous must run in **Borderless** or **Windowed** mode for the overlay to
remain visible above the game. A standard Electron overlay cannot remain visible
over exclusive fullscreen mode.

Use `Ctrl+Shift+O` to show or hide the overlay.

## Main Features

- Desktop dashboard for commander, ship, cargo, market, and mining telemetry.
- Resizable, transparent, always-on-top overlay.
- Live Prospector guidance: `MINE`, `CONSIDER`, or `SKIP`.
- Mining plans combining local Journal observations, EDDN markets, and Spansh data.
- Best sell destination within configurable distance and landing-pad limits.
- Automatic and manual mining-run tracking.
- Sales and mining-run history with CSV and JSON export.
- Italian, English, French, and German application interface.

## Installation

Run:

```text
ED-Mining-Assistant-Setup-1.0.1.exe
```

Windows SmartScreen may display a warning because the current build is not signed
with a commercial code-signing certificate.

Requirements:

- Windows 10 or Windows 11, 64 bit.
- Elite Dangerous in Borderless or Windowed mode for overlay use.
- Access to the default Journal directory:

```text
%USERPROFILE%\Saved Games\Frontier Developments\Elite Dangerous
```

Application data is stored in:

```text
%APPDATA%\ED Mining Assistant\.runtime
```

Exports are stored in:

```text
%USERPROFILE%\Documents\ED Mining Assistant\Exports
```

## Data and Privacy

The application reads Elite Dangerous Journal files, `Cargo.json`, and
`Market.json` locally. It does not request Frontier account credentials.

Optional community data comes from:

- [EDDN](https://eddn.edcd.io/) for live community market messages.
- [Spansh](https://spansh.co.uk/) for searchable body, ring, reserve, and hotspot data.

Market and hotspot information may be incomplete, delayed, or inaccurate. The
application provides planning assistance only and does not guarantee prices,
demand, routes, hotspot yield, or profit.

## Development

```powershell
npm.cmd install
npm.cmd run test:integration
npm.cmd run package
```

Create the NSIS installer with:

```powershell
npm.cmd run dist
```

## Source and License

The source is publicly visible under the
[PolyForm Noncommercial License 1.0.0](LICENSE.md). This is a source-available
license, not an OSI-approved open-source license.

Noncommercial use, study, modification, forks, and redistribution are permitted
subject to the license. Commercial use, commercial forks, paid redistribution,
or incorporation into a commercial product require prior written permission from
Fudus OÜ. Copyright, license terms, and the required attribution notice must be
preserved.

See:

- [Legal information](LEGAL.en.md)
- [Acknowledgements and notices](NOTICE.md)
- [Third-party software](THIRD_PARTY_NOTICES.md)

Copyright 2026 [Fudus OÜ](https://fudus.net).
