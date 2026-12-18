# CYBERVAULT // Multi-Language Flash Arcade & Telemetry Lab

A retro 2000s Flash game portal portfolio template designed to showcase the different programming languages you develop in (Python, Rust, C++, TypeScript, Go, Godot/GDScript, Lua, etc.), collect real gameplay session telemetry, and publish empirical data science and systems engineering analysis directly on the site.

---

## 🕹️ Key Features

1. **Classic 2000s Flash Portal Experience**:
   - Nostalgic Newgrounds / Miniclip / Armor Games visual aesthetics:
     - CRT scanline overlay toggle
     - Emulated Flash / WebAssembly player frame with retro top controls and bezel
     - Preloader progress bar animation
     - Sound effects toggle with procedural 8-bit Web Audio API synthesis
     - Marquee ticker with live status updates
     - Interactive star rating system (1 to 5 stars)
     - Technical specifications breakdown (Lines of Code, Engine, Memory, Target FPS)
2. **Programming Languages Showcase**:
   - Filter and showcase games by the language they were written in:
     - **Rust**: Bevy Engine, WASM, systems programming, zero-GC determinism.
     - **Python**: Pygame-CE, Pyodide WebAssembly, telemetry analytics.
     - **TypeScript / JS**: Pure HTML5 Canvas 2D, Web Audio API, responsive UI.
     - **C++**: Raylib, Emscripten, low-level graphics algorithms.
     - **Go**: Ebitengine, cellular automata procedural generation, backend streaming.
     - **GDScript / C#**: Godot Engine 4 WebGL exports.
3. **Built-in Real-Time Telemetry System**:
   - Captures play duration, score progression, frame pacing (FPS average & 1% lows), failure modes, browser, and device telemetry.
   - Dual-persistence engine:
     - **Client-side instant**: Uses `localStorage` + seed dataset of 1,200+ historical sessions.
     - **Server-side database**: Optional Python Starlette + SQLite API backend.
   - Live telemetry terminal feed simulating matrix-style session packet ingestion.
4. **Data & Analysis Lab ("The Arcade Lab")**:
   - Interactive KPI cards: Total Plays, Total Player Time, Average Session Duration, Top Language.
   - 4 Chart.js charts:
     - *Session Distribution by Programming Language*
     - *Performance Benchmark (Average FPS by Tech Stack)*
     - *Player Survival & Retention Curve*
     - *Score Distribution Histogram*
   - One-click CSV and JSON data exports for your analysis workflows.
5. **Publishing Platform for Telemetry Research**:
   - Read full-length analytical articles and case studies based on empirical play data.
   - Pre-loaded with 3 in-depth research studies:
     - *Rust WASM vs JS Canvas: Frame Pacing and GC Micro-Stutter Telemetry*
     - *Cognitive Decay Under Escalating Time Pressure: Python Memory Matrix*
     - *Bundle Size vs Player Retention Across 6 Web Game Tech Stacks*
   - Built-in **"Publish New Analysis"** authoring tool to write and publish new findings right from your browser.
6. **Game Upload & Management**:
   - Built-in **"Upload Game"** form to register new titles with custom language tags, engines, descriptions, and source repo links.

---

## 🚀 Quick Start

### Option A: Live Deployment on GitHub Pages (Always Active, Static)
Pushes to `main` automatically deploy `retro-arcade-portfolio/` to GitHub Pages via [`.github/workflows/deploy-pages.yml`](../.github/workflows/deploy-pages.yml).
- Telemetry runs cleanly in browser `localStorage` without backend cold starts or sleep windows.

### Option B: Quick Launch with Python Backend (Local Development)
You have Python 3.14 with `starlette`, `uvicorn`, `pandas`, and `matplotlib` ready.

1. Double-click **`run.bat`** (or open a terminal and run):
   ```powershell
   cd retro-arcade-portfolio
   python server.py
   ```
2. Open your browser at:
   ```
   http://localhost:8000
   ```

### Option C: Standalone Static Mode (Zero Server Dependency)
The portfolio is designed to function completely offline without any backend:
- Open `index.html` directly in any browser (Chrome, Edge, Firefox) or serve statically.
- Telemetry will persist in browser `localStorage`.
- All interactive charts, games, and research studies work out of the box!

---

## 🎮 Included Playable Games

| Game | Language | Framework / Engine | Description |
| :--- | :--- | :--- | :--- |
| **Cyber Dodge 2084** | TypeScript | HTML5 Canvas 2D | Fast-paced neon dodge survival game with multiplier cubes. |
| **Quantum Memory Matrix** | Python | Pygame-CE / WASM | Sequence recall cognitive benchmark testing reaction latency. |
| **Bit Invader WASM** | Rust | Bevy / WASM | Retro arcade space defense tracking microsecond frame pacing. |

---

## 📈 Running Python / Pandas Telemetry Analysis

When you want to analyze collected game plays using Python and Pandas:

```powershell
python analyze_telemetry.py
```

This will:
1. Load telemetry sessions from `telemetry.db` (or `data/sample_telemetry.json`).
2. Calculate plays, market share, mean play duration, median scores, and 1% low FPS across programming languages.
3. Compute top churn/failure reasons (e.g. wall hits, shield depletion, voluntary exits).
4. Output a formatted Markdown table ready to paste into **"Publish New Analysis"**.
5. Save a dual-axis benchmark visualization chart at `assets/telemetry_benchmark_chart.png`.

---

## ➕ Uploading Your Own Games

1. Create a subdirectory under `games/`, e.g., `games/my-game/index.html`.
2. To enable automatic telemetry logging, send a `postMessage` event to the parent window from your game loop:
   ```javascript
   // When a player finishes or game overs:
   window.parent.postMessage({
     type: 'ARCADE_TELEMETRY_EVENT',
     event: 'SESSION_END',
     gameId: 'my-game',
     language: 'Rust',          // or Python, C++, Go, etc.
     framework: 'Bevy',         // or Raylib, Pygame-CE, Godot
     durationSec: 120,          // elapsed seconds
     score: 4500,
     fpsAvg: 60.0,
     deathReason: 'Hazard Collision'
   }, '*');
   ```
3. Click the **"➕ UPLOAD GAME"** button on the top right of the site and fill in your game details!

---

## 📂 Project Directory Structure

```
retro-arcade-portfolio/
│
├── index.html                 # Main Flash Portal layout & UI views
├── styles.css                 # Retro Flash/arcade dark neon styling & CRT scanlines
├── app.js                     # Core app logic, catalog management, Flash player modal
├── telemetry.js               # Telemetry ingestion, persistence & CSV/JSON export
├── analytics.js               # Chart.js visualization dashboards & live log terminal
├── upload.js                  # Modals for uploading games and publishing research
│
├── server.py                  # Python Starlette + Uvicorn server with SQLite API
├── analyze_telemetry.py       # Python Pandas script for statistical analysis & plot rendering
├── run.bat                    # One-click Windows runner
│
├── data/
│   ├── games.json             # Seed catalog of games across languages
│   ├── sample_telemetry.json  # 1,250 realistic telemetry sessions across languages
│   └── analyses.json          # Pre-published analytical research articles
│
├── games/                     # Playable games source folders
│   ├── cyber-dodge/           # Game 1: TypeScript Canvas
│   ├── quantum-memory/        # Game 2: Python / Pygame-CE WASM style
│   └── bit-invader/           # Game 3: Rust WASM ECS demo
│
└── assets/                    # Exported analysis charts and media
```
