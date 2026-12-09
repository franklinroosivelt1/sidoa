CREATE TABLE relatorios (
  id TEXT PRIMARY KEY,
  titulo TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'em_andamento',
  conteudo TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  finalized_at INTEGER
);
--> statement-breakpoint
CREATE TABLE relatorio_dias (
  id TEXT PRIMARY KEY,
  relatorio_id TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  conteudo TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX relatorio_dias_relatorio_idx ON relatorio_dias (relatorio_id);
--> statement-breakpoint
CREATE TABLE relatorio_arquivos (
  id TEXT PRIMARY KEY,
  tipo TEXT NOT NULL,
  relatorio_id TEXT,
  nome TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL DEFAULT '',
  tamanho_bytes INTEGER NOT NULL DEFAULT 0,
  largura INTEGER NOT NULL DEFAULT 0,
  altura INTEGER NOT NULL DEFAULT 0,
  blob_key TEXT NOT NULL,
  gerado_em TEXT,
  created_at INTEGER NOT NULL
);
