/* =========================================================
   N'ZASSA CONNECT — App controller (router + events)
   ========================================================= */
(function (global) {
  "use strict";

  const { esc, listingCard, categorySelect } = global.Views._helpers;
  const app = document.getElementById("app");
  const nav = document.getElementById("nav");
  const headerActions = document.getElementById("headerActions");
  const burger = document.getElementById("burger");
  const modal = document.getElementById("modal");
  const modalCard = document.getElementById("modalCard");
  const toastEl = document.getElementById("toast");

  let currentView = "home";

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toastEl.hidden = true), 2600);
  }

  /* ---------- Header actions (auth aware) ---------- */
  function renderHeader() {
    const session = global.Store.getSession();
    if (session) {
      const me = global.Store.getUser(session);
      headerActions.innerHTML = `
        <button class="btn btn--ghost btn--sm" data-view="dashboard">Tableau de bord</button>
        <button class="btn btn--primary btn--sm" data-view="publish">+ Publier</button>
        <button class="btn btn--sm" id="logoutBtn">Déconnexion</button>`;
    } else {
      headerActions.innerHTML = `
        <button class="btn btn--ghost btn--sm" data-view="auth">Connexion</button>
        <button class="btn btn--primary btn--sm" data-view="auth">S'inscrire</button>`;
    }
  }

  /* ---------- Modal ---------- */
  function openModal(html) {
    modalCard.innerHTML = html + `<button class="close" data-close>×</button>`;
    modal.hidden = false;
  }
  function closeModal() { modal.hidden = true; modalCard.innerHTML = ""; }

  function openListingModal(id) {
    const l = global.Store.getListing(id);
    if (!l) return;
    const owner = global.Store.getUser(l.ownerId);
    const cat = global.Store.CATEGORIES.find((c) => c.id === l.category);
    const rate = l.rating ? `⭐ ${l.rating} (${l.reviews} avis)` : "Nouveau prestataire";
    const isMine = global.Store.getSession() === l.ownerId;
    openModal(`
      <h2>${esc(l.title)}</h2>
      <p style="color:var(--muted)">${cat ? cat.icon + " " + cat.label : ""} · ${l.price.toLocaleString("fr-FR")} FCFA/${esc(l.unit)}</p>
      <p>${esc(l.description)}</p>
      <hr style="border-color:var(--line)">
      <p><b>Prestataire :</b> ${esc(owner ? owner.company || owner.name : "—")}</p>
      <p><b>Ville :</b> ${esc(l.city)} · <b>Note :</b> ${rate}</p>
      <hr style="border-color:var(--line)">
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        ${isMine
          ? `<button class="btn btn--danger" id="delListing" data-del="${l.id}">Supprimer</button>`
          : `<button class="btn btn--primary" data-contact-listing="${l.id}">📨 Contacter</button>`}
        <button class="btn btn--ghost" data-close>Fermer</button>
      </div>`);
  }

  function contactListing(id) {
    const l = global.Store.getListing(id);
    if (!l) return;
    const session = global.Store.getSession();
    if (!session) { closeModal(); toast("Connectez-vous pour contacter le prestataire."); navigate("auth"); return; }
    const owner = global.Store.getUser(l.ownerId);
    openModal(`
      <h2>📨 Contacter ${esc(owner ? owner.company || owner.name : "le prestataire")}</h2>
      <p style="color:var(--muted)">${esc(l.title)}</p>
      <form class="form" id="contactListingForm">
        <div class="row"><label>Message</label><textarea class="textarea" name="msg" required placeholder="Décrivez votre besoin..."></textarea></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn btn--primary" type="submit">Envoyer</button>
          <button class="btn btn--ghost" type="button" data-close>Fermer</button>
        </div>
      </form>`);
    document.getElementById("contactListingForm").onsubmit = async (e) => {
      e.preventDefault();
      try {
        await global.Store.contact("listing", id, e.target.msg.value.trim());
        closeModal();
        toast("Message envoyé au prestataire ✓");
      } catch (err) { toast(err.message || "Erreur d'envoi."); }
    };
  }

  function openAgencyModal(id) {
    const a = global.Store.getAgency(id);
    if (!a) return;
    openModal(global.Views.agencyDetail(a));
  }

  function contactAgency(id) {
    const a = global.Store.getAgency(id);
    if (!a) return;
    const session = global.Store.getSession();
    if (!session) { closeModal(); toast("Connectez-vous pour contacter une agence."); navigate("auth"); return; }
    openModal(`
      <h2>📨 Contacter ${esc(a.name)}</h2>
      <p style="color:var(--muted)">Votre demande sera transmise à l'agence (démo).</p>
      <form class="form" id="contactAgencyForm">
        <div class="row"><label>Votre nom</label><input class="input" name="from" value="${esc(global.Store.getUser(session).name)}" required></div>
        <div class="row"><label>Message</label><textarea class="textarea" name="msg" required placeholder="Bonjour, je souhaite avoir des informations sur..."></textarea></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn btn--primary" type="submit">Envoyer</button>
          <button class="btn btn--ghost" type="button" data-close>Fermer</button>
        </div>
        <p style="color:var(--muted);font-size:13px">📞 Sinon appelez directement : ${esc(a.mobile || a.phone)}</p>
      </form>`);
    document.getElementById("contactAgencyForm").onsubmit = async (e) => {
      e.preventDefault();
      const msg = e.target.msg.value.trim();
      try {
        await global.Store.contact("agency", a.id, msg);
        closeModal();
        toast("Demande envoyée à " + a.name + " ✓");
      } catch (err) { toast(err.message || "Erreur d'envoi."); }
    };
  }

  function openProModal(id) {
    const p = global.Store.getPro(id);
    if (!p) return;
    const tel = (p.mobile || p.phone || "").replace(/\s/g, "");
    openModal(`
      <h2>${esc(p.name)}</h2>
      <p style="color:var(--muted)">${esc(p.metier)} · ${esc(p.commune)} — ${esc(p.quartier)} · ⭐ ${p.rating} (${p.reviews} avis)</p>
      <p>${esc(p.bio)}</p>
      <hr style="border-color:var(--line)">
      <p><b>📍 Zone :</b> ${esc(p.commune)} (${esc(p.quartier)})</p>
      <p><b>📞 Fixe :</b> ${esc(p.phone)}</p>
      <p><b>📱 Mobile :</b> ${esc(p.mobile)}</p>
      <p><b>✉️ Email :</b> <a href="mailto:${esc(p.email)}" style="color:var(--primary)">${esc(p.email)}</a></p>
      <p><b>🛠️ Spécialités :</b> ${p.specialites.map((s) => `<span class="tag">${esc(s)}</span>`).join(" ")}</p>
      <hr style="border-color:var(--line)">
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn btn--primary" data-contact-pro="${p.id}">📨 Contacter</button>
        <a class="btn btn--ghost" href="tel:${esc(tel)}">📞 Appeler</a>
        <button class="btn btn--ghost" data-close>Fermer</button>
      </div>`);
  }

  function contactPro(id) {
    const p = global.Store.getPro(id);
    if (!p) return;
    const session = global.Store.getSession();
    if (!session) { closeModal(); toast("Connectez-vous pour contacter ce professionnel."); navigate("auth"); return; }
    openModal(`
      <h2>📨 Contacter ${esc(p.name)}</h2>
      <p style="color:var(--muted)">${esc(p.metier)} — ${esc(p.commune)}</p>
      <form class="form" id="contactProForm">
        <div class="row"><label>Votre nom</label><input class="input" name="from" value="${esc(global.Store.getUser(session).name)}" required></div>
        <div class="row"><label>Message</label><textarea class="textarea" name="msg" required placeholder="Décrivez votre besoin..."></textarea></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn btn--primary" type="submit">Envoyer</button>
          <button class="btn btn--ghost" type="button" data-close>Fermer</button>
        </div>
        <p style="color:var(--muted);font-size:13px">📞 Sinon appelez : ${esc(p.mobile || p.phone)}</p>
      </form>`);
    document.getElementById("contactProForm").onsubmit = async (e) => {
      e.preventDefault();
      const msg = e.target.msg.value.trim();
      try {
        await global.Store.contact("pro", p.id, msg);
        closeModal();
        toast("Demande envoyée à " + p.name + " ✓");
      } catch (err) { toast(err.message || "Erreur d'envoi."); }
    };
  }

  function renderPros() {
    const el = document.getElementById("pResults");
    if (!el) return;
    const filters = {
      q: document.getElementById("pq") ? document.getElementById("pq").value : "",
      metier: document.getElementById("pmetier") ? document.getElementById("pmetier").value : "",
      commune: document.getElementById("pcommune") ? document.getElementById("pcommune").value : ""
    };
    const list = global.Store.searchPros(filters);
    el.innerHTML = list.length
      ? list.map(global.Views.proCard).join("")
      : `<div class="empty" style="grid-column:1/-1">Aucun professionnel trouvé avec ces critères.</div>`;
  }

  function renderProperties() {
    const el = document.getElementById("prResults");
    if (!el) return;
    const filters = {
      q: document.getElementById("pqr") ? document.getElementById("pqr").value : "",
      type: document.getElementById("ptype") ? document.getElementById("ptype").value : "",
      commune: document.getElementById("pcommune2") ? document.getElementById("pcommune2").value : ""
    };
    const list = global.Store.searchProperties(filters);
    el.innerHTML = list.length
      ? list.map(global.Views.propertyCard).join("")
      : `<div class="empty" style="grid-column:1/-1">Aucun bien trouvé avec ces critères.</div>`;
  }

  function openPropertyModal(id) {
    const p = global.Store.getProperty(id);
    if (!p) return;
    openModal(global.Views.propertyDetail(p));
  }

  function contactProperty(id) {
    const p = global.Store.getProperty(id);
    if (!p) return;
    const session = global.Store.getSession();
    if (!session) { closeModal(); toast("Connectez-vous pour contacter le propriétaire."); navigate("auth"); return; }
    const owner = global.Store.getUser(p.ownerId);
    const ownerName = owner ? (owner.company || owner.name) : "le propriétaire";
    openModal(`
      <h2>📨 Contacter ${esc(ownerName)}</h2>
      <p style="color:var(--muted)">${esc(p.title)} — ${esc(p.commune)}</p>
      <form class="form" id="contactPropForm">
        <div class="row"><label>Votre nom</label><input class="input" name="from" value="${esc(global.Store.getUser(session).name)}" required></div>
        <div class="row"><label>Message</label><textarea class="textarea" name="msg" required placeholder="Bonjour, je suis intéressé(e) par votre bien..."></textarea></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn btn--primary" type="submit">Envoyer</button>
          <button class="btn btn--ghost" type="button" data-close>Fermer</button>
        </div>
      </form>`);
    document.getElementById("contactPropForm").onsubmit = async (e) => {
      e.preventDefault();
      const msg = e.target.msg.value.trim();
      try {
        await global.Store.contact("property", p.id, msg);
        closeModal();
        toast("Votre message a été envoyé au propriétaire ✓");
      } catch (err) { toast(err.message || "Erreur d'envoi."); }
    };
  }

  /* ---------- Router ---------- */
  function navigate(view) {
    currentView = view;
    if (!global.Views[view]) view = "home";
    app.innerHTML = global.Views[view]();
    nav.querySelectorAll(".nav__link").forEach((a) =>
      a.classList.toggle("active", a.dataset.view === view));
    nav.classList.remove("open");
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (view === "services") renderResults();
    if (view === "agencies") renderAgencies();
    if (view === "immobilier") { renderAgencies(); renderPros(); renderProperties(); }
    if (view === "ai") initAI();
  }

  /* ---------- Services results ---------- */
  function readFilters() {
    return {
      q: document.getElementById("q") ? document.getElementById("q").value : "",
      category: document.querySelector('select[name="category"]') ? document.querySelector('select[name="category"]').value : "",
      type: document.getElementById("type") ? document.getElementById("type").value : "",
      city: ""
    };
  }

  function renderResults(filters) {
    const list = global.Store.searchListings(filters || readFilters());
    const el = document.getElementById("results");
    if (!el) return;
    el.innerHTML = list.length
      ? list.map(listingCard).join("")
      : `<div class="empty" style="grid-column:1/-1">Aucune annonce trouvée. Essayez un autre filtre ou publiez votre besoin.</div>`;
  }

  function renderAgencies() {
    const el = document.getElementById("aResults");
    if (!el) return;
    const filters = {
      q: document.getElementById("aq") ? document.getElementById("aq").value : "",
      commune: document.getElementById("acommune") ? document.getElementById("acommune").value : "",
      size: document.getElementById("asize") ? document.getElementById("asize").value : ""
    };
    const list = global.Store.searchAgencies(filters);
    el.innerHTML = list.length
      ? list.map(global.Views.agencyCard).join("")
      : `<div class="empty" style="grid-column:1/-1">Aucune agence trouvée avec ces critères.</div>`;
  }

  /* ---------- AI chat ---------- */
  function pushAIMessage(role, text) {
    const body = document.getElementById("aiBody");
    if (!body) return;
    const div = document.createElement("div");
    div.className = "ai-msg " + (role === "user" ? "user" : "ai");
    div.innerHTML = `<span class="who">${role === "user" ? "Vous" : "Assistant IA"}</span>${text}`;
    body.appendChild(div);
    body.scrollTop = body.scrollHeight;
    global.Store.saveMessage({ role, text, ts: Date.now() });
  }

  let aiBusy = false;
  function aiThink(text, history) {
    const body = document.getElementById("aiBody");
    const typing = document.createElement("div");
    typing.className = "ai-msg ai";
    typing.innerHTML = `<span class="typing"><span></span><span></span><span></span></span>`;
    body.appendChild(typing);
    body.scrollTop = body.scrollHeight;
    aiBusy = true;
    global.NZAI.reply(text, history)
      .then((res) => {
        typing.remove();
        pushAIMessage("ai", res.text);
      })
      .catch(() => {
        typing.remove();
        pushAIMessage("ai", "Désolé, une erreur est survenue. Réessayez plus tard.");
      })
      .finally(() => { aiBusy = false; });
  }

  function getAIHistory() {
    const stored = global.Store.getState().messages.slice(-12);
    const mapped = stored.map((m) => ({ role: m.role === "user" ? "user" : "assistant", text: m.text.replace(/<[^>]+>/g, "") }));
    const last = mapped[mapped.length - 1];
    if (last && last.role === "user") mapped.pop();
    return mapped;
  }

  function initAI() {
    const body = document.getElementById("aiBody");
    if (!body) return;
    const stored = global.Store.getState().messages.slice(-20);
    if (!stored.length) {
      pushAIMessage("ai", "Bonjour 👋 Je suis l'assistant N'ZASSA" + (global.NZAI.isAIEnabled() ? " (IA générative activée)" : "") + ". Décrivez votre besoin (ex: « j'ai besoin d'un plombier à Abidjan ») et je vous oriente vers un prestataire.");
    } else {
      stored.forEach((m) => pushAIMessage(m.role, m.text));
    }

    const cfgBtn = document.createElement("button");
    cfgBtn.className = "btn btn--ghost btn--sm";
    cfgBtn.textContent = global.NZAI.isAIEnabled() ? "⚙️ IA : Activée" : "⚙️ Configurer l'IA";
    cfgBtn.onclick = () => { openModal("<div id='aiCfgHolder'></div>"); global.NZAI.openConfigModal(); };
    const head = document.querySelector(".ai-chat__head");
    if (head && !head.querySelector("[data-aicfg]")) { cfgBtn.dataset.aicfg = "1"; head.appendChild(cfgBtn); }

    const input = document.getElementById("aiInput");
    const send = document.getElementById("aiSend");
    const fire = () => {
      if (aiBusy) return;
      const val = input.value.trim();
      if (!val) return;
      pushAIMessage("user", esc(val));
      input.value = "";
      aiThink(val, getAIHistory());
    };
    send.onclick = fire;
    input.onkeydown = (e) => { if (e.key === "Enter") fire(); };

    document.querySelectorAll("[data-ai-suggest]").forEach((b) => {
      b.onclick = () => { input.value = b.dataset.aiSuggest; fire(); };
    });
  }

  /* ---------- Events (delegation) ---------- */
  document.addEventListener("click", (e) => {
    const t = e.target;

    if (t.closest("[data-view]")) {
      e.preventDefault();
      navigate(t.closest("[data-view]").dataset.view);
      return;
    }
    if (t.id === "burger" || t.closest("#burger")) { nav.classList.toggle("open"); return; }
    if (t.id === "logoutBtn") {
      global.Store.logout().then(() => { renderHeader(); toast("Déconnecté"); navigate("home"); });
      return;
    }
    if (t.dataset.close) { closeModal(); return; }
    if (t.dataset.scroll) {
      const target = document.getElementById(t.dataset.scroll);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (t.dataset.listing) { openListingModal(t.dataset.listing); return; }
    if (t.dataset.agency) { openAgencyModal(t.dataset.agency); return; }
    if (t.dataset.contactAgency) { contactAgency(t.dataset.contactAgency); return; }
    if (t.dataset.pro) { openProModal(t.dataset.pro); return; }
    if (t.dataset.contactPro) { contactPro(t.dataset.contactPro); return; }
    if (t.dataset.property) { openPropertyModal(t.dataset.property); return; }
    if (t.dataset.contactProperty) { contactProperty(t.dataset.contactProperty); return; }
    if (t.dataset.publishProperty) { navigate("publishProperty"); return; }
    if (t.dataset.immoAi) { global.NZAI.openImmoAIModal(); return; }
    if (t.dataset.showMap) { openMapModal(t.dataset.showMap); return; }
    if (t.dataset.cat) {
      navigate("services");
      const sel = document.querySelector('select[name="category"]');
      if (sel) { sel.value = t.dataset.cat; renderResults(); }
      return;
    }
    if (t.id === "searchBtn") { renderResults(); return; }
    if (t.id === "aSearchBtn" || (t.id === "aq" && e.key === "Enter")) { renderAgencies(); return; }
    if (t.id === "pSearchBtn" || (t.id === "pq" && e.key === "Enter")) { renderPros(); return; }
    if (t.id === "pPropBtn" || (t.id === "pqr" && e.key === "Enter")) { renderProperties(); return; }
    if (t.dataset.contactListing) { contactListing(t.dataset.contactListing); return; }
    if (t.id === "delListing") {
      global.Store.deleteListing(t.dataset.del).then(() => { closeModal(); toast("Annonce supprimée"); navigate("dashboard"); });
      return;
    }
  });

  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

  /* ---------- Forms: live search ---------- */
  document.addEventListener("input", (e) => {
    if (e.target.id === "q" && currentView === "services") renderResults();
    if (e.target.id === "aq" && currentView === "immobilier") renderAgencies();
    if (e.target.id === "pq" && currentView === "immobilier") renderPros();
    if (e.target.id === "pqr" && currentView === "immobilier") renderProperties();
  });

  /* ---------- Auth form ---------- */
  document.addEventListener("submit", async (e) => {
    const form = e.target;

    if (form.id === "authForm") {
      e.preventDefault();
      const fd = new FormData(form);
      const data = Object.fromEntries(fd.entries());
      const isRegister = document.getElementById("regName") && !document.getElementById("regName").hidden;
      try {
        const res = isRegister
          ? await global.Store.register(data)
          : await global.Store.login(data.email, data.password);
        if (!res.ok) { toast(res.error); return; }
        renderHeader(); closeModal(); toast("Bienvenue " + res.user.name + " !"); navigate("home");
      } catch (err) { toast(err.message || "Erreur."); }
      return;
    }

    if (form.id === "publishForm") {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      try {
        const res = await global.Store.addListing(data);
        if (!res.ok) { toast(res.error); return; }
        toast("Annonce publiée !"); navigate("dashboard");
      } catch (err) { toast(err.message || "Erreur."); }
      return;
    }

    if (form.id === "publishPropertyForm") {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form).entries());
      try {
        const res = await global.Store.addProperty(data);
        if (!res.ok) { toast(res.error); return; }
        toast("Votre bien a été publié !"); navigate("immobilier");
      } catch (err) { toast(err.message || "Erreur."); }
      return;
    }
  });

  /* ---------- Google Maps (localisation des biens/agences) ---------- */
  function geocodeQuery(q) {
    return encodeURIComponent("Abidjan, Côte d'Ivoire " + q);
  }

  function openMapModal(query) {
    openModal(`
      <h2>📍 Localisation — ${esc(query)}</h2>
      <p style="color:var(--muted)">Carte Google Maps (Abidjan, Grand Abidjan).</p>
      <div style="border-radius:12px;overflow:hidden;border:1px solid var(--line)">
        <iframe
          width="100%" height="360" style="border:0;display:block"
          loading="lazy" referrerpolicy="no-referrer-when-downgrade"
          src="https://www.google.com/maps?q=${geocodeQuery(query)}&output=embed">
        </iframe>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">
        <a class="btn btn--primary" target="_blank" rel="noopener"
           href="https://www.google.com/maps/search/?api=1&query=${geocodeQuery(query)}">🗺️ Ouvrir dans Google Maps</a>
        <button class="btn btn--ghost" data-close>Fermer</button>
      </div>`);
  }

  /* ---------- Auth tabs ---------- */
  document.addEventListener("click", (e) => {
    if (e.target.id === "tabLogin" || e.target.id === "tabRegister") {
      const reg = e.target.id === "tabRegister";
      document.getElementById("tabLogin").classList.toggle("active", !reg);
      document.getElementById("tabRegister").classList.toggle("active", reg);
      ["regName", "regRole", "regCompany"].forEach((id) => {
        const el = document.getElementById(id); if (el) el.hidden = !reg;
      });
      document.getElementById("authSubmit").textContent = reg ? "S'inscrire" : "Se connecter";
    }
  });

  /* ---------- Init ---------- */
  renderHeader();
  navigate("home");
  global.NZ = { navigate, toast, onStateLoaded: () => {} };
  global.Store.loadState();
})(window);
