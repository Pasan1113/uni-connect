import { createClient } from "@supabase/supabase-js";
import { publicSettings } from "@uc/validation";
import type { Campus } from "@uc/types";

// Stateless directory access. Session handling belongs to Phase 03.
export function directory(settings: unknown) {
  const { url, key } = publicSettings.parse(settings);
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return {
    async campuses(institutionId: string) {
      const { data, error } = await client.from("campuses")
        .select("id,institution_id,name,latitude,longitude")
        .eq("institution_id", institutionId).eq("active", true)
        .order("name").returns<Campus[]>();
      if (error) throw error;
      return data;
    },
  };
}
export { connectAccount } from "./account";
