// Download de arquivos no SIDOA.
//
// No navegador, baixar um arquivo é um clique num link com `download`.
// Dentro do aplicativo Android (WebView do Capacitor), esse clique não
// abre o gerenciador de downloads: o PDF precisa ser gravado no aparelho
// e aberto pela tela de compartilhamento do Android, de onde o usuário
// salva no Drive, envia no WhatsApp, etc. Fora do aplicativo, o
// comportamento continua sendo o download normal do navegador.

import { Capacitor } from "@capacitor/core";

function blobParaBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const idx = result.indexOf(",");
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error("Falha ao ler arquivo."));
    reader.readAsDataURL(blob);
  });
}

export async function baixarArquivo(
  blob: Blob,
  nomeArquivo: string,
): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    // Importação dinâmica: fora do aplicativo, os plugins nem chegam a
    // ser carregados.
    const { Filesystem, Directory } = await import("@capacitor/filesystem");
    const { Share } = await import("@capacitor/share");
    const data = await blobParaBase64(blob);
    const salvo = await Filesystem.writeFile({
      path: nomeArquivo,
      data,
      directory: Directory.Cache,
    });
    // Se o usuário fechar a tela de compartilhamento, não é erro: o
    // arquivo já está gravado no aparelho e pode ser reaberto depois.
    try {
      await Share.share({
        title: nomeArquivo,
        dialogTitle: "Salvar ou compartilhar o PDF",
        url: salvo.uri,
        files: [salvo.uri],
      });
    } catch {
      // Compartilhamento fechado pelo usuário.
    }
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
