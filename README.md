# Word Dojo

Daily vocabulary practice for The Hindu editorials and SBI / IBPS (PO, Clerk) English sections.
Single-file, offline, mobile-first web app with Hindi meanings. No external libraries.

- **Use it:** open `index.html` (or the GitHub Pages link) in any browser. Progress is stored in your browser's localStorage.
- **Add words:** edit the files in `src/data/` and run `node build.js` — it regenerates `index.html` / `word-dojo.html`.
- **Settings:** the `CONFIG` object at the top of `src/00-config.js` (daily words, quiz length, revision gaps).

Source layout: `src/00-config.js`, `src/01-schema.js`, `src/data/*.js` (word bank), `src/90-93*.js` (engine), `src/template.html` (styles + shell).
