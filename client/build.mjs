// Build do cliente para deploy estático (Vercel) e para o APK.
//
// Empacota `client/index.html` em `client/dist/` com React em modo produção
// e o plugin do Tailwind, usando `Bun.build` diretamente — sem o SDK do Muse
// (`buildClient`), que só roda dentro do pipeline do artefato.
//
// A lógica vive em `../build-offline.mjs` (mesmo build usado para gerar o
// APK); este arquivo é só o atalho histórico `bun run build:client`.
await import("../build-offline.mjs");
