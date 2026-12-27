# Algo Steps

Two tracks of step-by-step lessons with animated isometric diagrams: **Algorithms** (86 lessons) and **System Design** (40 lessons). The home page lets you pick a track. Built with Vite + Vue 3.

![Algo Steps: a Big-O lesson with an animated isometric diagram, step text and pseudocode](docs/screenshot.png)

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # outputs to dist/
```

## Deploy to GitHub Pages

1. Create a GitHub repo and push this folder to its `main` branch.
2. In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Every push to `main` runs `.github/workflows/deploy.yml` and publishes to
   `https://<your-user>.github.io/<repo>/`.

It uses hash routing (`/#/big-o/4`) and `base: './'`, so it works under any repo name with no config changes.

## Project layout

```
src/
  config.js              brand name
  styles.css             all design tokens (colours, radii, shadows) at the top, plus light and dark themes
  data/course.js         the 14 categories / 86 topics in the sidebar
  lessons/               one file per lesson: steps, text, pseudocode, side panel
  lessons/index.js       register a lesson here to make it live
  scenes/                one SVG scene per lesson
  components/iso/        isometric engine: Stage (grid + defs), IsoBox, IsoTag
  components/            top bar, drawer, step strip, step/code/state cards
  views/LessonView.vue   page layout
```

## Lessons

All 126 topics have a lesson (882 steps in all). The course outline for both tracks is in `src/data/course.js`. Each lesson is one data file, `src/lessons/<slug>.js`, and is picked up automatically.

- **Foundations** (big-o, memory, recursion, divide-and-conquer): each uses its own hand-built Vue scene in `src/scenes/`.
- **Every other lesson** is plain data. The shared engine (`src/scenes/engine/build.js` + `UniversalScene.vue`) draws arrays, grids, stacks, linked lists, graphs, trees and hash buckets in the isometric style, and animates between steps.

To write or edit a lesson, see **AUTHORING.md**. Tools:

```bash
node scripts/validate.mjs [slug]               # checks lesson structure and that every scene builds
bash scripts/sheet.sh <slug> /tmp/snap         # renders every step to one PNG (needs python3 + cairosvg + Pillow)
```

Keyboard: ← / → change step, `/` focuses search, Esc closes the drawer.
