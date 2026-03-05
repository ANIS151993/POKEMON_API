# Pokemon Universe API

<p align="center">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-5.x-646CFF?logo=vite&logoColor=white" />
  <img alt="Vanilla JS" src="https://img.shields.io/badge/Vanilla-JavaScript-F7DF1E?logo=javascript&logoColor=111" />
  <img alt="Live Demo" src="https://img.shields.io/badge/Live%20Demo-Docs%20Ready-2A75BB" />
  <img alt="Dataset" src="https://img.shields.io/badge/Pokemon-151%20Records-FFCB05" />
</p>

An animated Pokemon search + card explorer, upgraded to the same production-style workflow used in the MARVEL project.

## Live Demo Web Pages

- Main live app page: `docs/index.html`
- Public landing/info page: `docs/live-demo.html`
- GitHub Pages target URL format: `https://<your-github-username>.github.io/POKEMON/`

## Project Completion Story (March 5, 2026)

```mermaid
flowchart LR
    A[Audit old POKEMON project] --> B[Mirror MARVEL architecture]
    B --> C[Copy advanced UI system]
    C --> D[Convert UI + data model to Pokemon]
    D --> E[Add automated pull pipeline]
    E --> F[Sync docs/public/json/mongodb datasets]
    F --> G[Build and publish-ready docs live demo]
```

### What Was Completed

- [x] Replaced basic UI with MARVEL-grade searchable animated interface.
- [x] Added full autocomplete list with alphabet grouping.
- [x] Added enhanced Pokemon detail card and image download action.
- [x] Added `scripts/pull-pokemon-characters.mjs` data sync automation.
- [x] Synced dataset targets:
  - `public/pokemon_characters.json`
  - `docs/pokemon_characters.json`
  - `pokemon-json/pokemon_characters.json`
  - `pokemon-json/public/pokemon_characters.json`
  - `mongodb/pokemon_characters.json`
- [x] Generated pull report: `state/pokemon-pull-report.json`
- [x] Added live demo-ready docs pages.
- [x] Verified production build (`vite build`).

## Architecture

```text
POKEMON/
├── docs/                  # Public live demo pages (GitHub Pages source)
├── public/                # Root app JSON data
├── css/                   # Root app styles
├── js/                    # Root app script
├── pokemon-json/          # Local JSON variant of the app
├── scripts/               # Data pull/sync automation
├── mongodb/               # MongoDB seed dataset target
├── state/                 # Pull reports
└── dist/                  # Vite production build output
```

## Data Pull Workflow

Run:

```bash
npm run pull:pokemon
```

Behavior:

1. Tries official PokeAPI first (`https://pokeapi.co/api/v2/pokemon`).
2. Falls back to local dataset if API is unavailable.
3. Normalizes and deduplicates records.
4. Writes synchronized JSON to all project targets.
5. Writes change report to `state/pokemon-pull-report.json`.

Latest sync result (March 5, 2026):

- Total records: `151`
- Source used: `local fallback dataset`
- Duplicates dropped: `0`

## Run Locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Publish Live Demo for All Users (GitHub Pages)

1. Push this repository to GitHub.
2. Open `Settings -> Pages`.
3. Set source to `Deploy from a branch`.
4. Select branch `main` and folder `/docs`.
5. Save and wait for deployment.

Your live app will be publicly available at:

`https://<your-github-username>.github.io/POKEMON/`
