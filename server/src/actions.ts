// Actions do aplicativo unificado Batalhão Ambiental.
//
// Cada módulo tem suas próprias actions, agrupadas por pasta, e este arquivo
// as funde num único mapa — assim cada módulo pode ser parametrizado de
// forma independente:
// - fichaActions  → Ficha de Visita Comunitária (server/src/ficha/actions.ts)
// - diarioActions → Diário de Bordo (server/src/diario/actions.ts)
// O módulo Relatório da Missão não tem actions: como no aplicativo
// original, ele salva tudo localmente no aparelho (IndexedDB), para
// funcionar offline em campo, sem depender de internet.

import { type ActionsModule } from "@hatch/space-sdk";
import { fichaActions } from "./ficha/actions";
import { diarioActions } from "./diario/actions";

export const Actions = {
  ...fichaActions,
  ...diarioActions,
} satisfies ActionsModule;
