/* =========================================================
   N'ZASSA CONNECT — Assistant IA
   Moteur hybride :
   1) Si une clé API est configurée -> appel à une vraie IA
      générative (API compatible OpenAI Chat Completions).
   2) Sinon -> moteur local de secours basé sur les mots-clés.
   ========================================================= */
(function (global) {
  "use strict";

  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const SUGGESTIONS = [
    "Je cherche un plombier",
    "Comment publier une annonce ?",
    "Trouver un cours de maths",
    "Quels services proposez-vous ?",
    "Aide pour un déménagement"
  ];

  const KEYWORDS = {
    plomberie: ["plombier", "fuite", "robinet", "wc", "toilette", "canalisation", "douche", "eau"],
    electricite: ["électricien", "électricité", "prise", "court", "panne", "tableau", "luminaire", "courant"],
    menage: ["ménage", "nettoyage", "repassage", "femme de ménage", "maison", "propre"],
    jardinage: ["jardin", "tonte", "pelouse", "arbre", "plante", "taille"],
    informatique: ["ordinateur", "pc", "informatique", "virus", "réseau", "wifi", "logiciel", "site web"],
    coiffure: ["coiffeur", "coiffure", "beauté", "manucure", "massage"],
    transport: ["déménagement", "transport", "livraison", "camion", "course", "colis"],
    cours: ["cours", "soutien", "professeur", "maths", "école", "étude", "apprendre", "formation"],
    construction: ["construction", "btp", "maçon", "rénovation", "peinture", "carrelage"],
    sante: ["santé", "médecin", "bien-être", "psy", "coach"],
    evenement: ["événement", "mariage", "fête", "traiteur", "dj", "photographe"]
  };

  /* ---------- Configuration IA (stockée en localStorage) ---------- */
  const AI_CONFIG_KEY = "nzassa_ai_config_v1";
  function getConfig() {
    try { return JSON.parse(localStorage.getItem(AI_CONFIG_KEY)) || {}; }
    catch (e) { return {}; }
  }
  function setConfig(cfg) {
    localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(cfg));
  }
  function isAIEnabled() {
    const c = getConfig();
    return !!(c.apiKey && c.endpoint);
  }

  /* ---------- Moteur local de secours ---------- */
  function detectCategory(text) {
    const t = text.toLowerCase();
    let best = null, bestScore = 0;
    Object.keys(KEYWORDS).forEach((cat) => {
      const score = KEYWORDS[cat].reduce((s, kw) => s + (t.includes(kw) ? 1 : 0), 0);
      if (score > bestScore) { bestScore = score; best = cat; }
    });
    return best;
  }

  function categoryLabel(id) {
    const c = (global.Store.CATEGORIES || []).find((x) => x.id === id);
    return c ? c.label : id;
  }

  function highlightListings(listings) {
    if (!listings.length) return "Je n'ai pas trouvé de prestataire correspondant pour l'instant, mais vous pouvez <b>publier une demande</b> et être recontacté rapidement.";
    const rows = listings.slice(0, 4).map((l) => {
      const owner = global.Store.getUser(l.ownerId);
      const name = owner ? (owner.company || owner.name) : "Prestataire";
      const rate = l.rating ? ` — ⭐ ${l.rating} (${l.reviews} avis)` : " — nouveau";
      return `• <b>${l.title}</b> par ${name} à ${l.city} (${l.price.toLocaleString("fr-FR")} FCFA/${l.unit}${rate})`;
    }).join("<br>");
    return "Voici ce que je recommande :<br>" + rows + "<br><br>👉 Ouvrez la section <b>Services</b> pour contacter un prestataire.";
  }

  function localReply(userText) {
    const text = (userText || "").toLowerCase();

    if (/^(bonjour|salut|hey|hello|coucou|hi)\b/.test(text)) {
      return "Bonjour 👋 Je suis l'assistant N'ZASSA. Je peux vous aider à trouver un prestataire, publier une annonce ou comprendre la plateforme. Que souhaitez-vous faire ?";
    }
    if (/(merci|thanks|super|parfait|génial)/.test(text)) {
      return "Avec plaisir ! N'hésitez pas si vous avez besoin d'autre chose. 💡";
    }
    if (/(publier|annonce|créer|mettre en ligne|poster)/.test(text)) {
      return "Pour publier une annonce : connectez-vous, cliquez sur <b>« Publier une annonce »</b>, choisissez le type (offre de service ou demande), la catégorie, votre ville et votre tarif. Votre annonce sera visible immédiatement par des centaines de clients. Voulez-vous que j'ouvre le formulaire ?";
    }
    if (/(tarif|prix|coût|combien|frais)/.test(text)) {
      return "Les tarifs sont fixés librement par chaque prestataire et indiqués sur leur annonce (par heure, par intervention ou par jour). La mise en relation sur N'ZASSA CONNECT est gratuite pour les particuliers.";
    }
    if (/(qui|qu'est-ce|quest-ce|présent|fonctionne|comment ça marche|à propos)/.test(text)) {
      return "N'ZASSA CONNECT met en relation <b>particuliers</b> et <b>entreprises prestataires</b>. Les clients publient des besoins ou recherchent des pros, les pros répondent. Mon rôle : vous orienter vers le bon prestataire grâce à l'IA. Nous comptons déjà " + global.Store.getState().listings.length + " annonces actives.";
    }
    if (/(service|propose|catégorie|domaine)/.test(text)) {
      const cats = global.Store.CATEGORIES.map((c) => c.label).join(", ");
      return "Nos catégories principales : " + cats + ". Dites-moi votre besoin et je vous oriente vers un prestataire disponible.";
    }

    const cat = detectCategory(text);
    if (cat) {
      const matches = global.Store.searchListings({ category: cat }).filter((l) => l.type === "pro");
      return "Bonne nouvelle, j'ai identifié un besoin en <b>" + categoryLabel(cat) + "</b>. " + highlightListings(matches);
    }

    if (text.trim().length === 0) {
      return "Comment puis-je vous aider aujourd'hui ?";
    }

    return "Je n'ai pas encore de prestataire pour ce besoin précis, mais vous pouvez <b>publier une demande</b> et recevoir des propositions. Sinon, précisez la catégorie (plomberie, informatique, ménage, transport, cours…) et je cherche pour vous.";
  }

  /* ---------- Appel à la vraie IA générative ---------- */
  async function callGenerativeAPI(history) {
    const cfg = getConfig();
    const body = {
      model: cfg.model || "gpt-4o-mini",
      temperature: 0.5,
      messages: [
        {
          role: "system",
          content:
            "Tu es l'assistant virtuel de N'ZASSA CONNECT, une plateforme de mise en relation entre " +
            "particuliers et entreprises prestataires de services en Afrique (plomberie, électricité, " +
            "ménage, informatique, transport, cours, etc.). Réponds en français, de façon concise, " +
            "chaleureuse et professionnelle. Aide l'utilisateur à formuler son besoin, explique comment " +
            "publier une annonce ou trouver un prestataire. Si tu identifies une catégorie de service, " +
            "cite-la clairement. N'invente jamais de coordonnées de prestataires réels."
        },
        ...history.map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: m.text }))
      ]
    };

    const res = await fetch(cfg.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + cfg.apiKey
      },
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error("API " + res.status + " " + detail.slice(0, 120));
    }
    const data = await res.json();
    const msg = data.choices && data.choices[0] && data.choices[0].message;
    if (!msg || !msg.content) throw new Error("Réponse IA inattendue");
    return msg.content.trim();
  }

  /* ---------- Moteur local immobilier (secours) ---------- */
  const IMMO_KEYWORDS = {
    location: ["louer", "location", "locataire", "bail", "appartement", "studio", "meublé"],
    vente: ["acheter", "achat", "vente", "maison", "villa", "terrain", "titre foncier"],
    quartier: ["quartier", "riviera", "angré", "plateau", "bietry", "yopougon", "cocody", "marcory", "adjamé", "treichville", "koumassi", "abobo", "anyama"],
    demarche: ["bail", "caution", "avance", "dossier", "garant", "notaire", "contrat", "papier", "document"],
    prix: ["prix", "budget", "tarif", "caution", "loyer", "combien"]
  };

  function detectImmo(text) {
    const t = text.toLowerCase();
    let best = null, bestScore = 0;
    Object.keys(IMMO_KEYWORDS).forEach((k) => {
      const s = IMMO_KEYWORDS[k].reduce((a, kw) => a + (t.includes(kw) ? 1 : 0), 0);
      if (s > bestScore) { bestScore = s; best = k; }
    });
    return best;
  }

  function localImmoReply(text, userText) {
    const t = (userText || "").toLowerCase();
    const props = global.Store.getState().properties;
    if (/(bonjour|salut|hey|hello)/.test(t)) {
      return "Bonjour 👋 Je suis l'assistant immobilier N'ZASSA. Je vous aide à trouver ou publier un bien (location/vente) à Abidjan, comprendre les quartiers et les démarches. Que cherchez-vous ?";
    }
    if (/(publier|mettre en vente|proposer|annoncer|louer mon|vendre mon)/.test(t)) {
      return "Pour publier votre bien : allez dans <b>Espace Immobilier → « ＋ Publier mon bien »</b>. Renseignez commune, quartier, type (location/vente), pièces, surface, prix et décrivez le quartier. Les locateurs vous contacteront directement. Voulez-vous que j'ouvre le formulaire ?";
    }
    if (/(bail|caution|avance|dossier|garant|notaire|contrat|papier|document)/.test(t)) {
      return "En location à Abidjan, prévoyez généralement : 1 à 3 mois de caution, une avance de loyer, une pièce d'identité et un justificatif de revenus. Le bail est recommandé (et sécurisé par un notaire pour la vente). Besoin d'un notaire ou d'un expert ? Dites-moi le quartier.";
    }
    if (/(prix|budget|tarif|loyer|combien)/.test(t)) {
      const loc = props.filter((p) => p.type === "location").map((p) => p.price);
      const vente = props.filter((p) => p.type === "vente").map((p) => p.price);
      const avg = (arr) => arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length).toLocaleString("fr-FR") : "—";
      return `Les prix sur la plateforme : location en moyenne <b>${avg(loc)} FCFA/mois</b>, vente en moyenne <b>${avg(vente)} FCFA</b>. Précisez une commune pour affiner.`;
    }
    const cat = detectImmo(t);
    if (cat === "location" || cat === "vente") {
      const type = cat === "location" ? "location" : "vente";
      const matches = global.Store.searchProperties({ type });
      const rows = matches.slice(0, 4).map((p) =>
        `• <b>${p.title}</b> — ${p.commune}/${p.quartier} (${p.price.toLocaleString("fr-FR")} FCFA${type === "location" ? "/mois" : ""})`
      ).join("<br>");
      return `Voici des biens en ${type} :<br>${rows || "Aucun bien pour l'instant."}<br><br>👉 Ouvrez <b>Espace Immobilier</b> pour les fiches détaillées et la carte.`;
    }
    if (cat === "quartier") {
      const q = global.Store.getState().properties.find((p) => t.includes(p.quartier.toLowerCase()));
      if (q) return `À propos de <b>${q.quartier}</b> (${q.commune}) : ${q.quartierInfo || "Quartier recherché à Abidjan."} Voir le bien : ${q.title}.`;
      return "Précisez un quartier (Riviera, Angré, Plateau, Bietry, Yopougon…) et je vous donne ses avantages et les biens disponibles.";
    }
    if (t.trim().length === 0) return "Comment puis-je vous aider pour votre projet immobilier ?";
    return "Décrivez votre besoin (louer, acheter, publier un bien, connaître un quartier ou les démarches) et je vous oriente. Vous pouvez aussi parcourir l'Espace Immobilier.";
  }

  async function replyImmo(userText, history) {
    if (isAIEnabled()) {
      try {
        const sysMsgs = [{
          role: "system",
          content: "Tu es l'assistant immobilier de N'ZASSA CONNECT à Abidjan (Côte d'Ivoire). " +
            "Aide les locateurs à trouver/louer/acheter et les propriétaires à publier leurs biens. " +
            "Conseille sur les quartiers (Riviera, Angré, Plateau, Bietry, Yopougon, Cocody, Marcory…), " +
            "les prix du marché et les démarches (bail, caution, notaire, titre foncier). Réponds en français, clair et bienveillant."
        }];
        const cfg = getConfig();
        const res = await fetch(cfg.endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + cfg.apiKey },
          body: JSON.stringify({
            model: cfg.model || "gpt-4o-mini", temperature: 0.5,
            messages: [...sysMsgs, ...(history || []).map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: m.text }))]
          })
        });
        if (!res.ok) throw new Error("API " + res.status);
        const data = await res.json();
        const msg = data.choices && data.choices[0] && data.choices[0].message;
        if (!msg || !msg.content) throw new Error("Réponse vide");
        return { text: msg.content.trim(), source: "ai" };
      } catch (err) {
        console.warn("IA immo indisponible, repli local", err);
        return { text: localImmoReply("", userText) + "<br><small style='color:var(--muted)'>(mode local)</small>", source: "local" };
      }
    }
    return { text: localImmoReply("", userText), source: "local" };
  }

  /* ---------- API principale ---------- */
  async function reply(userText, history) {
    if (isAIEnabled()) {
      try {
        return { text: await callGenerativeAPI(history || []), source: "ai" };
      } catch (err) {
        console.warn("IA générative indisponible, repli local :", err);
        return { text: localReply(userText) + "<br><small style='color:var(--muted)'>(mode local — IA indisponible)</small>", source: "local" };
      }
    }
    return { text: localReply(userText), source: "local" };
  }

  function openConfigModal() {
    const cfg = getConfig();
    const filled = isAIEnabled();
    const card = document.getElementById("modalCard");
    if (!card) return;
    card.innerHTML = `
      <h2>⚙️ Configurer l'IA générative</h2>
      <p style="color:var(--muted)">Connectez une API compatible OpenAI (Chat Completions) pour des réponses génératives réelles. La clé est stockée uniquement dans votre navigateur (localStorage).</p>
      <form class="form" id="aiConfigForm">
        <div class="row">
          <label>Endpoint API</label>
          <input class="input" name="endpoint" value="${cfg.endpoint || "https://api.openai.com/v1/chat/completions"}" required />
        </div>
        <div class="row">
          <label>Clé API</label>
          <input class="input" name="apiKey" type="password" placeholder="sk-..." value="${cfg.apiKey || ""}" />
        </div>
        <div class="row">
          <label>Modèle</label>
          <input class="input" name="model" value="${cfg.model || "gpt-4o-mini"}" />
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn btn--primary" type="submit">${filled ? "Mettre à jour" : "Activer l'IA"}</button>
          ${filled ? `<button class="btn btn--danger" type="button" id="aiDisable">Désactiver (mode local)</button>` : ""}
          <button class="btn btn--ghost" type="button" data-close>Fermer</button>
        </div>
        ${filled ? `<p style="color:var(--accent);margin-top:12px">✅ IA générative activée.</p>` : `<p style="color:var(--warn);margin-top:12px">ℹ️ Mode local actif (moteur de secours).</p>`}
      </form>
      <button class="close" data-close>×</button>`;

    document.getElementById("aiConfigForm").onsubmit = (e) => {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target).entries());
      setConfig({ endpoint: fd.endpoint, apiKey: fd.apiKey, model: fd.model });
      if (!fd.apiKey) { localStorage.removeItem(AI_CONFIG_KEY); }
      toast("Configuration IA enregistrée.");
      openConfigModal();
    };
    const dis = document.getElementById("aiDisable");
    if (dis) dis.onclick = () => { localStorage.removeItem(AI_CONFIG_KEY); toast("IA désactivée (mode local)."); openConfigModal(); };
  }

  function toast(msg) {
    if (global.NZ && global.NZ.toast) global.NZ.toast(msg);
    else console.log(msg);
  }

  function closeModal() {
    const m = document.getElementById("modal");
    const mc = document.getElementById("modalCard");
    if (m) m.hidden = true;
    if (mc) mc.innerHTML = "";
  }

  function openImmoAIModal() {
    const card = document.getElementById("modalCard");
    if (!card) return;
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
        <div>
          <h2>🏠 Assistant Immobilier (IA)</h2>
          <p style="color:var(--muted);font-size:14px;margin:4px 0 0">Posez vos questions sur la location, l'achat, la publication de biens ou les quartiers d'Abidjan.</p>
        </div>
      </div>
      <div class="ai-chat" style="height:52vh;margin-top:10px">
        <div class="ai-chat__body" id="immoBody"></div>
        <div class="ai-chat__foot">
          <input class="input" id="immoInput" style="flex:1" placeholder="Ex: Je cherche un appartement meublé à Angré..." />
          <button class="btn btn--primary" id="immoSend">Envoyer</button>
        </div>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px">
        <button class="btn btn--ghost btn--sm" id="immoCfgBtn">⚙️ ${global.NZAI.isAIEnabled() ? "IA générative activée" : "Configurer l'IA (clé API)"}</button>
      </div>
      <button class="close" data-close>×</button>`;
    modal.hidden = false;

    const cfgBtn = document.getElementById("immoCfgBtn");
    if (cfgBtn) cfgBtn.onclick = () => { closeModal(); global.NZAI.openConfigModal(); };

    const body = document.getElementById("immoBody");
    const input = document.getElementById("immoInput");
    const send = document.getElementById("immoSend");
    const push = (role, html) => {
      const d = document.createElement("div");
      d.className = "ai-msg " + (role === "user" ? "user" : "ai");
      d.innerHTML = `<span class="who">${role === "user" ? "Vous" : "Assistant Immo"}</span>${html}`;
      body.appendChild(d);
      body.scrollTop = body.scrollHeight;
    };
    push("ai", "Bonjour 👋 Je suis l'assistant immobilier. Comment puis-je vous aider pour votre projet à Abidjan ?");
    let busy = false;
    const fire = () => {
      if (busy) return;
      const v = input.value.trim();
      if (!v) return;
      push("user", esc(v));
      input.value = "";
      busy = true;
      const typing = document.createElement("div");
      typing.className = "ai-msg ai";
      typing.innerHTML = `<span class="typing"><span></span><span></span><span></span></span>`;
      body.appendChild(typing);
      replyImmo(v, []).then((r) => { typing.remove(); push("ai", r.text); })
        .catch(() => { typing.remove(); push("ai", "Désolé, erreur. Réessayez."); })
        .finally(() => { busy = false; });
    };
    send.onclick = fire;
    input.onkeydown = (e) => { if (e.key === "Enter") fire(); };

    const sugg = ["Je cherche un appartement meublé", "Comment publier mon bien ?", "Quartier calme pour famille ?", "Démarches pour louer ?"];
    const sWrap = document.createElement("div");
    sWrap.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;margin-top:10px";
    sugg.forEach((s) => {
      const b = document.createElement("button");
      b.className = "btn btn--ghost btn--sm";
      b.textContent = s;
      b.onclick = () => { input.value = s; fire(); };
      sWrap.appendChild(b);
    });
    card.insertBefore(sWrap, card.querySelector(".close"));
  }

  global.NZAI = {
    reply,
    replyImmo,
    SUGGESTIONS,
    isAIEnabled,
    openConfigModal,
    openImmoAIModal,
    getConfig,
    setConfig
  };
})(window);
