/* =========================================================
   N'ZASSA CONNECT — Views (HTML templates)
   ========================================================= */
(function (global) {
  "use strict";

  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  function initials(name) {
    return (name || "?").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  }

  function timeAgo(ts) {
    const d = Math.floor((Date.now() - ts) / 1000);
    if (d < 60) return "à l'instant";
    if (d < 3600) return "il y a " + Math.floor(d / 60) + " min";
    if (d < 86400) return "il y a " + Math.floor(d / 3600) + " h";
    return "il y a " + Math.floor(d / 86400) + " j";
  }

  function categorySelect(selected) {
    return `<select class="select" name="category">` +
      global.Store.CATEGORIES.map((c) =>
        `<option value="${c.id}" ${c.id === selected ? "selected" : ""}>${c.icon} ${c.label}</option>`
      ).join("") + `</select>`;
  }

  function listingCard(l) {
    const owner = global.Store.getUser(l.ownerId);
    const cat = global.Store.CATEGORIES.find((c) => c.id === l.category);
    const icon = cat ? cat.icon : "✨";
    const name = owner ? (owner.company || owner.name) : "Prestataire";
    const isPro = l.type === "pro";
    const rate = l.rating ? `⭐ ${l.rating} (${l.reviews})` : "Nouveau";
    return `
      <article class="card" data-listing="${l.id}">
        <div class="card__icon">${icon}</div>
        <h3>${esc(l.title)}</h3>
        <p>${esc(l.description).slice(0, 110)}${l.description.length > 110 ? "…" : ""}</p>
        <div class="card__meta">
          <span><span class="tag ${isPro ? "tag--pro" : ""}">${isPro ? "PRO" : "DEMANDE"}</span> ${esc(name)}</span>
          <span>${l.price.toLocaleString("fr-FR")} FCFA/${esc(l.unit)}</span>
        </div>
        <div class="card__meta" style="margin-top:8px">
          <span>📍 ${esc(l.city)}</span>
          <span>${rate}</span>
        </div>
      </article>`;
  }

  const Views = {
    home() {
      const stats = global.Store.getState();
      return `
        <section class="hero container">
          <div class="hero__grid">
            <div>
              <span class="pill">⚡ Assisté par IA</span>
              <h1>Trouvez le bon <span class="hl">prestataire</span>, en quelques secondes.</h1>
              <p>N'ZASSA CONNECT relie les particuliers aux entreprises de services grâce à un assistant intelligent qui comprend votre besoin et vous oriente vers le professionnel idéal.</p>
              <div class="hero__cta">
                <button class="btn btn--primary" data-view="services">Explorer les services</button>
                <button class="btn btn--ghost" data-view="ai">Parler à l'IA</button>
              </div>
              <div class="hero__stats">
                <div><div class="num">${stats.listings.length}+</div><div class="lbl">annonces actives</div></div>
                <div><div class="num">${stats.users.length}+</div><div class="lbl">membres</div></div>
                <div><div class="num">12</div><div class="lbl">catégories</div></div>
              </div>
            </div>
            <div class="hero__card">
              <h3>💬 Demo de l'assistant IA</h3>
              <div class="chat-bubble user">J'ai une fuite d'eau urgente</div>
              <div class="chat-bubble ai">J'ai identifié un besoin en <b>Plomberie</b>. Je recommande AK Plomberie Pro à Abidjan — ⭐ 4.8 (132 avis).</div>
              <div class="chat-bubble user">Parfait, merci !</div>
              <div class="chat-bubble ai">Avec plaisir ! 💡</div>
              <button class="btn btn--accent btn--sm" data-view="ai" style="margin-top:6px">Ouvrir l'assistant complet →</button>
            </div>
          </div>
        </section>

        <section class="section container">
          <div class="section__head">
            <h2>Catégories populaires</h2>
            <p>Des services pour chaque besoin, près de chez vous.</p>
          </div>
          <div class="grid grid--4">
            ${global.Store.CATEGORIES.slice(0, 8).map((c) => `
              <div class="card" data-cat="${c.id}">
                <div class="card__icon">${c.icon}</div>
                <h3>${c.label}</h3>
                <p>${global.Store.searchListings({ category: c.id }).length} prestataire(s)</p>
              </div>`).join("")}
          </div>
        </section>

        <section class="section container">
          <div class="section__head">
            <h2>Pourquoi N'ZASSA CONNECT ?</h2>
          </div>
          <div class="grid grid--3">
            <div class="card"><div class="card__icon">🤖</div><h3>IA intégrée</h3><p>Un assistant comprend votre besoin en langage naturel et vous oriente vers le bon pro.</p></div>
            <div class="card"><div class="card__icon">🔒</div><h3>Confiance</h3><p>Profils vérifiés, avis clients et notation transparente des prestataires.</p></div>
            <div class="card"><div class="card__icon">⚡</div><h3>Rapidité</h3><p>Publication et mise en relation instantanées, 24h/24.</p></div>
          </div>
        </section>`;
    },

    services() {
      return `
        <section class="section container">
          <div class="section__head">
            <h2>Explorer les services</h2>
            <p>Recherchez, filtrez et contactez des prestataires vérifiés.</p>
          </div>
          <div class="toolbar">
            <div class="search">
              <span>🔎</span>
              <input id="q" type="text" placeholder="Rechercher (ex: plombier Abidjan)..." />
            </div>
            ${categorySelect("")}
            <select class="select" id="type">
              <option value="">Tous les types</option>
              <option value="pro">Offres PRO</option>
              <option value="demande">Demandes</option>
            </select>
            <button class="btn btn--primary" id="searchBtn">Rechercher</button>
            <button class="btn btn--ghost" id="publishQuick" data-view="publish">+ Publier</button>
          </div>
          <div id="results" class="grid grid--3"></div>
        </section>`;
    },

    agencies() {
      const communes = [...new Set(global.Store.getState().agencies.map((a) => a.commune))].sort();
      const sizeLabel = { grand: "Grande agence", moyen: "Agence moyenne", petit: "Petite agence" };
      const stats = global.Store.getState().agencies;
      const grands = stats.filter((a) => a.size === "grand").length;
      const petits = stats.filter((a) => a.size === "petit").length;
      return `
        <section class="section container">
          <div class="section__head">
            <h2>🏢 Répertoire des agences immobilières d'Abidjan</h2>
            <p>Des petites agences de quartier aux grands réseaux — contacts directs pour vous mettre en relation.</p>
          </div>
          <div class="dash-grid" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr))">
            <div class="stat-card"><div class="n">${stats.length}</div><div class="l">Agences référencées</div></div>
            <div class="stat-card"><div class="n">${grands}</div><div class="l">Grandes agences</div></div>
            <div class="stat-card"><div class="n">${petits}</div><div class="l">Petites agences</div></div>
            <div class="stat-card"><div class="n">${communeSetSize(stats)}</div><div class="l">Communes couvertes</div></div>
          </div>
          <div class="toolbar">
            <div class="search">
              <span>🔎</span>
              <input id="aq" type="text" placeholder="Rechercher (nom, quartier, service)..." />
            </div>
            <select class="select" id="acommune">
              <option value="">Toutes les communes</option>
              ${communes.map((c) => `<option value="${c}">${c}</option>`).join("")}
            </select>
            <select class="select" id="asize">
              <option value="">Toutes les tailles</option>
              <option value="grand">Grande agence</option>
              <option value="moyen">Agence moyenne</option>
              <option value="petit">Petite agence</option>
            </select>
            <button class="btn btn--primary" id="aSearchBtn">Filtrer</button>
          </div>
          <div id="aResults" class="grid grid--3"></div>
        </section>`;
    },

    agencyCard(a) {
      const sizeLabel = { grand: "🏢 Grande agence", moyen: "🏢 Agence moyenne", petit: "🏠 Petite agence" };
      return `
        <article class="card" data-agency="${a.id}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
            <div class="card__icon">🏢</div>
            <span class="tag ${a.size === "grand" ? "tag--pro" : ""}">${sizeLabel[a.size] || a.size}</span>
          </div>
          <h3>${esc(a.name)}</h3>
          <p style="margin-bottom:8px">📍 ${esc(a.commune)} — ${esc(a.quartier)}</p>
          <div class="card__meta"><span>⭐ ${a.rating} (${a.reviews} avis)</span><span>📞 ${esc(a.mobile || a.phone)}</span></div>
          <div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px">
            ${a.services.map((s) => `<span class="tag">${esc(s)}</span>`).join("")}
          </div>
          <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
            <button class="btn btn--primary btn--sm" data-contact-agency="${a.id}">📨 Contacter</button>
            <button class="btn btn--ghost btn--sm" data-agency="${a.id}">Détails</button>
            <button class="btn btn--ghost btn--sm" data-show-map="${esc(a.commune + " " + a.quartier)}">📍 Carte</button>
          </div>
        </article>`;
    },

    immobilier() {
      const agencies = global.Store.getState().agencies;
      const pros = global.Store.getState().pros;
      const communes = [...new Set([...agencies, ...pros].map((x) => x.commune))].sort();
      const metiers = [...new Set(pros.map((p) => p.metier))].sort();
      const agenceStats = {
        total: agencies.length,
        grand: agencies.filter((a) => a.size === "grand").length,
        petit: agencies.filter((a) => a.size === "petit").length
      };
      return `
        <section class="section container">
          <div class="section__head">
            <h2>🏘️ Espace Immobilier — Grand Abidjan</h2>
            <p>Tout l'écosystème immobilier : agences (petites & grandes), professions du bâtiment, décoration, jardinage, espaces verts et déménagement. Avec contacts directs.</p>
          </div>

          <div class="dash-grid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">
            <div class="stat-card"><div class="n">${agencies.length}</div><div class="l">Agences immobilières</div></div>
            <div class="stat-card"><div class="n">${pros.length}</div><div class="l">Professionnels</div></div>
            <div class="stat-card"><div class="n">${communes.length}</div><div class="l">Communes couvertes</div></div>
            <div class="stat-card"><div class="n">${metiers.length}</div><div class="l">Métiers représentés</div></div>
          </div>

          <div style="margin:28px 0 8px;display:flex;gap:10px;flex-wrap:wrap">
            <button class="btn btn--primary btn--sm" data-scroll="agencesBlock">🏢 Agences</button>
            <button class="btn btn--ghost btn--sm" data-scroll="prosBlock">🔧 Professions & services</button>
          </div>

          <h3 id="agencesBlock" style="margin-top:24px">🏢 Agences immobilières</h3>
          <div class="toolbar">
            <div class="search"><span>🔎</span><input id="aq" type="text" placeholder="Nom, quartier, service..." /></div>
            <select class="select" id="acommune">
              <option value="">Toutes les communes</option>
              ${communes.map((c) => `<option value="${c}">${c}</option>`).join("")}
            </select>
            <select class="select" id="asize">
              <option value="">Toutes les tailles</option>
              <option value="grand">Grande agence</option>
              <option value="moyen">Agence moyenne</option>
              <option value="petit">Petite agence</option>
            </select>
            <button class="btn btn--primary" id="aSearchBtn">Filtrer</button>
          </div>
          <div id="aResults" class="grid grid--3"></div>

          <h3 id="prosBlock" style="margin-top:34px">🔧 Professions & services connexes</h3>
          <div class="toolbar">
            <div class="search"><span>🔎</span><input id="pq" type="text" placeholder="Métier, spécialité, quartier..." /></div>
            <select class="select" id="pmetier">
              <option value="">Tous les métiers</option>
              ${metiers.map((m) => `<option value="${m}">${m}</option>`).join("")}
            </select>
            <select class="select" id="pcommune">
              <option value="">Toutes les communes</option>
              ${communes.map((c) => `<option value="${c}">${c}</option>`).join("")}
            </select>
            <button class="btn btn--primary" id="pSearchBtn">Filtrer</button>
          </div>
          <div id="pResults" class="grid grid--3"></div>

          <div style="margin:28px 0 8px;display:flex;gap:10px;flex-wrap:wrap">
            <button class="btn btn--accent btn--sm" data-scroll="propsBlock">🏠 Annonces propriétaires</button>
            <button class="btn btn--primary btn--sm" data-publish-property>＋ Publier mon bien</button>
            <button class="btn btn--ghost btn--sm" data-immo-ai>🤖 Assistant Immobilier (IA)</button>
          </div>

          <h3 id="propsBlock" style="margin-top:34px">🏠 Annonces des propriétaires (location & vente)</h3>
          <p style="color:var(--muted);margin-top:0">Propriétaires, présentez votre maison. Locateurs, trouvez tous les détails : commune, quartier, type, pièces, surface, prix et infos sur le quartier.</p>
          <div class="toolbar">
            <div class="search"><span>🔎</span><input id="pqr" type="text" placeholder="Rechercher un bien, quartier..." /></div>
            <select class="select" id="ptype">
              <option value="">Location & Vente</option>
              <option value="location">Location</option>
              <option value="vente">Vente</option>
            </select>
            <select class="select" id="pcommune2">
              <option value="">Toutes les communes</option>
              ${communes.map((c) => `<option value="${c}">${c}</option>`).join("")}
            </select>
            <button class="btn btn--primary" id="pPropBtn">Filtrer</button>
          </div>
          <div id="prResults" class="grid grid--3"></div>
        </section>`;
    },

    propertyCard(p) {
      const owner = global.Store.getUser(p.ownerId);
      const isLoc = p.type === "location";
      const priceTxt = isLoc
        ? p.price.toLocaleString("fr-FR") + " FCFA/mois"
        : p.price.toLocaleString("fr-FR") + " FCFA";
      const tagClass = isLoc ? "tag--pro" : "tag";
      return `
        <article class="card" data-property="${p.id}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
            <div class="card__icon">${isLoc ? "🔑" : "🏷️"}</div>
            <span class="tag ${tagClass}">${isLoc ? "LOCATION" : "VENTE"}</span>
          </div>
          <h3>${esc(p.title)}</h3>
          <div class="card__meta"><span>📍 ${esc(p.commune)} — ${esc(p.quartier)}</span></div>
          <div class="card__meta" style="margin-top:6px">
            <span>${p.rooms ? p.rooms + " pièces" : "Terrain"}</span>
            <span>${p.surface ? p.surface + " m²" : ""}</span>
            <span>${p.furnished ? "Meublé" : "Non meublé"}</span>
          </div>
          <div class="card__meta" style="margin-top:8px"><span><b style="color:var(--accent)">${priceTxt}</b></span></div>
          <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
            <button class="btn btn--primary btn--sm" data-contact-property="${p.id}">📨 Contacter</button>
            <button class="btn btn--ghost btn--sm" data-property="${p.id}">Détails</button>
            <button class="btn btn--ghost btn--sm" data-show-map="${esc(p.commune + " " + p.quartier)}">📍 Carte</button>
          </div>
        </article>`;
    },

    propertyDetail(p) {
      const owner = global.Store.getUser(p.ownerId);
      const isLoc = p.type === "location";
      const priceTxt = isLoc
        ? p.price.toLocaleString("fr-FR") + " FCFA / mois"
        : p.price.toLocaleString("fr-FR") + " FCFA";
      const ownerName = owner ? (owner.company || owner.name) : "Propriétaire";
      return `
        <h2>${esc(p.title)}</h2>
        <p style="color:var(--muted)">${isLoc ? "🔑 Location" : "🏷️ Vente"} · <b style="color:var(--accent)">${priceTxt}</b></p>
        <hr style="border-color:var(--line)">
        <div class="grid grid--2" style="gap:10px">
          <p><b>📍 Commune :</b> ${esc(p.commune)}</p>
          <p><b>📍 Quartier :</b> ${esc(p.quartier)}</p>
          <p><b>🚪 Pièces :</b> ${p.rooms ? p.rooms + " pièce(s)" : "— (terrain)"}</p>
          <p><b>📐 Surface :</b> ${p.surface ? p.surface + " m²" : "—"}</p>
          <p><b>🛋️ Meublé :</b> ${p.furnished ? "Oui" : "Non"}</p>
          <p><b>👤 Propriétaire :</b> ${esc(ownerName)}</p>
        </div>
        <p style="margin-top:12px"><b>Description :</b><br>${esc(p.description)}</p>
        <div style="background:var(--card-2);border-radius:12px;padding:12px;margin-top:10px">
          <b>🗺️ À propos du quartier</b><br>
          <span style="color:var(--muted)">${esc(p.quartierInfo || "Informations sur le quartier à venir.")}</span>
        </div>
        <hr style="border-color:var(--line)">
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn btn--primary" data-contact-property="${p.id}">📨 Contacter le propriétaire</button>
          <button class="btn btn--ghost" data-show-map="${esc(p.commune + " " + p.quartier)}">📍 Voir sur la carte</button>
          <button class="btn btn--ghost" data-close>Fermer</button>
        </div>`;
    },

    publishProperty() {
      const session = global.Store.getSession();
      if (!session) {
        return `<div class="auth-wrap"><div class="auth-card"><h2>Connexion requise</h2><p class="sub">Connectez-vous pour publier votre bien.</p><button class="btn btn--primary" data-view="auth">Se connecter</button></div></div>`;
      }
      const communes = [...new Set([...global.Store.getState().agencies, ...global.Store.getState().pros].map((x) => x.commune))].sort();
      return `
        <section class="section container">
          <div class="section__head" style="text-align:left">
            <h2>＋ Publier mon bien immobilier</h2>
            <p>Présentez votre maison aux locateurs avec toutes les infos (commune, quartier, type, pièces, surface, prix, quartier).</p>
          </div>
          <form class="form form--split" id="publishPropertyForm">
            <div class="row" style="grid-column:1/-1">
              <label>Titre de l'annonce</label>
              <input class="input" name="title" required placeholder="Ex: Villa 3 chambres avec jardin — Riviera" />
            </div>
            <div class="row">
              <label>Type</label>
              <select class="select" name="type">
                <option value="location">Location</option>
                <option value="vente">Vente</option>
              </select>
            </div>
            <div class="row">
              <label>Commune</label>
              <select class="select" name="commune">
                ${communes.map((c) => `<option value="${c}">${c}</option>`).join("")}
              </select>
            </div>
            <div class="row">
              <label>Quartier</label>
              <input class="input" name="quartier" required placeholder="Ex: Riviera 2" />
            </div>
            <div class="row">
              <label>Nombre de pièces</label>
              <input class="input" name="rooms" type="number" min="0" placeholder="Ex: 3" />
            </div>
            <div class="row">
              <label>Surface (m²)</label>
              <input class="input" name="surface" type="number" min="0" placeholder="Ex: 180" />
            </div>
            <div class="row">
              <label>Prix (FCFA)</label>
              <input class="input" name="price" type="number" min="0" required placeholder="Ex: 450000" />
            </div>
            <div class="row">
              <label>Meublé</label>
              <select class="select" name="furnished">
                <option value="true">Oui</option>
                <option value="false">Non</option>
              </select>
            </div>
            <div class="row" style="grid-column:1/-1">
              <label>Description</label>
              <textarea class="textarea" name="description" required placeholder="Décrivez votre bien..."></textarea>
            </div>
            <div class="row" style="grid-column:1/-1">
              <label>Infos sur le quartier (avantages, proximité)</label>
              <textarea class="textarea" name="quartierInfo" placeholder="Ex: quartier calme, proche école et marché..."></textarea>
            </div>
            <div style="grid-column:1/-1"><button class="btn btn--primary" type="submit">Publier mon bien</button></div>
          </form>
        </section>`;
    },

    proCard(p) {
      const tel = (p.mobile || p.phone || "").replace(/\s/g, "");
      return `
        <article class="card" data-pro="${p.id}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
            <div class="card__icon">🔧</div>
            <span class="tag tag--pro">${esc(p.metier)}</span>
          </div>
          <h3>${esc(p.name)}</h3>
          <p style="margin-bottom:8px">📍 ${esc(p.commune)} — ${esc(p.quartier)}</p>
          <div class="card__meta"><span>⭐ ${p.rating} (${p.reviews} avis)</span><span>📞 ${esc(p.mobile || p.phone)}</span></div>
          <div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px">
            ${p.specialites.slice(0, 4).map((s) => `<span class="tag">${esc(s)}</span>`).join("")}
          </div>
          <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
            <button class="btn btn--primary btn--sm" data-contact-pro="${p.id}">📨 Contacter</button>
            <a class="btn btn--ghost btn--sm" href="tel:${esc(tel)}">📞 Appeler</a>
            <button class="btn btn--ghost btn--sm" data-pro="${p.id}">Détails</button>
          </div>
        </article>`;
    },

    ai() {
      const sugg = global.NZAI.SUGGESTIONS.map((s) => `<button class="btn btn--ghost btn--sm" data-ai-suggest="${esc(s)}">${esc(s)}</button>`).join(" ");
      return `
        <section class="section container">
          <div class="ai-layout">
            <aside class="ai-side">
              <h3>🤖 Assistant N'ZASSA</h3>
              <p style="color:var(--muted);font-size:14px">Décrivez votre besoin en langage naturel. L'IA vous oriente vers le prestataire idéal.</p>
              <div style="margin-top:14px" class="feature-list">
                <div class="item"><span class="ic">🎯</span><div><b>Compréhension</b><br><small style="color:var(--muted)">Analyse votre demande</small></div></div>
                <div class="item"><span class="ic">📍</span><div><b>Géolocalisé</b><br><small style="color:var(--muted)">Prestataires près de vous</small></div></div>
                <div class="item"><span class="ic">⚡</span><div><b>Instantané</b><br><small style="color:var(--muted)">Réponse immédiate</small></div></div>
              </div>
              <hr style="border-color:var(--line);margin:18px 0">
              <p style="font-size:13px;color:var(--muted)">Suggestions :</p>
              <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">${sugg}</div>
            </aside>
            <div class="ai-chat">
              <div class="ai-chat__head">
                <span class="dot"></span>
                <div><b>Assistant IA</b><br><small style="color:var(--muted)">En ligne</small></div>
              </div>
              <div class="ai-chat__body" id="aiBody"></div>
              <div class="ai-chat__foot">
                <input class="input" id="aiInput" style="flex:1" placeholder="Écrivez votre besoin..." />
                <button class="btn btn--primary" id="aiSend">Envoyer</button>
              </div>
            </div>
          </div>
        </section>`;
    },

    about() {
      return `
        <section class="section container">
          <div class="section__head"><h2>À propos de N'ZASSA CONNECT</h2></div>
          <div class="grid grid--2">
            <div class="card">
              <h3>Notre mission</h3>
              <p>Faciliter la mise en relation entre particuliers et entreprises prestataires de services en Afrique et ailleurs, grâce à la technologie et à l'intelligence artificielle.</p>
            </div>
            <div class="card">
              <h3>Notre vision</h3>
              <p>Devenir la plateforme de référence du service à la personne et du B2B de proximité, où chaque besoin trouve sa solution en un clic.</p>
            </div>
            <div class="card">
              <h3>Pour les particuliers</h3>
              <p>Trouvez rapidement un professionnel de confiance, comparez les avis et les tarifs, publiez vos besoins gratuitement.</p>
            </div>
            <div class="card">
              <h3>Pour les entreprises</h3>
              <p>Augmentez votre visibilité, recevez des demandes qualifiées et développez votre clientèle sans frais d'acquisition.</p>
            </div>
          </div>
        </section>`;
    },

    publish() {
      if (!global.Store.getSession()) {
        return `<section class="section container"><div class="auth-wrap"><div class="auth-card"><h2>Connexion requise</h2><p class="sub">Vous devez être connecté pour publier une annonce.</p><button class="btn btn--primary" data-view="auth">Se connecter</button></div></div></section>`;
      }
      return `
        <section class="section container">
          <div class="section__head"><h2>Publier une annonce</h2><p>Remplissez le formulaire pour être visible immédiatement.</p></div>
          <form class="form form--split" id="publishForm">
            <div class="row" style="grid-column:1/-1">
              <label>Titre de l'annonce</label>
              <input class="input" name="title" required placeholder="Ex: Dépannage plomberie urgent" />
            </div>
            <div class="row">
              <label>Type</label>
              <select class="select" name="type">
                <option value="pro">Je propose un service (PRO)</option>
                <option value="demande">Je cherche un service (Demande)</option>
              </select>
            </div>
            <div class="row">
              <label>Catégorie</label>
              ${categorySelect("")}
            </div>
            <div class="row">
              <label>Ville</label>
              <input class="input" name="city" required placeholder="Ex: Abidjan" />
            </div>
            <div class="row">
              <label>Tarif (FCFA)</label>
              <input class="input" name="price" type="number" min="0" placeholder="Ex: 15000" />
            </div>
            <div class="row">
              <label>Unité</label>
              <select class="select" name="unit">
                <option value="intervention">par intervention</option>
                <option value="heure">par heure</option>
                <option value="jour">par jour</option>
                <option value="forfait">forfait</option>
              </select>
            </div>
            <div class="row" style="grid-column:1/-1">
              <label>Description</label>
              <textarea class="textarea" name="description" required placeholder="Décrivez votre service ou votre besoin..."></textarea>
            </div>
            <div style="grid-column:1/-1"><button class="btn btn--primary" type="submit">Publier l'annonce</button></div>
          </form>
        </section>`;
    },

    auth() {
      return `
        <section class="section container">
          <div class="auth-wrap">
            <div class="auth-card">
              <div class="tabs">
                <button id="tabLogin" class="active">Connexion</button>
                <button id="tabRegister">Inscription</button>
              </div>
              <form class="form" id="authForm">
                <div class="row" id="regName" hidden>
                  <label>Nom complet</label>
                  <input class="input" name="name" placeholder="Ex: Aminata Koné" />
                </div>
                <div class="row" id="regRole" hidden>
                  <label>Vous êtes</label>
                  <select class="select" name="role">
                    <option value="client">Un particulier (client)</option>
                    <option value="pro">Une entreprise / prestataire (PRO)</option>
                  </select>
                </div>
                <div class="row" id="regCompany" hidden>
                  <label>Nom de l'entreprise (optionnel)</label>
                  <input class="input" name="company" placeholder="Ex: AK Services" />
                </div>
                <div class="row">
                  <label>Email</label>
                  <input class="input" name="email" type="email" required placeholder="vous@email.com" />
                </div>
                <div class="row">
                  <label>Mot de passe</label>
                  <input class="input" name="password" type="password" required placeholder="••••••" />
                </div>
                <button class="btn btn--primary" type="submit" id="authSubmit">Se connecter</button>
                <small style="color:var(--muted)">Demo : aminata@nzassa.io / demo123</small>
              </form>
            </div>
          </div>
        </section>`;
    },

    dashboard() {
      const session = global.Store.getSession();
      if (!session) {
        return `<section class="section container"><div class="auth-wrap"><div class="auth-card"><h2>Connexion requise</h2><p class="sub">Accédez à votre tableau de bord.</p><button class="btn btn--primary" data-view="auth">Se connecter</button></div></div></section>`;
      }
      const me = global.Store.getUser(session);
      const mine = global.Store.getState().listings.filter((l) => l.ownerId === session);
      return `
        <section class="section container">
          <div class="section__head" style="text-align:left">
            <div class="badge-user">
              <div class="avatar">${initials(me.name)}</div>
              <div style="text-align:left">
                <h2 style="margin:0">${esc(me.name)}</h2>
                <p style="margin:0">${esc(me.email)} · ${me.role === "pro" ? "Prestataire" : "Client"} ${me.company ? "· " + esc(me.company) : ""}</p>
              </div>
            </div>
          </div>
          <div class="dash-grid">
            <div class="stat-card"><div class="n">${mine.length}</div><div class="l">Mes annonces</div></div>
            <div class="stat-card"><div class="n">${global.Store.getState().listings.length}</div><div class="l">Annonces totales</div></div>
            <div class="stat-card"><div class="n">${me.city || "—"}</div><div class="l">Ville</div></div>
            <div class="stat-card"><div class="n">${me.rating || "—"}</div><div class="l">Note moyenne</div></div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
            <h3>Mes annonces</h3>
            <button class="btn btn--primary btn--sm" data-view="publish">+ Nouvelle annonce</button>
          </div>
          ${mine.length ? `<div class="grid grid--3">${mine.map(listingCard).join("")}</div>` : `<div class="empty">Vous n'avez pas encore publié d'annonce.</div>`}
        </section>`;
    }
  };

  function communeSetSize(list) {
    return new Set(list.map((a) => a.commune)).size;
  }

  function agencyDetail(a) {
    const sizeLabel = { grand: "Grande agence", moyen: "Agence moyenne", petit: "Petite agence" };
    const tel = (a.mobile || a.phone || "").replace(/\s/g, "");
    return `
      <h2>${esc(a.name)}</h2>
      <p style="color:var(--muted)">${sizeLabel[a.size] || a.size} · ⭐ ${a.rating} (${a.reviews} avis)</p>
      <p>${esc(a.bio)}</p>
      <hr style="border-color:var(--line)">
      <p><b>📍 Adresse :</b> ${esc(a.address)}, ${esc(a.quartier)}, ${esc(a.commune)}</p>
      <p><b>📞 Fixe :</b> ${esc(a.phone)}</p>
      <p><b>📱 Mobile :</b> ${esc(a.mobile)}</p>
      <p><b>✉️ Email :</b> <a href="mailto:${esc(a.email)}" style="color:var(--primary)">${esc(a.email)}</a></p>
      ${a.web ? `<p><b>🌐 Web :</b> <a href="https://${esc(a.web)}" target="_blank" rel="noopener" style="color:var(--primary)">${esc(a.web)}</a></p>` : ""}
      <p><b>🛠️ Services :</b> ${a.services.map((s) => `<span class="tag">${esc(s)}</span>`).join(" ")}</p>
      <hr style="border-color:var(--line)">
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn btn--primary" data-contact-agency="${a.id}">📨 Contacter</button>
        <a class="btn btn--ghost" href="tel:${esc(tel)}">📞 Appeler</a>
        <button class="btn btn--ghost" href="mailto:${esc(a.email)}">✉️ Email</button>
        <button class="btn btn--ghost" data-show-map="${esc(a.commune + " " + a.quartier)}">📍 Carte</button>
        <button class="btn btn--ghost" data-close>Fermer</button>
      </div>`;
  }

  Views._helpers = { esc, initials, timeAgo, listingCard, categorySelect, communeSetSize, agencyDetail };
  global.Views = Views;
})(window);
