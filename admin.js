// B_D_Tech – Logique de la page d’administration (admin.html)

// État local : contenus en cours de modification et commandes chargées depuis le serveur
var content = JSON.parse(JSON.stringify(DEFAULTS)), orders = [];

// --- Utilitaires ---
// Affiche un message dans l’élément indiqué
function say(sel, t) { $(sel).textContent = t; }
// Déconnecte l’administrateur et revient à l’écran de connexion
function logout(m) { try { sessionStorage.removeItem("bdtech_tok"); } catch (e) {} show(false); say("#err", m || ""); }
// Gère les erreurs réseau : session expirée ou serveur injoignable
function fail(sel) {
  return function (e) {
    if (/401|JWT/.test(e.message)) logout("Session expirée, reconnectez-vous.");
    else say(sel, "Erreur : impossible de joindre le serveur.");
  };
}
// Crée un champ (input ou textarea) relié à une donnée
function field(tag, val, ph, on) {
  var f = el(tag); f.value = val; f.placeholder = ph; f.setAttribute("aria-label", ph);
  f.oninput = function () { on(f.value); }; return f;
}
// Crée un bouton secondaire
function btn(txt, fn) { var b = el("button", "btn alt sm", txt); b.type = "button"; b.onclick = fn; return b; }

// --- Affichage ---
// Listes de services et de réalisations avec champs modifiables
function drawLists() {
  ["services", "projets"].forEach(function (k) {
    var box = $("#l-" + k); box.textContent = "";
    content[k].forEach(function (x, i) {
      var r = el("div", "row");
      r.append(field("input", x.t, "Titre", function (v) { x.t = v; }),
               field("textarea", x.d, "Description", function (v) { x.d = v; }),
               btn("Supprimer", function () { content[k].splice(i, 1); drawLists(); }));
      box.append(r);
    });
  });
}
// Remplit la liste déroulante des prestations (formulaire de commande)
function drawSel() {
  var s = $("#o-service"); s.textContent = "";
  content.services.forEach(function (x) { if (x.t) { var o = el("option", "", x.t); o.value = x.t; s.append(o); } });
}
// Affiche les commandes, chacune avec un sélecteur de statut
function drawOrders() {
  var box = $("#l-orders"); box.textContent = "";
  if (!orders.length) box.append(el("p", "muted", "Aucune commande pour le moment."));
  orders.forEach(function (o, i) {
    var r = el("div", "row o"), t = el("div");
    t.append(el("b", "", o.client), el("br"), el("span", "muted", o.code + " · " + o.service + " · " + fdate(o.created_at)));
    var s = el("select"); s.setAttribute("aria-label", "Statut");
    STATUTS.forEach(function (x) { var op = el("option", "", x); op.value = x; s.append(op); });
    s.value = o.statut;
    s.onchange = function () { DB.setStatus(o.id, s.value).then(function () { o.statut = s.value; }).catch(fail("#o-msg")); };
    r.append(t, s, btn("Supprimer", function () {
      DB.delOrder(o.id).then(function () { orders.splice(i, 1); drawOrders(); }).catch(fail("#o-msg"));
    }));
    box.append(r);
  });
}
// Charge contenus et commandes depuis Supabase
function load() {
  DB.content().then(function (c) {
    ["services", "projets"].forEach(function (k) { if (c[k] && c[k].length) content[k] = c[k]; });
    drawLists(); drawSel();
  }).catch(fail("#msg"));
  DB.orders().then(function (o) { orders = o; drawOrders(); }).catch(fail("#o-msg"));
}
// Affiche l’écran de connexion ou le panneau d’administration
function show(ok) {
  $("#login").hidden = ok; $("#panel").hidden = !ok; $("#out").hidden = !ok;
  if (ok) load();
}

// --- Actions ---
// Connexion (bouton ou touche Entrée)
$("#go").onclick = function () {
  if (!DB.configured()) { say("#err", "Renseignez d’abord config.js (voir LISEZMOI.txt)."); return; }
  say("#err", "Connexion…");
  DB.login($("#em").value.trim(), $("#pw").value).then(function () { say("#err", ""); show(true); })
    .catch(function () { say("#err", "E-mail ou mot de passe incorrect."); });
};
$("#pw").onkeydown = function (e) { if (e.key === "Enter") $("#go").click(); };
// Déconnexion
$("#out").onclick = function () { logout(""); };

// Boutons « Ajouter » (service ou réalisation)
document.querySelectorAll("[data-add]").forEach(function (b) {
  b.onclick = function () { content[b.dataset.add].push({ t: "", d: "" }); drawLists(); };
});
// Enregistrement des contenus sur le serveur
$("#save").onclick = function () {
  DB.saveContent(content).then(function () { say("#msg", "Enregistré. Le site est à jour."); }).catch(fail("#msg"));
};
// Navigation entre les onglets
document.querySelectorAll("[data-tab]").forEach(function (b) {
  b.onclick = function () {
    document.querySelectorAll("[data-tab]").forEach(function (x) { x.setAttribute("aria-selected", x === b); });
    ["contenus", "commandes"].forEach(function (id) { $("#" + id).hidden = id !== b.dataset.tab; });
    drawSel();
  };
});
// Création d’une commande
$("#add-order").onclick = function () {
  var c = $("#o-client").value.trim(), k = $("#o-code").value.trim().toUpperCase();
  if (!c || !k) { say("#o-msg", "Renseignez le nom et le code client."); return; }
  DB.addOrder({ client: c, code: k, service: $("#o-service").value, statut: STATUTS[0] }).then(function (res) {
    orders.unshift(res[0]); $("#o-client").value = ""; $("#o-code").value = "";
    say("#o-msg", "Commande créée."); drawOrders();
  }).catch(fail("#o-msg"));
};

// Au chargement : affiche le panneau si une session est déjà ouverte
show(!!API.tok());
