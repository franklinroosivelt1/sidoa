import { jsPDF } from 'jspdf';
import type {
AbastecimentoRow,
AlteracaoRotaRow,
DeslocamentoRow,
DiarioDeBordo,
OcorrenciaRow,
} from './types';
import {
formatCurrencyDisplay,
formatLitrosDisplay,
sanitizePdfFilename,
} from './formatters';

import brasaoPmUrl from '../../../assets/brasao-pm.png';
import { baixarArquivo } from '../../../lib/download';

export const BRASAO_URL = brasaoPmUrl;

let cachedBrasaoDataUrl: string | null = null;

async function loadBrasaoDataUrl(): Promise<string | null> {
  if (cachedBrasaoDataUrl) return cachedBrasaoDataUrl;
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Falha ao carregar brasão'));
      img.src = BRASAO_URL;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || 400;
    canvas.height = img.naturalHeight || 520;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    cachedBrasaoDataUrl = canvas.toDataURL('image/png');
    return cachedBrasaoDataUrl;
  } catch {
    return null;
  }
}

function fitTextSingleLine(
  doc: jsPDF,
  text: string,
  maxWidth: number,
  baseFontSize: number,
  minFontSize = 6,
): {text: string; fontSize: number} {
  const clean = (text || '').trim();
  if (!clean) return {text: '', fontSize: baseFontSize};

  let size = baseFontSize;
  doc.setFontSize(size);
  while (doc.getTextWidth(clean) > maxWidth && size > minFontSize) {
    size -= 0.4;
    doc.setFontSize(size);
  }

  if (doc.getTextWidth(clean) <= maxWidth) {
    return {text: clean, fontSize: size};
  }

  let truncated = clean;
  while (truncated.length > 1 && doc.getTextWidth(`${truncated}…`) > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return {text: `${truncated}…`, fontSize: size};
}

function drawInstitutionHeader(doc: jsPDF, brasaoDataUrl: string | null): void {
  if (brasaoDataUrl) {
    doc.addImage(brasaoDataUrl, 'PNG', 20, 5.5, 16.5, 20.5);
  }
  doc.setFont('times', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(0, 0, 0);
  doc.text('GOVERNO DO ESTADO DO ACRE', 72, 13.5, {align: 'center'});
  doc.text('POLÍCIA MILITAR', 72, 18.2, {align: 'center'});
}

function drawDeslocamentoPage(
  doc: jsPDF,
  diario: DiarioDeBordo,
  rowsChunk: DeslocamentoRow[],
  brasaoDataUrl: string | null,
  isFirstPage: boolean,
  hasAnyDeslocamentoData: boolean,
): void {
  drawInstitutionHeader(doc, brasaoDataUrl);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('DIÁRIO DE BORDO', 148.5, 28, {align: 'center'});

  const orgaoLabel = 'NOME DO ÓRGÃO:';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(orgaoLabel, 13, 35.5);

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.25);
  doc.line(41.5, 36.2, 218, 36.2);

  const orgaoText = (diario.nomeOrgao || 'BATALHÃO DE POLICIAMENTO AMBIENTAL').toUpperCase();
  const fittedOrgao = fitTextSingleLine(doc, orgaoText, 170, 8.5, 6.5);
  doc.setFontSize(fittedOrgao.fontSize);
  doc.text(fittedOrgao.text, 48, 35.3);

  const startX = 13;
  const tableW = 271;
  let y = 40.5;

  // Row 1: MÊS/ANO, MODELO DO VEÍCULO, PLACA
  const metaH = 8.2;
  doc.setLineWidth(0.25);
  doc.rect(startX, y, tableW, metaH);

  const metaY = y + 5.6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('MÊS/ANO:', startX + 19, metaY);

  // Mes underline
  doc.line(startX + 38.5, metaY + 0.7, startX + 64, metaY + 0.7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const fittedMes = fitTextSingleLine(doc, (diario.mes || '').toUpperCase(), 24, 9.5, 7);
  doc.setFontSize(fittedMes.fontSize);
  doc.text(fittedMes.text, startX + 51.25, metaY - 0.1, {align: 'center'});

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('/', startX + 65.5, metaY);

  // Ano underline
  doc.line(startX + 68, metaY + 0.7, startX + 83, metaY + 0.7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(diario.ano || '', startX + 75.5, metaY - 0.1, {align: 'center'});

  // Modelo do Veículo
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('MODELO DO VEÍCULO:', startX + 100, metaY);
  doc.line(startX + 141, metaY + 0.7, startX + 193, metaY + 0.7);
  doc.setFont('helvetica', 'normal');
  const fittedModelo = fitTextSingleLine(doc, diario.modeloVeiculo || '', 50, 9.5, 7);
  doc.setFontSize(fittedModelo.fontSize);
  doc.text(fittedModelo.text, startX + 167, metaY - 0.1, {align: 'center'});

  // Placa
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('PLACA:', startX + 199, metaY);
  doc.line(startX + 214, metaY + 0.7, startX + 252, metaY + 0.7);
  doc.setFont('helvetica', 'normal');
  const fittedPlaca = fitTextSingleLine(doc, (diario.placa || '').toUpperCase(), 36, 9.5, 7);
  doc.setFontSize(fittedPlaca.fontSize);
  doc.text(fittedPlaca.text, startX + 233, metaY - 0.1, {align: 'center'});

  y += metaH;

  // Column widths summing to 271mm
  const colW = {
    condutor: 34,
    data: 20,
    destino: 49,
    saidaHora: 18,
    saidaKm: 18,
    chegadaHora: 18,
    chegadaKm: 18,
    setor: 35,
    assinatura: 61,
  };

  const x = {
    condutor: startX,
    data: startX + colW.condutor,
    destino: startX + colW.condutor + colW.data,
    saidaHora: startX + colW.condutor + colW.data + colW.destino,
    saidaKm: startX + colW.condutor + colW.data + colW.destino + colW.saidaHora,
    chegadaHora:
      startX + colW.condutor + colW.data + colW.destino + colW.saidaHora + colW.saidaKm,
    chegadaKm:
      startX +
      colW.condutor +
      colW.data +
      colW.destino +
      colW.saidaHora +
      colW.saidaKm +
      colW.chegadaHora,
    setor:
      startX +
      colW.condutor +
      colW.data +
      colW.destino +
      colW.saidaHora +
      colW.saidaKm +
      colW.chegadaHora +
      colW.chegadaKm,
    assinatura:
      startX +
      colW.condutor +
      colW.data +
      colW.destino +
      colW.saidaHora +
      colW.saidaKm +
      colW.chegadaHora +
      colW.chegadaKm +
      colW.setor,
  };

  const headerTopH = 6.8;
  const headerSubH = 6.4;
  const headerTotalH = headerTopH + headerSubH;

  // Draw merged header cells
  doc.rect(x.condutor, y, colW.condutor, headerTotalH);
  doc.rect(x.data, y, colW.data, headerTotalH);
  doc.rect(x.destino, y, colW.destino, headerTotalH);

  // SAÍDA & CHEGADA top cells
  doc.rect(x.saidaHora, y, colW.saidaHora + colW.saidaKm, headerTopH);
  doc.rect(x.chegadaHora, y, colW.chegadaHora + colW.chegadaKm, headerTopH);

  // SAÍDA & CHEGADA subcells
  doc.rect(x.saidaHora, y + headerTopH, colW.saidaHora, headerSubH);
  doc.rect(x.saidaKm, y + headerTopH, colW.saidaKm, headerSubH);
  doc.rect(x.chegadaHora, y + headerTopH, colW.chegadaHora, headerSubH);
  doc.rect(x.chegadaKm, y + headerTopH, colW.chegadaKm, headerSubH);

  doc.rect(x.setor, y, colW.setor, headerTotalH);
  doc.rect(x.assinatura, y, colW.assinatura, headerTotalH);

  // Header Labels
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('CONDUTOR', x.condutor + colW.condutor / 2, y + headerTotalH / 2 + 1.2, {
    align: 'center',
  });
  doc.text('DATA', x.data + colW.data / 2, y + headerTotalH / 2 + 1.2, {
    align: 'center',
  });
  doc.text('DESTINO', x.destino + colW.destino / 2, y + headerTotalH / 2 + 1.2, {
    align: 'center',
  });

  doc.text('SAÍDA', x.saidaHora + (colW.saidaHora + colW.saidaKm) / 2, y + 4.6, {
    align: 'center',
  });
  doc.text('CHEGADA', x.chegadaHora + (colW.chegadaHora + colW.chegadaKm) / 2, y + 4.6, {
    align: 'center',
  });

  doc.setFontSize(8);
  doc.text('HORA', x.saidaHora + colW.saidaHora / 2, y + headerTopH + 4.3, {align: 'center'});
  doc.text('KM', x.saidaKm + colW.saidaKm / 2, y + headerTopH + 4.3, {align: 'center'});
  doc.text('HORA', x.chegadaHora + colW.chegadaHora / 2, y + headerTopH + 4.3, {
    align: 'center',
  });
  doc.text('KM', x.chegadaKm + colW.chegadaKm / 2, y + headerTopH + 4.3, {align: 'center'});

  doc.setFontSize(8.5);
  doc.text('SETOR SOLICITANTE', x.setor + colW.setor / 2, y + headerTotalH / 2 + 1.2, {
    align: 'center',
  });

  doc.setFontSize(8);
  doc.text('ASSINATURA / RESPONSÁVEL', x.assinatura + colW.assinatura / 2, y + 5.2, {
    align: 'center',
  });
  doc.text('PELA DEMANDA (EXTENSO)', x.assinatura + colW.assinatura / 2, y + 9.4, {
    align: 'center',
  });

  y += headerTotalH;

  // 20 rows per page
  const rowH = 6.2;
  const totalRowsOnPage = 20;
  doc.setFont('helvetica', 'normal');

  for (let i = 0; i < totalRowsOnPage; i++) {
    const row = rowsChunk[i];
    const rowY = y + i * rowH;

    doc.rect(x.condutor, rowY, colW.condutor, rowH);
    doc.rect(x.data, rowY, colW.data, rowH);
    doc.rect(x.destino, rowY, colW.destino, rowH);
    doc.rect(x.saidaHora, rowY, colW.saidaHora, rowH);
    doc.rect(x.saidaKm, rowY, colW.saidaKm, rowH);
    doc.rect(x.chegadaHora, rowY, colW.chegadaHora, rowH);
    doc.rect(x.chegadaKm, rowY, colW.chegadaKm, rowH);
    doc.rect(x.setor, rowY, colW.setor, rowH);
    doc.rect(x.assinatura, rowY, colW.assinatura, rowH);

    const textY = rowY + 4.3;

    if (row) {
      const hasRowValues =
        row.condutor.trim() ||
        row.destino.trim() ||
        row.saidaHora.trim() ||
        row.saidaKm.trim() ||
        row.chegadaHora.trim() ||
        row.chegadaKm.trim() ||
        row.assinaturaResponsavel.trim();

      const condutorFit = fitTextSingleLine(doc, row.condutor.toUpperCase(), colW.condutor - 2.5, 7.8, 5.5);
      doc.setFontSize(condutorFit.fontSize);
      doc.text(condutorFit.text, x.condutor + 1.3, textY);

      const dataText = hasRowValues ? row.data : '';
      const dataFit = fitTextSingleLine(doc, dataText, colW.data - 2, 7.8, 6);
      doc.setFontSize(dataFit.fontSize);
      doc.text(dataFit.text, x.data + colW.data / 2, textY, {align: 'center'});

      const destinoFit = fitTextSingleLine(doc, row.destino.toUpperCase(), colW.destino - 2.5, 7.8, 5.5);
      doc.setFontSize(destinoFit.fontSize);
      doc.text(destinoFit.text, x.destino + 1.3, textY);

      doc.setFontSize(8);
      doc.text(row.saidaHora.trim(), x.saidaHora + colW.saidaHora / 2, textY, {align: 'center'});
      doc.text(row.saidaKm.trim(), x.saidaKm + colW.saidaKm / 2, textY, {align: 'center'});
      doc.text(row.chegadaHora.trim(), x.chegadaHora + colW.chegadaHora / 2, textY, {
        align: 'center',
      });
      doc.text(row.chegadaKm.trim(), x.chegadaKm + colW.chegadaKm / 2, textY, {align: 'center'});

      const setorValue = hasRowValues
        ? 'BPA'
        : !hasAnyDeslocamentoData && isFirstPage && i < 6
          ? 'BPA'
          : '';
      const setorFit = fitTextSingleLine(doc, setorValue, colW.setor - 2, 7.8, 5.5);
      doc.setFontSize(setorFit.fontSize);
      doc.text(setorFit.text, x.setor + colW.setor / 2, textY, {align: 'center'});
    } else if (!hasAnyDeslocamentoData && isFirstPage && i < 6) {
      doc.setFontSize(8);
      doc.text('BPA', x.setor + colW.setor / 2, textY, {align: 'center'});
    }
  }
}

function drawAbastecimentoTable(
  doc: jsPDF,
  abastecimentosChunk: AbastecimentoRow[],
  startY: number,
  rowCount: number,
): number {
  const startX = 13;
  const tableW = 271;
  let y = startY;

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.25);

  // Merged title row: ABASTECIMENTO
  const titleH = 5.6;
  doc.rect(startX, y, tableW, titleH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('ABASTECIMENTO', startX + tableW / 2, y + 4.1, {align: 'center'});
  y += titleH;

  // Column widths summing to 271mm
  const cols = [
    {key: 'posto', label: 'POSTO', w: 52, multi: false},
    {key: 'municipio', label: 'Município', w: 39, multi: false},
    {key: 'data', label: 'DATA', w: 24, multi: false},
    {key: 'horario', label: 'HORÁRIO', w: 22, multi: false},
    {key: 'hodometro', label: 'HODÔMETRO', w: 32, multi: false},
    {key: 'tipo', label: 'TIPO DE COMBUSTÍVEL', w: 36, multi: false},
    {key: 'litros', label: 'QUANTIDADE DE\nLITROS', w: 34, multi: true},
    {key: 'valor', label: 'VALOR', w: 32, multi: false},
  ];

  const headerH = 8.6;
  let curX = startX;
  doc.setFont('helvetica', 'bold');
  for (const col of cols) {
    doc.rect(curX, y, col.w, headerH);
    if (col.multi) {
      doc.setFontSize(7.5);
      doc.text('QUANTIDADE DE', curX + col.w / 2, y + 3.8, {align: 'center'});
      doc.text('LITROS', curX + col.w / 2, y + 7.2, {align: 'center'});
    } else {
      doc.setFontSize(7.8);
      doc.text(col.label, curX + col.w / 2, y + 5.2, {align: 'center'});
    }
    curX += col.w;
  }
  y += headerH;

  const rowH = 6.6;
  doc.setFont('helvetica', 'normal');
  for (let i = 0; i < rowCount; i++) {
    const row = abastecimentosChunk[i];
    const rowY = y + i * rowH;
    let cellX = startX;
    for (const col of cols) {
      doc.rect(cellX, rowY, col.w, rowH);
      if (row) {
        let val = '';
        let align: 'left' | 'center' = 'center';
        if (col.key === 'posto') {
          val = row.posto.toUpperCase();
          align = 'left';
        } else if (col.key === 'municipio') {
          val = row.municipio.toUpperCase();
          align = 'left';
        } else if (col.key === 'data') {
          val = row.data;
        } else if (col.key === 'horario') {
          val = row.horario;
        } else if (col.key === 'hodometro') {
          val = row.hodometro;
        } else if (col.key === 'tipo') {
          val = row.tipoCombustivel.toUpperCase();
        } else if (col.key === 'litros') {
          val = formatLitrosDisplay(row.quantidadeLitros);
        } else if (col.key === 'valor') {
          val = formatCurrencyDisplay(row.valor);
        }

        const fit = fitTextSingleLine(doc, val, col.w - 2.4, 7.8, 5.5);
        doc.setFontSize(fit.fontSize);
        if (align === 'left') {
          doc.text(fit.text, cellX + 1.2, rowY + 4.5);
        } else {
          doc.text(fit.text, cellX + col.w / 2, rowY + 4.5, {align: 'center'});
        }
      }
      cellX += col.w;
    }
  }

  return y + rowCount * rowH;
}

function drawAlteracaoRotaTable(
  doc: jsPDF,
  rotasChunk: AlteracaoRotaRow[],
  startY: number,
  rowCount: number,
): number {
  const startX = 13;
  const tableW = 271;
  let y = startY;

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.25);

  const titleH = 5.6;
  doc.rect(startX, y, tableW, titleH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('ALTERAÇÃO DE ROTA', startX + tableW / 2, y + 4.1, {align: 'center'});
  y += titleH;

  const cols = [
    {key: 'data', label: 'DATA', w: 27},
    {key: 'novaRota', label: 'NOVA ROTA', w: 53},
    {key: 'passageiro', label: 'PASSAGEIRO', w: 49},
    {key: 'justificativa', label: 'JUSTIFICATIVA', w: 91},
    {key: 'assinatura', label: 'ASSINATURA DO PASSAGEIRO', w: 51},
  ];

  const headerH = 6.2;
  let curX = startX;
  doc.setFontSize(7.8);
  for (const col of cols) {
    doc.rect(curX, y, col.w, headerH);
    doc.text(col.label, curX + col.w / 2, y + 4.3, {align: 'center'});
    curX += col.w;
  }
  y += headerH;

  const rowH = 6.6;
  doc.setFont('helvetica', 'normal');
  for (let i = 0; i < rowCount; i++) {
    const row = rotasChunk[i];
    const rowY = y + i * rowH;
    let cellX = startX;
    for (const col of cols) {
      doc.rect(cellX, rowY, col.w, rowH);
      if (col.key === 'data') {
        const hasData = row && (row.data.trim() || row.novaRota.trim() || row.justificativa.trim());
        const text = hasData && row?.data.trim() ? row.data.trim() : '____/____/___';
        doc.setFontSize(7.8);
        doc.text(text, cellX + col.w / 2, rowY + 4.5, {align: 'center'});
      } else if (row) {
        let val = '';
        if (col.key === 'novaRota') val = row.novaRota.toUpperCase();
        else if (col.key === 'passageiro') val = row.passageiro.toUpperCase();
        else if (col.key === 'justificativa') val = row.justificativa;
        else if (col.key === 'assinatura') val = row.assinaturaPassageiro;

        const fit = fitTextSingleLine(doc, val, col.w - 2.4, 7.6, 5.5);
        doc.setFontSize(fit.fontSize);
        doc.text(fit.text, cellX + 1.2, rowY + 4.5);
      }
      cellX += col.w;
    }
  }

  return y + rowCount * rowH;
}

function drawOcorrenciaTable(
  doc: jsPDF,
  ocorrenciasChunk: OcorrenciaRow[],
  assinaturaMotorista: string,
  startY: number,
  rowCount: number,
): number {
  const startX = 13;
  const tableW = 271;
  let y = startY;

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.25);

  const titleH = 5.6;
  doc.rect(startX, y, tableW, titleH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('OCORRÊNCIA', startX + tableW / 2, y + 4.1, {align: 'center'});
  y += titleH;

  const wData = 28;
  const wFato = 173;
  const wAssinatura = 70;
  const headerH = 6.2;

  doc.setFontSize(7.8);
  doc.rect(startX, y, wData, headerH);
  doc.text('DATA', startX + wData / 2, y + 4.3, {align: 'center'});

  doc.rect(startX + wData, y, wFato, headerH);
  doc.text('FATO', startX + wData + wFato / 2, y + 4.3, {align: 'center'});

  doc.rect(startX + wData + wFato, y, wAssinatura, headerH);
  doc.text('ASSINATURA DO MOTORISTA', startX + wData + wFato + wAssinatura / 2, y + 4.3, {
    align: 'center',
  });
  y += headerH;

  const rowH = 7.0;
  doc.setFont('helvetica', 'normal');

  for (let i = 0; i < rowCount; i++) {
    const row = ocorrenciasChunk[i];
    const rowY = y + i * rowH;

    doc.rect(startX, rowY, wData, rowH);
    doc.rect(startX + wData, rowY, wFato, rowH);

    const hasContent = row && (row.data.trim() || row.fato.trim());
    if (hasContent && row?.data.trim()) {
      doc.setFontSize(7.8);
      doc.text(row.data.trim(), startX + wData / 2, rowY + 4.8, {align: 'center'});
    } else if (i < 2) {
      doc.setFontSize(7.8);
      doc.text('____/____/___', startX + wData / 2, rowY + 4.8, {align: 'center'});
    }

    if (row?.fato.trim()) {
      const fit = fitTextSingleLine(doc, row.fato.trim(), wFato - 2.6, 7.6, 5.5);
      doc.setFontSize(fit.fontSize);
      doc.text(fit.text, startX + wData + 1.3, rowY + 4.8);
    }
  }

  // Merged vertical cell for ASSINATURA DO MOTORISTA spanning all rows
  const totalRowsH = rowCount * rowH;
  doc.rect(startX + wData + wFato, y, wAssinatura, totalRowsH);
  if (assinaturaMotorista.trim()) {
    const fitAss = fitTextSingleLine(doc, assinaturaMotorista.trim(), wAssinatura - 4, 8, 6);
    doc.setFontSize(fitAss.fontSize);
    doc.text(fitAss.text, startX + wData + wFato + wAssinatura / 2, y + totalRowsH / 2 + 1.2, {
      align: 'center',
    });
  }

  return y + totalRowsH;
}

export async function generateDiarioPdfDoc(diario: DiarioDeBordo): Promise<jsPDF> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const brasaoDataUrl = await loadBrasaoDataUrl();

  // Filter out completely blank user-added trailing rows when checking whether data exists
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
  const hasAnyDeslocamentoData = filledDeslocamentos.length > 0;
  const deslocamentosToPrint = hasAnyDeslocamentoData ? filledDeslocamentos : [];

  const pageSize1 = 20;
  const totalPages1 = Math.max(1, Math.ceil(deslocamentosToPrint.length / pageSize1));

  for (let p = 0; p < totalPages1; p++) {
    if (p > 0) doc.addPage('a4', 'landscape');
    const chunk = deslocamentosToPrint.slice(p * pageSize1, (p + 1) * pageSize1);
    drawDeslocamentoPage(doc, diario, chunk, brasaoDataUrl, p === 0, hasAnyDeslocamentoData);
  }

  // Page 2: Abastecimento, Alteração de Rota, Ocorrência
  const filledAbastecimentos = diario.abastecimentos.filter(
    (r) => r.posto.trim() || r.municipio.trim() || r.hodometro.trim() || r.quantidadeLitros.trim() || r.valor.trim(),
  );
  const filledRotas = diario.alteracoesRota.filter(
    (r) => r.novaRota.trim() || r.passageiro.trim() || r.justificativa.trim() || r.assinaturaPassageiro.trim(),
  );
  const filledOcorrencias = diario.ocorrencias.filter((r) => r.fato.trim());

  doc.addPage('a4', 'landscape');
  drawInstitutionHeader(doc, brasaoDataUrl);

  const abastecimentoRowsFirst = Math.max(7, Math.min(7, filledAbastecimentos.length || 7));
  const endAbastY = drawAbastecimentoTable(doc, filledAbastecimentos.slice(0, 7), 34, abastecimentoRowsFirst);

  const endRotaY = drawAlteracaoRotaTable(
    doc,
    filledRotas.slice(0, 5),
    endAbastY + 7,
    5,
  );

  drawOcorrenciaTable(
    doc,
    filledOcorrencias.slice(0, 3),
    diario.assinaturaMotoristaOcorrencia || '',
    endRotaY + 7,
    3,
  );

  // Overflow continuation page if user exceeded 7 abastecimentos, 5 rotas, or 3 ocorrencias
  const extraAbast = filledAbastecimentos.slice(7);
  const extraRotas = filledRotas.slice(5);
  const extraOcorr = filledOcorrencias.slice(3);

  if (extraAbast.length > 0 || extraRotas.length > 0 || extraOcorr.length > 0) {
    doc.addPage('a4', 'landscape');
    drawInstitutionHeader(doc, brasaoDataUrl);
    let nextY = 34;

    if (extraAbast.length > 0) {
      nextY = drawAbastecimentoTable(doc, extraAbast, nextY, extraAbast.length) + 7;
    }
    if (extraRotas.length > 0) {
      nextY = drawAlteracaoRotaTable(doc, extraRotas, nextY, extraRotas.length) + 7;
    }
    if (extraOcorr.length > 0) {
      drawOcorrenciaTable(
        doc,
        extraOcorr,
        diario.assinaturaMotoristaOcorrencia || '',
        nextY,
        extraOcorr.length,
      );
    }
  }

  return doc;
}

export async function downloadDiarioPdf(diario: DiarioDeBordo): Promise<string> {
  const doc = await generateDiarioPdfDoc(diario);
  const filename = sanitizePdfFilename(diario.nomeOperacao);
  // No aplicativo Android o `doc.save()` não abre o download: o arquivo é
  // gravado no aparelho e aberto na tela de compartilhamento.
  await baixarArquivo(doc.output('blob'), filename);
  return filename;
}

export async function getDiarioPdfBlob(diario: DiarioDeBordo): Promise<{blob: Blob; filename: string}> {
  const doc = await generateDiarioPdfDoc(diario);
  const filename = sanitizePdfFilename(diario.nomeOperacao);
  const blob = doc.output('blob');
  return {blob, filename};
}
