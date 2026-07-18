/* =========================================================
   N'ZASSA IMMO — Store (côté client, connecté au backend)
   Lit/écrit via l'API REST. Données partagées entre tous.
   Sessions gérées par token (stocké en localStorage).
   ========================================================= */
(function (global) {
  "use strict";

  const CATEGORIES = [
    { id: "plomberie", label: "Plomberie", icon: "🔧" },
    { id: "electricite", label: "Électricité", icon: "💡" },
    { id: "menage", label: "Ménage & Repassage", icon: "🧹" },
    { id: "jardinage", label: "Jardinage", icon: "🌿" },
    { id: "informatique", label: "Informatique", icon: "💻" },
    { id: "coiffure", label: "Coiffure & Beauté", icon: "💇" },
    { id: "transport", label: "Transport & Déménagement", icon: "🚚" },
    { id: "cours", label: "Cours & Soutien", icon: "📚" },
    { id: "construction", label: "Construction & BTP", icon: "🏗️" },
    { id: "sante", label: "Santé & Bien-être", icon: "🩺" },
    { id: "evenement", label: "Événementiel", icon: "🎉" },
    { id: "autre", label: "Autre", icon: "✨" }
  ];

  const TOKEN_KEY = "nzassa_token_v1";
  const ME_KEY = "nzassa_me_v1";

  let state = { users: [], listings: [], agencies: [], pros: [], properties: [] };
  let loading = false;

  async function api(path, opts = {}) {
    const token = localStorage.getItem(TOKEN_KEY);
    const headers = Object.assign({ "Content-Type": "application/json" }, opts.headers || {});
    if (token) headers["Authorization"] = "Bearer " + token;
    const res = await fetch(path, Object.assign({ headers }, opts));
    let body = {};
    try { body = await res.json(); } catch (e) { /* ignore */ }
    if (!res.ok) throw new Error(body.error || ("Erreur " + res.status));
    return body;
  }

  async function loadState() {
    loading = true;
    try {
      const data = await api("/api/state");
      state = data;
    } catch (e) {
      console.warn("Impossible de charger l'état depuis le serveur :", e);
    } finally {
      loading = false;
    }
    if (global.NZ && global.NZ.onStateLoaded) global.NZ.onStateLoaded();
  }

  const Store = {
    CATEGORIES,
    isLoading: () => loading,
    loadState,

    getState: () => state,
    getSession: () => {
      try { return JSON.parse(localStorage.getItem(ME_KEY)); } catch (e) { return null; }
    },
    getUser: (id) => state.users.find((u) => u.id === id),
    getListing: (id) => state.listings.find((l) => l.id === id),
    getAgency: (id) => state.agencies.find((a) => a.id === id),
    getPro: (id) => state.pros.find((p) => p.id === id),
    getProperty: (id) => state.properties.find((p) => p.id === id),

    async register(data) {
      const r = await api("/api/register", { method: "POST", body: JSON.stringify(data) });
      localStorage.setItem(ME_KEY, JSON.stringify(r.user));
      return { ok: true, user: r.user };
    },
    async login(email, password) {
      const r = await api("/api/login", { method: "POST", body: JSON.stringify({ email, password }) });
      localStorage.setItem(TOKEN_KEY, r.token);
      localStorage.setItem(ME_KEY, JSON.stringify(r.user));
      return { ok: true, user: r.user };
    },
    async logout() {
      try { await api("/api/logout", { method: "POST" }); } catch (e) { /* ignore */ }
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(ME_KEY);
    },

    async addListing(data) {
      const r = await api("/api/listings", { method: "POST", body: JSON.stringify(data) });
      state.listings.unshift(r.listing);
      return { ok: true, listing: r.listing };
    },
    async addProperty(data) {
      const r = await api("/api/properties", { method: "POST", body: JSON.stringify(data) });
      state.properties.unshift(r.property);
      return { ok: true, property: r.property };
    },
    async deleteListing(id) {
      await api("/api/listings/" + id, { method: "DELETE" });
      state.listings = state.listings.filter((l) => l.id !== id);
    },
    async deleteProperty(id) {
      await api("/api/properties/" + id, { method: "DELETE" });
      state.properties = state.properties.filter((p) => p.id !== id);
    },

    async contact(toType, toId, message) {
      await api("/api/contact", { method: "POST", body: JSON.stringify({ toType, toId, message }) });
      return { ok: true };
    },

    async saveMessage(msg) {
      try { await api("/api/message", { method: "POST", body: JSON.stringify(msg) }); } catch (e) { /* ignore */ }
    },

    searchListings({ q = "", category = "", type = "", city = "" } = {}) {
      const term = q.trim().toLowerCase();
      return state.listings.filter((l) => {
        if (category && l.category !== category) return false;
        if (type && l.type !== type) return false;
        if (city && !l.city.toLowerCase().includes(city.toLowerCase())) return false;
        if (term) {
          const hay = (l.title + " " + l.description + " " + l.city).toLowerCase();
          if (!hay.includes(term)) return false;
        }
        return true;
      });
    },
    searchAgencies({ q = "", commune = "", size = "" } = {}) {
      const term = q.trim().toLowerCase();
      return state.agencies.filter((a) => {
        if (commune && a.commune !== commune) return false;
        if (size && a.size !== size) return false;
        if (term) {
          const hay = (a.name + " " + a.commune + " " + a.quartier + " " + a.services.join(" ") + " " + a.bio).toLowerCase();
          if (!hay.includes(term)) return false;
        }
        return true;
      });
    },
    searchPros({ q = "", metier = "", commune = "" } = {}) {
      const term = q.trim().toLowerCase();
      return state.pros.filter((p) => {
        if (metier && p.metier !== metier) return false;
        if (commune && p.commune !== commune) return false;
        if (term) {
          const hay = (p.name + " " + p.metier + " " + p.commune + " " + p.quartier + " " + p.specialites.join(" ") + " " + p.bio).toLowerCase();
          if (!hay.includes(term)) return false;
        }
        return true;
      });
    },
    searchProperties({ q = "", type = "", commune = "" } = {}) {
      const term = q.trim().toLowerCase();
      return state.properties.filter((p) => {
        if (type && p.type !== type) return false;
        if (commune && p.commune !== commune) return false;
        if (term) {
          const hay = (p.title + " " + p.commune + " " + p.quartier + " " + p.description).toLowerCase();
          if (!hay.includes(term)) return false;
        }
        return true;
      });
    }
  };

  global.Store = Store;
})(window);
