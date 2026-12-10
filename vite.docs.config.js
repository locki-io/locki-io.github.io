// vite.docs.config.js — the demos of « One Question per Hundred » built for the docs site
// (lockilabs/locki-io#17), the chessboard's route (benchmark 082): served same-origin at
// /games/one-question-per-hundred/ on docs.locki.io, framed by the article with ?embed&demo=<id>.
// Only the demos page is built; the site's public/ folder stays out (no fonts, no assets).
// The copy into the docs repo's static/games/ is done there, in a docs session: it is another repository.
import { resolve } from 'node:path';

export default {
  root: resolve(import.meta.dirname, 'hundred'),
  base: '/games/one-question-per-hundred/',
  publicDir: false,
  build: {
    outDir: resolve(import.meta.dirname, 'dist-docs/one-question-per-hundred'),
    emptyOutDir: true,
  },
};
