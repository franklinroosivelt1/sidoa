# SIDOA — Sistema Integrado de Documentação Operacional Ambiental

Aplicativo do **Batalhão de Policiamento Ambiental (BPA) — Polícia Militar do Estado do Acre (PMAC)**,
que reúne em um só lugar a documentação operacional gerada em campo durante as operações
de fiscalização ambiental.

> **Uso offline:** o aplicativo foi feito para funcionar sem internet. Cada celular
> gera e guarda os próprios arquivos localmente (no próprio aparelho), porque as
> operações geralmente acontecem onde não há sinal. Os dados de um aparelho não
> são enviados para outro aparelho nem para um servidor.

## Módulos

A tela inicial mostra o brasão do Batalhão e três botões, um para cada módulo:

| Módulo | O que faz |
| --- | --- |
| **Relatório da Missão** | Registra a operação por dia (cronograma), com dados administrativos, considerações finais, resumo da operação (abordagens, autos, embargos, apreensões etc.), equipamentos, equipes e anexos. Gera o PDF oficial do relatório, com edição e corte de fotos. O relatório novo já nasce com o modelo pré-preenchido da **Operação Curupira** (como no repositório original do módulo). Os dados ficam salvos localmente no aparelho (IndexedDB). |
| **Ficha de Visita Comunitária** | Controle de comunitários visitados em operações de fiscalização ambiental: cabeçalho (Capacitação / Visita / Vistoria / Escola, tipo de serviço, município, endereço, regional), lista de até 50 participantes e geração do **PDF oficial em paisagem (A4)** no modelo do documento da corporação. Salvamento automático e histórico editável. |
| **Diário de Bordo** | Registro de deslocamentos, abastecimentos, alterações de rota e ocorrências das viaturas, com geração do Diário de Bordo oficial em PDF. |

## Atualizações — 08/12/2026 (v1.2, esta exportação)

Esta exportação corresponde ao APK **v1.2 "SIDOA"** (sem a palavra "TESTE" no
nome do app), com telemetria anônima (v1.1). Além das atualizações da v1.1
abaixo, esta versão traz:

- **Relatório da Missão:** o título **"BPA Operações"** foi removido da barra
  superior do módulo.
- **Diário de Bordo:** o título **"DIARIO DE BORDO DE OPERAÇÕES"** e o
  pequeno ícone do brasão do Batalhão Ambiental foram removidos da parte
  superior do módulo.
- **Diário de Bordo, tela inicial:** a tela foi compactada para caber no
  celular sem corte — brasão de 112px para **80px**, título de 30px para
  **24px** e os 3 botões (Novo Diário, Em Andamento e Histórico de Registros)
  de 144px para **104px** de altura, para que brasão, título e botões caibam
  juntos na tela do smartphone.

## Atualizações — 08/12/2026 (v1.1)

- **Relatório da Missão, Equipamentos, Equipes e Anexos:** o relatório novo já
  começa **somente com a equipe BPA** — as equipes SEMA, IMAC e RESERVADO foram
  removidas do modelo. Se outra equipe participar, o usuário a inclui com o
  botão "Nova Equipe". Relatórios já salvos que ainda trazem essas equipes com
  o texto exato do modelo antigo têm essas equipes removidas automaticamente ao
  abrir (só quando o texto é exatamente o do modelo; equipes editadas pelo
  usuário são mantidas).
- **Relatório da Missão, Histórico de Registros:** relatórios finalizados agora
  têm o botão **"Reabrir Relatório"**, que volta o relatório para Em Andamento
  e o abre no editor para alteração. A telemetria anônima conta as reaberturas
  (`relatorio_reopened`), sem registrar conteúdo.

## Tecnologias

- **Cliente:** React 19 + TypeScript + Vite (build com Bun) + Tailwind CSS, com jsPDF / pdf-lib para gerar os PDFs.
- **Aplicativo Android:** Capacitor 9 (o app Web é empacotado num WebView nativo).
- **Servidor (versão Web):** a pasta `server/` contém as *actions* da versão Web do SIDOA
  (salvamento no servidor). **No APK, o servidor não é usado:** Ficha e Diário salvam
  em `localStorage` e o Relatório salva em IndexedDB, tudo no aparelho.
- **Banco (versão Web):** migrações SQLite/Drizzle em `drizzle/`.

## Estrutura do projeto

```
.
├── client/               # App Web (React + TS): tela inicial + 3 módulos
│   ├── src/
│   │   ├── App.tsx               # Tela inicial do SIDOA (brasão + 3 botões)
│   │   ├── lib/telemetry.ts      # Estatísticas anônimas (v1.1)
│   │   └── modules/
│   │       ├── relatorio/        # Relatório da Missão
│   │       ├── ficha/            # Ficha de Visita Comunitária
│   │       └── diario/           # Diário de Bordo
│   ├── build.mjs         # Build do cliente (artefato Web)
│   └── index.html
├── server/               # Actions da versão Web (não usadas pelo APK)
├── drizzle/              # Migrações do banco (versão Web)
├── android/              # Projeto Android (Capacitor)
├── capacitor.config.ts   # appId br.gov.ac.pmac.sidoa, webDir client/dist
├── build-offline.mjs     # Build offline do cliente para o APK
└── package.json
```

## Como instalar e rodar (desenvolvimento Web)

Pré-requisitos: **Bun** (o projeto usa `bun@1.3.10`, veja `package.json`) e Node.js.

```bash
bun install
bun run build        # gera o cliente estático em client/dist/
```

> **Resolvido em 09/12/2026:** o projeto nasceu dentro do ambiente Muse e usava
> o pacote interno `@hatch/space-sdk` (que não existe fora do Muse e não está
> no npm). Os poucos usos dele foram substituídos por uma camada de
> compatibilidade dentro do próprio repositório — `client/src/lib/space-compat.tsx`
> (`spaceQueryClient` e `SafeAreaTopScrim`) e `client/src/lib/action-fields.ts`
> (atributos de formulário gerados a partir dos schemas do servidor, antes
> produzidos pelo macro do SDK). O `bun install` e o build agora funcionam
> fora do Muse, sem nenhuma dependência local. A pasta `server/` continua no
> repositório apenas como referência do artefato web do Muse — o deploy na
> Vercel e o APK usam só o cliente, que é 100% local (localStorage e
> IndexedDB).

## Deploy na Vercel (link para usar no iPhone)

O app é um site estático: o build gera `client/dist/` e não precisa de
servidor — os dados ficam no aparelho de quem usa (localStorage e IndexedDB).
Por isso ele funciona também pelo link da Vercel, inclusive no iPhone (abrir
no Safari e usar "Adicionar à Tela de Início" para deixar o ícone na tela
inicial, como um app).

O repositório já traz o `vercel.json` com a configuração pronta:

| Configuração | Valor |
| --- | --- |
| Framework Preset | Other (nenhum) |
| Install Command | `bun install --frozen-lockfile` |
| Build Command | `bun run build:web` |
| Output Directory | `client/dist` |
| Variáveis de ambiente | nenhuma |

Passo a passo:

1. Entrar em <https://vercel.com> e clicar em **Add New → Project**.
2. Escolher **Import Git Repository** e selecionar `franklinroosivelt1/sidoa`.
3. Confirmar as configurações acima (a Vercel já detecta o Bun pelo
   `bun.lock` e preenche o Install Command; o Build Command e o Output
   Directory vêm do `vercel.json`).
4. Clicar em **Deploy** e aguardar o build terminar.
5. Copiar o link gerado (ex.: `https://sidoa.vercel.app`) e abrir no iPhone.

> **Atenção:** o link precisa de internet para carregar na primeira vez. Em
> campo, sem internet, o app carregado continua funcionando com os dados do
> aparelho — mas se a página for fechada e reaberta sem sinal, o navegador
> pode não conseguir recarregar o site. Para uso 100% offline no Android,
> use o APK; no iPhone, o "Adicionar à Tela de Início" ajuda, mas o offline
> completo no iOS depende do cache do Safari.

## Como gerar o APK (Android)

Pré-requisitos: JDK 17, Android SDK (API 36) e Gradle instalados, e o SDK do
Android configurado (`ANDROID_HOME` / `ANDROID_SDK_ROOT`).

```bash
# 1. Instalar as dependências
bun install

# 2. Construir o cliente offline (gera client/dist/)
bun build-offline.mjs

# 3. Sincronizar o build com o projeto Android
npx cap sync android

# 4. Compilar o APK de teste (debug)
cd android
./gradlew assembleDebug
# O APK sai em android/app/build/outputs/apk/debug/app-debug.apk
```

Versão atual: **1.2** (`versionCode 3`, `versionName "1.2"` em `android/app/build.gradle`).
Para a Play Store, é preciso gerar um **AAB assinado com chave de lançamento**
(`./gradlew bundleRelease`) — o APK de debug não serve para publicar.

## Estatísticas anônimas (v1.1)

O app registra estatísticas **anônimas** de uso e falhas (quantos aparelhos usam,
qual módulo é mais usado, quantos relatórios/PDFs foram gerados, travamentos),
guardadas offline no aparelho e enviadas só quando houver internet. Veja
`client/src/lib/telemetry.ts` e `client/src/lib/telemetry-config.ts`.

**Nunca são coletados:** conteúdo dos relatórios, nomes de pessoas, RG/CPF,
coordenadas geográficas ou fotos.

Por padrão o destino está desativado (`endpoint: null`, `ga4: null`): os eventos
ficam só na fila local e nada é enviado. Para ativar o painel de estatísticas:

1. Criar um projeto gratuito em <https://console.firebase.google.com> e ativar o
   Google Analytics.
2. Copiar o `measurementId` (formato `G-XXXXXXXXXX`) e criar um segredo da API
   do Measurement Protocol (`apiSecret`).
3. Preencher esses dois valores em `client/src/lib/telemetry-config.ts` e gerar
   um novo APK. As estatísticas aparecem no console do Firebase (Analytics).
4. Alternativa: preencher `endpoint` com uma URL HTTPS própria que receba os
   eventos, ou publicar na Play Store e usar o Play Console (instalações e
   Android Vitals).

## Privacidade

O modelo pré-preenchido do Relatório da Missão (Operação Curupira) faz parte do
projeto original e é mantido exatamente como veio do repositório do módulo. Não
inclua dados pessoais reais de operações nos commits — os arquivos gerados em
campo ficam só no aparelho de quem preencheu.

## Licença

Uso interno do Batalhão de Policiamento Ambiental — PMAC. Não é um aplicativo público.
