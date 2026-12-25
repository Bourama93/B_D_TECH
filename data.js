// B_D_Tech – Données partagées : accès à Supabase (REST) et contenus par défaut.
// Chargé par index.html, admin.html et espace-client.html, après config.js.

// Étapes possibles d’une commande, dans l’ordre d’avancement
var STATUTS = ["Reçue", "En cours", "Livrée"];

// COUCHE RÉSEAU : envoie les requêtes à Supabase (avec le jeton administrateur si connecté)
var API = {
  // Jeton de connexion de l’administrateur, gardé le temps de la session
  tok: function () { try { return sessionStorage.getItem("bdtech_tok"); } catch (e) { return null; } },
  // Requête générique vers l’API REST de Supabase
  call: function (path, o) {
    o = o || {};
    var h = { apikey: CFG2.anonKey, "Content-Type": "application/json", Authorization: "Bearer " + ((!o.anon && API.tok()) || CFG2.anonKey) };
    if (o.prefer) h.Prefer = o.prefer;
    return fetch(CFG2.url + path, { method: o.method || "GET", headers: h, body: o.body ? JSON.stringify(o.body) : undefined })
      .then(function (r) {
        if (!r.ok) return r.text().then(function (t) { throw new Error(r.status + " " + t); });
        return r.text().then(function (t) { return t ? JSON.parse(t) : null; });
      });
  }
};

// FONCTIONS MÉTIER : connexion, contenus du site et commandes
var DB = {
  // Vrai si config.js a bien été rempli
  configured: function () { return /^https:\/\//.test(CFG2.url) && CFG2.url.indexOf("VOTRE") < 0 && CFG2.anonKey.length > 40; },
  // Connexion de l’administrateur (Supabase Auth)
  login: function (email, pw) {
    return fetch(CFG2.url + "/auth/v1/token?grant_type=password", { method: "POST", headers: { apikey: CFG2.anonKey, "Content-Type": "application/json" }, body: JSON.stringify({ email: email, password: pw }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (!d.access_token) throw new Error("login"); try { sessionStorage.setItem("bdtech_tok", d.access_token); } catch (e) {} });
  },
  // Lit les services et réalisations (accès public)
  content: function () {
    return API.call("/rest/v1/content?select=key,data", { anon: true }).then(function (rows) { var c = {}; rows.forEach(function (r) { c[r.key] = r.data; }); return c; });
  },
  // Enregistre les contenus (réservé à l’administrateur)
  saveContent: function (c) { return API.call("/rest/v1/content", { method: "POST", prefer: "resolution=merge-duplicates", body: [{ key: "services", data: c.services }, { key: "projets", data: c.projets }] }); },
  // Liste des commandes (administrateur)
  orders: function () { return API.call("/rest/v1/orders?select=*&order=created_at.desc"); },
  // Crée une commande
  addOrder: function (o) { return API.call("/rest/v1/orders", { method: "POST", prefer: "return=representation", body: o }); },
  // Change le statut d’une commande
  setStatus: function (id, s) { return API.call("/rest/v1/orders?id=eq." + id, { method: "PATCH", body: { statut: s } }); },
  // Supprime une commande
  delOrder: function (id) { return API.call("/rest/v1/orders?id=eq." + id, { method: "DELETE" }); },
  // Commandes d’un client à partir de son code (fonction SQL get_orders)
  byCode: function (k) { return API.call("/rest/v1/rpc/get_orders", { method: "POST", body: { p_code: k }, anon: true }); }
};

// Date au format français, par exemple 23/11/2026
function fdate(s) { return new Date(s).toLocaleDateString("fr-FR"); }

// Contenus affichés tant que rien n’est enregistré dans la base
var DEFAULTS = {
  services: [
    { t: "Développement de sites web", d: "Sites vitrines, plateformes web et sites professionnels." },
    { t: "Applications mobiles", d: "Applications Android et solutions mobiles." },
    { t: "Création de logiciels", d: "Logiciels de gestion, outils métiers et applications personnalisées." },
    { t: "Solutions SaaS", d: "Applications accessibles en ligne et logiciels par abonnement." },
    { t: "Maintenance informatique", d: "Diagnostic, dépannage, installation et entretien informatique." },
    { t: "Conseil numérique", d: "Accompagnement des organisations dans leurs choix technologiques." }
  ],
  projets: [
    { t: "Vexaplay", d: "Application développée par B_D_Tech.", img: "images/vexaplay.jpg" },
    { t: "Bamagest", d: "Logiciel de gestion conçu pour simplifier le suivi quotidien de l’activité.", img: "images/bamagest.jpg" },
    { t: "Gestion scolaire", d: "Logiciel de gestion d’établissements scolaires : élèves, classes, notes et suivi administratif.", img: "images/gestion-scolaire.jpg" }
  ]
};

// Raccourcis DOM : $ sélectionne un élément, el en crée un
function $(s) { return document.querySelector(s); }
function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }
