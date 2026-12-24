// B_D_Tech – Logique de l’espace client (espace-client.html)

// Recherche et affiche les commandes correspondant au code saisi
function voir() {
  var k = $("#code").value.trim(), box = $("#res"); box.textContent = "";
  if (!k) return;
  if (!DB.configured()) { box.append(el("p", "muted", "Le service n’est pas encore configuré.")); return; }
  DB.byCode(k).then(function (list) {
    if (!list.length) { box.append(el("p", "muted", "Aucune commande trouvée pour ce code. Vérifiez-le ou contactez-nous.")); return; }
    list.forEach(function (o) {
      var c = el("div", "info"), st = el("div", "steps"), n = STATUTS.indexOf(o.statut);
      c.style.marginBottom = "1rem";
      STATUTS.forEach(function (s, i) { st.append(el("i", i <= n ? "on" : "")); });
      c.append(el("h3", "", o.service), el("p", "", "Commande du " + fdate(o.created_at)), st, el("span", "badge", o.statut));
      box.append(c);
    });
  }).catch(function () { box.append(el("p", "muted", "Service momentanément indisponible. Réessayez plus tard.")); });
}
// Déclenchement : bouton ou touche Entrée
$("#go").onclick = voir;
$("#code").onkeydown = function (e) { if (e.key === "Enter") voir(); };
