// ============================================================================
// OW Academy, shared data layer (Supabase).
// Exposes window.OWDB. If Supabase isn't configured (or the CDN didn't load),
// OWDB.ready is false and every page falls back to its built-in static mode.
// ============================================================================
(function () {
  const cfg = (window.OW_SUPABASE || {});
  const hasLib = typeof window.supabase !== "undefined" && window.supabase && window.supabase.createClient;
  const configured = !!(cfg.url && cfg.anonKey && hasLib);
  let client = null;
  if (configured) {
    try { client = window.supabase.createClient(cfg.url, cfg.anonKey); }
    catch (e) { console.error("Supabase init failed:", e); }
  }

  const need = () => { if (!client) throw new Error("Supabase not configured"); return client; };

  window.OWDB = {
    ready: !!client,
    get client() { return client; },

    // ----- Auth -----
    async currentUser() { if (!client) return null; const { data } = await client.auth.getUser(); return data && data.user ? data.user : null; },
    async signIn(email, password) { const { data, error } = await need().auth.signInWithPassword({ email, password }); if (error) throw error; return data.user; },
    async signOut() { if (client) await client.auth.signOut(); },

    // ----- Settings (single row) -----
    async getSettings() { const { data, error } = await need().from("academy_settings").select("*").eq("id", 1).single(); if (error) throw error; return data || {}; },
    async saveSettings(patch) { const { error } = await need().from("academy_settings").update(Object.assign({}, patch, { updated_at: new Date().toISOString() })).eq("id", 1); if (error) throw error; },

    // ----- Weeks (schedule + materials) -----
    async getWeeks() { const { data, error } = await need().from("academy_weeks").select("*").order("week"); if (error) throw error; return data || []; },
    async saveWeek(w) {
      const { error } = await need().from("academy_weeks").update({
        module: w.module, assignment: w.assignment, day: w.day, time: w.time,
        meet_url: w.meet_url, recording_url: w.recording_url, resources_url: w.resources_url, submit_url: w.submit_url,
        updated_at: new Date().toISOString(),
      }).eq("week", w.week);
      if (error) throw error;
    },

    // ----- Applications -----
    async addApplication(a) { const { error } = await need().from("academy_applications").insert([a]); if (error) throw error; },
    async listApplications() { const { data, error } = await need().from("academy_applications").select("*").order("created_at", { ascending: false }); if (error) throw error; return data || []; },
    async deleteApplication(id) { const { error } = await need().from("academy_applications").delete().eq("id", id); if (error) throw error; },

    // ----- Email (via the send-mail Edge Function; no-ops cleanly if not deployed) -----
    async sendMail(payload) { if (!client) return; const { data, error } = await client.functions.invoke("send-mail", { body: payload }); if (error) throw error; return data; },

    // ----- Participants -----
    async listParticipants() { const { data, error } = await need().from("academy_participants").select("*").order("created_at"); if (error) throw error; return data || []; },
    async upsertParticipant(p) { const { data, error } = await need().from("academy_participants").upsert(p).select().single(); if (error) throw error; return data; },
    async deleteParticipant(id) { const { error } = await need().from("academy_participants").delete().eq("id", id); if (error) throw error; },
  };
})();
