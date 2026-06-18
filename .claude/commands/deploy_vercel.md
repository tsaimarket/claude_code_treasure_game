---
description: Deploy the treasure game to Vercel (frontend; backend as a caveat)
argument-hint: "[--prod]  (omit for a preview deploy)"
allowed-tools: Bash(npm run build), Bash(npx vercel*), Bash(vercel*), Bash(git status), Read, Edit, Write
---

You are deploying this Vite + React treasure game to **Vercel**.

## Important context before you start

- This repo's Vite build output dir is **`build/`** (see `outDir` in `vite.config.ts`),
  NOT the Vercel default `dist/`. You MUST tell Vercel about this.
- The app has a **`node:sqlite` backend** in `server/` (auth + score storage).
  Vercel's filesystem is **ephemeral / read-only at runtime**, so a file-based
  SQLite DB will NOT persist there. For this deploy, treat the backend as
  out-of-scope: the **static frontend deploys fine and guest mode works**;
  sign-up / sign-in / score-saving will not function on Vercel without a hosted
  database. State this clearly to the user and do not pretend it works.

## Steps

1. **Sanity-check the build** — run `npm run build` and confirm it produces `build/`.
   If it fails, stop and report the error; do not deploy a broken build.

2. **Ensure Vercel knows the output dir.** Read `vercel.json` if it exists.
   If it does not, create it at the repo root with:
   ```json
   {
     "buildCommand": "npm run build",
     "outputDirectory": "build",
     "framework": "vite",
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
   The rewrite makes it behave as a single-page app.

3. **Deploy.** Use the Vercel CLI (no global install needed):
   - Preview deploy (default): `npx vercel`
   - Production deploy (when the user passed `--prod`, i.e. `$ARGUMENTS` contains `--prod`):
     `npx vercel --prod`
   The first run is interactive (login + link project). If the CLI needs the user
   to log in or answer prompts, tell them to run the command themselves in the
   terminal with `! npx vercel` — do not attempt to fake the login.

4. **Report** the deployment URL printed by the CLI, and explicitly remind the
   user that auth/score features need a hosted DB (see caveat above) — only the
   game itself + guest mode are live.

Arguments passed to this command: `$ARGUMENTS`
