// Atributos de formulário das actions do servidor (FIELDS).
//
// GERADO em 2026-12-09 a partir dos schemas zod de `server/src/actions.ts`
// (o macro `actionFields` do @hatch/space-sdk, que lia esses schemas em
// tempo de build e gerava exatamente este objeto). O deploy na Vercel é
// estático e não tem o SDK do Muse, então o resultado do macro foi
// congelado aqui: os valores são os mesmos que o build do artefato gerava.
//
// Se `server/src/actions.ts` mudar (novos campos ou novos limites), regenere
// este arquivo rodando o macro novamente e substituindo o objeto abaixo.
// Nenhum dado operacional está aqui: só nomes de campo e limites de
// validação (maxLength, required, min/max) — o mesmo que já ia para o
// navegador em todos os builds anteriores.
//
// Os componentes usam `FIELDS.<ação>.<campo>` espalhado nos inputs, como
// antes; a tipagem é intencionalmente aberta (`Record<string, any>`) porque
// a estrutura espelha os schemas do servidor e varia por ação/campo.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const FIELDS: Record<string, any> = {
  "getRascunho": {},
  "salvarRascunho": {
    "documentoId": {
      "name": "documentoId",
      "type": "number",
      "step": 1,
      "min": 1
    },
    "status": {
      "name": "status"
    },
    "conteudo": {
      "capacitacao": {
        "name": "capacitacao"
      },
      "visita": {
        "name": "visita"
      },
      "vistoria": {
        "name": "vistoria"
      },
      "escola": {
        "name": "escola"
      },
      "tipoServico": {
        "name": "tipoServico",
        "maxLength": 120
      },
      "municipio": {
        "name": "municipio",
        "maxLength": 120
      },
      "endereco": {
        "name": "endereco",
        "maxLength": 200
      },
      "local": {
        "name": "local",
        "maxLength": 120
      },
      "participantes": {
        "nome": {
          "name": "nome",
          "maxLength": 120
        },
        "rgCpf": {
          "name": "rgCpf",
          "maxLength": 30
        },
        "dataNascimento": {
          "name": "dataNascimento",
          "maxLength": 10
        },
        "lat": {
          "name": "lat",
          "maxLength": 30
        },
        "long": {
          "name": "long",
          "maxLength": 30
        },
        "comRibeirinha": {
          "name": "comRibeirinha"
        },
        "genero": {
          "name": "genero"
        },
        "data": {
          "name": "data",
          "maxLength": 10
        }
      }
    }
  },
  "listHistorico": {},
  "salvarNoHistorico": {
    "documentoId": {
      "name": "documentoId",
      "type": "number",
      "step": 1,
      "min": 1
    },
    "status": {
      "name": "status"
    },
    "conteudo": {
      "capacitacao": {
        "name": "capacitacao"
      },
      "visita": {
        "name": "visita"
      },
      "vistoria": {
        "name": "vistoria"
      },
      "escola": {
        "name": "escola"
      },
      "tipoServico": {
        "name": "tipoServico",
        "maxLength": 120
      },
      "municipio": {
        "name": "municipio",
        "maxLength": 120
      },
      "endereco": {
        "name": "endereco",
        "maxLength": 200
      },
      "local": {
        "name": "local",
        "maxLength": 120
      },
      "participantes": {
        "nome": {
          "name": "nome",
          "maxLength": 120
        },
        "rgCpf": {
          "name": "rgCpf",
          "maxLength": 30
        },
        "dataNascimento": {
          "name": "dataNascimento",
          "maxLength": 10
        },
        "lat": {
          "name": "lat",
          "maxLength": 30
        },
        "long": {
          "name": "long",
          "maxLength": 30
        },
        "comRibeirinha": {
          "name": "comRibeirinha"
        },
        "genero": {
          "name": "genero"
        },
        "data": {
          "name": "data",
          "maxLength": 10
        }
      }
    }
  },
  "abrirDocumento": {
    "id": {
      "name": "id",
      "type": "number",
      "step": 1,
      "required": true,
      "min": 1
    }
  },
  "excluirDocumento": {
    "id": {
      "name": "id",
      "type": "number",
      "step": 1,
      "required": true,
      "min": 1
    }
  },
  "gerarPdfDocumento": {
    "id": {
      "name": "id",
      "type": "number",
      "step": 1,
      "required": true,
      "min": 1
    }
  },
  "concluirESalvarPdf": {
    "documentoId": {
      "name": "documentoId",
      "type": "number",
      "step": 1,
      "min": 1
    },
    "conteudo": {
      "capacitacao": {
        "name": "capacitacao"
      },
      "visita": {
        "name": "visita"
      },
      "vistoria": {
        "name": "vistoria"
      },
      "escola": {
        "name": "escola"
      },
      "tipoServico": {
        "name": "tipoServico",
        "maxLength": 120
      },
      "municipio": {
        "name": "municipio",
        "maxLength": 120
      },
      "endereco": {
        "name": "endereco",
        "maxLength": 200
      },
      "local": {
        "name": "local",
        "maxLength": 120
      },
      "participantes": {
        "nome": {
          "name": "nome",
          "maxLength": 120
        },
        "rgCpf": {
          "name": "rgCpf",
          "maxLength": 30
        },
        "dataNascimento": {
          "name": "dataNascimento",
          "maxLength": 10
        },
        "lat": {
          "name": "lat",
          "maxLength": 30
        },
        "long": {
          "name": "long",
          "maxLength": 30
        },
        "comRibeirinha": {
          "name": "comRibeirinha"
        },
        "genero": {
          "name": "genero"
        },
        "data": {
          "name": "data",
          "maxLength": 10
        }
      }
    }
  },
  "listDiarios": {},
  "saveDiario": {
    "diario": {
      "id": {
        "name": "id",
        "minLength": 1,
        "required": true,
        "maxLength": 100
      },
      "nomeOperacao": {
        "name": "nomeOperacao",
        "maxLength": 300
      },
      "status": {
        "name": "status"
      },
      "nomeOrgao": {
        "name": "nomeOrgao",
        "maxLength": 300
      },
      "mes": {
        "name": "mes",
        "maxLength": 30
      },
      "ano": {
        "name": "ano",
        "maxLength": 10
      },
      "modeloVeiculo": {
        "name": "modeloVeiculo",
        "maxLength": 200
      },
      "placa": {
        "name": "placa",
        "maxLength": 30
      },
      "deslocamentos": {
        "id": {
          "name": "id",
          "maxLength": 100
        },
        "condutor": {
          "name": "condutor",
          "maxLength": 300
        },
        "data": {
          "name": "data",
          "maxLength": 20
        },
        "destino": {
          "name": "destino",
          "maxLength": 500
        },
        "saidaHora": {
          "name": "saidaHora",
          "maxLength": 20
        },
        "saidaKm": {
          "name": "saidaKm",
          "maxLength": 30
        },
        "chegadaHora": {
          "name": "chegadaHora",
          "maxLength": 20
        },
        "chegadaKm": {
          "name": "chegadaKm",
          "maxLength": 30
        },
        "setorSolicitante": {
          "name": "setorSolicitante",
          "maxLength": 100
        },
        "assinaturaResponsavel": {
          "name": "assinaturaResponsavel",
          "maxLength": 300
        }
      },
      "abastecimentos": {
        "id": {
          "name": "id",
          "maxLength": 100
        },
        "posto": {
          "name": "posto",
          "maxLength": 300
        },
        "municipio": {
          "name": "municipio",
          "maxLength": 200
        },
        "data": {
          "name": "data",
          "maxLength": 20
        },
        "horario": {
          "name": "horario",
          "maxLength": 20
        },
        "hodometro": {
          "name": "hodometro",
          "maxLength": 30
        },
        "tipoCombustivel": {
          "name": "tipoCombustivel",
          "maxLength": 60
        },
        "quantidadeLitros": {
          "name": "quantidadeLitros",
          "maxLength": 30
        },
        "valor": {
          "name": "valor",
          "maxLength": 30
        }
      },
      "alteracoesRota": {
        "id": {
          "name": "id",
          "maxLength": 100
        },
        "data": {
          "name": "data",
          "maxLength": 20
        },
        "novaRota": {
          "name": "novaRota",
          "maxLength": 500
        },
        "passageiro": {
          "name": "passageiro",
          "maxLength": 300
        },
        "justificativa": {
          "name": "justificativa",
          "maxLength": 1000
        },
        "assinaturaPassageiro": {
          "name": "assinaturaPassageiro",
          "maxLength": 300
        }
      },
      "ocorrencias": {
        "id": {
          "name": "id",
          "maxLength": 100
        },
        "data": {
          "name": "data",
          "maxLength": 20
        },
        "fato": {
          "name": "fato",
          "maxLength": 2000
        }
      },
      "assinaturaMotoristaOcorrencia": {
        "name": "assinaturaMotoristaOcorrencia",
        "maxLength": 300
      },
      "createdAt": {
        "name": "createdAt",
        "maxLength": 40
      },
      "updatedAt": {
        "name": "updatedAt",
        "maxLength": 40
      },
      "finalizedAt": {
        "name": "finalizedAt",
        "maxLength": 40
      }
    }
  },
  "deleteDiario": {
    "id": {
      "name": "id",
      "minLength": 1,
      "required": true,
      "maxLength": 100
    }
  }
};
