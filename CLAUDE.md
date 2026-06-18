# CLAUDE.md

This file guides Claude Code when working in this repository.

## What this project is

An interactive **Treasure Hunt Game** — a single-page React app. Three treasure
chests are shown; one randomly holds treasure (+$100), the others hold a skeleton
(-$50). The player clicks chests to reveal contents; the game ends when the
treasure is found or all chests are opened.

This is the Ch02 exercise project of the《Claude Code 深度應用》course
(starting point = the `initial` branch; a finished reference lives on `complete`).

## Tech stack

- **React 18** + **TypeScript**, bundled with **Vite 6** (`@vitejs/plugin-react-swc`).
- **Tailwind**-style utility classes in JSX (className strings).
- **motion/react** (Framer Motion) for chest flip / bounce animations.
- **Radix UI** primitives + local wrappers under `src/components/ui/`.
- Assets: chest images in `src/assets/`, sound effects in `src/audios/`.

## Commands

```bash
npm install      # install dependencies
npm run server   # start the SQLite auth/score API at http://localhost:3001  (terminal 1)
npm run dev      # start Vite dev server at http://localhost:3000             (terminal 2)
npm run build    # production build
```

Run **`npm run server` and `npm run dev` in two terminals** — the frontend's
sign-up / sign-in / score features call `/api/*`, which Vite proxies to the
backend on :3001. The game still loads without the backend, but auth and score
saving will fail (guest mode keeps working). Stop either with Ctrl+C.

## Layout

```
src/
├─ App.tsx              # the game + auth gate + score-saving (start here)
├─ AuthScreen.tsx       # sign-in / sign-up / guest-mode screen
├─ api.ts               # fetch wrappers for the /api backend + token storage
├─ assets/              # treasure_closed/opened/skeleton.png, key.png
├─ audios/              # chest_open.mp3, chest_open_with_evil_laugh.mp3
└─ components/ui/       # Radix-based UI wrappers (Button, Input, Label, etc.)
server/
├─ server.js            # zero-dep node:http JSON API (POST signup/signin/scores, GET me)
└─ db.js                # node:sqlite data layer (users + scores); creates server/game.db
```

Game state/logic live in `src/App.tsx`. Auth is a gate: `username === null &&
!isGuest` shows `AuthScreen`; otherwise the game renders. Logged-in games
auto-save their final score on `gameEnded`. The backend is **zero-dependency** —
sessions are an in-memory `token -> userId` map (lost on restart), passwords are
scrypt-hashed, and `server/game.db` is gitignored (created on first run).

## Custom slash commands (`.claude/commands/`)

- `/deploy_vercel [--prod]` — deploy the frontend to Vercel (sets `outputDirectory: build`).
- `/deploy_github_page [repo]` — build with a base path + publish `build/` to the `gh-pages` branch.

Both are **static/frontend** deploys. The `node:sqlite` backend does NOT run on
either host (ephemeral/static filesystem) — only the game + guest mode go live
there; the commands say so explicitly. New command files are picked up when a
**new** Claude Code session starts.

## Conventions (project memory)

- **Always add a one-line comment on top of every new function** summarizing its
  usage, and **must document the input and output parameters**.
- Keep changes scoped: when a task says "do not do anything else", touch only
  what's asked.
