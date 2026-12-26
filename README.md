# ManualCraft — Interactive User Manual Builder

A complete web builder for creating step-by-step mobile app user manuals with custom screenshots, an animated draggable pointing hand, bilingual Hindi & English narration, printable HTML/PDF documentation, portable JSON project files, and downloadable tutorial videos.

## Features

- **Multi-Manual Studio (`Build`)**: Create, rename, switch between, and delete multiple user manuals. Add, duplicate, reorder, filter, and remove as many steps as you need.
- **Real Screenshots & Templates**: Upload PNG, JPG, or WEBP screenshots per step (with Fit Whole / Fill Frame controls) or start from built-in mobile templates.
- **Animated Human Pointing Hand**: Toggle the pointing hand per step and click or drag the fingertip directly onto any button on the 6-inch phone preview.
- **Bilingual Text & Voiceover (`Play`)**: Edit step labels, titles, written instructions, voiceover scripts, and tips in both **Hindi (`hi-IN`)** and **English (`en-IN` / `en-US`)**. Preview instantly with **Indian Male** device voice (0.5x–1.25x speed) or **Callirrhoe** Gemini HD voice.
- **Interactive Walkthrough Mode**: Switch between **Autoplay** and **Interactive** (tap the pointing hand on screen to advance through steps).
- **Written Guide (`Guide`) & Export (`Export`)**:
  - **Download Video (Callirrhoe Only)**: Exports a 720×1280 portrait MP4/WebM video with your screenshots, pointing hand, captions, and Callirrhoe voice narration.
  - **Download HTML / Print PDF**: Generates a clean, self-contained printable manual document with numbered tap markers.
  - **Export / Import JSON**: Commit manuals straight into GitHub or move them between browsers.
- **Light & Dark Themes**: Toggle between daylight editing and dark studio mode.
- **Local Persistence**: Manuals, edits, screenshots, and hand positions save automatically in browser `localStorage`.

## Quick Start

```bash
npm install
cp .env.example .env
# Optional: set GEMINI_API_KEY in .env to enable Callirrhoe HD voiceover & video export
npm run dev
```

Open `http://localhost:3000` in your browser.

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional | Server-side key used by `/api/tts` to synthesize **Callirrhoe** voiceovers via Gemini TTS. Without it, instant browser device voice and HTML/PDF/JSON exports still work. |
| `PORT` | Optional | Server port (defaults to `3000`). |

## Scripts

- `npm run dev` — Run the Express + Vite development server
- `npm run build` — Build the production frontend bundle into `dist/`
- `npm run start` — Serve the production build and `/api/tts` route with Node.js
- `npm run lint` — Type-check with TypeScript (`tsc --noEmit`)

## Project Structure

```text
├── server.ts                          # Express server + /api/tts Gemini Callirrhoe endpoint
├── src/
│   ├── App.tsx                        # Root application entry
│   ├── types.ts                       # Shared manual, step, voice, and workspace types
│   ├── data/defaultManuals.ts         # Starter template & factory helpers
│   ├── utils/
│   │   ├── audio.ts                   # Device speech synthesis + cached Callirrhoe TTS client
│   │   ├── storage.ts                 # localStorage persistence, JSON & HTML manual exporters
│   │   └── videoExporter.ts           # Canvas2D + Web Audio + MediaRecorder video exporter
│   └── components/
│       ├── ManualBuilderApp.tsx       # 3-pane Build / Play / Guide / Export studio shell
│       ├── PhonePreview.tsx           # 6-inch phone frame with unified draggable pointing hand
│       ├── ManualGuideView.tsx        # Printable written manual view
│       ├── ManualExportPanel.tsx      # Video, HTML/PDF, and JSON export hub
│       ├── TapHandPointer.tsx         # Fingertip-anchored SVG pointing hand animation
│       ├── HomeScreen.tsx             # Built-in mobile home screen template
│       ├── LiveClassScreen.tsx        # Built-in live classes screen template
│       └── ZoomScreen.tsx             # Built-in video meeting screen template
```
