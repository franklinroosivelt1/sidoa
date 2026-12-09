// Actions for Controle de Comunitários (PMAC / BPA).
//
// Data model: a singleton `draft` row holds the document currently being
// edited and is rewritten on every autosave, so closing the app loses
// nothing. `documents` holds the Histórico: documents the user explicitly
// saved ("Salvar no Histórico") or concluded ("Concluir e Salvar em PDF").

import { defineAction, z } from "@hatch/space-sdk";
import { desc, eq } from "drizzle-orm";
import * as schema from "../schema";
import { gerarPdf, type ConteudoDocumento } from "./pdf";

const participanteSchema = z.object({
  nome: z.string().max(120),
  rgCpf: z.string().max(30),
  dataNascimento: z.string().max(10),
  lat: z.string().max(30),
  long: z.string().max(30),
  comRibeirinha: z.boolean(),
  genero: z.enum(["", "M", "F", "Outro"]),
  data: z.string().max(10),
});

const conteudoSchema = z.object({
  capacitacao: z.boolean(),
  visita: z.boolean(),
  vistoria: z.boolean(),
  escola: z.boolean(),
  tipoServico: z.string().max(120),
  municipio: z.string().max(120),
  endereco: z.string().max(200),
  local: z.string().max(120),
  participantes: z.array(participanteSchema).max(50),
});

type Conteudo = z.infer<typeof conteudoSchema>;

const statusSchema = z.enum(["rascunho", "concluido"]);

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

function lerConteudo(json: string): Conteudo {
  try {
    const parsed = conteudoSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : conteudoEmBranco();
  } catch {
    return conteudoEmBranco();
  }
}

function derivarTitulo(conteudo: Conteudo): string {
  const partes = [conteudo.municipio.trim(), conteudo.local.trim()].filter(Boolean);
  return partes.length > 0 ? partes.join(" — ") : "Controle de Comunitários";
}

function nomeArquivo(conteudo: Conteudo, id: number): string {
  const base = conteudo.municipio
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return base
    ? `Controle_de_Comunitarios_${base}.pdf`
    : `Controle_de_Comunitarios_${id}.pdf`;
}

async function gerarPdfBase64(conteudo: Conteudo): Promise<string> {
  const bytes = await gerarPdf(conteudo as ConteudoDocumento);
  return Buffer.from(bytes).toString("base64");
}

const rascunhoResponse = z.object({
  documentoId: z.number().nullable(),
  status: statusSchema,
  conteudo: conteudoSchema,
  atualizadoEm: z.string().nullable(),
});

export const fichaActions = {
  getRascunho: defineAction({
    description:
      "Returns the auto-saved working draft (the document being edited), or an empty draft when none exists.",
    request: z.object({}),
    response: rascunhoResponse,
    async handler(ctx): Promise<z.infer<typeof rascunhoResponse>> {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.draft).limit(1);
      const row = rows[0];
      if (!row) {
        return {
          documentoId: null,
          status: "rascunho" as const,
          conteudo: conteudoEmBranco(),
          atualizadoEm: null,
        };
      }
      return {
        documentoId: row.documentoId ?? null,
        status: row.status,
        conteudo: lerConteudo(row.conteudo),
        atualizadoEm: row.updatedAt.toISOString(),
      };
    },
  }),

  salvarRascunho: defineAction({
    description:
      "Autosaves the working draft (header fields and participants) so no typing is lost when the app closes.",
    request: z.object({
      documentoId: z.number().int().positive().nullable(),
      status: statusSchema,
      conteudo: conteudoSchema,
    }),
    response: z.object({ ok: z.literal(true), atualizadoEm: z.string() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const agora = new Date();
      const valores = {
        id: 1,
        documentoId: args.documentoId,
        status: args.status,
        conteudo: JSON.stringify(args.conteudo),
        updatedAt: agora,
      };
      await db
        .insert(schema.draft)
        .values(valores)
        .onConflictDoUpdate({
          target: schema.draft.id,
          set: {
            documentoId: valores.documentoId,
            status: valores.status,
            conteudo: valores.conteudo,
            updatedAt: agora,
          },
        });
      return { ok: true as const, atualizadoEm: agora.toISOString() };
    },
  }),

  listHistorico: defineAction({
    description:
      "Lists the saved documents in the Histórico, most recently updated first, with title, status and participant count.",
    request: z.object({}),
    response: z.object({
      documentos: z.array(
        z.object({
          id: z.number(),
          titulo: z.string(),
          status: statusSchema,
          atualizadoEm: z.string(),
          totalParticipantes: z.number(),
        }),
      ),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.documents)
        .orderBy(desc(schema.documents.updatedAt));
      return {
        documentos: rows.map((row) => {
          const conteudo = lerConteudo(row.conteudo);
          return {
            id: row.id,
            titulo: row.titulo,
            status: row.status,
            atualizadoEm: row.updatedAt.toISOString(),
            totalParticipantes: conteudo.participantes.filter(
              (p) => p.nome.trim() !== "",
            ).length,
          };
        }),
      };
    },
  }),

  salvarNoHistorico: defineAction({
    description:
      "Saves the current document into the Histórico (creating or updating its entry) and links the draft to it.",
    request: z.object({
      documentoId: z.number().int().positive().nullable(),
      status: statusSchema,
      conteudo: conteudoSchema,
    }),
    response: z.object({
      id: z.number(),
      titulo: z.string(),
      atualizadoEm: z.string(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const agora = new Date();
      const titulo = derivarTitulo(args.conteudo);
      const json = JSON.stringify(args.conteudo);
      let id = args.documentoId;
      if (id != null) {
        const existing = await db
          .select({ id: schema.documents.id })
          .from(schema.documents)
          .where(eq(schema.documents.id, id))
          .limit(1);
        if (existing.length === 0) id = null;
      }
      if (id != null) {
        await db
          .update(schema.documents)
          .set({ titulo, status: args.status, conteudo: json, updatedAt: agora })
          .where(eq(schema.documents.id, id));
      } else {
        const inserted = await db
          .insert(schema.documents)
          .values({
            titulo,
            status: args.status,
            conteudo: json,
            createdAt: agora,
            updatedAt: agora,
          })
          .returning({ id: schema.documents.id });
        id = inserted[0]?.id ?? null;
        if (id == null) throw new Error("salvarNoHistorico: insert falhou");
      }
      await db
        .insert(schema.draft)
        .values({
          id: 1,
          documentoId: id,
          status: args.status,
          conteudo: json,
          updatedAt: agora,
        })
        .onConflictDoUpdate({
          target: schema.draft.id,
          set: { documentoId: id, status: args.status, conteudo: json, updatedAt: agora },
        });
      ctx.invalidateQueries();
      return { id, titulo, atualizadoEm: agora.toISOString() };
    },
  }),

  abrirDocumento: defineAction({
    description:
      "Loads a Histórico document into the editor as the current working draft so it can be edited again.",
    request: z.object({ id: z.number().int().positive() }),
    response: rascunhoResponse,
    async handler(ctx, args): Promise<z.infer<typeof rascunhoResponse>> {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.documents)
        .where(eq(schema.documents.id, args.id))
        .limit(1);
      const row = rows[0];
      if (!row) throw new Error("Documento não encontrado no histórico.");
      const agora = new Date();
      await db
        .insert(schema.draft)
        .values({
          id: 1,
          documentoId: row.id,
          status: row.status,
          conteudo: row.conteudo,
          updatedAt: agora,
        })
        .onConflictDoUpdate({
          target: schema.draft.id,
          set: {
            documentoId: row.id,
            status: row.status,
            conteudo: row.conteudo,
            updatedAt: agora,
          },
        });
      return {
        documentoId: row.id,
        status: row.status,
        conteudo: lerConteudo(row.conteudo),
        atualizadoEm: agora.toISOString(),
      };
    },
  }),

  excluirDocumento: defineAction({
    description: "Deletes a document from the Histórico permanently.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.documents).where(eq(schema.documents.id, args.id));
      const draftRows = await db.select().from(schema.draft).limit(1);
      if (draftRows[0]?.documentoId === args.id) {
        await db
          .update(schema.draft)
          .set({ documentoId: null, status: "rascunho", updatedAt: new Date() })
          .where(eq(schema.draft.id, 1));
      }
      ctx.invalidateQueries();
      return { ok: true as const };
    },
  }),

  gerarPdfDocumento: defineAction({
    description:
      "Generates the official A4 PDF (2 pages, 50 numbered rows) for a document stored in the Histórico.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ pdfBase64: z.string(), nomeArquivo: z.string() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.documents)
        .where(eq(schema.documents.id, args.id))
        .limit(1);
      const row = rows[0];
      if (!row) throw new Error("Documento não encontrado no histórico.");
      const conteudo = lerConteudo(row.conteudo);
      return {
        pdfBase64: await gerarPdfBase64(conteudo),
        nomeArquivo: nomeArquivo(conteudo, row.id),
      };
    },
  }),

  concluirESalvarPdf: defineAction({
    description:
      "Marks the current document as Concluído, saves it to the Histórico and returns the final official PDF for download.",
    request: z.object({
      documentoId: z.number().int().positive().nullable(),
      conteudo: conteudoSchema,
    }),
    response: z.object({
      id: z.number(),
      titulo: z.string(),
      pdfBase64: z.string(),
      nomeArquivo: z.string(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const agora = new Date();
      const titulo = derivarTitulo(args.conteudo);
      const json = JSON.stringify(args.conteudo);
      let id = args.documentoId;
      if (id != null) {
        const existing = await db
          .select({ id: schema.documents.id })
          .from(schema.documents)
          .where(eq(schema.documents.id, id))
          .limit(1);
        if (existing.length === 0) id = null;
      }
      if (id != null) {
        await db
          .update(schema.documents)
          .set({ titulo, status: "concluido", conteudo: json, updatedAt: agora })
          .where(eq(schema.documents.id, id));
      } else {
        const inserted = await db
          .insert(schema.documents)
          .values({
            titulo,
            status: "concluido",
            conteudo: json,
            createdAt: agora,
            updatedAt: agora,
          })
          .returning({ id: schema.documents.id });
        id = inserted[0]?.id ?? null;
        if (id == null) throw new Error("concluirESalvarPdf: insert falhou");
      }
      await db
        .insert(schema.draft)
        .values({
          id: 1,
          documentoId: id,
          status: "concluido",
          conteudo: json,
          updatedAt: agora,
        })
        .onConflictDoUpdate({
          target: schema.draft.id,
          set: {
            documentoId: id,
            status: "concluido",
            conteudo: json,
            updatedAt: agora,
          },
        });
      ctx.invalidateQueries();
      return {
        id,
        titulo,
        pdfBase64: await gerarPdfBase64(args.conteudo),
        nomeArquivo: nomeArquivo(args.conteudo, id),
      };
    },
  }),
};
