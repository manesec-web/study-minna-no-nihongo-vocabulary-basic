# Serving locally

Behavior rules: [`spec.md`](spec.md); wiring: [`architecture.md`](architecture.md); setup: [`development.md`](development.md); data: [`data-contract.md`](data-contract.md).

## Correct ways to run

```bash
npm run dev       # http://localhost:5173/study-minna-no-nihongo-vocabulary-basic/
npm run preview   # http://localhost:4173/study-minna-no-nihongo-vocabulary-basic/ (after npm run build)
```

`vite.config.js` pins `base = '/study-minna-no-nihongo-vocabulary-basic/'`, so open the subpath, not the server root. Dev builds `dict/vol.bin` from `vol/`; preview serves `output/`.

A plain static server works only if `output/` is mounted at that subpath:

```bash
npm run build
mkdir -p /tmp/words-site
cp -r output /tmp/words-site/study-minna-no-nihongo-vocabulary-basic
cd /tmp/words-site && python3 -m http.server 8000
# open http://localhost:8000/study-minna-no-nihongo-vocabulary-basic/
```

Serving `output/` at `/`, or `output/index.html` over `file://`, fails: built URLs for assets and `dict/vol.bin` sit under the Pages subpath.

## Why the repository root fails

Do not run `python3 -m http.server` in the repository root:

- Root `index.html` is the Vite template (`/src/main.js`, bare `vue` imports); a static server leaves a blank page with a module-specifier error.
- `dict/vol.bin` does not exist there: it is generated from `vol/` into `output/dict/`. The browser requests `<base>dict/vol.bin`, a 50-entry ZIP named `.bin` and served `application/octet-stream` so download-helper extensions do not hijack it (`unzipit` reads bytes). No per-lesson JSON or `schema.json` ships.
- `crypto.subtle` is undefined outside a secure origin (`https://`, `http://localhost`, `http://127.0.0.1`); boot hashes every lesson, so LAN-IP or `file://` origins fail. IndexedDB can also be blocked by storage settings.

## `載入失敗` checklist

| Cause | Fix |
|---|---|
| Wrong directory / subpath | Serve `output/` at `/study-minna-no-nihongo-vocabulary-basic/` (`dict/vol.bin` must return 200) |
| Stale or partial build | `npm run build`; confirm `output/index.html` and `output/dict/vol.bin` |
| Insecure origin | Use `localhost`, an HTTPS tunnel, or GitHub Pages (Web Crypto required) |
| Blocked IndexedDB (`study-minna-no-nihongo-vocabulary-basic-dict`) | Unblock storage or clear site data for this origin |
| Corrupt cache still failing after two archive downloads | Delete the `study-minna-no-nihongo-vocabulary-basic-dict` database and retry |
| Manifest out of date | `node scripts/write-sha256.mjs` then rebuild |

## Check the build before blaming the server

```bash
node scripts/write-sha256.mjs --check
npm run build
ls output/dict                 # vol.bin (50-entry ZIP)
```

`node scripts/browser-check.mjs` runs `vite preview` + headless Chromium (`PORT` default `5199`, `CHROMIUM_PATH`, `SHOT_DIR`, `--screenshots`).

## GitHub Pages

Pages serves HTTPS, so Web Crypto and IndexedDB work. Publish the contents of `output/` (gitignored) at the root of the Pages branch; Pages adds the subpath and `dict/vol.bin` is fetched relative to the page URL. Planned URL: <https://manesec-web.github.io/study-minna-no-nihongo-vocabulary-basic/>. Renaming the repository means changing `base` in `vite.config.js` and `SITE_BASE` in `scripts/browser-check.mjs` together.
