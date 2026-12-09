// Destino das estatísticas anônimas do SIDOA (v1.1).
//
// HOJE: tudo null — os eventos ficam SÓ na fila local do aparelho e o
// app não faz nenhuma requisição de rede. O painel de estatísticas só
// passa a existir quando UM dos destinos abaixo for preenchido e uma
// nova versão do APK for gerada.
//
// OPÇÃO 1 — Firebase Analytics (recomendado, gratuito):
//  1. Criar um projeto gratuito em https://console.firebase.google.com
//     (conta Google do responsável pelo app).
//  2. No projeto, ativar o Google Analytics.
//  3. Em Configurações do projeto > "Seus apps" > app da Web, copiar o
//     `measurementId` (formato G-XXXXXXXXXX).
//  4. Em Analytics > Admin > "Coleta e modificação de dados" >
//     "Segredos da API do Measurement Protocol", criar um segredo e
//     copiar o `apiSecret`.
//  5. Preencher ga4 abaixo com esses dois valores e gerar o APK de novo.
//  As estatísticas aparecem em console.firebase.google.com > Analytics
//  (Eventos, Usuários, Versão do app, Falhas). Os eventos chegam via
//  Measurement Protocol, guardados offline e enviados quando houver
//  internet — o conteúdo dos relatórios nunca é enviado.
//
// OPÇÃO 2 — Endpoint próprio:
//  Preencher `endpoint` com uma URL HTTPS que receba POST com o corpo
//  { install_id, app_version, events: [...] } e responda 2xx.
//  (Útil se a corporação já tiver um servidor de estatísticas.)
//
// OPÇÃO 3 — Play Store:
//  Se o SIDOA for publicado na Play Store, o Play Console já mostra
//  instalações, desinstalações e falhas (Android Vitals) sem precisar
//  de Firebase — a telemetria do app complementa com o uso por módulo
//  e a contagem de PDFs.

export const TELEMETRY_CONFIG: {
  /** URL HTTPS própria para receber os eventos (ou null). */
  endpoint: string | null;
  /** Credenciais do GA4 / Firebase Analytics (ou null). */
  ga4: { measurementId: string; apiSecret: string } | null;
} = {
  endpoint: null,
  ga4: null,
};
