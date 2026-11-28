/** Traduce errores técnicos a mensajes comprensibles en español. */
export function friendlyError(err: unknown): string {
  const anyErr = err as { message?: string; code?: string; status?: number } | null;
  const msg = (anyErr?.message ?? String(err ?? "")).toLowerCase();
  const code = anyErr?.code ?? "";

  if (msg.includes("invalid login credentials")) return "El correo o la contraseña son incorrectos.";
  if (msg.includes("email not confirmed")) return "Todavía no confirmaste tu correo. Revisá tu bandeja de entrada (y la carpeta de spam).";
  if (msg.includes("user already registered") || msg.includes("already been registered"))
    return "Ya existe una cuenta con ese correo. Probá iniciar sesión.";
  if (msg.includes("password should be at least") || msg.includes("weak password"))
    return "La contraseña es muy débil. Usá al menos 8 caracteres.";
  if (msg.includes("rate limit") || msg.includes("too many requests") || anyErr?.status === 429)
    return "Hiciste demasiados intentos seguidos. Esperá un minuto y volvé a probar.";
  if (msg.includes("unable to validate email") || msg.includes("invalid email")) return "El correo electrónico no es válido.";
  if (msg.includes("failed to fetch") || msg.includes("network")) return "No hay conexión con el servidor. Revisá tu internet e intentá de nuevo.";
  if (code === "23505") return "Ese registro ya existe.";
  if (code === "23514") return "Algún dato no es válido (revisá el importe y las cuentas elegidas).";
  if (code === "42501" || msg.includes("row-level security")) return "No tenés permiso para realizar esta acción.";
  if (code === "42P01" || msg.includes("does not exist") || msg.includes("could not find the table"))
    return "La base de datos no está configurada. Ejecutá el archivo supabase/schema.sql en Supabase (ver README).";
  if (msg.includes("jwt") || msg.includes("session")) return "Tu sesión expiró. Volvé a iniciar sesión.";
  return anyErr?.message ? `Ocurrió un error: ${anyErr.message}` : "Ocurrió un error inesperado. Intentá de nuevo.";
}
