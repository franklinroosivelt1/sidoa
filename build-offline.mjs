// Build offline do cliente SIDOA para o APK.
//
// Equivalente ao build do artefato (`buildClient` do SDK), mas rodando aqui,
// na cópia de trabalho do APK, sem publicar nada no artefato web: empacota
// `client/index.html` em `client/dist/` com React em modo produção e o
// plugin do Tailwind. Não usa o `buildClient` do SDK porque aquele só roda
// dentro do pipeline do artefato (guarda HATCH_SPACES_BUILD_DRIVER).

import { basename, join } from "node:path";
import tailwindPlugin from "bun-plugin-tailwind";

const ENTRY = "./client/index.html";
const OUTDIR = "./client/dist";

// Limpa o diretório de saída para não deixar arquivos de builds anteriores.
await Bun.$`rm -rf ${OUTDIR}`.quiet();

const result = await Bun.build({
  entrypoints: [ENTRY],
  outdir: OUTDIR,
  minify: true,
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
    __HATCH_SPACE_PLATFORM_VERSION__: JSON.stringify(0),
  },
  naming: {
    asset: "assets/[name]-[hash].[ext]",
    chunk: "assets/[name]-[hash].[ext]",
    entry: "[name].[ext]",
  },
  plugins: [tailwindPlugin],
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  throw new Error("build offline do cliente falhou");
}

// Bun emite os assets importados com URL nua (`./<nome>-<hash>.<ext>`);
// re-prefixa para `./assets/...`, como faz o build do artefato.
const assetFiles = result.outputs
  .filter((o) => o.kind === "asset")
  .map((o) => basename(o.path));
for (const output of result.outputs) {
  if (!/\.(js|css|html)$/.test(output.path)) continue;
  let text = await output.text();
  let changed = false;
  for (const name of assetFiles) {
    const bare = `./${name}`;
    if (text.includes(bare)) {
      text = text.split(bare).join(`./assets/${name}`);
      changed = true;
    }
  }
  if (changed) await Bun.write(output.path, text);
}

console.log("Cliente offline construído em", OUTDIR);
for (const o of result.outputs) console.log(" -", o.path);
