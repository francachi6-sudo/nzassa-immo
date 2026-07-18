/* =========================================================
   N'ZASSA IMMO — Backend (Node, sans dépendance externe)
   - Sert les fichiers statiques (frontend)
   - API REST avec persistance dans data.json
   - Auth par token (stocké côté client)
   - Données partagées entre tous les utilisateurs
   ========================================================= */
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 5173;
const ROOT = __dirname;
const DATA_FILE = path.join(ROOT, "data.json");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon"
};

/* ---------- Seed (données initiales) ---------- */
function seed() {
  const now = Date.now();
  const users = [
    { id: "u1", name: "Aminata Koné", email: "aminata@nzassa.io", role: "pro", company: "AK Plomberie Pro", phone: "+225 07 12 34 56", city: "Abidjan", password: "demo123", createdAt: now },
    { id: "u2", name: "Marc Dubois", email: "marc@nzassa.io", role: "pro", company: "Volt Élec Services", phone: "+225 05 98 76 54", city: "Abidjan", password: "demo123", createdAt: now },
    { id: "u3", name: "Fatou Touré", email: "client@nzassa.io", role: "client", company: "", phone: "+225 01 23 45 67", city: "Yamoussoukro", password: "demo123", createdAt: now }
  ];
  const listings = [
    { id: "l1", ownerId: "u1", title: "Dépannage plomberie urgent 24/7", category: "plomberie", type: "pro", city: "Abidjan", price: 15000, unit: "intervention", rating: 4.8, reviews: 132, description: "Fuite, WC bouché, robinet cassé. Intervention rapide par un professionnel certifié.", createdAt: now - 1000 * 60 * 60 * 5 },
    { id: "l2", ownerId: "u2", title: "Installation électrique & mise aux normes", category: "electricite", type: "pro", city: "Abidjan", price: 25000, unit: "jour", rating: 4.9, reviews: 88, description: "Tableau électrique, prises, éclairage. Devis gratuit et travail garanti.", createdAt: now - 1000 * 60 * 60 * 30 },
    { id: "l3", ownerId: "u3", title: "Recherche femme de ménage à domicile", category: "menage", type: "demande", city: "Yamoussoukro", price: 8000, unit: "heure", rating: 0, reviews: 0, description: "Besoin d'une personne de confiance pour nettoyage hebdomadaire (3h).", createdAt: now - 1000 * 60 * 60 * 2 },
    { id: "l4", ownerId: "u2", title: "Dépannage informatique à domicile", category: "informatique", type: "pro", city: "Abidjan", price: 12000, unit: "intervention", rating: 4.7, reviews: 54, description: "Installation, virus, réseau, récupération de données. Sur rendez-vous.", createdAt: now - 1000 * 60 * 60 * 50 },
    { id: "l5", ownerId: "u1", title: "Transport et déménagement léger", category: "transport", type: "pro", city: "Abidjan", price: 20000, unit: "course", rating: 4.6, reviews: 41, description: "Camionnette disponible pour déménagement et livraison dans la région.", createdAt: now - 1000 * 60 * 60 * 80 },
    { id: "l6", ownerId: "u3", title: "Cours de mathématiques collège/lycée", category: "cours", type: "demande", city: "Yamoussoukro", price: 5000, unit: "heure", rating: 0, reviews: 0, description: "Élève en classe de 3e cherche soutien régulier le week-end.", createdAt: now - 1000 * 60 * 60 * 12 }
  ];
  const agencies = [
    { id: "a1", name: "Groupe Espaces Immobiliers", size: "grand", commune: "Cocody", quartier: "Riviera", address: "Bd Latrille, Riviera 2", phone: "+225 27 22 41 45 00", mobile: "+225 07 07 11 22 33", email: "contact@espaces-immobilier.ci", web: "espaces-immobilier.ci", rating: 4.6, reviews: 210, services: ["Vente", "Location", "Gestion", "Estimation"], bio: "Réseau national de grande agence avec plusieurs bureaux à Abidjan." },
    { id: "a2", name: "SOCIMAT CI", size: "grand", commune: "Plateau", quartier: "Centre", address: "Immeuble SCIAM, Ave Franchet d'Esperey", phone: "+225 27 20 21 00 00", mobile: "+225 07 08 99 88 77", email: "info@socimat.ci", web: "socimat.ci", rating: 4.4, reviews: 156, services: ["Vente", "Location", "Promotion"], bio: "Acteur historique de l'immobilier d'entreprise et résidentiel au Plateau." },
    { id: "a3", name: "Immo CI Services", size: "petit", commune: "Yopougon", quartier: "Niangon", address: "Rue des Artisans, Niangon Sud", phone: "+225 27 24 33 12 45", mobile: "+225 05 45 67 89 10", email: "contact@immoci-services.com", web: "", rating: 4.2, reviews: 38, services: ["Location", "Vente", "Garde-meubles"], bio: "Petite agence de proximité très active dans l'Ouest d'Abidjan." },
    { id: "a4", name: "Abidjan Habitat Conseil", size: "moyen", commune: "Marcory", quartier: "Zone 4", address: "Route d'Abobo, Marcory Zone 4", phone: "+225 27 21 55 89 10", mobile: "+225 01 23 45 67 89", email: "contact@abidjan-habitat.ci", web: "abidjan-habitat.ci", rating: 4.5, reviews: 74, services: ["Vente", "Location", "Estimation", "Syndic"], bio: "Cabinet conseil spécialisé dans la gestion locative et le syndic." },
    { id: "a5", name: "Coin Immobilier", size: "petit", commune: "Adjamé", quartier: "Adjamé Marché", address: "Av. Noguès, près du marché", phone: "+225 27 20 31 77 22", mobile: "+225 07 77 88 99 00", email: "coin.immo@yahoo.fr", web: "", rating: 4.0, reviews: 29, services: ["Location", "Vente"], bio: "Agence familiale au cœur d'Adjamé, idéale pour petites locations." },
    { id: "a6", name: "Riviera Patrimoine", size: "moyen", commune: "Cocody", quartier: "Riviera Golf", address: "Rue L154, Riviera Golf", phone: "+225 27 22 47 88 11", mobile: "+225 05 12 34 56 78", email: "contact@riviera-patrimoine.ci", web: "riviera-patrimoine.ci", rating: 4.7, reviews: 92, services: ["Vente", "Investissement", "Estimation"], bio: "Spécialiste du haut de gamme et de l'investissement immobilier." },
    { id: "a7", name: "Koumassi Logement Plus", size: "petit", commune: "Koumassi", quartier: "Socotri", address: "Rue 14, quartier Socotri", phone: "+225 27 25 44 10 33", mobile: "+225 01 98 76 54 32", email: "koumassi.logement@gmail.com", web: "", rating: 3.9, reviews: 21, services: ["Location", "Vente"], bio: "Agence de quartier pour logements abordables dans le Sud." },
    { id: "a8", name: "Century 21 Abidjan", size: "grand", commune: "Cocody", quartier: "Angré", address: "Rue des Jardins, Angré 8e Tranche", phone: "+225 27 22 40 50 60", mobile: "+225 07 00 11 22 33", email: "abidjan@century21.ci", web: "century21.ci", rating: 4.3, reviews: 188, services: ["Vente", "Location", "Gestion", "Estimation"], bio: "Franchi international présent dans plusieurs communes d'Abidjan." },
    { id: "a9", name: "Treichville Immo", size: "petit", commune: "Treichville", quartier: "Centre", address: "Rue 22, près de la gare", phone: "+225 27 21 44 77 88", mobile: "+225 05 55 66 77 88", email: "treichville.immo@hotmail.fr", web: "", rating: 4.1, reviews: 33, services: ["Location", "Vente", "Bail"], bio: "Agence de proximité du Sud commercant de la ville." },
    { id: "a10", name: "Bietry Résidences", size: "moyen", commune: "Marcory", quartier: "Bietry", address: "Bd de Marseille, Bietry", phone: "+225 27 23 55 12 90", mobile: "+225 07 44 55 66 77", email: "contact@bietry-residences.ci", web: "bietry-residences.ci", rating: 4.4, reviews: 61, services: ["Location", "Vente", "Conciergerie"], bio: "Agence résidentielle cotée de Bietry et du Bietry Sud." },
    { id: "a11", name: "Anyama Terrain & Maison", size: "petit", commune: "Anyama", quartier: "Anyama Centre", address: "Av. de la Mairie, Anyama", phone: "+225 27 26 31 45 67", mobile: "+225 01 11 22 33 44", email: "anyama.immo@gmail.com", web: "", rating: 3.8, reviews: 17, services: ["Vente terrain", "Vente maison"], bio: "Spécialiste des terrains et maisons en périphérie nord." },
    { id: "a12", name: "Abobo Logement Express", size: "petit", commune: "Abobo", quartier: "Abobo Centre", address: "Rue des Services, Abobo Centre", phone: "+225 27 24 88 99 00", mobile: "+225 05 99 88 77 66", email: "abobo.logement@yahoo.fr", web: "", rating: 3.7, reviews: 26, services: ["Location", "Vente"], bio: "Agence populaire pour locations rapides dans le Nord." }
  ];
  const pros = [
    { id: "p1", name: "Serge Architecture", metier: "Architecte", commune: "Cocody", quartier: "Riviera", phone: "+225 27 22 44 10 20", mobile: "+225 07 11 22 33 44", email: "serge.archi@yahoo.fr", rating: 4.7, reviews: 64, specialites: ["Plan de maison", "Permis de construire", "Suivi travaux"], bio: "Cabinet d'architecture pour maisons individuelles et petits immeubles." },
    { id: "p2", name: "Bâti Plus (Maçonnerie)", metier: "Maçon / BTP", commune: "Yopougon", quartier: "Niangon", phone: "+225 27 24 33 55 66", mobile: "+225 05 44 55 66 77", email: "batiplus@gmail.com", rating: 4.3, reviews: 51, specialites: ["Gros œuvre", "Fondation", "Béton"], bio: "Équipe de maçons pour fondations et gros œuvre dans l'Ouest." },
    { id: "p3", name: "Élec Confort", metier: "Électricien", commune: "Marcory", quartier: "Bietry", phone: "+225 27 23 55 90 12", mobile: "+225 07 22 33 44 55", email: "elecconfort@yahoo.fr", rating: 4.6, reviews: 73, specialites: ["Tableau électrique", "Mise aux normes", "Éclairage"], bio: "Électricien bâtiment pour maisons et immeubles." },
    { id: "p4", name: "AquaPro Plomberie", metier: "Plombier", commune: "Cocody", quartier: "Angré", phone: "+225 27 22 41 77 88", mobile: "+225 05 66 77 88 99", email: "aquapro@gmail.com", rating: 4.5, reviews: 88, specialites: ["Sanitaire", "Fuite", "Chauffe-eau"], bio: "Plomberie sanitaire et dépannage rapide." },
    { id: "p5", name: "Carrelage Abidjan", metier: "Carreleur", commune: "Abobo", quartier: "Abobo Centre", phone: "+225 27 24 88 11 22", mobile: "+225 01 33 44 55 66", email: "carrelage.abi@hotmail.fr", rating: 4.2, reviews: 39, specialites: ["Carrelage", "Faïence", "Sol"], bio: "Pose de carrelage et faïence pour tous projets." },
    { id: "p6", name: "Peinture Décors CI", metier: "Peintre", commune: "Treichville", quartier: "Centre", phone: "+225 27 21 44 33 44", mobile: "+225 07 55 66 77 88", email: "peinturedecors@gmail.com", rating: 4.4, reviews: 47, specialites: ["Peinture intérieure", "Peinture extérieure", "Décoration"], bio: "Peinture et finitions décoratives." },
    { id: "p7", name: "Géo-Mesure", metier: "Géomètre", commune: "Plateau", quartier: "Centre", phone: "+225 27 20 33 22 11", mobile: "+225 05 12 23 34 45", email: "geo.mesure@yahoo.fr", rating: 4.8, reviews: 35, specialites: ["Bornage", "Lotissement", "Plan de masse"], bio: "Géomètre-expert pour bornage et division de terrains." },
    { id: "p8", name: "Notaire Kouamé", metier: "Notaire", commune: "Cocody", quartier: "Riviera", phone: "+225 27 22 46 78 90", mobile: "+225 07 88 99 00 11", email: "etude.kouame@notaire.ci", rating: 4.9, reviews: 29, specialites: ["Vente immobilière", "Acte authentique", "Succession"], bio: "Étude notariale pour sécuriser vos transactions immobilières." },
    { id: "p9", name: "Ménage & Conciergerie ABJ", metier: "Conciergerie / Ménage", commune: "Marcory", quartier: "Zone 4", phone: "+225 27 21 55 33 44", mobile: "+225 01 23 34 45 56", email: "conciergerie.abj@gmail.com", rating: 4.1, reviews: 42, specialites: ["Ménage", "Garde meubles", "Entretien locatif"], bio: "Conciergerie pour biens locatifs et résidences." },
    { id: "p10", name: "Déménage Pro", metier: "Déménagement", commune: "Adjamé", quartier: "Adjamé Marché", phone: "+225 27 20 31 99 88", mobile: "+225 05 77 88 99 00", email: "demenagepro@gmail.com", rating: 4.0, reviews: 33, specialites: ["Déménagement", "Transport", "Emballage"], bio: "Déménagement et transport de meubles à Abidjan." },
    { id: "p11", name: "Toiture Elite", metier: "Couvreur", commune: "Koumassi", quartier: "Socotri", phone: "+225 27 25 44 55 66", mobile: "+225 07 44 55 66 77", email: "toiture.elite@gmail.com", rating: 4.3, reviews: 28, specialites: ["Toiture", "Zinc", "Réparation"], bio: "Couverture et réparation de toitures." },
    { id: "p12", name: "Clôture & Fer Forgé ABJ", metier: "Ferronnier / Clôture", commune: "Anyama", quartier: "Anyama Centre", phone: "+225 27 26 31 77 88", mobile: "+225 01 11 22 33 44", email: "ferforge.abj@yahoo.fr", rating: 4.2, reviews: 24, specialites: ["Clôture", "Portail", "Fer forgé"], bio: "Fabrication de clôtures et portails métalliques." },
    { id: "p13", name: "Diagnostiqueur Immo CI", metier: "Expert / Diagnostic", commune: "Cocody", quartier: "Riviera Golf", phone: "+225 27 22 47 11 22", mobile: "+225 05 99 88 77 66", email: "diag.immo@gmail.com", rating: 4.5, reviews: 31, specialites: ["Diagnostic technique", "Visite", "Conseil achat"], bio: "Expert pour le diagnostic et l'accompagnement à l'achat." },
    { id: "p14", name: "Serrurerie Sécurité+", metier: "Serrurier", commune: "Plateau", quartier: "Centre", phone: "+225 27 20 22 33 44", mobile: "+225 07 33 44 55 66", email: "serurite.plus@gmail.com", rating: 4.4, reviews: 36, specialites: ["Serrure", "Portes", "Dépannage"], bio: "Serrurerie et sécurisation des accès." },
    { id: "p15", name: "Paysage & Jardin ABJ", metier: "Paysagiste", commune: "Cocody", quartier: "Riviera 2", phone: "+225 27 22 43 66 77", mobile: "+225 05 00 11 22 33", email: "paysage.abj@gmail.com", rating: 4.3, reviews: 22, specialites: ["Aménagement jardin", "Clôture verte", "Arrosage"], bio: "Aménagement paysager des extérieurs." },
    { id: "p16", name: "Déménage Pro Abidjan", metier: "Déménagement", commune: "Adjamé", quartier: "Adjamé Marché", phone: "+225 27 20 31 99 88", mobile: "+225 05 77 88 99 00", email: "demenagepro.abj@gmail.com", rating: 4.2, reviews: 41, specialites: ["Déménagement complet", "Emballage", "Stockage"], bio: "Déménagement résidentiel et de bureaux dans tout Abidjan." },
    { id: "p17", name: "Espace Vert & Jardinage CI", metier: "Jardinage / Espaces verts", commune: "Bingerville", quartier: "Bingerville Centre", phone: "+225 27 27 12 34 56", mobile: "+225 07 12 34 56 78", email: "espacevert.ci@gmail.com", rating: 4.4, reviews: 33, specialites: ["Entretien jardin", "Tonte", "Plantation", "Espaces verts"], bio: "Entretien et création d'espaces verts pour maisons et immeubles." },
    { id: "p18", name: "Déco Intérieure ABJ", metier: "Décorateur d'intérieur", commune: "Cocody", quartier: "Riviera Golf", phone: "+225 27 22 47 88 99", mobile: "+225 05 88 99 00 11", email: "deco.interieur.abj@gmail.com", rating: 4.7, reviews: 38, specialites: ["Aménagement intérieur", "Décoration", "Conseil couleurs", "Mobilier"], bio: "Décoratrice d'intérieur pour appartements et villas." },
    { id: "p19", name: "Vert & Fleuri", metier: "Jardinage / Espaces verts", commune: "Marcory", quartier: "Bietry", phone: "+225 27 23 55 44 55", mobile: "+225 07 66 77 88 99", email: "vertfleuri@gmail.com", rating: 4.1, reviews: 19, specialites: ["Plantation", "Arrosage automatique", "Bassins"], bio: "Création de jardins fleuris et bassins." },
    { id: "p20", name: "Home Décoration CI", metier: "Décorateur d'intérieur", commune: "Plateau", quartier: "Centre", phone: "+225 27 20 22 99 88", mobile: "+225 05 33 44 55 66", email: "home.decoration.ci@gmail.com", rating: 4.5, reviews: 27, specialites: ["Home staging", "Réagencement", "Luminaires"], bio: "Home staging et décoration pour mise en valeur de biens." }
  ];
  const properties = [
    { id: "pr1", ownerId: "u1", title: "Villa 3 chambres avec jardin — Riviera 2", type: "location", commune: "Cocody", quartier: "Riviera 2", rooms: 3, surface: 180, price: 450000, furnished: true, description: "Belle villa meublée, salon, cuisine équipée, jardin paysager et garage. Calme et sécurisé.", quartierInfo: "Quartier résidentiel prisé, sécurisé, proche des commerces de la Riviera et de l'autoroute. Idéal familles.", createdAt: now - 1000 * 60 * 60 * 6 },
    { id: "pr2", ownerId: "u1", title: "Appartement 2 chambres meublé — Angré", type: "location", commune: "Cocody", quartier: "Angré", rooms: 2, surface: 95, price: 220000, furnished: true, description: "Appartement lumineux au 2e étage, proche commodités, eau et électricité inclus.", quartierInfo: "Angré est un quartier dynamique avec marchés, restaurants et bonne desserte de transport. Proche du 2e pont.", createdAt: now - 1000 * 60 * 60 * 20 },
    { id: "pr3", ownerId: "u2", title: "Maison à vendre — Bietry", type: "vente", commune: "Marcory", quartier: "Bietry", rooms: 4, surface: 240, price: 95000000, furnished: false, description: "Maison individuelle avec 4 chambres, 3 salles de bain, double salon et cour. Titre foncier disponible.", quartierInfo: "Bietry est un quartier coté et animé, proche du Bd de Marseille, avec commerces, banques et vie nocturne.", createdAt: now - 1000 * 60 * 60 * 40 },
    { id: "pr4", ownerId: "u2", title: "Studio meublé étudiant — Plateau", type: "location", commune: "Plateau", quartier: "Centre", rooms: 1, surface: 32, price: 90000, furnished: true, description: "Studio meublé idéal étudiant/young pro, proche transport et bureaux.", quartierInfo: "Le Plateau est le centre des affaires d'Abidjan : banques, administrations, proche de la gare et des transports en commun.", createdAt: now - 1000 * 60 * 60 * 60 },
    { id: "pr5", ownerId: "u3", title: "Maison 3 chambres à louer — Yopougon Niangon", type: "location", commune: "Yopougon", quartier: "Niangon", rooms: 3, surface: 140, price: 160000, furnished: false, description: "Maison familiale avec cour, proche école et marché. Disponible immédiatement.", quartierInfo: "Niangon est un quartier populaire et familial de l'Ouest, avec écoles, marchés et bonne desserte en gbaka.", createdAt: now - 1000 * 60 * 60 * 4 },
    { id: "pr6", ownerId: "u3", title: "Terrain viabilisé à vendre — Anyama", type: "vente", commune: "Anyama", quartier: "Anyama Centre", rooms: 0, surface: 600, price: 15000000, furnished: false, description: "Terrain de 600 m², viabilisé, titre foncier, quartier calme et en expansion.", quartierInfo: "Anyama est une commune en forte croissance au nord d'Abidjan, terrain abordables et cadre calme.", createdAt: now - 1000 * 60 * 60 * 90 }
  ];
  return { users, listings, agencies, pros, properties, messages: [], contacts: [] };
}

let db = load();

function load() {
  try {
    if (fs.existsSync(DATA_FILE)) return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch (e) { /* ignore */ }
  const s = seed();
  fs.writeFileSync(DATA_FILE, JSON.stringify(s, null, 2));
  return s;
}

function persist() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}

function uid(prefix) { return prefix + crypto.randomBytes(6).toString("hex"); }

/* ---------- Helpers HTTP ---------- */
function send(res, code, obj) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => (data += c));
    req.on("end", () => {
      try { resolve(data ? JSON.parse(data) : {}); }
      catch (e) { resolve({}); }
    });
  });
}
function getToken(req) {
  const h = req.headers["authorization"] || "";
  return h.startsWith("Bearer ") ? h.slice(7) : null;
}
function getUserByToken(token) {
  if (!token) return null;
  return db.users.find((u) => u.token === token) || null;
}

/* ---------- API routes ---------- */
async function handleApi(req, res, url) {
  const parts = url.pathname.split("/").filter(Boolean); // ['api', ...]
  const seg = parts.slice(1); // after 'api'
  const method = req.method;

  // GET /api/state  -> données publiques (sans mots de passe)
  if (method === "GET" && seg[0] === "state") {
    const safe = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, company: u.company, phone: u.phone, city: u.city, rating: u.rating, createdAt: u.createdAt });
    return send(res, 200, {
      users: db.users.map(safe),
      listings: db.listings,
      agencies: db.agencies,
      pros: db.pros,
      properties: db.properties,
      publicMessages: db.messages.slice(-20)
    });
  }

  // POST /api/register
  if (method === "POST" && seg[0] === "register") {
    const d = await readBody(req);
    if (db.users.some((u) => u.email.toLowerCase() === (d.email || "").toLowerCase()))
      return send(res, 400, { error: "Cet email est déjà utilisé." });
    const user = {
      id: uid("u"), name: d.name, email: d.email, password: d.password,
      role: d.role || "client", company: d.company || "", phone: d.phone || "", city: d.city || "",
      rating: 0, createdAt: Date.now(), token: uid("tok_")
    };
    db.users.push(user);
    persist();
    const { password, token, ...pub } = user;
    return send(res, 200, { user: pub });
  }

  // POST /api/login
  if (method === "POST" && seg[0] === "login") {
    const d = await readBody(req);
    const user = db.users.find((u) => u.email.toLowerCase() === (d.email || "").toLowerCase());
    if (!user || user.password !== d.password) return send(res, 401, { error: "Email ou mot de passe incorrect." });
    user.token = uid("tok_");
    persist();
    const { password, token, ...pub } = user;
    return send(res, 200, { user: pub, token });
  }

  // POST /api/logout
  if (method === "POST" && seg[0] === "logout") {
    const user = getUserByToken(getToken(req));
    if (user) { user.token = null; persist(); }
    return send(res, 200, { ok: true });
  }

  // Les routes suivantes nécessitent un token
  const user = getUserByToken(getToken(req));
  if (!user) return send(res, 401, { error: "Non authentifié." });

  // POST /api/listings
  if (method === "POST" && seg[0] === "listings") {
    const d = await readBody(req);
    const item = { id: uid("l"), ownerId: user.id, title: d.title, category: d.category, type: d.type, city: d.city, price: Number(d.price) || 0, unit: d.unit || "intervention", rating: 0, reviews: 0, description: d.description, createdAt: Date.now() };
    db.listings.unshift(item); persist();
    return send(res, 200, { listing: item });
  }

  // POST /api/properties
  if (method === "POST" && seg[0] === "properties") {
    const d = await readBody(req);
    const item = { id: uid("pr"), ownerId: user.id, title: d.title, type: d.type, commune: d.commune, quartier: d.quartier || "", rooms: Number(d.rooms) || 0, surface: Number(d.surface) || 0, price: Number(d.price) || 0, furnished: !!d.furnished, description: d.description, quartierInfo: d.quartierInfo || "", createdAt: Date.now() };
    db.properties.unshift(item); persist();
    return send(res, 200, { property: item });
  }

  // DELETE /api/listings/:id  et /api/properties/:id
  if ((method === "DELETE") && (seg[0] === "listings" || seg[0] === "properties") && seg[1]) {
    const key = seg[0];
    const id = seg[1];
    const item = db[key].find((x) => x.id === id);
    if (!item) return send(res, 404, { error: "Introuvable." });
    if (item.ownerId !== user.id && user.role !== "pro") return send(res, 403, { error: "Non autorisé." });
    db[key] = db[key].filter((x) => x.id !== id); persist();
    return send(res, 200, { ok: true });
  }

  // POST /api/contact  -> envoie un message de mise en relation (stocké côté serveur)
  if (method === "POST" && seg[0] === "contact") {
    const d = await readBody(req);
    const contact = { id: uid("c"), fromId: user.id, fromName: user.name, toType: d.toType, toId: d.toId, message: d.message, createdAt: Date.now() };
    db.contacts.push(contact); persist();
    return send(res, 200, { ok: true, contact });
  }

  // POST /api/message -> message de l'assistant IA (historique partagé optionnel)
  if (method === "POST" && seg[0] === "message") {
    const d = await readBody(req);
    const msg = { role: d.role, text: d.text, ts: Date.now() };
    db.messages.push(msg);
    if (db.messages.length > 200) db.messages = db.messages.slice(-200);
    persist();
    return send(res, 200, { ok: true });
  }

  return send(res, 404, { error: "Route inconnue" });
}

/* ---------- Static server ---------- */
function serveStatic(req, res) {
  let urlPath = decodeURIComponent(req.url.split("?")[0]);
  if (urlPath === "/") urlPath = "/index.html";
  const filePath = path.join(ROOT, path.normalize(urlPath));
  if (!filePath.startsWith(ROOT)) { res.writeHead(403); res.end("Forbidden"); return; }
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); res.end("404 Not Found"); return; }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  if (req.url.startsWith("/api/")) {
    handleApi(req, res, new URL(req.url, "http://localhost")).catch(() => send(res, 500, { error: "Erreur serveur" }));
  } else {
    serveStatic(req, res);
  }
});

server.listen(PORT, () => {
  console.log("N'ZASSA IMMO → http://localhost:" + PORT);
});
