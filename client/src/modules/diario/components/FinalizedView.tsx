import { useState } from 'react';
import { CheckCircle2, Download, FolderCheck, Home, Share2 } from 'lucide-react';
import type { DiarioDeBordo } from '../lib/types';
import {
formatKmRodados,
sanitizePdfFilename,
summarizeAbastecimentos,
} from '../lib/formatters';
import { downloadDiarioPdf } from '../lib/pdf';

interface FinalizedViewProps {
  diario: DiarioDeBordo;
  onOpenShare: () => void;
  onGoHistorico: () => void;
  onGoHome: () => void;
}

export function FinalizedView({
  diario,
  onOpenShare,
  onGoHistorico,
  onGoHome,
}: FinalizedViewProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloadedFile, setDownloadedFile] = useState<string | null>(null);

  const filename = sanitizePdfFilename(diario.nomeOperacao);
  const totalKm = formatKmRodados(diario.deslocamentos);
  const {totalLitros, totalValor} = summarizeAbastecimentos(diario.abastecimentos);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const saved = await downloadDiarioPdf(diario);
      setDownloadedFile(saved);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <main className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 text-center space-y-6">
        <div className="w-14 h-14 rounded-full bg-emerald-900/10 text-emerald-900 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight text-balance">
            Diário de Bordo Finalizado
          </h1>
          <p className="text-sm text-slate-600">
            O registro <strong className="text-slate-900">{diario.nomeOperacao}</strong> foi concluído e salvo no Histórico de Registros.
          </p>
        </div>

        <div className="border-y border-slate-200 py-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-left tabular-nums">
          <div>
            <span className="block text-xs text-slate-500">Viatura / Placa</span>
            <span className="text-sm font-semibold text-slate-900">
              {diario.modeloVeiculo || '-'} · {diario.placa || '-'}
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">Período</span>
            <span className="text-sm font-semibold text-slate-900">
              {diario.mes} / {diario.ano}
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">Deslocamentos</span>
            <span className="text-sm font-semibold text-slate-900">
              {diario.deslocamentos.length} ({totalKm.toLocaleString('pt-BR')} km)
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-500">Abastecimentos</span>
            <span className="text-sm font-semibold text-slate-900">
              {diario.abastecimentos.length} ({totalLitros.toFixed(2).replace('.', ',')} lt · R${' '}
              {totalValor.toFixed(2).replace('.', ',')})
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownload}
            className="w-full min-h-[52px] px-6 py-3 inline-flex items-center justify-center gap-2.5 text-base font-semibold text-white bg-emerald-900 rounded-xl hover:bg-emerald-800 transition-colors disabled:opacity-60"
          >
            <Download className="w-5 h-5" />
            {downloading ? 'Gerando PDF...' : `Download (${filename})`}
          </button>

          {downloadedFile && (
            <p className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              Download iniciado: <strong>{downloadedFile}</strong>
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
            <button
              type="button"
              onClick={onOpenShare}
              className="min-h-[44px] px-4 py-2 inline-flex items-center justify-center gap-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Share2 className="w-4 h-4" />
              Compartilhar
            </button>

            <button
              type="button"
              onClick={onGoHistorico}
              className="min-h-[44px] px-4 py-2 inline-flex items-center justify-center gap-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <FolderCheck className="w-4 h-4" />
              Histórico
            </button>

            <button
              type="button"
              onClick={onGoHome}
              className="min-h-[44px] px-4 py-2 inline-flex items-center justify-center gap-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Home className="w-4 h-4" />
              Início
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
