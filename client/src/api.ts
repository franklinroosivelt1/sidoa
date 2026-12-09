// SIDOA — versão APK offline.
//
// Esta é a ÚNICA diferença de comportamento entre o aplicativo web e o APK:
// no aplicativo web, as actions abaixo rodam no servidor do artefato
// (server/src/actions.ts). No APK não há servidor: cada aparelho guarda os
// próprios dados localmente (localStorage), sem depender de internet, como
// as operações em campo exigem. O módulo Relatório da Missão já era 100%
// local no aplicativo original (IndexedDB) e não passa por aqui.
//
// A interface é idêntica à do servidor: mesmos nomes de actions, mesmos
// formatos de pedido e de resposta, mesmos nomes de arquivo de PDF. Nenhum
// componente precisou mudar por causa disso — só esta camada.

import { gerarPdf, type ConteudoDocumento } from "./modules/ficha/lib/pdf";

// ---------------------------------------------------------------------------
// Utilidades de armazenamento local
// ---------------------------------------------------------------------------

const PREFIX = "sidoa:apk:";

function ler<T>(chave: string, padrao: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + chave);
    if (!raw) return padrao;
    return JSON.parse(raw) as T;
  } catch {
    return padrao;
  }
}

function gravar(chave: string, valor: unknown): void {
  localStorage.setItem(PREFIX + chave, JSON.stringify(valor));
}

function bytesParaBase64(bytes: Uint8Array): string {
  let bin = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(bin);
}

// ---------------------------------------------------------------------------
// Tipos (iguais aos das actions do servidor)
// ---------------------------------------------------------------------------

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

export interface Conteudo {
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

export type StatusDoc = "rascunho" | "concluido";

export interface RascunhoResp {
  documentoId: number | null;
  status: StatusDoc;
  conteudo: Conteudo;
  atualizadoEm: string | null;
}

export interface HistoricoItem {
  id: number;
  titulo: string;
  status: StatusDoc;
  atualizadoEm: string;
  totalParticipantes: number;
}

export interface Diario {
  id: string;
  nomeOperacao: string;
  status: "em_andamento" | "finalizado";
  nomeOrgao: string;
  mes: string;
  ano: string;
  modeloVeiculo: string;
  placa: string;
  deslocamentos: unknown[];
  abastecimentos: unknown[];
  alteracoesRota: unknown[];
  ocorrencias: unknown[];
  assinaturaMotoristaOcorrencia: string;
  createdAt: string;
  updatedAt: string;
  finalizedAt?: string;
}

// Tipos utilitários compatíveis com os usados pelos componentes
// (antes vinham de @hatch/space-sdk/client).
export type ApiResponse<
  C extends Record<string, (args: never) => Promise<unknown>>,
  K extends keyof C,
> = Awaited<ReturnType<C[K]>>;
export type ApiRequest<
  C extends Record<string, (args: never) => Promise<unknown>>,
  K extends keyof C,
> = Parameters<C[K]>[0];

// ---------------------------------------------------------------------------
// Ficha de Visita Comunitária — rascunho + Histórico, locais
// ---------------------------------------------------------------------------

interface DocumentoSalvo {
  id: number;
  titulo: string;
  status: StatusDoc;
  conteudo: Conteudo;
  createdAt: string;
  updatedAt: string;
}

function conteudoEmBranco(): Conteudo {
  return {
    capacitacao: false,
    visita: false,
    vistoria: false,
    escola: false,
    tipoServico: "",
    municipio: "",
    endereco: "",
    local: "",
    participantes: [],
  };
}

function normalizarConteudo(valor: unknown): Conteudo {
  const base = conteudoEmBranco();
  if (!valor || typeof valor !== "object") return base;
  const v = valor as Partial<Conteudo>;
  const participantes = Array.isArray(v.participantes)
    ? v.participantes.slice(0, 50).map((p) => {
        const q = (p ?? {}) as Partial<Participante>;
        return {
          nome: String(q.nome ?? ""),
          rgCpf: String(q.rgCpf ?? ""),
          dataNascimento: String(q.dataNascimento ?? ""),
          lat: String(q.lat ?? ""),
          long: String(q.long ?? ""),
          comRibeirinha: Boolean(q.comRibeirinha),
          genero:
            q.genero === "M" || q.genero === "F" || q.genero === "Outro"
              ? q.genero
              : ("" as const),
          data: String(q.data ?? ""),
        };
      })
    : [];
  return {
    capacitacao: Boolean(v.capacitacao),
    visita: Boolean(v.visita),
    vistoria: Boolean(v.vistoria),
    escola: Boolean(v.escola),
    tipoServico: String(v.tipoServico ?? ""),
    municipio: String(v.municipio ?? ""),
    endereco: String(v.endereco ?? ""),
    local: String(v.local ?? ""),
    participantes,
  };
}

function derivarTitulo(conteudo: Conteudo): string {
  const partes = [conteudo.municipio.trim(), conteudo.local.trim()].filter(
    Boolean,
  );
  return partes.length > 0
    ? partes.join(" — ")
    : "Controle de Comunitários";
}

function nomeArquivo(conteudo: Conteudo, id: number): string {
  const base = conteudo.municipio
    .trim()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return base
    ? `Controle_de_Comunitarios_${base}.pdf`
    : `Controle_de_Comunitarios_${id}.pdf`;
}

async function gerarPdfBase64(conteudo: Conteudo): Promise<string> {
  const bytes = await gerarPdf(conteudo as ConteudoDocumento);
  return bytesParaBase64(bytes);
}

function lerRascunho(): RascunhoResp {
  const salvo = ler<RascunhoResp | null>("ficha:rascunho", null);
  if (!salvo) {
    return {
      documentoId: null,
      status: "rascunho",
      conteudo: conteudoEmBranco(),
      atualizadoEm: null,
    };
  }
  return {
    documentoId: salvo.documentoId ?? null,
    status: salvo.status === "concluido" ? "concluido" : "rascunho",
    conteudo: normalizarConteudo(salvo.conteudo),
    atualizadoEm: salvo.atualizadoEm ?? null,
  };
}

function lerDocumentos(): DocumentoSalvo[] {
  return ler<DocumentoSalvo[]>("ficha:documentos", []);
}

function proximoId(): number {
  const atual = ler<number>("ficha:seq", 1);
  gravar("ficha:seq", atual + 1);
  return atual;
}

async function salvarDocumento(
  documentoId: number | null,
  status: StatusDoc,
  conteudo: Conteudo,
): Promise<DocumentoSalvo> {
  const agora = new Date().toISOString();
  const titulo = derivarTitulo(conteudo);
  const docs = lerDocumentos();
  let doc =
    documentoId != null
      ? docs.find((d) => d.id === documentoId)
      : undefined;
  if (doc) {
    doc.titulo = titulo;
    doc.status = status;
    doc.conteudo = conteudo;
    doc.updatedAt = agora;
  } else {
    doc = {
      id: proximoId(),
      titulo,
      status,
      conteudo,
      createdAt: agora,
      updatedAt: agora,
    };
    docs.push(doc);
  }
  gravar("ficha:documentos", docs);
  return doc;
}

// ---------------------------------------------------------------------------
// Diário de Bordo — lista local
// ---------------------------------------------------------------------------

function lerDiarios(): Diario[] {
  return ler<Diario[]>("diarios", []);
}

// ---------------------------------------------------------------------------
// API local: mesmos métodos do servidor
// ---------------------------------------------------------------------------

export const api = {
  async getRascunho(_args: Record<string, never>): Promise<RascunhoResp> {
    return lerRascunho();
  },

  async salvarRascunho(args: {
    documentoId: number | null;
    status: StatusDoc;
    conteudo: Conteudo;
  }): Promise<{ ok: true; atualizadoEm: string }> {
    const agora = new Date().toISOString();
    gravar("ficha:rascunho", {
      documentoId: args.documentoId,
      status: args.status,
      conteudo: normalizarConteudo(args.conteudo),
      atualizadoEm: agora,
    });
    return { ok: true as const, atualizadoEm: agora };
  },

  async listHistorico(
    _args: Record<string, never>,
  ): Promise<{ documentos: HistoricoItem[] }> {
    const docs = [...lerDocumentos()].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
    return {
      documentos: docs.map((row) => ({
        id: row.id,
        titulo: row.titulo,
        status: row.status,
        atualizadoEm: row.updatedAt,
        totalParticipantes: row.conteudo.participantes.filter(
          (p) => p.nome.trim() !== "",
        ).length,
      })),
    };
  },

  async salvarNoHistorico(args: {
    documentoId: number | null;
    status: StatusDoc;
    conteudo: Conteudo;
  }): Promise<{ id: number; titulo: string; atualizadoEm: string }> {
    const conteudo = normalizarConteudo(args.conteudo);
    const doc = await salvarDocumento(args.documentoId, args.status, conteudo);
    gravar("ficha:rascunho", {
      documentoId: doc.id,
      status: args.status,
      conteudo,
      atualizadoEm: doc.updatedAt,
    });
    return { id: doc.id, titulo: doc.titulo, atualizadoEm: doc.updatedAt };
  },

  async abrirDocumento(args: { id: number }): Promise<RascunhoResp> {
    const doc = lerDocumentos().find((d) => d.id === args.id);
    if (!doc) throw new Error("Documento não encontrado no histórico.");
    const agora = new Date().toISOString();
    gravar("ficha:rascunho", {
      documentoId: doc.id,
      status: doc.status,
      conteudo: doc.conteudo,
      atualizadoEm: agora,
    });
    return {
      documentoId: doc.id,
      status: doc.status,
      conteudo: normalizarConteudo(doc.conteudo),
      atualizadoEm: agora,
    };
  },

  async excluirDocumento(args: { id: number }): Promise<{ ok: true }> {
    gravar(
      "ficha:documentos",
      lerDocumentos().filter((d) => d.id !== args.id),
    );
    const rascunho = lerRascunho();
    if (rascunho.documentoId === args.id) {
      gravar("ficha:rascunho", {
        ...rascunho,
        documentoId: null,
        status: "rascunho" as StatusDoc,
        atualizadoEm: new Date().toISOString(),
      });
    }
    return { ok: true as const };
  },

  async gerarPdfDocumento(args: {
    id: number;
  }): Promise<{ pdfBase64: string; nomeArquivo: string }> {
    const doc = lerDocumentos().find((d) => d.id === args.id);
    if (!doc) throw new Error("Documento não encontrado no histórico.");
    return {
      pdfBase64: await gerarPdfBase64(doc.conteudo),
      nomeArquivo: nomeArquivo(doc.conteudo, doc.id),
    };
  },

  async concluirESalvarPdf(args: {
    documentoId: number | null;
    conteudo: Conteudo;
  }): Promise<{
    id: number;
    titulo: string;
    pdfBase64: string;
    nomeArquivo: string;
  }> {
    const conteudo = normalizarConteudo(args.conteudo);
    const doc = await salvarDocumento(args.documentoId, "concluido", conteudo);
    gravar("ficha:rascunho", {
      documentoId: doc.id,
      status: "concluido" as StatusDoc,
      conteudo,
      atualizadoEm: doc.updatedAt,
    });
    return {
      id: doc.id,
      titulo: doc.titulo,
      pdfBase64: await gerarPdfBase64(conteudo),
      nomeArquivo: nomeArquivo(conteudo, doc.id),
    };
  },

  async listDiarios(
    _args: Record<string, never>,
  ): Promise<{ diarios: Diario[] }> {
    const diarios = [...lerDiarios()].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
    return { diarios };
  },

  async saveDiario(args: { diario: Diario }): Promise<{ diario: Diario }> {
    const agora = new Date().toISOString();
    const diarios = lerDiarios();
    const salvo: Diario = {
      ...args.diario,
      updatedAt: agora,
      createdAt: args.diario.createdAt || agora,
    };
    const idx = diarios.findIndex((d) => d.id === salvo.id);
    if (idx >= 0) diarios[idx] = salvo;
    else diarios.push(salvo);
    gravar("diarios", diarios);
    return { diario: salvo };
  },

  async deleteDiario(args: { id: string }): Promise<{ ok: true }> {
    gravar(
      "diarios",
      lerDiarios().filter((d) => d.id !== args.id),
    );
    return { ok: true as const };
  },
};
