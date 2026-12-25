// B_D_Tech – Comportement du site : coordonnées, thème, formulaire, contenus dynamiques, menu mobile et animations

// À personnaliser : numéro WhatsApp (format international, sans « + »), e-mail, téléphone.
var CFG = { wa: "22393016212", mail: "diakitebourama561@gmail.com", tel: "+223 93 01 62 12" };
// Lien WhatsApp avec un message prérempli
var waUrl = "https://wa.me/" + CFG.wa + "?text=" + encodeURIComponent("Bonjour, je vous contacte depuis votre site.");
// Injecte les coordonnées dans la page (liens WhatsApp, e-mail et téléphone)
document.querySelectorAll("[data-wa]").forEach(function (a) { a.href = waUrl; a.target = "_blank"; a.rel = "noopener"; });
document.querySelectorAll("[data-mail]").forEach(function (a) { a.href = "mailto:" + CFG.mail; a.textContent = CFG.mail; });
document.querySelectorAll("[data-tel]").forEach(function (s) { s.textContent = CFG.tel; s.href = "tel:" + CFG.tel.replace(/\s/g, ""); });

// Bouton de bascule thème clair / sombre
document.getElementById("theme").addEventListener("click", function () {
  var r = document.documentElement;
  var dark = r.dataset.theme ? r.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  r.dataset.theme = dark ? "light" : "dark";
});

// Formulaire de contact : vérification des champs puis ouverture de la messagerie
document.getElementById("form").addEventListener("submit", function (e) {
  e.preventDefault();
  var f = e.target, ok = document.getElementById("ok");
  if (!f.nom.value.trim() || !f.email.validity.valid || !f.message.value.trim()) {
    ok.textContent = "Renseignez votre nom, un e-mail valide et votre message.";
    return;
  }
  var body = f.message.value + "\n\n" + f.nom.value + " (" + f.email.value + ")";
  ok.textContent = "Votre application de messagerie va s’ouvrir pour finaliser l’envoi.";
  location.href = "mailto:" + CFG.mail + "?subject=" + encodeURIComponent("Demande depuis le site") + "&body=" + encodeURIComponent(body);
});

// V2 : contenus gérés depuis l’administration (Supabase).
(function () {
  if (!DB.configured()) return;
  // Remplace le contenu d’une liste (services ou réalisations) par celui de la base
  function fill(sel, items, make) {
    var box = document.querySelector(sel);
    if (!box || !items || !items.length) return;
    box.textContent = "";
    items.forEach(function (x, i) { if (x.t) box.append(make(x, i)); });
  }
  // Charge les contenus enregistrés et reconstruit les sections
  DB.content().then(function (c) {
    fill(".svc", c.services, function (x) { var a = el("article"); a.append(el("h3", "", x.t), el("p", "", x.d)); return a; });
    fill(".proj", c.projets, function (x, i) {
      var card = el("div", "card"), body = el("div");
      body.append(el("h3", "", x.t), el("p", "", x.d));
      var th = el("div", "thumb t" + (i % 3 + 1));
      th.append(el("span", "", x.t));
      if (x.img) {
        var im = el("img"); im.src = x.img; im.alt = "Capture d’écran du projet " + x.t; im.loading = "lazy";
        im.onerror = function () { im.remove(); }; th.append(im);
      }
      card.append(th, body);
      return card;
    });
    reveal();
  }).catch(function () {});
})();

// Menu mobile : ouvre ou ferme la navigation, et la referme après un clic sur un lien
(function () {
  var b = document.getElementById("menu"), n = document.getElementById("nav");
  if (!b || !n) return;
  function set(o) { n.classList.toggle("open", o); b.setAttribute("aria-expanded", o); }
  b.addEventListener("click", function () { set(!n.classList.contains("open")); });
  n.addEventListener("click", function (e) { if (e.target.tagName === "A") set(false); });
  // Fermeture avec la touche Échap ou en touchant en dehors de l’en-tête
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") set(false); });
  document.addEventListener("click", function (e) { if (!e.target.closest("header")) set(false); });
})();

// Animations d’apparition au défilement : ajoute .rv aux blocs puis .in quand ils deviennent visibles
function reveal() {
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12 }) : null;
  document.querySelectorAll(".head,.svc article,.card,.two>div,.vals div,.contact>*,.cta-card").forEach(function (n) {
    if (n.classList.contains("rv")) return;
    n.classList.add("rv");
    if (io) io.observe(n); else n.classList.add("in");
  });
}
reveal();

// Effet de lumière qui suit le pointeur sur les cartes (services et réalisations)
document.addEventListener("pointermove", function (e) {
  var c = e.target.closest && e.target.closest(".svc article, .card");
  if (!c) return;
  var r = c.getBoundingClientRect();
  c.style.setProperty("--mx", (e.clientX - r.left) + "px");
  c.style.setProperty("--my", (e.clientY - r.top) + "px");
});

// Barre de progression de lecture : largeur proportionnelle au défilement
(function () {
  var p = document.getElementById("progress");
  if (!p) return;
  function maj() { var d = document.documentElement, m = d.scrollHeight - d.clientHeight; p.style.width = (m > 0 ? d.scrollTop / m * 100 : 0) + "%"; }
  addEventListener("scroll", maj, { passive: true });
  maj();
})();
