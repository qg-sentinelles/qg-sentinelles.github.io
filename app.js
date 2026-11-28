"use strict";
// Le QG des Sentinelles : version 100 % locale.
// Aucun compte, aucun serveur : les contenus sont des fichiers du site (data/*.json)
// et la progression reste sur l'appareil (voir local.js). Rien n'est envoyé.

const PAGES_SOUS = { entrainement: "parcours", fiches: "parcours" };
const PAGES = [
  { id: "index", href: "index.html", ico: "accueil", nom: "Accueil" },
  { id: "missions", href: "missions.html", ico: "mission", nom: "J’agis" },
  { id: "parcours", href: "parcours.html", ico: "marches", nom: "J’apprends" },
  { id: "faq", href: "faq.html", ico: "bouee", nom: "Aide" },
  { id: "portfolio", href: "portfolio.html", ico: "medaille", nom: "Mon parcours" }
];

// Pictogrammes du menu : dessinés ici, aucun fichier ni police externe.
const ICONES = {
  accueil: ["M3 11l9-8 9 8", "M5 10v10h5v-6h4v6h5V10"],
  mission: ["M13 2L4 14h7l-1 8 9-12h-7z"],
  marches: ["M3 20h18", "M5 20v-5h4v5", "M10 20V9h4v11", "M15 20V4h4v16"],
  bouee: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z", "M5.6 5.6l3.9 3.9", "M14.5 14.5l3.9 3.9", "M18.4 5.6l-3.9 3.9", "M9.5 14.5l-3.9 3.9"],
  alerte: ["M12 3L2 20h20z", "M12 10v4", "M12 17.2v.1"],
  medaille: ["M12 3a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z", "M8.5 13.5L7 22l5-3 5 3-1.5-8.5"]
};
function icone(nom) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  (ICONES[nom] || []).forEach(d => {
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", d);
    svg.append(p);
  });
  return svg;
}

function el(tag, cls, txt) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt !== undefined) e.textContent = txt;
  return e;
}
function ligne(parent, tag, cls, txt) { const e = el(tag, cls, txt); parent.append(e); return e; }
function remplir(id, contenu) { document.getElementById(id).replaceChildren(contenu); }

// Lit un fichier de contenu public du site (data/NOM.json), une seule fois par page.
const FEUILLES = {};
function lireFeuille(nom) {
  if (!FEUILLES[nom]) {
    FEUILLES[nom] = fetch("data/" + nom + ".json").then(r => {
      if (!r.ok) throw new Error("Contenu indisponible");
      return r.json();
    }).then(d => {
      if (!Array.isArray(d)) throw new Error("Données invalides");
      return d;
    }).catch(e => { delete FEUILLES[nom]; throw e; });
  }
  return FEUILLES[nom];
}

function construireCadre() {
  const page = document.body.dataset.page;
  const haut = el("header", "haut");
  haut.append(el("h1", null, "Le QG des Sentinelles"),
              el("p", null, "Ton espace de formation, d’engagement et de progression."));
  const nav = el("nav", "onglets");
  nav.setAttribute("aria-label", "Navigation principale");
  PAGES.forEach(p => {
    const a = el("a");
    a.href = p.href;
    a.append(icone(p.ico), el("span", null, p.nom));
    if (p.id === page || PAGES_SOUS[page] === p.id) a.setAttribute("aria-current", "page");
    nav.append(a);
  });
  document.body.prepend(haut, nav);
  if (page !== "urgence") {
    const sos = el("a", "sos");
    sos.href = "urgence.html";
    sos.setAttribute("aria-label", "Numéros d’urgence et d’écoute");
    sos.append(icone("alerte"), el("span", null, "Urgence"));
    document.body.append(sos);
  }
  const pied = el("footer", "pied");
  const lien = el("a", null, "Mentions légales et confidentialité");
  lien.href = "mentions-legales.html";
  pied.append(lien, document.createTextNode(" · Rien de ce que tu fais ici ne quitte ton appareil."));
  document.body.append(pied);
}

function dateDuJour() { return new Date().toLocaleDateString("fr-FR"); }
function aujourdhui() { return new Date().toLocaleDateString("sv-SE"); } // AAAA-MM-JJ, heure locale
function estIso(d) { return /^\d{4}-\d{2}-\d{2}$/.test(d || ""); }
function enCours(l, debut, fin) {
  const t = aujourdhui();
  return estIso(l[debut]) && estIso(l[fin]) && l[debut] <= t && t <= l[fin];
}
function dateFr(iso) { return estIso(iso) ? iso.split("-").reverse().join("/") : ""; }

// =====================================================================
// PDF : le document est construit dans la page puis imprimé par le navigateur
// (« Enregistrer au format PDF »). Rien n'est envoyé, aucun service extérieur.
// =====================================================================
function zoneImpression() {
  let doc = document.getElementById("doc-impression");
  if (!doc) { doc = el("div", "doc"); doc.id = "doc-impression"; document.body.append(doc); }
  return doc;
}
function imprimer(nomFichier, construire, classe) {
  const doc = zoneImpression();
  doc.replaceChildren();
  doc.className = "doc" + (classe ? " " + classe : "");
  construire(doc);
  const titre = document.title;
  document.title = nomFichier;
  window.addEventListener("afterprint", () => { document.title = titre; }, { once: true });
  window.print();
}
function enteteDoc(doc, titre, sous) {
  ligne(doc, "p", "doc-sur", "🛡️ Le QG des Sentinelles · LP Saint-Bénigne, Pontarlier");
  ligne(doc, "h1", null, titre);
  if (sous) ligne(doc, "p", "doc-note", sous);
}
function piedDoc(doc) {
  ligne(doc, "p", "doc-pied", "Document édité le " + dateDuJour() + " depuis Le QG des Sentinelles. Besoin d’aide : 3018 (harcèlement, gratuit), 119 (enfance en danger), un adulte référent du lycée.");
}
function boutonPdf(libelle, action) {
  const b = el("button", "btn btn-pdf", "📄 " + libelle);
  b.type = "button";
  b.addEventListener("click", action);
  return b;
}
// Paragraphes séparés par des lignes vides.
function paragraphes(doc, texte, cls) {
  String(texte || "").split(/\n\s*\n/).map(t => t.trim()).filter(Boolean).forEach(t => ligne(doc, "p", cls || "doc-texte", t));
}
function nomFichier(t) { return String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60); }

// Un module dans un document : texte, mini-histoire avec tous les choix et leurs retours, liens.
function docModule(doc, m, hist, niveauTitre) {
  if (m.titre) ligne(doc, niveauTitre || "h2", null, m.titre);
  if (m.duree) ligne(doc, "p", "doc-note", "Durée : " + m.duree);
  paragraphes(doc, m.contenu);
  const lignes = String((hist && hist.scenario) || "").split("\n").map(l => l.trim()).filter(Boolean);
  if (lignes.length >= 3) {
    const bloc = ligne(doc, "div", "doc-encadre");
    ligne(bloc, "p", "doc-encadre-titre", "Mini-histoire : que fais-tu ?");
    ligne(bloc, "p", null, lignes[0]);
    const ul = ligne(bloc, "ul");
    lignes.slice(1).forEach(l => {
      const p = l.split("|");
      if (p.length < 3) return;
      const li = ligne(ul, "li");
      li.append(el("strong", null, p[0].trim() + ". " + p[1].trim()), el("br"), el("span", "doc-retour", p.slice(2).join("|").trim()));
    });
  }
  const liens = String((hist && hist.liens) || "").split("\n").map(l => l.trim()).filter(Boolean)
    .map(l => l.split("|")).filter(p => p.length >= 2 && /^https:\/\//.test(p[1].trim()));
  if (liens.length) {
    ligne(doc, "p", "doc-petit-titre", "Pour aller plus loin");
    const ul = ligne(doc, "ul", "doc-liens");
    liens.forEach(p => ligne(ul, "li", null, p[0].trim() + " : " + p[1].trim()));
  }
}

// Bilan de progression et certificat (aucun nom : le certificat a une ligne à remplir à la main).
function imprimerDocument(type, d) {
  if (type === "certificat") {
    imprimer("Certificat-Sentinelle", doc => {
      ligne(doc, "p", "doc-sur", "🛡️ Le QG des Sentinelles");
      ligne(doc, "h1", null, "Certificat Sentinelle");
      ligne(doc, "p", null, "Ce certificat est remis à");
      ligne(doc, "p", "doc-blanc", "");
      ligne(doc, "p", "doc-note", "(nom à écrire à la main)");
      ligne(doc, "p", null, "pour son engagement dans la prévention du harcèlement au lycée et pour avoir validé le parcours de formation des Sentinelles.");
      ligne(doc, "p", "doc-grand", "Niveau atteint : " + d.niveau);
      ligne(doc, "p", null, "Score : " + d.score + " points · " + d.badges.length + " badges");
      ligne(doc, "p", "doc-note", "Édité le " + dateDuJour());
      const sg = ligne(doc, "div", "doc-signature");
      ligne(sg, "span", null, "Signature du référent");
    }, "doc-certificat");
    return;
  }
  imprimer("Bilan-Sentinelle-" + aujourdhui(), doc => {
    enteteDoc(doc, "Mon bilan Sentinelle", "Édité le " + dateDuJour() + (d.debut ? " · progression commencée le " + dateFr(d.debut) : "") + " · document sans nom, généré sur mon appareil");
    const stats = ligne(doc, "div", "doc-stats");
    [["Niveau", d.niveau], ["Score", String(d.score)], ["Badges", String(d.badges.length)]].forEach(([l, v]) => {
      const c = ligne(stats, "div"); ligne(c, "b", null, v); ligne(c, "span", null, l);
    });
    if (d.missionsChoisies.length) ligne(doc, "p", null, "Mes missions : " + d.missionsChoisies.join(", "));
    ligne(doc, "h2", null, "Ma formation");
    const ul2 = ligne(doc, "ul");
    d.parcours.forEach(p => ligne(ul2, "li", null, (p.total && p.faits === p.total ? "✔ " : "") + p.titre + " : " + p.faits + "/" + p.total + " modules"));
    ligne(doc, "h2", null, "Mes actions");
    const ul3 = ligne(doc, "ul");
    const fam = Object.keys(d.missions);
    if (fam.length) fam.forEach(f => ligne(ul3, "li", null, "Missions Flash " + f + " : " + d.missions[f]));
    else ligne(ul3, "li", null, "Aucune Mission Flash pour l’instant.");
    ligne(ul3, "li", null, "Défis relevés : " + d.defis);
    ligne(doc, "h2", null, "Mes badges");
    if (d.badges.length) {
      if (CATALOGUE_BADGES) {
        const rang = ligne(doc, "div", "doc-medailles");
        d.badges.forEach(b => { const info = CATALOGUE_BADGES.filter(x => x.nom === b.nom)[0]; if (info) rang.append(medaille(info, true)); });
      }
      const ul = ligne(doc, "ul");
      d.badges.forEach(b => ligne(ul, "li", null, b.nom + (b.date ? " (" + b.date + ")" : "")));
    } else ligne(doc, "p", null, "Aucun badge pour l’instant.");
    ligne(doc, "h2", null, "Badges remis par les référents");
    ligne(doc, "p", "doc-note", "À compléter par Mme Lentisco ou M. Cordier.");
    for (let i = 0; i < 3; i++) ligne(doc, "p", "doc-ligne-vide", "");
    const sg = ligne(doc, "div", "doc-signature");
    ligne(sg, "span", null, "Vu par le référent, date et signature");
    piedDoc(doc);
  });
}

// =====================================================================
// Compétences psychosociales (CPS) : tableau dans « Mon parcours » et attestation PDF.
// =====================================================================
const ICONE_STATUT = { "acquise": "✔", "en cours": "◐", "à venir": "○" };
function minuscule(t) { return t ? t.charAt(0).toLowerCase() + t.slice(1) : t; }
function dureeFormation(min) { return min >= 60 ? Math.floor(min / 60) + " h " + String(min % 60).padStart(2, "0") : min + " min"; }

function afficherCompetences(zone, k) {
  const frag = document.createDocumentFragment();
  frag.append(el("p", "chapo", "Une compétence est acquise quand tu as validé tous les modules qui la travaillent. " + k.acquises + " compétence" + (k.acquises > 1 ? "s" : "") + " acquise" + (k.acquises > 1 ? "s" : "") + " sur " + k.total + "."));
  const stats = el("div", "stats");
  k.familles.forEach(f => { const d = el("div"); d.append(el("b", null, f.acquises + "/" + f.total), el("span", null, f.nom)); stats.append(d); });
  frag.append(stats);
  k.domaines.forEach(d => {
    const acq = d.comps.filter(c => c.statut === "acquise").length;
    const det = el("details", "cps-domaine");
    det.append(el("summary", null, (acq === d.comps.length ? "✔ " : "") + d.nom + " (" + acq + "/" + d.comps.length + ")"));
    const ul = el("ul", "cps-liste");
    d.comps.forEach(c => {
      const li = el("li", "cps-" + c.statut.replace(" ", "-"));
      const t = el("div");
      t.append(el("strong", null, c.titre), el("span", "cps-etiquette", c.cps + " · " + c.famille.toLowerCase()));
      t.append(el("span", "cps-desc", c.description + " · " + (c.statut === "acquise" ? "acquise le " + dateFr(c.date) : c.statut === "en cours" ? "en cours : " + c.faits + "/" + c.total + " modules" : "à venir")));
      li.append(el("span", "cps-icone", ICONE_STATUT[c.statut]), t);
      li.querySelector(".cps-icone").setAttribute("aria-label", c.statut);
      ul.append(li);
    });
    det.append(ul);
    if (d.pratique !== null) det.append(el("p", "discret", "Mise en pratique : " + d.pratique + " Mission" + (d.pratique > 1 ? "s" : "") + " Flash réalisée" + (d.pratique > 1 ? "s" : "") + "."));
    frag.append(det);
  });
  zone.replaceChildren(frag);
}

function imprimerAttestation(k) {
  imprimer("Attestation-competences-Sentinelle", doc => {
    enteteDoc(doc, "Attestation de compétences psychosociales", "Dispositif Sentinelles · prévention du harcèlement scolaire · année 2026-2027");
    const qui = ligne(doc, "p", "doc-qui");
    qui.append("Délivrée à : ");
    qui.append(el("span", "doc-blanc-ligne", ""));
    ligne(doc, "p", "doc-note", "(nom, prénom et classe à écrire à la main)");
    ligne(doc, "p", null, "Dans le cadre du dispositif des Sentinelles du lycée, l’élève a suivi " + k.modulesFaits + " module" + (k.modulesFaits > 1 ? "s" : "") + " de formation (" + dureeFormation(k.minutes) + "), réalisé " + k.missionsFaites + " Mission" + (k.missionsFaites > 1 ? "s" : "") + " Flash sur le terrain et participé à " + k.defis + " défi" + (k.defis > 1 ? "s" : "") + " collectif" + (k.defis > 1 ? "s" : "") + ". Chaque module est validé par un quiz.");
    const acquises = k.liste.filter(c => c.statut === "acquise");
    ligne(doc, "h2", null, "Compétences acquises (" + acquises.length + " sur " + k.total + ")");
    k.familles.forEach(f => {
      const dansF = acquises.filter(c => c.famille === f.nom);
      if (!dansF.length) return;
      ligne(doc, "h3", null, "Compétences " + f.nom.toLowerCase());
      f.cps.forEach(p => {
        const dansP = dansF.filter(c => c.cps === p.nom);
        if (!dansP.length) return;
        ligne(doc, "p", "doc-petit-titre", p.nom);
        const ul = ligne(doc, "ul");
        dansP.forEach(c => {
          const li = ligne(doc, "li");
          li.append(el("strong", null, c.titre), document.createTextNode(" : " + minuscule(c.description) + " (" + c.domaine.toLowerCase() + ", validée le " + dateFr(c.date) + ")"));
        });
      });
    });
    const enCours = k.liste.filter(c => c.statut === "en cours");
    if (enCours.length) {
      ligne(doc, "h2", null, "Compétences en cours d’acquisition");
      ligne(doc, "p", null, enCours.map(c => c.titre).join(" · ") + ".");
    }
    const bloc = ligne(doc, "section", "doc-groupe");
    ligne(bloc, "h2", null, "Pour un CV, un dossier ou un entretien");
    const ex = ligne(bloc, "div", "doc-encadre");
    ligne(ex, "p", "doc-encadre-titre", "Exemple de ligne de CV");
    ligne(ex, "p", null, "Sentinelle du lycée (2026-2027) : formation à la prévention du harcèlement scolaire (" + dureeFormation(k.minutes) + "), actions de bienveillance et d’entraide au sein de l’établissement.");
    const savoir = acquises.slice(0, 5).map(c => minuscule(c.titre));
    if (savoir.length) {
      ligne(ex, "p", "doc-encadre-titre", "Ce que je sais faire");
      const phrase = savoir.join(", "); ligne(ex, "p", null, phrase.charAt(0).toUpperCase() + phrase.slice(1) + ".");
    }
    ligne(ex, "p", "doc-encadre-titre", "En entretien de stage ou d’orientation (exemple à redire avec tes mots)");
    ligne(ex, "p", null, "« Au lycée, je me suis engagé(e) comme Sentinelle contre le harcèlement. J’ai appris à observer sans juger, à écouter et à savoir quand passer le relais à un adulte. Ça m’a appris à travailler en équipe et à garder mon calme. »");
    ligne(doc, "p", "doc-note", "Les compétences sont classées selon les trois catégories de compétences psychosociales (cognitives, émotionnelles, sociales) retenues par Santé publique France dans son référentiel de 2022.");
    const visa = ligne(doc, "div", "doc-visa");
    const g = ligne(visa, "div"); ligne(g, "p", null, "Visa du référent Sentinelles"); ligne(g, "p", "doc-note", "Date et signature");
    const d = ligne(visa, "div"); ligne(d, "p", null, "Cachet de l’établissement"); ligne(d, "p", "doc-note", "Lycée professionnel Saint-Bénigne, Pontarlier");
    ligne(doc, "p", "doc-note", "Cette attestation est générée par l’élève sur son appareil. Elle n’a de valeur qu’avec le visa du référent.");
    piedDoc(doc);
  });
}

// =====================================================================
// Choix des missions (Voir, Écouter, Agir, Protéger) : gardé sur l'appareil.
// =====================================================================
function choixMissions(apres) {
  const f = el("form", "choix-missions");
  const deja = lireEtat().missions;
  f.append(el("p", "chapo", "Coche la ou les missions que tu as choisies avec les référents. Tu pourras changer plus tard dans « Mon parcours »."));
  const grille = el("div", "puces");
  FAMILLES_MISSION.forEach(m => {
    const lab = el("label", "puce-case");
    const c = el("input"); c.type = "checkbox"; c.value = m; c.checked = deja.indexOf(m) >= 0;
    lab.append(c, el("span", null, m));
    grille.append(lab);
  });
  const ok = el("button", "btn", "Enregistrer mes missions"); ok.type = "submit";
  const retour = el("p", "discret"); retour.setAttribute("role", "status");
  f.append(grille, ok, retour);
  f.addEventListener("submit", ev => {
    ev.preventDefault();
    const liste = [...f.querySelectorAll("input:checked")].map(c => c.value);
    LOCAL.choisirMissions(liste);
    retour.textContent = liste.length ? "C’est noté : " + liste.join(", ") + "." : "Aucune mission choisie pour l’instant.";
    if (apres) apres(liste);
  });
  return f;
}

// Défi du mois : participation déclarée par l'élève, gardée sur l'appareil.
async function blocDefi(zoneId) {
  try {
    const data = await lireFeuille("DEFIS");
    const d = data.filter(l => enCours(l, "Date_Debut", "Date_Fin"))[0];
    if (!d) { remplir(zoneId, el("p", "vide", "Pas de défi en cours.")); return; }
    const c = el("div");
    c.append(el("strong", null, d.Titre), el("p", null, d.Description));
    if (d.Date_Fin) c.append(el("p", "discret", "Jusqu’au " + dateFr(d.Date_Fin) + "."));
    const msg = el("div");
    if (LOCAL.aParticipe(d.ID_Defi)) c.append(el("p", "fait", "✔ Tu as relevé ce défi."));
    else {
      const b = el("button", "btn", "J’ai participé à ce défi"); b.type = "button";
      b.addEventListener("click", async () => {
        const r = await LOCAL.participerDefi(d.ID_Defi);
        if (r.erreur) { msg.replaceChildren(el("p", "alerte", r.erreur)); return; }
        b.replaceWith(el("p", "fait", "✔ Tu as relevé ce défi. Bravo !"));
        annonceBadges(r.nouveauxBadges, msg);
      });
      c.append(b);
    }
    c.append(msg);
    remplir(zoneId, c);
  } catch (e) { remplir(zoneId, el("p", "vide", "Impossible de charger le défi pour le moment.")); }
}

// =====================================================================
// Pages
// =====================================================================
async function initFaq() {
  const zone = document.getElementById("faq-liste");
  const champ = document.getElementById("faq-recherche");
  const choix = document.getElementById("faq-rubrique");
  let data;
  try { data = await lireFeuille("FAQ"); }
  catch (e) { zone.replaceChildren(el("p", "vide", "Impossible de charger l’aide pour le moment. Réessaie plus tard.")); return; }

  [...new Set(data.map(f => f.Rubrique))].forEach(r => {
    const o = el("option", null, r); o.value = r; choix.append(o);
  });

  function afficher() {
    const mot = champ.value.trim().toLowerCase();
    const rub = choix.value;
    const frag = document.createDocumentFragment();
    let courante = "";
    data.filter(f => (!rub || f.Rubrique === rub) && (!mot || (f.Titre + " " + f.Question + " " + (f.Explication || "")).toLowerCase().includes(mot)))
      .forEach(f => {
        if (f.Rubrique !== courante) { courante = f.Rubrique; frag.append(el("h2", "rubrique", courante)); }
        const d = el("details");
        d.append(el("summary", null, f.Titre));
        const c = el("div");
        if (f.Explication) c.append(el("p", "faq-explication", f.Explication));
        [["Je peux", f.Je_Peux], ["J’évite", f.JEvite], ["Je demande de l’aide quand", f.Quand_Demander_Aide], ["À retenir", f.A_Retenir]]
          .forEach(([t, v]) => { if (v) { const p = el("p"); p.append(el("strong", null, t + " : "), document.createTextNode(v)); c.append(p); } });
        d.append(c); frag.append(d);
      });
    if (!frag.childNodes.length) frag.append(el("p", "vide", "Aucun résultat. Essaie un autre mot."));
    zone.replaceChildren(frag);
  }
  champ.addEventListener("input", afficher);
  choix.addEventListener("change", afficher);
  afficher();

  const pdf = document.getElementById("faq-pdf");
  if (pdf) pdf.append(boutonPdf("Télécharger l’aide en PDF", () => imprimer("Aide-QG-Sentinelles", doc => {
    enteteDoc(doc, "Centre d’aide", "Les réponses du QG, à garder sous la main.");
    let courante = "";
    data.forEach(f => {
      if (f.Rubrique !== courante) { courante = f.Rubrique; ligne(doc, "h2", null, courante); }
      ligne(doc, "h3", null, f.Titre);
      if (f.Explication) ligne(doc, "p", null, f.Explication);
      [["Je peux", f.Je_Peux], ["J’évite", f.JEvite], ["Je demande de l’aide quand", f.Quand_Demander_Aide], ["À retenir", f.A_Retenir]]
        .forEach(([t, v]) => { if (v) { const p = ligne(doc, "p"); p.append(el("strong", null, t + " : "), document.createTextNode(v)); } });
    });
    piedDoc(doc);
  })));
}

function initPortfolio() {
  const ID = id => document.getElementById(id);
  const msg = ID("message");
  const dire = t => { msg.textContent = t || ""; msg.hidden = !t; };

  if (!stockageDisponible()) dire("Ton navigateur n’enregistre rien (navigation privée ?). Ta progression sera perdue en fermant la page : pense à télécharger ton bilan PDF avant.");

  async function afficherProfil() {
    try {
      const p = await LOCAL.profil();
      ID("p-niveau").textContent = p.niveau;
      ID("p-score").textContent = p.score;
      ID("p-badges").textContent = p.badges.length;
      await murBadges(ID("liste-badges"), p.badges);
    } catch (e) { dire("Impossible de charger ta progression pour le moment. Réessaie plus tard."); }
  }
  ID("mes-missions").replaceChildren(choixMissions(() => afficherProfil()));

  async function chargerCompetences() {
    try { afficherCompetences(ID("mes-competences"), await LOCAL.competences()); }
    catch (e) { ID("mes-competences").replaceChildren(el("p", "vide", "Impossible de charger tes compétences pour le moment.")); }
  }
  chargerCompetences();
  ID("btn-attestation").addEventListener("click", async () => {
    try {
      const k = await LOCAL.competences();
      if (!k.acquises) { dire("Ton attestation se remplit dès que tu as acquis une première compétence : termine tous les modules d’une compétence dans « J’apprends »."); return; }
      dire("");
      imprimerAttestation(k);
    } catch (e) { dire("Impossible de préparer l’attestation pour le moment."); }
  });

  async function document_(type) {
    try {
      const d = await LOCAL.portfolio();
      await catalogueBadges().catch(() => null);
      if (type === "certificat" && !d.certificat) {
        dire(d.missionsChoisies.length
          ? "Le certificat se débloque quand tu as terminé le socle commun (Découverte, Comprendre le harcèlement, Sentinelle Confirmée) et les parcours de tes missions."
          : "Choisis d’abord tes missions (plus haut), puis termine le socle commun et les parcours de tes missions.");
        return;
      }
      dire("");
      imprimerDocument(type, d);
    } catch (e) { dire("Impossible de préparer le document pour le moment."); }
  }
  ID("btn-portfolio").addEventListener("click", () => document_("portfolio"));
  ID("btn-certificat").addEventListener("click", () => document_("certificat"));

  ID("btn-sauver").addEventListener("click", () => { LOCAL.exporter(); dire("Fichier de sauvegarde téléchargé. Garde-le pour toi : il ne contient ni nom ni réponse, seulement ta progression."); });
  ID("fichier-restaurer").addEventListener("change", async ev => {
    const f = ev.target.files[0];
    ev.target.value = "";
    if (!f) return;
    const r = await LOCAL.importer(f);
    if (r.erreur) { dire(r.erreur); return; }
    dire("Progression restaurée.");
    ID("mes-missions").replaceChildren(choixMissions(() => afficherProfil()));
    await afficherProfil(); chargerCompetences();
  });
  let arme = false;
  const eff = ID("btn-effacer");
  eff.addEventListener("click", async () => {
    if (!arme) { arme = true; eff.textContent = "Confirmer : tout effacer sur cet appareil"; setTimeout(() => { arme = false; eff.textContent = "Tout effacer sur cet appareil"; }, 6000); return; }
    effacerTout();
    arme = false; eff.textContent = "Tout effacer sur cet appareil";
    dire("Toute ta progression a été effacée de cet appareil.");
    ID("mes-missions").replaceChildren(choixMissions(() => afficherProfil()));
    await afficherProfil(); chargerCompetences();
  });

  demanderStockageDurable();
  afficherProfil();
}

async function initMissions() {
  const zone = document.getElementById("flash-liste");
  const msg = document.getElementById("flash-message");
  const dire = t => { msg.textContent = t || ""; msg.hidden = !t; };
  blocDefi("defi-zone");
  async function charger() {
    let r;
    try { r = await LOCAL.missionsSemaine(); }
    catch (e) { zone.replaceChildren(el("p", "vide", "Impossible de charger les missions pour le moment. Réessaie plus tard.")); return; }
    const ul = el("ul", "missions");
    r.missions.forEach(m => {
      const li = el("li");
      const t = el("div");
      t.append(el("strong", null, m.titre), el("span", null, m.famille));
      li.append(t);
      if (m.fait) {
        li.append(el("span", "fait", "✔ Faite"));
      } else {
        if (m.consigne) t.append(el("p", "consigne", m.consigne));
        if (m.duree) t.append(el("span", "duree", "⏱ " + m.duree));
        const zq = el("div", "quiz");
        const b = el("button", "btn", "J’ai fait la mission : prouver en 2 questions");
        b.type = "button";
        b.addEventListener("click", () => ouvrirQuiz({ id: m.code }, b, zq, {
          type: "mission", ok: "Mission validée, bravo !", relire: "Relis la consigne puis réessaie.",
          dire: dire, apres: () => charger()
        }));
        li.append(b, zq);
      }
      ul.append(li);
    });
    zone.replaceChildren(r.missions.length ? ul : el("p", "vide", "Aucune mission cette semaine."));
  }
  await charger();
}

// Quiz (module ou Mission Flash) : correction immédiate sur l'appareil, avec explications.
// opt : { type: "module" | "mission", dire, apres, ok, relire }
async function ouvrirQuiz(m, bouton, zone, opt) {
  const dire = opt.dire;
  bouton.disabled = true;
  let d;
  try { d = await LOCAL.questions(m.id); }
  catch (e) { dire("Quiz indisponible pour le moment. Réessaie plus tard."); bouton.disabled = false; return; }
  if (d.erreur) { dire(d.erreur); bouton.disabled = false; return; }
  dire("");
  bouton.hidden = true;
  const form = el("form", "quiz-form");
  form.setAttribute("novalidate", "");
  d.questions.forEach((qu, i) => {
    const fs = el("fieldset", "quiz-q");
    fs.dataset.id = qu.id;
    fs.append(el("legend", null, (i + 1) + ". " + qu.question));
    ["A", "B", "C"].forEach(l => {
      const lab = el("label", "quiz-choix");
      const inp = el("input");
      inp.type = "radio"; inp.name = qu.id; inp.value = l;
      lab.append(inp, el("span", null, qu.choix[l]));
      fs.append(lab);
    });
    fs.append(el("p", "quiz-retour"));
    form.append(fs);
  });
  const env = el("button", "btn", "Valider mes réponses");
  env.type = "submit";
  const bilan = el("p", "quiz-bilan");
  bilan.setAttribute("role", "status");
  form.append(env, bilan);
  form.addEventListener("submit", async ev => {
    ev.preventDefault();
    const reponses = {};
    form.querySelectorAll("fieldset").forEach(fs => {
      const c = fs.querySelector("input:checked");
      if (c) reponses[fs.dataset.id] = c.value;
    });
    if (Object.keys(reponses).length < d.questions.length) { bilan.textContent = "Réponds aux " + d.questions.length + " questions avant de valider."; return; }
    env.disabled = true;
    let r;
    try { r = await LOCAL.repondre(opt.type, m.id, reponses); }
    catch (e) { bilan.textContent = "Validation impossible pour le moment. Réessaie plus tard."; env.disabled = false; return; }
    if (r.erreur) { bilan.textContent = r.erreur; env.disabled = false; return; }
    env.hidden = true;
    r.resultats.forEach(x => {
      const fs = form.querySelector('fieldset[data-id="' + x.id + '"]');
      fs.classList.add(x.juste ? "juste" : "faux");
      fs.disabled = true;
      fs.querySelector(".quiz-retour").textContent = (x.juste ? "✔ Bonne réponse. " : "✘ Pas tout à fait. ") + x.explication;
    });
    const score = r.bonnes + " bonne" + (r.bonnes > 1 ? "s" : "") + " réponse" + (r.bonnes > 1 ? "s" : "") + " sur " + r.total + ".";
    if (r.reussi) {
      bilan.textContent = score + " " + opt.ok;
      annonceBadges(r.nouveauxBadges, form);
      const suite = el("button", "btn", "Continuer");
      suite.type = "button";
      suite.addEventListener("click", () => opt.apres());
      form.append(suite);
    } else {
      bilan.textContent = score + " Il faut " + (r.seuil === r.total ? "tout juste" : r.seuil + " bonnes réponses") + " pour valider. " + opt.relire;
      const encore = el("button", "btn", "Réessayer");
      encore.type = "button";
      encore.addEventListener("click", () => { zone.replaceChildren(); bouton.hidden = false; bouton.disabled = false; ouvrirQuiz(m, bouton, zone, opt); });
      form.append(encore);
    }
  });
  zone.replaceChildren(form);
}

async function chargerCPS() {
  try {
    const [mods, comps] = await Promise.all([lireFeuille("MODULES"), lireFeuille("COMPETENCES")]);
    const parComp = {};
    comps.forEach(c => { if (c.CPS) parComp[c.ID_Competence] = c.CPS; });
    const carte = {}, histoires = {};
    mods.forEach(m => {
      if (parComp[m.Competence_Principale]) carte[m.ID_Module] = parComp[m.Competence_Principale];
      if (m.Scenario || m.Liens) histoires[m.ID_Module] = { scenario: String(m.Scenario || ""), liens: String(m.Liens || "") };
    });
    return { cps: carte, histoires: histoires };
  } catch (e) { return { cps: {}, histoires: {} }; }
}

// Mini-histoire à choix : 1re ligne = situation ; lignes suivantes « A|choix|retour ». Aucune note, rien n'est gardé.
function blocHistoire(h) {
  const zone = el("div", "histoire");
  const lignes = (h.scenario || "").split("\n").map(l => l.trim()).filter(Boolean);
  if (lignes.length >= 3) {
    zone.append(el("p", "histoire-titre", "Mini-histoire : que fais-tu ?"), el("p", "histoire-situation", lignes[0]));
    const retour = el("p", "histoire-retour");
    retour.hidden = true;
    const liste = el("div", "histoire-choix");
    lignes.slice(1).forEach(l => {
      const p = l.split("|");
      if (p.length < 3) return;
      const b = el("button", "btn-choix", p[0].trim() + ". " + p[1].trim());
      b.type = "button";
      b.addEventListener("click", () => {
        liste.querySelectorAll(".btn-choix").forEach(x => x.classList.remove("choisi"));
        b.classList.add("choisi");
        retour.textContent = p.slice(2).join("|").trim();
        retour.hidden = false;
      });
      liste.append(b);
    });
    zone.append(liste, retour);
  }
  const liens = (h.liens || "").split("\n").map(l => l.trim()).filter(Boolean);
  liens.forEach(l => {
    const p = l.split("|");
    if (p.length < 2 || !/^https:\/\//.test(p[1].trim())) return;
    const a = el("a", "lien-module", "▶ " + p[0].trim());
    a.href = p[1].trim(); a.target = "_blank"; a.rel = "noopener noreferrer";
    zone.append(a);
  });
  return zone.childNodes.length ? zone : null;
}

async function initParcours() {
  const zone = document.getElementById("parcours-liste");
  const msg = document.getElementById("parcours-message");
  const dire = t => { msg.textContent = t || ""; msg.hidden = !t; };
  const ouverts = new Set();
  const donneesP = chargerCPS();
  let cps = {}, histoires = {};
  async function charger() {
    let r;
    try {
      const res = await Promise.all([LOCAL.parcours(), donneesP]);
      r = res[0]; cps = res[1].cps; histoires = res[1].histoires;
    }
    catch (e) { zone.replaceChildren(el("p", "vide", "Impossible de charger les parcours pour le moment. Réessaie plus tard.")); return; }
    const frag = document.createDocumentFragment();
    let premierOuvert = false;
    if (r.missions.length) frag.append(el("p", "mes-missions", "Tes missions : " + r.missions.join(" · ")));
    else {
      const p = el("p", "mes-missions");
      p.append("Tu n’as pas encore choisi tes missions : tous les parcours te sont proposés. ", Object.assign(el("a", null, "Choisir mes missions"), { href: "portfolio.html" }));
      frag.append(p);
    }
    const ordonnes = r.parcours.filter(p => p.recommande).concat(r.parcours.filter(p => !p.recommande));
    let extraAnnonce = false;
    ordonnes.forEach(p => {
      if (!p.recommande && !extraAnnonce) {
        extraAnnonce = true;
        frag.append(el("h3", "pour-aller-plus-loin", "Pour aller plus loin"),
                    el("p", "chapo", "Ces parcours correspondent aux missions que tu n’as pas choisies. Ils sont ouverts si tu as envie de les suivre."));
      }
      const d = el("details", "parcours-bloc");
      const termine = p.total > 0 && p.faits === p.total;
      if (ouverts.has(p.id) || (!ouverts.size && !premierOuvert && !termine)) { d.open = true; premierOuvert = true; }
      d.addEventListener("toggle", () => { d.open ? ouverts.add(p.id) : ouverts.delete(p.id); });
      d.append(el("summary", null, (termine ? "✔ " : "") + p.ordre + ". " + p.titre + " (" + p.faits + "/" + p.total + ")"));
      const c = el("div");
      if (p.description) c.append(el("p", "chapo", p.description + (p.badge ? " · Badge : " + p.badge : "")));
      c.append(boutonPdf("Livret du parcours en PDF", () => imprimer("Parcours-" + p.ordre + "-" + nomFichier(p.titre), doc => {
        enteteDoc(doc, "Parcours " + p.ordre + " : " + p.titre, p.description + " · " + p.total + " modules");
        p.modules.forEach((m, i) => {
          const s = ligne(doc, "section", i ? "doc-saut" : null);
          docModule(s, m, histoires[m.id]);
        });
        piedDoc(doc);
      })));
      const ol = el("ol", "modules");
      p.modules.forEach(m => {
        const li = el("li");
        const t = el("div");
        t.append(el("strong", null, m.titre), el("span", null, (m.fait ? "✔ Terminé" : m.disponible ? "À faire" : "À venir") + (m.duree ? " · " + m.duree : "")));
        if (cps[m.id]) t.append(el("span", "cps-etiquette", "Tu travailles : " + cps[m.id]));
        const hist = (m.disponible || m.fait) && histoires[m.id] ? blocHistoire(histoires[m.id]) : null;
        const pdf = () => boutonPdf("Ce module en PDF", () => imprimer("Module-" + m.id + "-" + nomFichier(m.titre), doc => {
          enteteDoc(doc, m.titre, "Parcours " + p.ordre + " : " + p.titre);
          docModule(doc, Object.assign({}, m, { titre: "" }), histoires[m.id], "h2");
          piedDoc(doc);
        }));
        if (m.contenu && m.disponible) { t.append(el("p", "contenu", m.contenu)); if (hist) t.append(hist); t.append(pdf()); }
        else if (m.contenu && m.fait) {
          const dd = el("details", "relire");
          dd.append(el("summary", null, "Relire le module"), el("p", "contenu", m.contenu));
          if (hist) dd.append(hist);
          dd.append(pdf());
          t.append(dd);
        }
        li.append(t);
        if (m.disponible) {
          const zq = el("div", "quiz");
          const b = el("button", "btn", "Passer le quiz");
          b.type = "button";
          b.addEventListener("click", () => ouvrirQuiz(m, b, zq, {
            type: "module", ok: "Module validé !", relire: "Relis le module puis réessaie.",
            dire: dire, apres: () => charger()
          }));
          li.append(b, zq);
        }
        ol.append(li);
      });
      c.append(ol);
      d.append(c);
      frag.append(d);
    });
    zone.replaceChildren(frag);
  }
  demanderStockageDurable();
  await charger();
}

function initAccueil() {
  document.body.classList.add("connecte");

  // Premier passage : choix des missions.
  if (!lireEtat().missions.length) {
    const z = document.getElementById("acc-choix");
    if (z) {
      z.hidden = false;
      z.querySelector("div").replaceChildren(choixMissions(liste => { if (liste.length) setTimeout(() => { z.hidden = true; }, 1500); }));
    }
  }

  // Actualités : publiées et non expirées (3 maximum, les plus récentes d’abord)
  (async () => {
    try {
      const data = await lireFeuille("ACTUALITES");
      const liste = data.filter(l => enCours(l, "Date_Publication", "Date_Expiration"))
        .sort((x, y) => y.Date_Publication.localeCompare(x.Date_Publication)).slice(0, 3);
      if (!liste.length) { remplir("acc-actus", el("p", "vide", "Pas d’actualité en ce moment.")); return; }
      const ul = el("ul", "actus");
      liste.forEach(l => {
        const li = el("li");
        li.append(el("strong", null, l.Titre), el("span", null, l.Message));
        ul.append(li);
      });
      remplir("acc-actus", ul);
    } catch (e) { remplir("acc-actus", el("p", "vide", "Impossible de charger les actualités pour le moment.")); }
  })();

  blocDefi("acc-defi");

  (async () => {
    try {
      const r = await LOCAL.missionsSemaine();
      const m = r.missions.filter(x => !x.fait)[0];
      const c = el("div");
      if (!m) { c.append(el("p", null, "Bravo, tu as fait toutes les missions de la semaine !")); }
      else {
        c.append(el("strong", null, m.titre), el("span", null, m.famille));
        const a = el("a", "btn", "Je relève la mission"); a.href = "missions.html";
        c.append(a);
      }
      remplir("acc-mission", c);
    } catch (e) { remplir("acc-mission", el("p", "vide", "Impossible de charger la mission pour le moment.")); }
  })();

  (async () => {
    try {
      const [p, r] = await Promise.all([LOCAL.profil(), LOCAL.parcours()]);
      let faits = 0, total = 0;
      r.parcours.forEach(x => { faits += x.faits; total += x.total; });
      const g = el("div", "stats");
      [[p.niveau, "Niveau"], [String(p.score), "Score"], [faits + "/" + total, "Modules"]].forEach(([v, l]) => {
        const d = el("div"); d.append(el("b", null, v), el("span", null, l)); g.append(d);
      });
      remplir("acc-progression", g);
    } catch (e) { remplir("acc-progression", el("p", "vide", "Impossible de charger ta progression pour le moment.")); }
  })();
}

// Fiches missions : l’auto-positionnement reste dans la page, rien n’est enregistré.
const FICHE_GLYPHE = { "Voir": "eye", "Écouter": "ear", "Agir": "bolt", "Protéger": "shield" };
function listeFiche(texte, cls) {
  const ul = el("ul", cls || "liste-fiche");
  String(texte || "").split("\n").map(t => t.trim()).filter(t => t).forEach(t => ul.append(el("li", null, t)));
  return ul;
}
function lienFiche(libelle, url) {
  const a = el("a", null, libelle);
  a.href = url;
  if (/^https?:/.test(url)) { a.target = "_blank"; a.rel = "noopener noreferrer"; a.append(el("span", "ext", " ↗")); }
  return a;
}
function imprimerFiche(f) {
  imprimer("Fiche-mission-" + nomFichier(f.Famille), doc => {
    enteteDoc(doc, "Mission " + f.Famille.toUpperCase(), f.Role);
    ligne(doc, "h2", null, "Qualités attendues");
    const ul = ligne(doc, "ul", "doc-cases");
    String(f.Qualites || "").split("\n").map(t => t.trim()).filter(Boolean).forEach(t => ligne(ul, "li", null, "☐ " + t));
    ligne(doc, "p", "doc-note", "Coche à la main les qualités dans lesquelles tu te reconnais. Une qualité non cochée, c’est une qualité à développer.");
    ligne(doc, "h2", null, "Mise en situation");
    ligne(doc, "p", null, f.Cas);
    ligne(doc, "p", "doc-petit-titre", "Pour réfléchir");
    ligne(doc, "div").append(listeFiche(f.Questions));
    ligne(doc, "h2", null, "Pièges à repérer");
    ligne(doc, "div").append(listeFiche(f.Pieges));
    ligne(doc, "h2", null, "Ma limite");
    ligne(doc, "p", "doc-encadre", f.Limite);
    const liens = String(f.Liens || "").split("\n").map(l => l.split("|")).filter(p => p[0] && p[1]);
    if (liens.length) {
      ligne(doc, "h2", null, "Pour aller plus loin");
      const u = ligne(doc, "ul", "doc-liens");
      liens.forEach(p => ligne(u, "li", null, p[0].trim() + " : " + p[1].trim()));
    }
    piedDoc(doc);
  });
}
async function initFiches() {
  const zone = document.getElementById("fiches-liste");
  let data;
  try { data = await lireFeuille("FICHES_MISSIONS"); }
  catch (e) { zone.replaceChildren(el("p", "vide", "Impossible de charger les fiches pour le moment. Réessaie plus tard.")); return; }
  if (!data || !data.length) { zone.replaceChildren(el("p", "vide", "Les fiches arrivent bientôt.")); return; }
  const miennes = lireEtat().missions;
  const choisies = f => miennes.length > 0 && miennes.length < 4 && miennes.indexOf(f) >= 0;
  const tri = data.slice().sort((a, b) => (choisies(b.Famille) - choisies(a.Famille)) || (Number(a.Ordre) - Number(b.Ordre)));
  const frag = document.createDocumentFragment();
  tri.forEach(f => {
    const fam = FAMILLES_BADGES[f.Famille] || FAMILLES_BADGES["Commun"];
    const art = el("article", "fiche");
    art.style.setProperty("--c", fam.c);
    const tete = el("div", "fiche-tete");
    const ico = medaille({ id: "", nom: f.Famille, famille: f.Famille, glyphe: FICHE_GLYPHE[f.Famille] }, true);
    ico.setAttribute("class", "medaille obtenue fiche-ico");
    const titre = el("div");
    titre.append(el("h3", null, "Mission " + f.Famille.toUpperCase()));
    if (choisies(f.Famille)) titre.append(el("span", "etiquette", "Ta mission"));
    titre.append(el("p", "fiche-role", f.Role));
    tete.append(ico, titre);
    art.append(tete);

    const q = el("section", "fiche-bloc");
    q.append(el("h4", null, "Qualités attendues"));
    const ul = el("ul", "qualites");
    String(f.Qualites || "").split("\n").map(t => t.trim()).filter(t => t).forEach(t => {
      const li = el("li");
      const i = t.indexOf(":");
      const nom = i > 0 ? t.slice(0, i).trim() : t, def = i > 0 ? t.slice(i + 1).trim() : "";
      const b = el("button", "qualite");
      b.type = "button";
      b.setAttribute("aria-pressed", "false");
      b.append(el("strong", null, nom), el("span", "q-def", def), el("span", "q-etat", "Je me reconnais ?"));
      b.addEventListener("click", () => {
        const on = b.getAttribute("aria-pressed") !== "true";
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.querySelector(".q-etat").textContent = on ? "✓ Je me reconnais" : "Je me reconnais ?";
      });
      li.append(b);
      ul.append(li);
    });
    q.append(ul, el("p", "discret", "Pour toi seul(e) : rien n’est enregistré ni vu par personne. Une qualité que tu ne coches pas, c’est une qualité à développer."));
    art.append(q);

    const cas = el("details", "fiche-cas");
    cas.append(el("summary", null, "Mise en situation"));
    cas.append(el("p", "cas", f.Cas));
    const rel = el("div");
    rel.append(el("h4", null, "Pour réfléchir"), listeFiche(f.Questions));
    cas.append(rel);
    art.append(cas);

    const pi = el("section", "fiche-bloc");
    pi.append(el("h4", null, "Pièges à repérer"), listeFiche(f.Pieges, "liste-fiche pieges"));
    art.append(pi);

    const lim = el("section", "fiche-limite");
    lim.append(el("h4", null, "Ma limite"), el("p", null, f.Limite));
    art.append(lim);

    const plus = el("section", "fiche-bloc");
    plus.append(el("h4", null, "Pour aller plus loin"));
    const ul2 = el("ul", "liste-fiche liens");
    const liens = [["Ressources et fiches : " + f.Famille, "ressources.html"], ["J’apprends : les parcours " + f.Famille, "parcours.html"], ["J’agis : les Missions Flash", "missions.html"], ["Numéros d’urgence et d’écoute", "urgence.html"]];
    String(f.Liens || "").split("\n").forEach(l => { const [lib, url] = l.split("|"); if (lib && url) liens.push([lib.trim(), url.trim()]); });
    liens.forEach(([lib, url]) => { const li = el("li"); li.append(lienFiche(lib, url)); ul2.append(li); });
    plus.append(ul2);
    art.append(plus);
    art.append(boutonPdf("Cette fiche en PDF", () => imprimerFiche(f)));
    frag.append(art);
  });
  zone.replaceChildren(frag);
}

// Bibliothèque de ressources : fiches internes et liens officiels vérifiés.
function contenuRessource(texte, doc) {
  const bloc = doc || el("div", "res-contenu");
  let ul = null;
  String(texte || "").split("\n").forEach(l => {
    const t = l.trim();
    if (!t) { ul = null; return; }
    if (t.indexOf("## ") === 0) { ul = null; bloc.append(el(doc ? "h2" : "h4", null, t.slice(3))); return; }
    if (t.indexOf("- ") === 0) { if (!ul) { ul = el("ul", "liste-fiche"); bloc.append(ul); } ul.append(el("li", null, t.slice(2))); return; }
    ul = null; bloc.append(el("p", null, t));
  });
  return bloc;
}
async function initRessources() {
  const zone = document.getElementById("res-liste");
  const champ = document.getElementById("res-recherche");
  const selType = document.getElementById("res-type");
  const puces = document.getElementById("res-familles");
  const compte = document.getElementById("res-compte");
  let data;
  try { data = await lireFeuille("RESSOURCES"); }
  catch (e) { zone.replaceChildren(el("p", "vide", "Impossible de charger les ressources pour le moment. Réessaie plus tard.")); return; }
  data = (data || []).filter(r => r.Actif === "Oui");
  if (!data.length) { zone.replaceChildren(el("p", "vide", "Les ressources arrivent bientôt.")); return; }
  const ordreType = { "Numéro": 0, "Fiche": 1, "Guide": 2, "Site officiel": 3 };
  data.sort((a, b) => ((a.Famille === "Urgence" ? 0 : 1) - (b.Famille === "Urgence" ? 0 : 1)) || ((ordreType[a.Type] ?? 9) - (ordreType[b.Type] ?? 9)));
  [...new Set(data.map(r => r.Type))].forEach(t => { const o = el("option", null, t); o.value = t; selType.append(o); });
  let famille = "";
  const familles = ["", "Voir", "Écouter", "Agir", "Protéger", "Socle", "Urgence"];
  familles.forEach(f => {
    const b = el("button", "puce", f || "Tout"); b.type = "button";
    b.setAttribute("aria-pressed", f === famille ? "true" : "false");
    b.addEventListener("click", () => { famille = f; puces.querySelectorAll(".puce").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false")); afficher(); });
    puces.append(b);
  });
  // Pour le badge « Curieux » : on retient seulement le code des ressources ouvertes, sur l'appareil.
  const noter = r => { try { LOCAL.noterRessource(r.ID_Ressource); } catch (e) { /* facultatif */ } };
  function carte(r) {
    const lien = r.Lien || "";
    const meta = [r.Type, r.Duree, r.Source].filter(x => x).join(" · ");
    if (r.Contenu) {
      const d = el("details", "res-carte");
      const s = el("summary"); s.append(el("strong", null, r.Titre), el("span", "res-meta", meta));
      d.append(s, el("p", "res-resume", r.Resume), contenuRessource(r.Contenu));
      d.append(boutonPdf("Cette fiche en PDF", () => imprimer("Fiche-" + nomFichier(r.Titre), doc => {
        enteteDoc(doc, r.Titre, meta);
        if (r.Resume) ligne(doc, "p", "doc-chapo", r.Resume);
        contenuRessource(r.Contenu, doc);
        if (/^https?:/.test(lien)) ligne(doc, "p", "doc-note", "Source : " + lien);
        piedDoc(doc);
      })));
      d.addEventListener("toggle", () => { if (d.open) noter(r); });
      return d;
    }
    const c = el("article", "res-carte res-lien");
    c.append(el("h3", null, r.Titre), el("p", "res-meta", meta), el("p", "res-resume", r.Resume));
    if (lien) {
      const a = el("a", "btn", /^tel:/.test(lien) ? "Appeler" : "Ouvrir le site");
      a.href = lien;
      if (/^https?:/.test(lien)) { a.target = "_blank"; a.rel = "noopener noreferrer"; a.append(el("span", "ext", " ↗")); }
      a.addEventListener("click", () => noter(r));
      c.append(a);
    }
    if (r.Verifie_le) c.append(el("p", "discret", "Lien vérifié le " + dateFr(r.Verifie_le) + "."));
    return c;
  }
  function afficher() {
    const mot = champ.value.trim().toLowerCase();
    const type = selType.value;
    const liste = data.filter(r => (!famille || r.Famille === famille) && (!type || r.Type === type) &&
      (!mot || (r.Titre + " " + r.Resume + " " + r.Contenu + " " + r.Source).toLowerCase().includes(mot)));
    compte.textContent = liste.length + (liste.length > 1 ? " ressources" : " ressource");
    if (!liste.length) { zone.replaceChildren(el("p", "vide", "Aucun résultat. Essaie un autre mot ou une autre mission.")); return; }
    zone.replaceChildren(...liste.map(carte));
  }
  champ.addEventListener("input", afficher);
  selType.addEventListener("change", afficher);
  afficher();
}

// Numéros d'urgence : la page elle-même s'imprime en une fiche.
function initUrgence() {
  const z = document.getElementById("urgence-pdf");
  if (!z) return;
  z.append(boutonPdf("Garder ces numéros en PDF", () => imprimer("Numeros-urgence-QG", doc => {
    enteteDoc(doc, "Numéros d’urgence et d’écoute", "À garder sur ton téléphone ou dans ton agenda.");
    const src = document.querySelector("main").cloneNode(true);
    src.querySelectorAll("button, .btn-pdf, script, #urgence-pdf").forEach(x => x.remove());
    const h = src.querySelector("h2"); if (h) h.remove();
    doc.append(...src.childNodes);
    piedDoc(doc);
  })));
}

// Ancien jeton de connexion (version précédente du site) : on le retire s'il traîne.
try { sessionStorage.removeItem("qg_token"); } catch (e) { /* rien */ }

construireCadre();
const PAGE = document.body.dataset.page;
if (PAGE === "faq") initFaq();
if (PAGE === "portfolio") initPortfolio();
if (PAGE === "missions") initMissions();
if (PAGE === "parcours") initParcours();
if (PAGE === "fiches") initFiches();
if (PAGE === "ressources") initRessources();
if (PAGE === "index") initAccueil();
if (PAGE === "urgence") initUrgence();
if (PAGE === "entrainement") initEntrainement();


// ---------- Application installable (service worker + invitation à installer) ----------
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("sw.js").catch(() => { /* facultatif */ }); });
}

let invitationInstall = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); invitationInstall = e; proposerInstallation(); });

function proposerInstallation() {
  if (document.body.dataset.page !== "index") return;
  if (window.matchMedia("(display-mode: standalone)").matches || navigator.standalone) return;
  try { if (sessionStorage.getItem("qg_install_non")) return; } catch (e) { /* on propose quand même */ }
  if (document.getElementById("zone-install")) return;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios|edgios/i.test(navigator.userAgent);
  if (!invitationInstall && !ios) return;
  const zone = el("aside", "install");
  zone.id = "zone-install";
  zone.setAttribute("aria-label", "Installer l’application");
  zone.append(el("p", "install-texte", invitationInstall
    ? "Installe le QG sur ton téléphone : il s’ouvre comme une appli et garde mieux ta progression."
    : "Pour l’avoir comme une appli (et mieux garder ta progression) : touche le bouton Partager, puis « Sur l’écran d’accueil »."));
  if (invitationInstall) {
    const b = el("button", "btn", "Installer l’appli");
    b.type = "button";
    b.addEventListener("click", async () => {
      invitationInstall.prompt();
      try { await invitationInstall.userChoice; } catch (e) { /* ignoré */ }
      invitationInstall = null; zone.remove();
    });
    zone.append(b);
  }
  const non = el("button", "install-non", "Pas maintenant");
  non.type = "button";
  non.addEventListener("click", () => { try { sessionStorage.setItem("qg_install_non", "1"); } catch (e) { /* ignoré */ } zone.remove(); });
  zone.append(non);
  const logo = document.querySelector(".logo-accueil");
  (logo || document.querySelector("main")).after(zone);
}
if (document.readyState !== "loading") proposerInstallation(); else document.addEventListener("DOMContentLoaded", proposerInstallation);
