"use strict";
// Entraînement libre : séries de 10 questions tirées au hasard dans la banque du QG.
// Records personnels et erreurs à revoir gardés uniquement sur l'appareil (codes de questions, scores, durées).

const CLE_ENTRAINEMENT = "qg_entrainement_v1";
const TAILLE_SERIE = 10;

function lireEntrainement() {
  let e = null;
  try { e = JSON.parse(localStorage.getItem(CLE_ENTRAINEMENT) || "null"); } catch (x) { e = null; }
  const ok = e && typeof e === "object";
  const code = c => typeof c === "string" && /^[A-Z0-9-]{2,12}$/.test(c);
  const records = {};
  if (ok && e.records && typeof e.records === "object") {
    Object.keys(e.records).forEach(k => {
      const r = e.records[k];
      if (/^[a-z0-9-]{1,20}$/.test(k) && r && Number.isInteger(r.score) && Number.isInteger(r.temps)) records[k] = { score: r.score, total: Number.isInteger(r.total) && r.total > 0 ? r.total : TAILLE_SERIE, temps: r.temps, date: String(r.date || "").slice(0, 10) };
    });
  }
  return {
    records,
    series: ok && Number.isInteger(e.series) ? e.series : 0,
    parfaites: ok && Number.isInteger(e.parfaites) ? e.parfaites : 0,
    erreurs: ok && Array.isArray(e.erreurs) ? e.erreurs.filter(code).slice(-100) : []
  };
}
function ecrireEntrainement(e) {
  try { localStorage.setItem(CLE_ENTRAINEMENT, JSON.stringify(e)); } catch (x) { /* navigation privée : tant pis */ }
}
function melanger(t) {
  const a = t.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function duree(s) { const m = Math.floor(s / 60), r = s % 60; return (m ? m + " min " : "") + String(r).padStart(m ? 2 : 1, "0") + " s"; }

async function initEntrainement() {
  const zone = document.getElementById("ent-zone");
  let c;
  try { c = await contenus(); }
  catch (e) { zone.replaceChildren(el("p", "vide", "Impossible de charger les questions pour le moment. Réessaie plus tard.")); return; }

  const titreParcours = {};
  c.parcours.forEach(p => { titreParcours[p.ID_Parcours] = p.Ordre + ". " + p.Titre; });
  const parcoursDe = id => { const m = c.modules.filter(x => x.ID_Module === id)[0]; return m ? m.ID_Parcours : null; };

  // Les « thèmes » de séries.
  function themes() {
    const etat = lireEtat(), ent = lireEntrainement();
    const appris = new Set(Object.keys(etat.modules).concat(Object.keys(etat.mf)));
    const liste = [
      { id: "appris", nom: "Ce que j’ai déjà appris", desc: "Modules et Missions Flash que tu as validés.", qs: c.quiz.filter(q => appris.has(q.ID_Module)) },
      { id: "erreurs", nom: "Revoir mes erreurs", desc: "Les questions ratées lors de tes séries précédentes.", qs: c.quiz.filter(q => ent.erreurs.indexOf(q.ID_Question) >= 0) },
      { id: "tout", nom: "Tout le QG", desc: "Les " + c.quiz.length + " questions, tous parcours et missions confondus.", qs: c.quiz }
    ];
    c.parcours.forEach(p => liste.push({ id: p.ID_Parcours.toLowerCase(), nom: "Parcours " + titreParcours[p.ID_Parcours], desc: p.Description, qs: c.quiz.filter(q => parcoursDe(q.ID_Module) === p.ID_Parcours) }));
    liste.push({ id: "flash", nom: "Missions Flash", desc: "Les questions des Missions Flash Voir, Écouter, Agir et Protéger.", qs: c.quiz.filter(q => /^QF-/.test(q.ID_Question)) });
    return liste;
  }

  function accueil(message) {
    const ent = lireEntrainement();
    const frag = document.createDocumentFragment();
    if (message) frag.append(message);
    const stats = el("div", "stats");
    const meilleur = Object.values(ent.records).reduce((m, r) => Math.max(m, Math.round(100 * r.score / r.total)), 0);
    [[String(ent.series), "Séries"], [String(ent.parfaites), "Séries parfaites"], [ent.series ? meilleur + " %" : "—", "Meilleur score"]].forEach(([v, l]) => {
      const d = el("div"); d.append(el("b", null, v), el("span", null, l)); stats.append(d);
    });
    frag.append(stats);
    const ul = el("ul", "ent-themes");
    themes().forEach(t => {
      const li = el("li");
      const b = el("button", "ent-theme");
      b.type = "button";
      const rec = ent.records[t.id];
      b.append(el("strong", null, t.nom), el("span", null, t.desc));
      b.append(el("span", "ent-meta", t.qs.length + " question" + (t.qs.length > 1 ? "s" : "") + (rec ? " · record : " + rec.score + "/" + rec.total + " en " + duree(rec.temps) : "")));
      if (t.qs.length < 3) { b.disabled = true; b.append(el("span", "ent-meta", t.id === "erreurs" ? "Aucune erreur à revoir. Bravo !" : "Valide d’abord quelques modules.")); }
      b.addEventListener("click", () => serie(t));
      li.append(b);
      ul.append(li);
    });
    frag.append(el("h2", null, "Choisis une série"), ul);
    zone.replaceChildren(frag);
    window.scrollTo(0, 0);
  }

  function serie(theme) {
    const questions = melanger(theme.qs).slice(0, TAILLE_SERIE);
    let i = 0, bonnes = 0;
    const ratees = [], reussies = [];
    const debut = Date.now();
    const tete = el("div", "ent-tete");
    const compteur = el("strong");
    const chrono = el("span", "ent-chrono");
    const jauge = el("div", "jauge"); const rempli = el("span"); jauge.append(rempli);
    tete.append(compteur, chrono);
    const carte = el("div", "ent-carte");
    const quitter = el("button", "install-non", "Arrêter la série"); quitter.type = "button";
    quitter.addEventListener("click", () => { clearInterval(minuteur); accueil(); });
    zone.replaceChildren(el("h2", null, theme.nom), tete, jauge, carte, quitter);
    const minuteur = setInterval(() => { chrono.textContent = "⏱ " + duree(Math.round((Date.now() - debut) / 1000)); }, 1000);
    chrono.textContent = "⏱ 0 s";

    function poser() {
      const q = questions[i];
      compteur.textContent = "Question " + (i + 1) + " / " + questions.length;
      rempli.style.width = Math.round(100 * i / questions.length) + "%";
      const fs = el("fieldset", "quiz-q");
      fs.append(el("legend", null, q.Question));
      // Les choix sont mélangés à chaque fois : on retient la réponse, pas la lettre.
      melanger(["A", "B", "C"]).forEach(l => {
        const b = el("button", "btn-choix", q["Choix_" + l]);
        b.type = "button";
        b.addEventListener("click", () => repondre(l, b, fs));
        fs.append(b);
      });
      const ou = parcoursDe(q.ID_Module);
      if (ou) fs.append(el("p", "discret", "Parcours " + titreParcours[ou]));
      carte.replaceChildren(fs);
      fs.querySelector("button").focus();
    }

    function repondre(l, bouton, fs) {
      const q = questions[i];
      const juste = l === q.Bonne_Reponse;
      fs.querySelectorAll(".btn-choix").forEach(b => { b.disabled = true; if (b.textContent === q["Choix_" + q.Bonne_Reponse]) b.classList.add("bonne"); });
      bouton.classList.add(juste ? "bonne" : "mauvaise");
      fs.classList.add(juste ? "juste" : "faux");
      if (juste) { bonnes++; reussies.push(q.ID_Question); } else ratees.push(q.ID_Question);
      const retour = el("p", "quiz-retour", (juste ? "✔ Bonne réponse. " : "✘ Pas tout à fait. ") + q.Explication);
      retour.setAttribute("role", "status");
      const suite = el("button", "btn", i + 1 < questions.length ? "Question suivante" : "Voir mon résultat");
      suite.type = "button";
      suite.addEventListener("click", () => { i++; if (i < questions.length) poser(); else fin(); });
      fs.append(retour, suite);
      suite.focus();
    }

    function fin() {
      clearInterval(minuteur);
      const temps = Math.round((Date.now() - debut) / 1000);
      const ent = lireEntrainement();
      ent.series++;
      if (bonnes === questions.length) ent.parfaites++;
      ent.erreurs = ent.erreurs.filter(x => reussies.indexOf(x) < 0);
      ratees.forEach(x => { if (ent.erreurs.indexOf(x) < 0) ent.erreurs.push(x); });
      ent.erreurs = ent.erreurs.slice(-100);
      const ancien = ent.records[theme.id];
      const taux = bonnes / questions.length, tauxAncien = ancien ? ancien.score / ancien.total : -1;
      const record = !ancien || taux > tauxAncien || (taux === tauxAncien && temps < ancien.temps);
      if (record) ent.records[theme.id] = { score: bonnes, total: questions.length, temps, date: aujourdhui() };
      ecrireEntrainement(ent);

      const bilan = el("div", "bloc ent-bilan");
      bilan.append(el("p", "ent-score", bonnes + " / " + questions.length));
      bilan.append(el("p", null, bonnes === questions.length ? "Série parfaite ! Tu maîtrises ce thème." :
        bonnes >= questions.length * 0.7 ? "Très bien ! Encore un petit effort pour la série parfaite." :
        bonnes >= questions.length * 0.4 ? "C’est un bon début. Relis les explications et retente ta chance." :
        "Ce thème mérite une relecture : les modules et la FAQ sont là pour ça."));
      bilan.append(el("p", "discret", "Temps : " + duree(temps) + (record ? " · 🏆 Nouveau record personnel !" : " · Ton record : " + ancien.score + "/" + ancien.total + " en " + duree(ancien.temps))));
      if (ratees.length) bilan.append(el("p", "discret", ratees.length + " question" + (ratees.length > 1 ? "s" : "") + " ajoutée" + (ratees.length > 1 ? "s" : "") + " à « Revoir mes erreurs »."));
      const encore = el("button", "btn", "Rejouer ce thème"); encore.type = "button";
      encore.addEventListener("click", () => serie(themes().filter(t => t.id === theme.id)[0] || theme));
      const autre = el("button", "btn btn-pdf", "Choisir un autre thème"); autre.type = "button";
      autre.addEventListener("click", () => accueil());
      bilan.append(encore, autre);
      zone.replaceChildren(el("h2", null, theme.nom), bilan);
      window.scrollTo(0, 0);
    }
    poser();
  }

  accueil();
}
