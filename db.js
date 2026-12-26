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
    // Who is signed in on this device. Reads the saved session, so it works offline.
    async sessionUser() { if (!client) return null; const { data } = await client.auth.getSession(); return (data && data.session && data.session.user) || null; },
    async verifyCode(email, token) { const { error } = await need().auth.verifyOtp({ email, token, type: "email" }); if (error) throw error; },
    async setPassword(password) { const { error } = await need().auth.updateUser({ password }); if (error && error.code !== "same_password") throw error; },
    async refreshSession() { const { error } = await need().auth.refreshSession(); if (error) throw error; },
    async signInWithGoogle(redirectTo) { const { error } = await need().auth.signInWithOAuth({ provider: "google", options: { redirectTo } }); if (error) throw error; },
    async providerEnabled(name) {
      try {
        const res = await fetch(cfg.url + "/auth/v1/settings", { headers: { apikey: cfg.anonKey } });
        return res.ok && !!((await res.json()).external || {})[name];
      } catch (e) { return false; }
    },

    // ----- Who may see what (decided by the database) -----
    async isAdmin() { const { data, error } = await need().rpc("is_academy_admin"); if (error) throw error; return data === true; },
    // Why this person may not use the admin pages; "" when they may.
    async adminProblem() {
      try { return (await window.OWDB.isAdmin()) ? "" : "This account isn't an admin. Log in with your admin email."; }
      catch (e) {
        return e && e.code === "PGRST202"
          ? "The accounts upgrade has not been run in Supabase yet. Run accounts-upgrade.sql, then reload."
          : "Could not check your account. Check your network and reload.";
      }
    },
    async myAccess() { const { data, error } = await need().rpc("my_academy_access"); if (error) throw error; return data; },
    async myApplication() { const { data, error } = await need().rpc("my_academy_application"); if (error) throw error; return (data && data[0]) || null; },

    // ----- Participant profiles and pictures -----
    async getProfile(userId) { const { data, error } = await need().from("academy_profiles").select("*").eq("user_id", userId).maybeSingle(); if (error) throw error; return data; },
    async saveProfile(row) { const { data, error } = await need().from("academy_profiles").upsert(row, { onConflict: "user_id" }).select().single(); if (error) throw error; return data; },
    async listProfiles() { const { data, error } = await need().from("academy_profiles").select("*"); if (error) throw error; return data || []; },
    async uploadPhoto(path, blob) { const { error } = await need().storage.from("academy-photos").upload(path, blob, { contentType: "image/jpeg", upsert: true }); if (error) throw error; },
    async removePhoto(path) { const { error } = await need().storage.from("academy-photos").remove([path]); if (error) throw error; },
    // Pictures are private: each address below works for one day.
    async photoUrls(paths) {
      const wanted = paths.filter(Boolean);
      if (!wanted.length) return {};
      const { data, error } = await need().storage.from("academy-photos").createSignedUrls(wanted, 86400);
      if (error) throw error;
      return Object.fromEntries((data || []).filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl]));
    },

    // ----- Settings (single row) -----
    async getSettings() { const { data, error } = await need().from("academy_settings").select("*").eq("id", 1).single(); if (error) throw error; return data || {}; },
    async saveSettings(patch) { const { error } = await need().from("academy_settings").update(Object.assign({}, patch, { updated_at: new Date().toISOString() })).eq("id", 1); if (error) throw error; },

    // ----- Weeks (schedule + materials) -----
    async getWeeks() { const { data, error } = await need().from("academy_weeks").select("*").order("week"); if (error) throw error; return data || []; },
    async saveWeek(w) {
      const patch = {
        module: w.module, assignment: w.assignment, day: w.day, time: w.time,
        meet_url: w.meet_url, recording_url: w.recording_url, resources_url: w.resources_url, submit_url: w.submit_url,
        updated_at: new Date().toISOString(),
      };
      if (w.starts_at !== undefined) patch.starts_at = w.starts_at; // only once the class-date column exists
      const { error } = await need().from("academy_weeks").update(patch).eq("week", w.week);
      if (error) throw error;
    },

    // ----- Applications -----
    async addApplication(a) { const { error } = await need().from("academy_applications").insert([a]); if (error) throw error; },
    async listApplications() { const { data, error } = await need().from("academy_applications").select("*").order("created_at", { ascending: false }); if (error) throw error; return data || []; },
    async deleteApplication(id) { const { error } = await need().from("academy_applications").delete().eq("id", id); if (error) throw error; },

    // ----- Email (via the send-mail Edge Function; no-ops cleanly if not deployed) -----
    async sendMail(payload) { if (!client) return; const { data, error } = await client.functions.invoke("send-mail", { body: payload }); if (error) throw error; return data; },
    // Like sendMail, but the error carries the reason the function gave.
    async mail(payload) {
      const { data, error } = await need().functions.invoke("send-mail", { body: payload });
      if (!error) return data;
      let reason = "";
      try { reason = (await error.context.json()).error || ""; } catch (e) { /* no reason given */ }
      const failure = new Error(reason || error.message);
      failure.reason = reason;
      throw failure;
    },

    // ----- Participants -----
    async listParticipants() { const { data, error } = await need().from("academy_participants").select("*").order("created_at"); if (error) throw error; return data || []; },
    async upsertParticipant(p) { const { data, error } = await need().from("academy_participants").upsert(p).select().single(); if (error) throw error; return data; },
    async deleteParticipant(id) { const { error } = await need().from("academy_participants").delete().eq("id", id); if (error) throw error; },
  };
})();
