import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      "Faltan las variables NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY. Revisá el archivo .env.local o la configuración de Vercel."
    );
  }
  return { url, key };
}

/** Cliente de Supabase para usar en el navegador (una sola instancia) */
export function createClient(): SupabaseClient {
  if (client) return client;
  const { url, key } = getSupabaseEnv();
  client = createBrowserClient(url, key);
  return client;
}
