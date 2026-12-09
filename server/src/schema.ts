// Drizzle schema do aplicativo unificado Batalhão Ambiental.
//
// Tabelas por módulo:
// - Ficha de Visita Comunitária: `documents` (Histórico) + `draft`
//   (rascunho único com salvamento automático).
// - Diário de Bordo: `diarios` (em andamento e finalizados).

import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// ----- Módulo Ficha de Visita Comunitária -----

export const documents = sqliteTable("documents", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  titulo: text("titulo").notNull().default(""),
  status: text("status", { enum: ["rascunho", "concluido"] })
    .notNull()
    .default("rascunho"),
  // Full document content (header fields + participants) as validated JSON.
  conteudo: text("conteudo").notNull().default("{}"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const draft = sqliteTable("draft", {
  // Singleton row (id always 1): the document currently being edited.
  id: integer("id").primaryKey(),
  // History document this draft belongs to, once saved to the Histórico.
  documentoId: integer("documento_id"),
  status: text("status", { enum: ["rascunho", "concluido"] })
    .notNull()
    .default("rascunho"),
  conteudo: text("conteudo").notNull().default("{}"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// O módulo Relatório da Missão não tem tabelas: como no aplicativo
// original, ele salva tudo localmente no aparelho (IndexedDB), para
// funcionar offline em campo, sem depender de internet.

// ----- Módulo Diário de Bordo -----

export const diarios = sqliteTable("diarios", {
  id: text("id").primaryKey(),
  nomeOperacao: text("nome_operacao").notNull(),
  status: text("status", { enum: ["em_andamento", "finalizado"] }).notNull(),
  nomeOrgao: text("nome_orgao").notNull(),
  mes: text("mes").notNull(),
  ano: text("ano").notNull(),
  modeloVeiculo: text("modelo_veiculo").notNull(),
  placa: text("placa").notNull(),
  deslocamentos: text("deslocamentos").notNull(), // JSON array
  abastecimentos: text("abastecimentos").notNull(), // JSON array
  alteracoesRota: text("alteracoes_rota").notNull(), // JSON array
  ocorrencias: text("ocorrencias").notNull(), // JSON array
  assinaturaMotoristaOcorrencia: text("assinatura_motorista_ocorrencia").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  finalizedAt: integer("finalized_at", { mode: "timestamp_ms" }),
});
