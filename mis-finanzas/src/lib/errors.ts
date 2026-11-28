/** Traduce errores técnicos de Supabase a mensajes comprensibles */
export function friendlyError(err: unknown): string {
  const e = err as { message?: string; code?: string; status?: number } | null;
  const msg = (e?.message ?? "").toLowerCase();
  const code = e?.code ?? "";

  if (msg.includes("failed to fetch") || msg.includes("network"))
    return "No hay conexión con el servidor. Revisá tu internet e intentá de nuevo.";
  if (msg.includes("invalid login credentials")) return "El correo o la contraseña no son correctos.";
  if (msg.includes("email not confirmed"))
    return "Todavía no confirmaste tu correo. Revisá tu bandeja de entrada (y la carpeta de spam).";
  if (msg.includes("user already registered") || msg.includes("already been registered"))
    return "Ya existe una cuenta con ese correo. Iniciá sesión.";
  if (msg.includes("password should be") || msg.includes("weak password"))
    return "La contraseña es muy débil. Usá al menos 8 caracteres.";
  if (msg.includes("rate limit") || e?.status === 429)
    return "Hiciste demasiados intentos. Esperá unos minutos y probá de nuevo.";
  if (msg.includes("jwt") || code === "PGRST301") return "Tu sesión venció. Volvé a iniciar sesión.";
  if (code === "23503" && msg.includes("categor"))
    return "No se puede eliminar: hay movimientos que usan esta categoría. Cambiales la categoría primero.";
  if (code === "23505" && msg.includes("categories")) return "Ya existe una categoría con ese nombre.";
  if (code === "23514") return "Algún dato no es válido. Revisá el formulario.";
  if (code === "42P01" || code === "PGRST205" || msg.includes("does not exist"))
    return "La base de datos no está configurada. Ejecutá el archivo supabase/schema.sql en Supabase.";
  if (e?.message) return e.message;
  return "Ocurrió un error inesperado. Intentá de nuevo.";
}
