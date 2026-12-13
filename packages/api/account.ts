import { createClient, type SupabaseClientOptions } from "@supabase/supabase-js";
import { publicSettings } from "@uc/validation";

export function connectAccount(url: string | undefined, key: string | undefined, auth?: SupabaseClientOptions<"public">["auth"]) {
  const config = publicSettings.safeParse({ url, key });
  return config.success ? createClient(config.data.url, config.data.key, { auth }) : null;
}
