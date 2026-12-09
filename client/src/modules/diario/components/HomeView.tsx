import { ArrowRight, Clock, FilePlus2, FolderCheck } from 'lucide-react';
import type { DiarioDeBordo } from '../lib/types';
import { formatTimestampBR } from '../lib/formatters';

import brasaoBpaUrl from '../../../assets/brasao-bpa.png';

export const BRASAO_AMBIENTAL_URL = brasaoBpaUrl;

interface HomeViewProps {
  lastEmAndamento: DiarioDeBordo | null;
  emAndamentoCount: number;
  finalizadosCount: number;
  onNovoDiario: () => void;
  onAbrirEmAndamento: () => void;
  onAbrirHistorico: () => void;
}

export function HomeView({
  lastEmAndamento,
  emAndamentoCount,
  finalizadosCount,
  onNovoDiario,
  onAbrirEmAndamento,
  onAbrirHistorico,
}: HomeViewProps) {
  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex flex-col items-center text-center mb-6 sm:mb-8">
        <div className="w-20 h-20 mb-3 flex items-center justify-center">
          <img
            src={BRASAO_AMBIENTAL_URL}
            alt="Brasão do Batalhão Ambiental da Polícia Militar do Acre"
            referrerPolicy="no-referrer"
            className="max-h-full max-w-full object-contain drop-shadow-xs"
          />
        </div>

        <p className="text-xs sm:text-sm font-medium text-slate-600 tracking-wide mb-2">
          Batalhão de Policiamento Ambiental
        </p>

        <h1 className="text-2xl font-bold text-slate-900 tracking-tight text-balance max-w-2xl">
          Diário de Bordo de Operações
        </h1>
      </div>

      {/* Três botões principais da tela inicial na mesma tonalidade */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={onNovoDiario}
          className="group text-left p-4 rounded-2xl bg-white text-slate-900 border border-slate-200 hover:border-slate-400 hover:bg-slate-50/70 transition-colors flex flex-col justify-between min-h-[104px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
              <FilePlus2 className="w-5 h-5" />
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-slate-900 group-hover:translate-x-0.5 transition-all" />
          </div>

          <div className="mt-3">
            <span className="block text-base font-semibold tracking-tight mb-1">Novo Diário</span>
            <span className="block text-xs sm:text-sm text-slate-600 leading-snug">
              Iniciar novo registro operacional de viatura.
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={onAbrirEmAndamento}
          className="group text-left p-4 rounded-2xl bg-white text-slate-900 border border-slate-200 hover:border-slate-400 hover:bg-slate-50/70 transition-colors flex flex-col justify-between min-h-[104px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-slate-900 group-hover:translate-x-0.5 transition-all" />
          </div>

          <div className="mt-3">
            <span className="block text-base font-semibold tracking-tight mb-1">
              Diários Em Andamento
            </span>
            {lastEmAndamento ? (
              <span className="block text-xs sm:text-sm text-slate-600 leading-snug tabular-nums">
                {emAndamentoCount} {emAndamentoCount === 1 ? 'diário em aberto' : 'diários em aberto'}
                {lastEmAndamento.updatedAt ? ` · ${formatTimestampBR(lastEmAndamento.updatedAt)}` : ''}
              </span>
            ) : (
              <span className="block text-xs sm:text-sm text-slate-500 leading-snug">
                Nenhum diário em aberto no momento.
              </span>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={onAbrirHistorico}
          className="group text-left p-4 rounded-2xl bg-white text-slate-900 border border-slate-200 hover:border-slate-400 hover:bg-slate-50/70 transition-colors flex flex-col justify-between min-h-[104px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
              <FolderCheck className="w-5 h-5" />
            </div>
            <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-slate-900 group-hover:translate-x-0.5 transition-all" />
          </div>

          <div className="mt-3">
            <span className="block text-base font-semibold tracking-tight mb-1">
              Histórico de Registros
            </span>
            <span className="block text-xs sm:text-sm text-slate-600 leading-snug tabular-nums">
              {finalizadosCount === 0
                ? 'Nenhum diário finalizado ainda.'
                : `${finalizadosCount} ${finalizadosCount === 1 ? 'diário finalizado' : 'diários finalizados'}.`}
            </span>
          </div>
        </button>
      </div>
    </main>
  );
}
