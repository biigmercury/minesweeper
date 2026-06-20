# Midnight Breach: Sweeper

A themed, tactical take on classic **Minesweeper**, built with React 19 + TypeScript + Vite + Tailwind CSS v4.

Pick one of four sci-fi environments (Cyber, Abyss, Pharaoh, Arcade), choose a difficulty
(or build a custom grid), and sweep the field. An in-game "Intel Strategist" provides
mission briefings, deterministic safe/mine hints, and a post-game debrief — all generated
locally, so the app runs **fully client-side with no server or API key**.

## Features

- Classic Minesweeper rules with first-click safety, flood-fill reveal, and **chording**.
- Four themes and four difficulties (Beginner / Intermediate / Expert / Custom).
- **Auto-fitting board** that scales to the screen — no horizontal scrolling on mobile — plus a zoom slider.
- Deterministic AI hint solver that finds a provably safe or provably mined cell.
- Local stats & personal-best times (saved in `localStorage`).
- WebAudio sound effects and an interactive tutorial (rules, video, and a sandbox practice grid).

## Run locally

**Prerequisites:** Node.js 18+

```bash
npm install
npm run dev      # start the Vite dev server
```

Then open the printed local URL.

## Build

```bash
npm run build    # output to dist/
npm run preview  # preview the production build
```

The build is a static bundle and can be deployed to any static host (Netlify, Vercel,
GitHub Pages, Cloudflare Pages, etc.).
