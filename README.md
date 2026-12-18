A portfolio site to show what I can do with different programming languages, made to work in the data analysis.

## Hosting (GitHub Pages — Always Active)

The live site in [`retro-arcade-portfolio/`](retro-arcade-portfolio/) deploys automatically to **GitHub Pages** via [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) on pushes to `main`.

- **One-time GitHub setup**: In your repository on GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
- **Local preview with backend**: Run `retro-arcade-portfolio/run.bat` (or `python server.py` inside `retro-arcade-portfolio/`) to preview locally with SQLite telemetry on `http://localhost:8000`. On static hosts like GitHub Pages, `telemetry.js` automatically stays in `localStorage` mode without failing `/api/telemetry` requests.

## Obsidian Vault Integration (`C:\Users\pier1\Projects`)

PowerShell sync utilities in [`scripts/`](scripts/) keep your Obsidian vault connected following your existing folder and Bases structure (`Libri/`, `Narm/`, `Writing/`, `Portfolio/`, and `Portfolio.base`):

- **Portfolio → Obsidian**: `powershell -ExecutionPolicy Bypass -File scripts\Sync-PortfolioToObsidian.ps1`
- **Obsidian → Portfolio**: `powershell -ExecutionPolicy Bypass -File scripts\Publish-ObsidianToPortfolio.ps1` (publishes notes marked `publish: true` and `portfolio_type: story | review | analysis | game`)
- **Chat Logs → Obsidian**: `powershell -ExecutionPolicy Bypass -File scripts\Export-ChatLogsToObsidian.ps1` (archives Antigravity transcripts or clipboard/text chats into `Portfolio/Chat Logs/`)
- **Interactive Menu**: Double-click [`scripts/Sync-Obsidian.bat`](scripts/Sync-Obsidian.bat)
