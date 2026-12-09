import type { DiarioDeBordo } from '../lib/types';
import { formatCurrencyDisplay, formatLitrosDisplay } from '../lib/formatters';
import { BRASAO_URL } from '../lib/pdf';

interface DocumentSheetPreviewProps {
  diario: DiarioDeBordo;
}

export function DocumentSheetPreview({diario}: DocumentSheetPreviewProps) {
  const filledDeslocamentos = diario.deslocamentos.filter(
    (r) =>
      r.condutor.trim() ||
      r.destino.trim() ||
      r.saidaHora.trim() ||
      r.saidaKm.trim() ||
      r.chegadaHora.trim() ||
      r.chegadaKm.trim() ||
      r.assinaturaResponsavel.trim(),
  );
  const hasDeslocData = filledDeslocamentos.length > 0;
  const page1RowCount = Math.max(20, filledDeslocamentos.length);

  const filledAbastecimentos = diario.abastecimentos.filter(
    (r) =>
      r.posto.trim() ||
      r.municipio.trim() ||
      r.hodometro.trim() ||
      r.quantidadeLitros.trim() ||
      r.valor.trim(),
  );
  const abastRowCount = Math.max(7, filledAbastecimentos.length);

  const filledRotas = diario.alteracoesRota.filter(
    (r) =>
      r.novaRota.trim() ||
      r.passageiro.trim() ||
      r.justificativa.trim() ||
      r.assinaturaPassageiro.trim(),
  );
  const rotaRowCount = Math.max(5, filledRotas.length);

  const filledOcorrencias = diario.ocorrencias.filter((r) => r.fato.trim());
  const ocorrRowCount = Math.max(3, filledOcorrencias.length);

  return (
    <div className="space-y-8">
      {/* PÁGINA 1 */}
      <div className="overflow-x-auto pb-2">
        <div className="mx-auto min-w-[920px] max-w-[1040px] bg-white p-7 text-black border border-slate-300 shadow-sm">
          {/* Header Institucional */}
          <div className="flex items-center gap-4 mb-2 pl-4">
            <img
              src={BRASAO_URL}
              alt="Brasão Polícia Militar do Acre"
              referrerPolicy="no-referrer"
              className="h-16 w-auto object-contain shrink-0"
            />
            <div className="text-center font-serif leading-tight text-[13px] tracking-wide">
              <div>GOVERNO DO ESTADO DO ACRE</div>
              <div>POLÍCIA MILITAR</div>
            </div>
          </div>

          <div className="text-center font-bold text-[14px] tracking-wide mb-2">
            DIÁRIO DE BORDO
          </div>

          <div className="flex items-end gap-2 text-[11px] font-bold mb-2">
            <span className="whitespace-nowrap">NOME DO ÓRGÃO:</span>
            <div className="flex-1 max-w-[660px] border-b border-black pb-0.5 pl-4 uppercase">
              {diario.nomeOrgao || 'BATALHÃO DE POLICIAMENTO AMBIENTAL'}
            </div>
          </div>

          {/* Tabela Página 1 */}
          <table className="w-full border-collapse border border-black text-[10px]">
            <thead>
              <tr>
                <th
                  colSpan={9}
                  className="border border-black px-3 py-1.5 font-bold text-[12px] text-center"
                >
                  <div className="flex items-center justify-around gap-4">
                    <div className="flex items-end gap-1.5">
                      <span>MÊS/ANO:</span>
                      <span className="inline-block min-w-[88px] border-b border-black font-normal text-center uppercase">
                        {diario.mes || '\u00A0'}
                      </span>
                      <span>/</span>
                      <span className="inline-block min-w-[48px] border-b border-black font-normal text-center">
                        {diario.ano || '\u00A0'}
                      </span>
                    </div>
                    <div className="flex items-end gap-1.5">
                      <span>MODELO DO VEÍCULO:</span>
                      <span className="inline-block min-w-[155px] border-b border-black font-normal text-center">
                        {diario.modeloVeiculo || '\u00A0'}
                      </span>
                    </div>
                    <div className="flex items-end gap-1.5">
                      <span>PLACA:</span>
                      <span className="inline-block min-w-[100px] border-b border-black font-normal text-center uppercase font-mono">
                        {diario.placa || '\u00A0'}
                      </span>
                    </div>
                  </div>
                </th>
              </tr>
              <tr className="font-bold text-center bg-white">
                <th rowSpan={2} className="border border-black px-1.5 py-1 w-[13%]">
                  CONDUTOR
                </th>
                <th rowSpan={2} className="border border-black px-1.5 py-1 w-[8%]">
                  DATA
                </th>
                <th rowSpan={2} className="border border-black px-1.5 py-1 w-[18%]">
                  DESTINO
                </th>
                <th colSpan={2} className="border border-black px-1.5 py-1 w-[13%]">
                  SAÍDA
                </th>
                <th colSpan={2} className="border border-black px-1.5 py-1 w-[13%]">
                  CHEGADA
                </th>
                <th rowSpan={2} className="border border-black px-1.5 py-1 w-[13%]">
                  SETOR SOLICITANTE
                </th>
                <th rowSpan={2} className="border border-black px-1.5 py-1 w-[22%]">
                  ASSINATURA / RESPONSÁVEL PELA DEMANDA (EXTENSO)
                </th>
              </tr>
              <tr className="font-bold text-center">
                <th className="border border-black px-1 py-0.5 text-[9.5px]">HORA</th>
                <th className="border border-black px-1 py-0.5 text-[9.5px]">KM</th>
                <th className="border border-black px-1 py-0.5 text-[9.5px]">HORA</th>
                <th className="border border-black px-1 py-0.5 text-[9.5px]">KM</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({length: page1RowCount}).map((_, i) => {
                const row = filledDeslocamentos[i];
                const setor = row
                  ? 'BPA'
                  : !hasDeslocData && i < 6
                    ? 'BPA'
                    : '';
                return (
                  <tr key={i} className="h-[22px] text-[10px]">
                    <td className="border border-black px-1.5 py-0.5 uppercase truncate max-w-[120px]">
                      {row?.condutor || ''}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                      {row?.data || ''}
                    </td>
                    <td className="border border-black px-1.5 py-0.5 uppercase truncate max-w-[170px]">
                      {row?.destino || ''}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                      {row?.saidaHora || ''}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                      {row?.saidaKm || ''}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                      {row?.chegadaHora || ''}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                      {row?.chegadaKm || ''}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center uppercase">
                      {setor}
                    </td>
                    <td className="border border-black px-1.5 py-0.5 truncate max-w-[200px]">
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* PÁGINA 2 */}
      <div className="overflow-x-auto pb-2">
        <div className="mx-auto min-w-[920px] max-w-[1040px] bg-white p-7 text-black border border-slate-300 shadow-sm space-y-5">
          {/* Header Institucional Página 2 */}
          <div className="flex items-center gap-4 mb-1 pl-4">
            <img
              src={BRASAO_URL}
              alt="Brasão Polícia Militar do Acre"
              referrerPolicy="no-referrer"
              className="h-16 w-auto object-contain shrink-0"
            />
            <div className="text-center font-serif leading-tight text-[13px] tracking-wide">
              <div>GOVERNO DO ESTADO DO ACRE</div>
              <div>POLÍCIA MILITAR</div>
            </div>
          </div>

          {/* Tabela ABASTECIMENTO */}
          <table className="w-full border-collapse border border-black text-[10px]">
            <thead>
              <tr>
                <th colSpan={8} className="border border-black py-1 font-bold text-[10.5px] text-center">
                  ABASTECIMENTO
                </th>
              </tr>
              <tr className="font-bold text-center text-[9.5px]">
                <th className="border border-black px-1.5 py-1 w-[19%]">POSTO</th>
                <th className="border border-black px-1.5 py-1 w-[14%]">Município</th>
                <th className="border border-black px-1.5 py-1 w-[9%]">DATA</th>
                <th className="border border-black px-1.5 py-1 w-[8%]">HORÁRIO</th>
                <th className="border border-black px-1.5 py-1 w-[12%]">HODÔMETRO</th>
                <th className="border border-black px-1.5 py-1 w-[13%]">TIPO DE COMBUSTÍVEL</th>
                <th className="border border-black px-1.5 py-1 w-[13%] leading-tight">
                  QUANTIDADE DE
                  <br />
                  LITROS
                </th>
                <th className="border border-black px-1.5 py-1 w-[12%]">VALOR</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({length: abastRowCount}).map((_, i) => {
                const row = filledAbastecimentos[i];
                return (
                  <tr key={i} className="h-[24px]">
                    <td className="border border-black px-1.5 py-0.5 uppercase">
                      {row?.posto || ''}
                    </td>
                    <td className="border border-black px-1.5 py-0.5 uppercase">
                      {row?.municipio || ''}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                      {row?.data || ''}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                      {row?.horario || ''}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                      {row?.hodometro || ''}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center uppercase">
                      {row?.tipoCombustivel || ''}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                      {row ? formatLitrosDisplay(row.quantidadeLitros) : ''}
                    </td>
                    <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                      {row ? formatCurrencyDisplay(row.valor) : ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Tabela ALTERAÇÃO DE ROTA */}
          <table className="w-full border-collapse border border-black text-[10px]">
            <thead>
              <tr>
                <th colSpan={5} className="border border-black py-1 font-bold text-[10.5px] text-center">
                  ALTERAÇÃO DE ROTA
                </th>
              </tr>
              <tr className="font-bold text-center text-[9.5px]">
                <th className="border border-black px-1.5 py-1 w-[10%]">DATA</th>
                <th className="border border-black px-1.5 py-1 w-[20%]">NOVA ROTA</th>
                <th className="border border-black px-1.5 py-1 w-[18%]">PASSAGEIRO</th>
                <th className="border border-black px-1.5 py-1 w-[33%]">JUSTIFICATIVA</th>
                <th className="border border-black px-1.5 py-1 w-[19%]">ASSINATURA DO PASSAGEIRO</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({length: rotaRowCount}).map((_, i) => {
                const row = filledRotas[i];
                const hasData =
                  row && (row.novaRota.trim() || row.passageiro.trim() || row.justificativa.trim());
                return (
                  <tr key={i} className="h-[24px]">
                    <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                      {hasData && row.data ? row.data : '____/____/___'}
                    </td>
                    <td className="border border-black px-1.5 py-0.5 uppercase">
                      {row?.novaRota || ''}
                    </td>
                    <td className="border border-black px-1.5 py-0.5 uppercase">
                      {row?.passageiro || ''}
                    </td>
                    <td className="border border-black px-1.5 py-0.5">
                      {row?.justificativa || ''}
                    </td>
                    <td className="border border-black px-1.5 py-0.5">
                      {row?.assinaturaPassageiro || ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Tabela OCORRÊNCIA */}
          <table className="w-full border-collapse border border-black text-[10px]">
            <thead>
              <tr>
                <th colSpan={3} className="border border-black py-1 font-bold text-[10.5px] text-center">
                  OCORRÊNCIA
                </th>
              </tr>
              <tr className="font-bold text-center text-[9.5px]">
                <th className="border border-black px-1.5 py-1 w-[10%]">DATA</th>
                <th className="border border-black px-1.5 py-1 w-[64%]">FATO</th>
                <th className="border border-black px-1.5 py-1 w-[26%]">ASSINATURA DO MOTORISTA</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({length: ocorrRowCount}).map((_, i) => {
                const row = filledOcorrencias[i];
                const hasData = row && row.fato.trim();
                return (
                  <tr key={i} className="h-[25px]">
                    <td className="border border-black px-1 py-0.5 text-center tabular-nums">
                      {hasData && row.data ? row.data : i < 2 ? '____/____/___' : ''}
                    </td>
                    <td className="border border-black px-1.5 py-0.5">{row?.fato || ''}</td>
                    {i === 0 && (
                      <td
                        rowSpan={ocorrRowCount}
                        className="border border-black px-2 py-1 text-center align-middle"
                      >
                        {diario.assinaturaMotoristaOcorrencia || ''}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
