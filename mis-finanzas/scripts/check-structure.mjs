// Verificación previa al build (se ejecuta sola antes de "npm run build").
// Revisa que la estructura del proyecto esté completa en el repositorio,
// para que un archivo que no se subió a GitHub se detecte con un mensaje claro
// en vez del error genérico de Next.js ("doesn't have a root layout").

import { existsSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();

const REQUIRED = [
  "next.config.ts",
  "package.json",
  "postcss.config.mjs",
  "src/app/(app)/categorias/page.tsx",
  "src/app/(app)/dinero/page.tsx",
  "src/app/(app)/gastos/page.tsx",
  "src/app/(app)/informes/page.tsx",
  "src/app/(app)/ingresos/page.tsx",
  "src/app/(app)/layout.tsx",
  "src/app/(app)/movimientos/page.tsx",
  "src/app/(app)/page.tsx",
  "src/app/(app)/transferencias/page.tsx",
  "src/app/(auth)/layout.tsx",
  "src/app/(auth)/login/page.tsx",
  "src/app/(auth)/nueva-contrasena/page.tsx",
  "src/app/(auth)/recuperar/page.tsx",
  "src/app/(auth)/registro/page.tsx",
  "src/app/auth/callback/route.ts",
  "src/app/globals.css",
  "src/app/icon.svg",
  "src/app/layout.tsx",
  "src/components/charts/balance-chart.tsx",
  "src/components/charts/category-chart.tsx",
  "src/components/charts/chart-tooltip.tsx",
  "src/components/charts/income-expense-chart.tsx",
  "src/components/forms/transaction-form.tsx",
  "src/components/layout/app-shell.tsx",
  "src/components/period-selector.tsx",
  "src/components/providers/finance-provider.tsx",
  "src/components/providers/toast-provider.tsx",
  "src/components/register-page.tsx",
  "src/components/stat-card.tsx",
  "src/components/transaction-actions.tsx",
  "src/components/transaction-row.tsx",
  "src/components/ui/card.tsx",
  "src/components/ui/confirm-dialog.tsx",
  "src/components/ui/modal.tsx",
  "src/components/ui/money-input.tsx",
  "src/components/ui/spinner.tsx",
  "src/lib/dates.ts",
  "src/lib/errors.ts",
  "src/lib/finance.ts",
  "src/lib/format.ts",
  "src/lib/icons.tsx",
  "src/lib/supabase/client.ts",
  "src/lib/supabase/middleware.ts",
  "src/lib/supabase/server.ts",
  "src/lib/types.ts",
  "src/middleware.ts",
  "tsconfig.json",
];

// Carpetas que NO deben existir en la raíz: si existen, Next.js las usa
// en lugar de src/app y el proyecto se rompe.
const CONFLICTS = ["app", "pages", "src/pages"];

const missing = REQUIRED.filter((f) => !existsSync(join(root, f)));
const conflicts = CONFLICTS.filter((d) => existsSync(join(root, d)));

if (missing.length === 0 && conflicts.length === 0) {
  console.log(`✔ Estructura del proyecto completa (${REQUIRED.length} archivos verificados).`);
  process.exit(0);
}

console.error("\n✖ La estructura del proyecto en el repositorio está incompleta o mal ubicada.\n");
if (missing.length) {
  console.error("Faltan estos archivos (no se subieron a GitHub o quedaron en otra carpeta):");
  for (const f of missing) console.error("   - " + f);
  console.error("");
}
if (conflicts.length) {
  console.error("Estas carpetas están en la raíz del repositorio y no deberían estar ahí:");
  for (const d of conflicts) console.error("   - " + d + "/   (borrala: el código va dentro de src/)");
  console.error("");
}
console.error("Solución: volvé a subir el contenido COMPLETO del ZIP siguiendo la sección");
console.error("\"Si falla la publicación en Vercel\" del README.md.\n");
process.exit(1);
