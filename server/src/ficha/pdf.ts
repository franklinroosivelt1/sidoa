// Geração do PDF oficial "CONTROLE DE COMUNITÁRIOS" (PMAC / BPA), A4 em
// orientação PAISAGEM (841,89 × 595,28 pt), 2 páginas, reproduzindo o modelo
// do documento original fornecido pelo usuário: brasão no topo de todas as
// páginas, tabela com 50 linhas numeradas (1–22 na página 1, 23–50 na
// página 2) e rodapé BPA + REM ACRE.
// A pedido do usuário (05/12/2026), a orientação passou de retrato para
// paisagem: as colunas da tabela foram redistribuídas proporcionalmente
// pela largura maior da página e a altura das linhas foi ampliada para
// aproveitar a altura da página em paisagem.

import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { BRASAO_PNG_BASE64, REM_ACRE_PNG_BASE64, RODAPE_PNG_BASE64 } from "./assets";

export interface Participante {
  nome: string;
  rgCpf: string;
  dataNascimento: string;
  lat: string;
  long: string;
  comRibeirinha: boolean;
  genero: "" | "M" | "F" | "Outro";
  data: string;
}

export interface ConteudoDocumento {
  capacitacao: boolean;
  visita: boolean;
  vistoria: boolean;
  escola: boolean;
  tipoServico: string;
  municipio: string;
  endereco: string;
  local: string;
  participantes: Participante[];
}

// A4 em paisagem: largura maior que a altura.
const PAGE_W = 841.89;
const PAGE_H = 595.28;

// Colunas da tabela (limites em x, pontos): Nº, Nome, RG/CPF, Nascimento,
// Lat, Long, Com. Ribeirinha, M, F, Outro, Data.
// Proporções herdadas do modelo original, redistribuídas pela largura
// útil em paisagem (20 → 822 pt).
const COLS = [20, 51, 318.2, 404.6, 473.1, 541.6, 612.2, 657.9, 687.8, 712.1, 752.1, 822];
const TABLE_X = COLS[0] ?? 20;
const TABLE_R = COLS[COLS.length - 1] ?? 822;
const ROW_PITCH = 15;
const BLACK = rgb(0, 0, 0);

// pdf-lib usa fontes padrão (WinAnsi). Normaliza caracteres fora desse
// conjunto para equivalentes seguros e remove o restante.
function sanitize(text: string): string {
  const map: Record<string, string> = {
    "‘": "'",
    "’": "'",
    "‚": "'",
    "“": '"',
    "”": '"',
    "„": '"',
    "–": "-",
    "—": "-",
    "…": "...",
    "•": "-",
    "✓": "x",
    "✔": "x",
    "\u00A0": " ",
  };
  let out = "";
  for (const ch of text) {
    const mapped = map[ch];
    if (mapped !== undefined) {
      out += mapped;
      continue;
    }
    const code = ch.codePointAt(0) ?? 0;
    if ((code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff)) {
      out += ch;
    }
  }
  return out;
}

interface Ctx {
  font: PDFFont;
  bold: PDFFont;
}

// Desenha texto com a baseline a `baselineFromTop` pontos do topo da página.
function draw(
  page: PDFPage,
  ctx: Ctx,
  text: string,
  x: number,
  baselineFromTop: number,
  size: number,
  bold = false,
) {
  const t = sanitize(text);
  if (!t) return;
  page.drawText(t, {
    x,
    y: PAGE_H - baselineFromTop,
    size,
    font: bold ? ctx.bold : ctx.font,
    color: BLACK,
  });
}

function textWidth(ctx: Ctx, text: string, size: number, bold = false): number {
  return (bold ? ctx.bold : ctx.font).widthOfTextAtSize(sanitize(text), size);
}

// Desenha texto à esquerda reduzindo a fonte (mín. 6) e truncando se preciso.
function drawFit(
  page: PDFPage,
  ctx: Ctx,
  text: string,
  x: number,
  baselineFromTop: number,
  maxWidth: number,
  size: number,
  bold = false,
) {
  let s = size;
  const clean = sanitize(text);
  if (!clean) return;
  while (s > 6 && textWidth(ctx, clean, s, bold) > maxWidth) s -= 0.5;
  let t = clean;
  if (textWidth(ctx, t, s, bold) > maxWidth) {
    while (t.length > 0 && textWidth(ctx, t + "...", s, bold) > maxWidth) {
      t = t.slice(0, -1);
    }
    t = t.trimEnd() + "...";
  }
  draw(page, ctx, t, x, baselineFromTop, s, bold);
}

function drawCentered(
  page: PDFPage,
  ctx: Ctx,
  text: string,
  cx: number,
  baselineFromTop: number,
  size: number,
  bold = false,
  maxWidth = 999,
) {
  let s = size;
  const t = sanitize(text);
  if (!t) return;
  while (s > 6 && textWidth(ctx, t, s, bold) > maxWidth) s -= 0.5;
  const w = textWidth(ctx, t, s, bold);
  draw(page, ctx, t, cx - w / 2, baselineFromTop, s, bold);
}

function rect(
  page: PDFPage,
  x: number,
  topFromTop: number,
  w: number,
  h: number,
) {
  page.drawRectangle({
    x,
    y: PAGE_H - topFromTop - h,
    width: w,
    height: h,
    borderColor: BLACK,
    borderWidth: 0.7,
  });
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export async function gerarPdf(conteudo: ConteudoDocumento): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ctx: Ctx = { font, bold };
  const brasao = await pdf.embedPng(base64ToBytes(BRASAO_PNG_BASE64));
  const rodape = await pdf.embedPng(base64ToBytes(RODAPE_PNG_BASE64));
  const rem = await pdf.embedPng(base64ToBytes(REM_ACRE_PNG_BASE64));

  const participantes: (Participante | null)[] = [];
  for (let i = 0; i < 50; i++) participantes.push(conteudo.participantes[i] ?? null);

  function drawHeader(page: PDFPage) {
    // Brasão + "POLÍCIA MILITAR DO ESTADO DO ACRE" (imagem oficial extraída
    // do documento-modelo), centralizado no topo.
    const w = 56;
    const h = (w * 269) / 342;
    page.drawImage(brasao, {
      x: (PAGE_W - w) / 2,
      y: PAGE_H - 3 - h,
      width: w,
      height: h,
    });
  }

  function drawFooter(page: PDFPage) {
    // Faixa oficial do BPA (190, contatos, redes e endereço), como no
    // modelo, agora junto à base da página em paisagem.
    const footerTop = PAGE_H - 62;
    const w = 640;
    const h = (w * 310) / 3549;
    page.drawImage(rodape, {
      x: TABLE_X,
      y: PAGE_H - footerTop - h,
      width: w,
      height: h,
    });
    // Marca REM ACRE ao lado da faixa.
    const rw = 32;
    const rh = (rw * 82) / 96;
    page.drawImage(rem, {
      x: TABLE_R - rw - 6,
      y: PAGE_H - (footerTop + 10) - rh,
      width: rw,
      height: rh,
    });
  }

  function drawParticipanteRow(page: PDFPage, top: number, numero: number) {
    const p = participantes[numero - 1] ?? null;
    for (let c = 0; c < COLS.length - 1; c++) {
      const x0 = COLS[c] ?? 0;
      const x1 = COLS[c + 1] ?? 0;
      rect(page, x0, top, x1 - x0, ROW_PITCH);
    }
    const baseline = top + 11;
    const c = (i: number) => COLS[i] ?? 0;
    drawCentered(page, ctx, String(numero), (c(0) + c(1)) / 2, baseline, 9.5);
    if (!p) return;
    drawFit(page, ctx, p.nome, c(1) + 3, baseline, c(2) - c(1) - 5, 9.5);
    drawFit(page, ctx, p.rgCpf, c(2) + 3, baseline, c(3) - c(2) - 5, 9.5);
    drawFit(page, ctx, p.dataNascimento, c(3) + 3, baseline, c(4) - c(3) - 5, 9.5);
    drawFit(page, ctx, p.lat, c(4) + 3, baseline, c(5) - c(4) - 5, 9.5);
    drawFit(page, ctx, p.long, c(5) + 3, baseline, c(6) - c(5) - 5, 9.5);
    if (p.comRibeirinha) {
      drawCentered(page, ctx, "x", (c(6) + c(7)) / 2, baseline, 9.5);
    }
    if (p.genero === "M") drawCentered(page, ctx, "x", (c(7) + c(8)) / 2, baseline, 9.5);
    if (p.genero === "F") drawCentered(page, ctx, "x", (c(8) + c(9)) / 2, baseline, 9.5);
    if (p.genero === "Outro") drawCentered(page, ctx, "x", (c(9) + c(10)) / 2, baseline, 9.5);
    drawFit(page, ctx, p.data, c(10) + 3, baseline, c(11) - c(10) - 5, 9.5);
  }

  // ---------------- Página 1 ----------------
  const p1 = pdf.addPage([PAGE_W, PAGE_H]);
  drawHeader(p1);

  const T = 47; // topo da tabela
  // Título
  rect(p1, TABLE_X, T, TABLE_R - TABLE_X, 16);
  drawCentered(p1, ctx, "CONTROLE DE COMUNITÁRIOS", (TABLE_X + TABLE_R) / 2, T + 11.8, 12, true);

  // Linha das marcações + Tipo de serviço
  const t2 = T + 16;
  const dividerServico = 539;
  rect(p1, TABLE_X, t2, dividerServico - TABLE_X, 22);
  rect(p1, dividerServico, t2, TABLE_R - dividerServico, 22);
  const marcacoes: { rotulo: string; x: number; marcado: boolean }[] = [
    { rotulo: "Capacitação", x: 25.4, marcado: conteudo.capacitacao },
    { rotulo: "Visita", x: 145, marcado: conteudo.visita },
    { rotulo: "Vistoria", x: 235, marcado: conteudo.vistoria },
    { rotulo: "Escola", x: 345, marcado: conteudo.escola },
  ];
  for (const m of marcacoes) {
    draw(p1, ctx, m.rotulo, m.x, t2 + 14.5, 10);
    const labelW = textWidth(ctx, m.rotulo, 10);
    const boxX = m.x + labelW + 4;
    const boxTop = t2 + 5.5;
    rect(p1, boxX, boxTop, 11, 11);
    if (m.marcado) {
      drawCentered(p1, ctx, "X", boxX + 5.5, boxTop + 9.5, 10.5, true);
    }
  }
  // Tipo de serviço (até 2 linhas)
  {
    const label = "Tipo de serviço: ";
    const full = label + conteudo.tipoServico;
    const startX = dividerServico + 4.4;
    const maxW = TABLE_R - startX - 4;
    const words = sanitize(full).split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let current = "";
    for (const word of words) {
      const candidate = current ? current + " " + word : word;
      if (textWidth(ctx, candidate, 10) <= maxW || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
      if (lines.length === 2) break;
    }
    if (current && lines.length < 2) lines.push(current);
    lines.slice(0, 2).forEach((line, i) => {
      const base = t2 + 9.5 + i * 11;
      if (line.startsWith(label.trim())) {
        draw(p1, ctx, label.trimEnd(), startX, base, 10, true);
        const rest = line.slice(label.trim().length).trimStart();
        if (rest) {
          drawFit(p1, ctx, rest, startX + textWidth(ctx, label, 10, true), base, maxW - textWidth(ctx, label, 10, true), 10);
        }
      } else {
        drawFit(p1, ctx, line, startX, base, maxW, 10);
      }
    });
  }

  // Município
  const t3 = t2 + 22;
  rect(p1, TABLE_X, t3, TABLE_R - TABLE_X, 12);
  draw(p1, ctx, "Município:", TABLE_X + 3.8, t3 + 9.2, 10, true);
  drawFit(p1, ctx, conteudo.municipio, TABLE_X + 3.8 + textWidth(ctx, "Município: ", 10, true), t3 + 9.2, TABLE_R - (TABLE_X + 3.8) - textWidth(ctx, "Município: ", 10, true) - 4, 10);

  // Endereço / Regional
  const t4 = t3 + 12;
  const dividerEndereco = 456.1;
  rect(p1, TABLE_X, t4, dividerEndereco - TABLE_X, 12);
  rect(p1, dividerEndereco, t4, TABLE_R - dividerEndereco, 12);
  draw(p1, ctx, "Endereço:", TABLE_X + 3.8, t4 + 9.2, 10, true);
  drawFit(p1, ctx, conteudo.endereco, TABLE_X + 3.8 + textWidth(ctx, "Endereço: ", 10, true), t4 + 9.2, dividerEndereco - (TABLE_X + 3.8) - textWidth(ctx, "Endereço: ", 10, true) - 4, 10);
  draw(p1, ctx, "Regional:", dividerEndereco + 3.8, t4 + 9.2, 10, true);
  drawFit(p1, ctx, conteudo.local, dividerEndereco + 3.8 + textWidth(ctx, "Regional: ", 10, true), t4 + 9.2, TABLE_R - (dividerEndereco + 3.8) - textWidth(ctx, "Regional: ", 10, true) - 4, 10);

  // Subtítulo
  const t5 = t4 + 12;
  rect(p1, TABLE_X, t5, TABLE_R - TABLE_X, 12);
  drawCentered(p1, ctx, "Lista de Ouvintes/Participantes", (TABLE_X + TABLE_R) / 2, t5 + 9.2, 10, true);

  // Cabeçalho das colunas (2 sub-linhas)
  const t6 = t5 + 12;
  const headH = 28;
  const mid = t6 + headH / 2;
  const headBottom = t6 + headH;
  const c = (i: number) => COLS[i] ?? 0;
  const spanCell = (x0: number, x1: number) => rect(p1, x0, t6, x1 - x0, headH);
  const topCell = (x0: number, x1: number) => rect(p1, x0, t6, x1 - x0, headH / 2);
  const botCell = (x0: number, x1: number) => rect(p1, x0, mid, x1 - x0, headH / 2);
  spanCell(c(0), c(1));
  spanCell(c(1), c(2));
  drawCentered(p1, ctx, "Nome", (c(1) + c(2)) / 2, t6 + 19, 9.5, true);
  spanCell(c(2), c(3));
  drawCentered(p1, ctx, "RG/CPF", (c(2) + c(3)) / 2, t6 + 19, 9.5, true);
  topCell(c(3), c(4));
  botCell(c(3), c(4));
  drawCentered(p1, ctx, "Data de", (c(3) + c(4)) / 2, t6 + 10.5, 9.5, true);
  drawCentered(p1, ctx, "Nascimento", (c(3) + c(4)) / 2, mid + 10.5, 9.5, true, c(4) - c(3) - 2);
  topCell(c(4), c(6));
  botCell(c(4), c(5));
  botCell(c(5), c(6));
  drawCentered(p1, ctx, "Coordenadas", (c(4) + c(6)) / 2, t6 + 10.5, 9.5, true);
  drawCentered(p1, ctx, "Lat", (c(4) + c(5)) / 2, mid + 10.5, 9.5, true);
  drawCentered(p1, ctx, "Long", (c(5) + c(6)) / 2, mid + 10.5, 9.5, true);
  spanCell(c(6), c(7));
  drawCentered(p1, ctx, "Com.", (c(6) + c(7)) / 2, t6 + 11.5, 9, true);
  drawCentered(p1, ctx, "Ribeirinha", (c(6) + c(7)) / 2, t6 + 22, 9, true, c(7) - c(6) - 1);
  topCell(c(7), c(10));
  botCell(c(7), c(8));
  botCell(c(8), c(9));
  botCell(c(9), c(10));
  drawCentered(p1, ctx, "Gênero", (c(7) + c(10)) / 2, t6 + 10.5, 9.5, true);
  drawCentered(p1, ctx, "M", (c(7) + c(8)) / 2, mid + 10.5, 9.5, true);
  drawCentered(p1, ctx, "F", (c(8) + c(9)) / 2, mid + 10.5, 9.5, true);
  drawCentered(p1, ctx, "Outro", (c(9) + c(10)) / 2, mid + 10.5, 9.5, true, c(10) - c(9) - 1);
  spanCell(c(10), c(11));
  drawCentered(p1, ctx, "Data", (c(10) + c(11)) / 2, t6 + 19, 9.5, true);

  // Linhas 1–22
  for (let n = 1; n <= 22; n++) {
    drawParticipanteRow(p1, headBottom + (n - 1) * ROW_PITCH, n);
  }
  drawFooter(p1);

  // ---------------- Página 2 ----------------
  const p2 = pdf.addPage([PAGE_W, PAGE_H]);
  drawHeader(p2);
  const top2 = 49;
  for (let n = 23; n <= 50; n++) {
    drawParticipanteRow(p2, top2 + (n - 23) * ROW_PITCH, n);
  }
  drawFooter(p2);

  return pdf.save();
}
