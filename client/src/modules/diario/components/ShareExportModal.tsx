import { useState } from 'react';
import { Check, Copy, Download, Mail, Share2, X } from 'lucide-react';
import type { DiarioDeBordo } from '../lib/types';
import { buildDiarioSummaryText, sanitizePdfFilename } from '../lib/formatters';
import { downloadDiarioPdf, getDiarioPdfBlob } from '../lib/pdf';
import { track } from '../../../lib/telemetry';

interface ShareExportModalProps {
  diario: DiarioDeBordo | null;
  onClose: () => void;
}

export function ShareExportModal({diario, onClose}: ShareExportModalProps) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!diario) return null;

  const filename = sanitizePdfFilename(diario.nomeOperacao);

  const handleDownload = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const savedName = await downloadDiarioPdf(diario);
      setFeedback(`Arquivo "${savedName}" baixado com sucesso.`);
      // Estatística anônima: só a contagem de PDFs gerados.
      track("pdf_generated", { module: "diario" });
    } catch {
      setFeedback('Não foi possível gerar o PDF. Tente novamente.');
    } finally {
      setBusy(false);
    }
  };

  const handleNativeShare = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const {blob, filename: pdfName} = await getDiarioPdfBlob(diario);
      const file = new File([blob], pdfName, {type: 'application/pdf'});

      if (navigator.share && navigator.canShare && navigator.canShare({files: [file]})) {
        await navigator.share({
          title: diario.nomeOperacao || 'Diário de Bordo',
          text: buildDiarioSummaryText(diario),
          files: [file],
        });
        setFeedback('PDF compartilhado com sucesso.');
        // Estatística anônima: só a contagem de PDFs gerados.
        track("pdf_generated", { module: "diario" });
      } else {
        await downloadDiarioPdf(diario);
        setFeedback(
          'Seu navegador não suporta envio direto de arquivos; o PDF foi baixado para você anexar na plataforma desejada.',
        );
        // Estatística anônima: só a contagem de PDFs gerados.
        track("pdf_generated", { module: "diario" });
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        await downloadDiarioPdf(diario);
        setFeedback('O PDF foi baixado para compartilhamento manual.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEmailShare = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const savedName = await downloadDiarioPdf(diario);
      const subject = encodeURIComponent(diario.nomeOperacao || 'Diário de Bordo de Operações');
      const body = encodeURIComponent(
        `${buildDiarioSummaryText(diario)}\n\n(Anexe o arquivo "${savedName}" que acabou de ser baixado.)`,
      );
      window.location.href = `mailto:?subject=${subject}&body=${body}`;
      setFeedback(`PDF "${savedName}" baixado. Anexe-o ao rascunho de e-mail aberto.`);
    } finally {
      setBusy(false);
    }
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(buildDiarioSummaryText(diario));
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setFeedback('Não foi possível copiar para a área de transferência.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-export-title"
    >
      <div className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 id="share-export-title" className="text-base font-semibold text-slate-900">
              Exportar e Compartilhar PDF
            </h2>
            <p className="text-xs text-slate-500 truncate max-w-[300px]">{filename}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label="Fechar janela de exportação"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <button
            type="button"
            disabled={busy}
            onClick={handleDownload}
            className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between rounded-xl bg-emerald-900 text-white hover:bg-emerald-800 transition-colors disabled:opacity-60"
          >
            <span className="flex items-center gap-3 text-sm font-semibold">
              <Download className="w-4 h-4 shrink-0" />
              Baixar PDF Oficial
            </span>
            <span className="text-xs text-emerald-100 font-mono truncate max-w-[140px]">
              .pdf
            </span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={handleNativeShare}
            className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition-colors disabled:opacity-60"
          >
            <span className="flex items-center gap-3 text-sm font-semibold">
              <Share2 className="w-4 h-4 shrink-0" />
              Compartilhar PDF (WhatsApp, Drive, etc.)
            </span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={handleEmailShare}
            className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between rounded-xl border border-slate-300 bg-white text-slate-900 hover:bg-slate-50 transition-colors disabled:opacity-60"
          >
            <span className="flex items-center gap-3 text-sm font-medium">
              <Mail className="w-4 h-4 text-slate-600 shrink-0" />
              Enviar por E-mail (com resumo + PDF)
            </span>
          </button>

          <button
            type="button"
            onClick={handleCopySummary}
            className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 transition-colors"
          >
            <span className="flex items-center gap-3 text-sm font-medium">
              {copied ? (
                <Check className="w-4 h-4 text-emerald-700 shrink-0" />
              ) : (
                <Copy className="w-4 h-4 text-slate-600 shrink-0" />
              )}
              {copied ? 'Resumo copiado' : 'Copiar resumo da operação'}
            </span>
          </button>

          {feedback && (
            <p className="text-xs text-slate-700 bg-slate-100 border border-slate-200 rounded-lg px-3 py-2.5 leading-relaxed">
              {feedback}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
