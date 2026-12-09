DROP TABLE entries;
--> statement-breakpoint
CREATE TABLE documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'rascunho',
  conteudo TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE draft (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  documento_id INTEGER,
  status TEXT NOT NULL DEFAULT 'rascunho',
  conteudo TEXT NOT NULL DEFAULT '{}',
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE diarios (
  id TEXT PRIMARY KEY,
  nome_operacao TEXT NOT NULL,
  status TEXT NOT NULL,
  nome_orgao TEXT NOT NULL,
  mes TEXT NOT NULL,
  ano TEXT NOT NULL,
  modelo_veiculo TEXT NOT NULL,
  placa TEXT NOT NULL,
  deslocamentos TEXT NOT NULL,
  abastecimentos TEXT NOT NULL,
  alteracoes_rota TEXT NOT NULL,
  ocorrencias TEXT NOT NULL,
  assinatura_motorista_ocorrencia TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  finalized_at INTEGER
);
