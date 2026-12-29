// Staff-only reads of archive review state that visitors must not see.
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const listArchiveIssueStatuses = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ id: number; status: string }[]> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: allowed, error: roleErr } = await supabaseAdmin.rpc("has_min_role", {
      _user_id: (context as { userId: string }).userId,
      _min_role: "editor",
    });
    if (roleErr || allowed !== true) throw new Error("Forbidden");
    const out: { id: number; status: string }[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabaseAdmin
        .from("archive_issues").select("id,status").order("id").range(from, from + 999);
      if (error) throw new Error(error.message);
      for (const r of data ?? []) out.push({ id: Number(r.id), status: r.status });
      if (!data || data.length < 1000) break;
    }
    return out;
  });
