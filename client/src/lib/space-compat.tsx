// Compatibilidade com o deploy fora do Muse (Vercel).
//
// O aplicativo nasceu como artefato web do Muse e usava três coisas do
// pacote interno `@hatch/space-sdk`, que não existe fora desta máquina e
// não está no npm:
//
//   1. `spaceQueryClient` — um QueryClient do TanStack com defaults
//      conservadores (sem refetch ao voltar o foco, staleTime de 30s).
//      Aqui é a mesma configuração, sem a lógica de retentativa de
//      actions do servidor — o app na Vercel é 100% local (localStorage
//      e IndexedDB), então não há chamadas de rede para retentar.
//   2. `SafeAreaTopScrim` — uma faixa fixa no topo que protege a área do
//      status-bar/notch. Reimplementação equivalente: usa a mesma variável
//      `--twsa-safe-area-inset-top` que o `tailwindcss-safe-area` (já
//      importado em `theme.css`) define a partir de `env(safe-area-inset-top)`.
//   3. `actionFields` (macro de build) — os atributos de formulário lidos
//      dos schemas zod do servidor. O resultado do macro foi congelado em
//      `./action-fields.ts`; os componentes importam `FIELDS` de lá.
//
// Nada aqui muda o comportamento do app: são os mesmos defaults e a mesma
// geometria que o build do artefato usava.
import { createElement, type CSSProperties, type ReactNode } from "react";
import { QueryClient } from "@tanstack/react-query";

export const spaceQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

const TOP_SAFE_AREA_SCRIM_HEIGHT =
  "calc(var(--twsa-safe-area-inset-top) + min(2rem, var(--twsa-safe-area-inset-top)))";
const TOP_SAFE_AREA_INSET_HEIGHT = "var(--twsa-safe-area-inset-top)";
const TOP_SAFE_AREA_GRADIENT_MASK =
  "linear-gradient(to bottom, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 0.99) 10%, rgba(0, 0, 0, 0.96) 20%, rgba(0, 0, 0, 0.90) 30%, rgba(0, 0, 0, 0.80) 40%, rgba(0, 0, 0, 0.67) 50%, rgba(0, 0, 0, 0.52) 60%, rgba(0, 0, 0, 0.36) 70%, rgba(0, 0, 0, 0.20) 80%, rgba(0, 0, 0, 0.08) 90%, rgba(0, 0, 0, 0) 100%)";

interface SafeAreaTopScrimProps {
  variant?: "gradient" | "inset" | "blur";
  backgroundColor?: string;
  zIndex?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  [key: string]: unknown;
}

export function SafeAreaTopScrim({
  variant = "gradient",
  backgroundColor,
  zIndex = 40,
  className,
  style,
  ...props
}: SafeAreaTopScrimProps) {
  const resolvedBackgroundColor =
    backgroundColor ?? style?.backgroundColor ?? "var(--bg)";
  const managedStyle: CSSProperties = {
    ...style,
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    zIndex,
    pointerEvents: "none",
    height:
      variant === "gradient"
        ? TOP_SAFE_AREA_SCRIM_HEIGHT
        : TOP_SAFE_AREA_INSET_HEIGHT,
    backgroundColor: resolvedBackgroundColor,
  };
  if (variant === "gradient") {
    managedStyle.maskImage = TOP_SAFE_AREA_GRADIENT_MASK;
    managedStyle.WebkitMaskImage = TOP_SAFE_AREA_GRADIENT_MASK;
  } else if (variant === "blur") {
    managedStyle.backdropFilter = style?.backdropFilter ?? "blur(12px)";
    managedStyle.WebkitBackdropFilter =
      style?.WebkitBackdropFilter ?? "blur(12px)";
  }
  return createElement("div", {
    ...props,
    "aria-hidden": (props as Record<string, unknown>)["aria-hidden"] ?? true,
    className,
    style: managedStyle,
  });
}
