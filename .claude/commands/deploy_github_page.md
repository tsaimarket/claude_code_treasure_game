---
description: Deploy the treasure game frontend to GitHub Pages (static only)
argument-hint: "[repo-name]  (defaults to claude_code_treasure_game)"
allowed-tools: Bash(npm run build), Bash(git*), Bash(npx gh-pages*), Read, Edit, Write
---

You are deploying this Vite + React treasure game to **GitHub Pages**.

## Important context before you start

- GitHub Pages is **static hosting only** — it cannot run the `node:sqlite`
  backend in `server/`. So on GitHub Pages, **only the frontend + guest mode
  work**; sign-up / sign-in / score-saving will be non-functional. State this to
  the user up front.
- For a **project page** served at `https://<user>.github.io/<repo>/`, the app
  must be built with a matching **base path**, or all asset URLs 404.
- This repo's Vite output dir is **`build/`** (see `vite.config.ts`).

Repo name to use: take it from `$ARGUMENTS` if provided, otherwise default to
**`claude_code_treasure_game`**.

## Steps

1. **Set the base path for the build.** Read `vite.config.ts`. Ensure the config
   uses a base equal to `/<repo-name>/` for the build. Prefer making it
   conditional so local `npm run dev` is unaffected, e.g.:
   ```ts
   base: process.env.GITHUB_PAGES ? '/<repo-name>/' : '/',
   ```
   (substitute the real repo name). If you add/modify this, keep the existing
   `server.proxy` and `outDir: 'build'` intact.

2. **Build** with the flag set:
   - PowerShell: `$env:GITHUB_PAGES='1'; npm run build`
   - bash: `GITHUB_PAGES=1 npm run build`
   Confirm `build/` is produced.

3. **Add a `.nojekyll` file** inside `build/` (so GitHub Pages serves files/folders
   starting with `_`). Write an empty file `build/.nojekyll`.

4. **Publish the `build/` folder to the `gh-pages` branch** using the gh-pages
   tool (no global install): `npx gh-pages -d build --dotfiles`
   - `--dotfiles` ensures `.nojekyll` is included.
   - This requires the repo to have a GitHub `origin` remote and push access.
     If `git remote -v` shows no `origin`, stop and tell the user to add one /
     create the GitHub repo first (suggest the `gh` CLI), and to run the push
     themselves with `! npx gh-pages -d build --dotfiles` if auth is interactive.

5. **Tell the user to enable Pages** in the repo settings (Settings → Pages →
   Source = `gh-pages` branch, root) if not already, and give them the final URL
   `https://<user>.github.io/<repo-name>/`.

6. **Remind** them: static deploy → only the game + guest mode are live; the
   auth/score backend does not run on GitHub Pages.

Arguments passed to this command: `$ARGUMENTS`
