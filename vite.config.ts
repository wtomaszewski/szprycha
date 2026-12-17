import { resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import { buildRankingRules } from './tools/ranking-rules.ts';
import { rankingUrl } from './src/platform/parentZoneConfig.ts';
import { rankingVersions } from './src/rankings/versions.ts';
import { buildThirdPartyNotices } from './tools/check-licenses.ts';
import { buildOrderRoutes } from './tools/procedural-orders.ts';
import { checkFontCoverage } from './tools/font-coverage.ts';
import { buildContent } from './tools/content.ts';
import { offlineApp } from './tools/offline.ts';
import { radioAssets } from './tools/radio/assets.ts';

const teacherRulesModule = 'virtual:teacher-rules';
const rankingModule = 'virtual:ranking-versions';
const noticesModule = 'virtual:third-party-notices';
const routesModule = 'virtual:procedural-routes';
const routesId = '\0' + routesModule;
const seasonModule = 'virtual:season-routes';
const seasonId = '\0' + seasonModule;
const noticesId = '\0' + noticesModule;
let notices: string;

export default defineConfig(({ mode }) => {
  const url = rankingUrl(loadEnv(mode, process.cwd()).VITE_RANKING_URL);
  let teacherRules: string;
  let dailyRoutes: string;
  let seasonRoutes: string;
  return {
    base: './',
    resolve: {
      // This upstream distribution omits Matter.js and its bundled SVG helper.
      alias: [
        {
          find: /^phaser$/,
          replacement: 'phaser/dist/phaser-arcade-physics.js',
        },
      ],
    },
    plugins: [
      {
        name: 'third-party-notices',
        buildStart() {
          notices = buildThirdPartyNotices(process.cwd(), mode === 'mobile');
        },
        resolveId(id) {
          if (id === noticesModule) return noticesId;
        },
        load(id) {
          if (id === noticesId)
            return `export default ${JSON.stringify(notices)};`;
        },
        generateBundle() {
          this.emitFile({
            type: 'asset',
            fileName: 'THIRD_PARTY_NOTICES',
            source: notices,
          });
        },
      },
      {
        name: 'ranking-versions',
        resolveId(id) {
          if (id === rankingModule) return '\0' + id;
        },
        async load(id) {
          if (id !== '\0' + rankingModule) return;
          const versions = url
            ? rankingVersions.parse(await buildRankingRules(process.cwd()))
            : undefined;
          return `export default ${JSON.stringify(versions)};`;
        },
      },
      {
        name: 'validated-game-content',
        async buildStart() {
          checkFontCoverage(process.cwd());
          // Certify routes before serving the first ride. Keep the extra
          // cities in the lazy season panel, off the normal ride path.
          const content = await buildContent();
          teacherRules = JSON.stringify(
            content.przepisy.przepisy.map(({ id, modul, tytul }) => ({
              id,
              modul,
              tytul,
            })),
          );
          const { warszawa, wroclaw, ...extra } =
            await buildOrderRoutes(content);
          dailyRoutes = JSON.stringify({ warszawa, wroclaw });
          seasonRoutes = JSON.stringify(extra);
        },
        resolveId(id) {
          if (id === teacherRulesModule) return '\0' + id;
          if (id === routesModule) return routesId;
          if (id === seasonModule) return seasonId;
        },
        load(id) {
          if (id === '\0' + teacherRulesModule)
            return `export default ${teacherRules};`;
          if (id === routesId) return `export default ${dailyRoutes};`;
          if (id === seasonId)
            return `import daily from '${routesModule}'; export default {...daily,...${seasonRoutes}};`;
        },
        configureServer(server) {
          const watched = [
            resolve('content'),
            resolve('maps'),
            resolve('i18n'),
          ];
          server.watcher.add(watched);
          server.watcher.on('all', (event, file) => {
            if (
              ['add', 'change', 'unlink'].includes(event) &&
              watched.some((dir) => file.startsWith(dir + '/'))
            ) {
              void server.restart();
            }
          });
        },
      },
      radioAssets(),
      offlineApp(mode === 'mobile', url ? new URL(url).origin : undefined),
    ],
    build: {
      rolldownOptions: {
        input: {
          index: resolve('index.html'),
          ...(mode === 'mobile'
            ? {}
            : { nauczyciel: resolve('nauczyciel.html') }),
        },
        output: {
          codeSplitting: {
            groups: [{ name: 'phaser', test: /node_modules\/phaser/ }],
          },
        },
      },
    },
  };
});
