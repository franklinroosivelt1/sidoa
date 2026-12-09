import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "br.gov.ac.pmac.sidoa",
  appName: "SIDOA",
  webDir: "client/dist",
  // O aplicativo é 100% local: não há servidor externo. O WebView serve os
  // arquivos do próprio aparelho, então o app abre sem internet.
  server: {
    androidScheme: "https",
  },
  android: {
    // Permite que o conteúdo local abra links externos (WhatsApp, e-mail)
    // no navegador do aparelho em vez de dentro do app.
    allowMixedContent: true,
  },
};

export default config;
