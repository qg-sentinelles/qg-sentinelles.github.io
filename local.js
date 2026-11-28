"use strict";
// ---------------------------------------------------------------------------
// Le QG des Sentinelles : moteur de progression 100 % local.
// Tout reste dans le navigateur de l'appareil (localStorage). Rien n'est envoyé
// à aucun serveur : pas de compte, pas d'identifiant, pas de nom.
// Les fonctions renvoient les mêmes objets que l'ancien serveur, pour l'affichage.
// ---------------------------------------------------------------------------

const CLE_LOCALE = "qg_progression_v1";
const REGLES = {
  ptsModule: 10, ptsParcours: 20, ptsTousParcours: 60, ptsMission: 5,
  bonusMissions5: 10, bonusMissions10: 20, ptsDefi: 15, ptsBadge: 15,
  seuilModule: 2,   // bonnes réponses sur 3 pour valider un module
  seuilMission: 2,  // bonnes réponses sur 2 pour valider une Mission Flash
  missionsParSemaine: 3,
  debutRotation: "2026-08-31" // un lundi : la semaine 0 de la rotation
};
const NIVEAUX = [
  [0, "Recrue"], [100, "Premiers Pas"], [250, "Observateur"], [450, "Écoute Active"],
  [700, "Initiateur"], [1000, "Gardien"], [1300, "Sentinelle Confirmée"]
];
const FAMILLES_MISSION = ["Voir", "Écouter", "Agir", "Protéger"];
const PARCOURS_CERTIFICAT_SOCLE = ["P1", "P2", "P7"];

// ---------- Stockage sur l'appareil ----------
function etatVide() {
  return { v: 1, debut: aujourdhuiIso(), missions: [], modules: {}, mf: {}, defis: {}, ressources: [], badges: {} };
}
function aujourdhuiIso() { return new Date().toLocaleDateString("sv-SE"); }
let ETAT_MEMO = null;
function lireEtat() {
  if (ETAT_MEMO) return ETAT_MEMO;
  let e = null;
  try { e = JSON.parse(localStorage.getItem(CLE_LOCALE) || "null"); } catch (x) { e = null; }
  ETAT_MEMO = normaliserEtat(e) || etatVide();
  return ETAT_MEMO;
}
function ecrireEtat(e) {
  ETAT_MEMO = e;
  try { localStorage.setItem(CLE_LOCALE, JSON.stringify(e)); return true; }
  catch (x) { return false; }
}
function stockageDisponible() {
  try { localStorage.setItem("qg_test", "1"); localStorage.removeItem("qg_test"); return true; } catch (x) { return false; }
}
// Vérifie un état (lu sur l'appareil ou dans un fichier de sauvegarde) : uniquement des codes et des dates.
function normaliserEtat(e) {
  if (!e || typeof e !== "object" || e.v !== 1) return null;
  const date = d => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);
  const code = c => typeof c === "string" && /^[A-Z0-9-]{2,12}$/.test(c);
  const dico = o => {
    const r = {};
    if (o && typeof o === "object") Object.keys(o).forEach(k => { if (code(k) && date(o[k])) r[k] = o[k]; });
    return r;
  };
  return {
    v: 1,
    debut: date(e.debut) ? e.debut : aujourdhuiIso(),
    missions: Array.isArray(e.missions) ? e.missions.filter(m => FAMILLES_MISSION.indexOf(m) >= 0) : [],
    modules: dico(e.modules), mf: dico(e.mf), defis: dico(e.defis), badges: dico(e.badges),
    ressources: Array.isArray(e.ressources) ? e.ressources.filter(code).slice(0, 500) : []
  };
}
function effacerTout() {
  ETAT_MEMO = null;
  try { localStorage.removeItem(CLE_LOCALE); localStorage.removeItem("qg_entrainement_v1"); } catch (x) { /* rien à effacer */ }
}
// Demande au navigateur de ne pas effacer la progression de lui-même (si possible).
function demanderStockageDurable() {
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (x) { /* facultatif */ }
}

// ---------- Contenus ----------
async function contenus() {
  const [parcours, modules, quiz, mf, badges] = await Promise.all(
    ["PARCOURS", "MODULES", "QUIZ", "MISSIONS_FLASH", "BADGES"].map(n => lireFeuille(n)));
  return {
    parcours: parcours.slice().sort((a, b) => Number(a.Ordre) - Number(b.Ordre)),
    modules: modules.filter(m => m.Actif !== "Non").sort((a, b) => Number(a.Ordre) - Number(b.Ordre)),
    quiz: quiz, mf: mf, badges: badges
  };
}

// ---------- Calculs ----------
function numeroSemaine(iso) {
  const d0 = new Date(REGLES.debutRotation + "T12:00:00"), d = new Date((iso || aujourdhuiIso()) + "T12:00:00");
  return Math.floor((d - d0) / (7 * 86400000));
}
function missionsAvecQuiz(c) {
  const avec = new Set(c.quiz.map(q => q.ID_Module));
  // Alternance des familles : Voir, Écouter, Agir, Protéger, puis on recommence.
  const parFam = FAMILLES_MISSION.map(f => c.mf.filter(m => m.Famille === f && avec.has(m.Code_MF)).sort((a, b) => a.Code_MF.localeCompare(b.Code_MF)));
  const liste = [];
  for (let i = 0; parFam.some(l => i < l.length); i++) parFam.forEach(l => { if (l[i]) liste.push(l[i]); });
  return liste;
}
function parcoursFaits(c, e) {
  const r = {};
  c.parcours.forEach(p => {
    const mods = c.modules.filter(m => m.ID_Parcours === p.ID_Parcours);
    r[p.ID_Parcours] = { faits: mods.filter(m => e.modules[m.ID_Module]).length, total: mods.length };
  });
  return r;
}
function semainesActives(e) {
  const s = new Set();
  Object.values(e.modules).concat(Object.values(e.mf)).forEach(d => s.add(numeroSemaine(d)));
  return s.size;
}
function scoreDeBase(c, e) {
  const pf = parcoursFaits(c, e);
  const complets = Object.values(pf).filter(x => x.total > 0 && x.faits === x.total).length;
  const nbMf = Object.keys(e.mf).length;
  return Object.keys(e.modules).length * REGLES.ptsModule
    + complets * REGLES.ptsParcours
    + (complets === c.parcours.length ? REGLES.ptsTousParcours : 0)
    + nbMf * REGLES.ptsMission
    + (nbMf >= 5 ? REGLES.bonusMissions5 : 0) + (nbMf >= 10 ? REGLES.bonusMissions10 : 0)
    + Object.keys(e.defis).length * REGLES.ptsDefi;
}
function score(c, e) { return scoreDeBase(c, e) + Object.keys(e.badges).length * REGLES.ptsBadge; }
function niveau(s) { let n = NIVEAUX[0][1]; NIVEAUX.forEach(([seuil, nom]) => { if (s >= seuil) n = nom; }); return n; }

// Badges automatiques : condition vérifiée sur l'appareil.
function badgesMerites(c, e) {
  const pf = parcoursFaits(c, e);
  const fini = id => pf[id] && pf[id].total > 0 && pf[id].faits === pf[id].total;
  const mfVoir = Object.keys(e.mf).filter(k => { const m = c.mf.filter(x => x.Code_MF === k)[0]; return m && m.Famille === "Voir"; }).length;
  const debut = new Date(e.debut + "T12:00:00");
  const regles = {
    "BDG-001": fini("P1"), "BDG-002": fini("P2"), "BDG-003": fini("P3"), "BDG-004": fini("P4"),
    "BDG-005": fini("P5"), "BDG-006": fini("P6"), "BDG-007": fini("P7"),
    "BDG-009": fini("P3"), "BDG-010": mfVoir >= 10, "BDG-013": pf.P4 && pf.P4.faits >= 1,
    "BDG-014": fini("P4"), "BDG-021": fini("P6"),
    "BDG-025": Object.keys(e.mf).length >= 1, "BDG-026": Object.keys(e.defis).length >= 1,
    "BDG-027": e.ressources.length >= 20, "BDG-028": scoreDeBase(c, e) >= 250,
    "BDG-029": semainesActives(e) >= 5, "BDG-030": c.parcours.every(p => fini(p.ID_Parcours)),
    "BDG-031": (Date.now() - debut) >= 365 * 86400000
  };
  return Object.keys(regles).filter(k => regles[k]);
}
// Ajoute les badges nouvellement mérités et renvoie leurs noms.
function attribuerBadges(c, e) {
  const nouveaux = [];
  badgesMerites(c, e).forEach(id => {
    if (!e.badges[id]) {
      e.badges[id] = aujourdhuiIso();
      const b = c.badges.filter(x => x.ID_Badge === id)[0];
      if (b) nouveaux.push(b.Nom);
    }
  });
  return nouveaux;
}
function listeBadges(c, e) {
  return Object.keys(e.badges).map(id => {
    const b = c.badges.filter(x => x.ID_Badge === id)[0];
    return b ? { nom: b.Nom, date: e.badges[id].split("-").reverse().join("/") } : null;
  }).filter(Boolean);
}

// ---------- Les « actions », comme l'ancien serveur ----------
const LOCAL = {
  async profil() {
    const c = await contenus(), e = lireEtat();
    if (attribuerBadges(c, e).length) ecrireEtat(e);
    const s = score(c, e);
    return { niveau: niveau(s), score: s, badges: listeBadges(c, e).map(b => b.nom), missions: e.missions.slice() };
  },

  choisirMissions(liste) {
    const e = lireEtat();
    e.missions = FAMILLES_MISSION.filter(f => liste.indexOf(f) >= 0);
    ecrireEtat(e);
  },

  async missionsSemaine() {
    const c = await contenus(), e = lireEtat();
    const liste = missionsAvecQuiz(c);
    if (!liste.length) return { missions: [] };
    const k = Math.max(0, numeroSemaine()) * REGLES.missionsParSemaine;
    const choix = [];
    for (let i = 0; i < Math.min(REGLES.missionsParSemaine, liste.length); i++) choix.push(liste[(k + i) % liste.length]);
    return { missions: choix.map(m => ({ code: m.Code_MF, titre: m.Titre, famille: m.Famille, consigne: m.Consigne, duree: m.Duree, fait: !!e.mf[m.Code_MF] })) };
  },

  async questions(id) {
    const c = await contenus();
    const qs = c.quiz.filter(q => q.ID_Module === id).sort((a, b) => Number(a.Ordre) - Number(b.Ordre));
    if (!qs.length) return { erreur: "Pas de quiz pour ce contenu." };
    return { questions: qs.map(q => ({ id: q.ID_Question, question: q.Question, choix: { A: q.Choix_A, B: q.Choix_B, C: q.Choix_C } })) };
  },

  // type : "module" ou "mission"
  async repondre(type, id, reponses) {
    const c = await contenus(), e = lireEtat();
    const qs = c.quiz.filter(q => q.ID_Module === id);
    if (!qs.length) return { erreur: "Pas de quiz pour ce contenu." };
    if (type === "module") {
      const m = c.modules.filter(x => x.ID_Module === id)[0];
      if (!m) return { erreur: "Module inconnu." };
      const p = (await LOCAL.parcours()).parcours.filter(x => x.id === m.ID_Parcours)[0];
      const mm = p && p.modules.filter(x => x.id === id)[0];
      if (!mm || !(mm.disponible || mm.fait)) return { erreur: "Termine d’abord les modules précédents." };
    }
    const resultats = qs.map(q => ({ id: q.ID_Question, juste: reponses[q.ID_Question] === q.Bonne_Reponse, explication: q.Explication }));
    const bonnes = resultats.filter(r => r.juste).length;
    const seuil = Math.min(qs.length, type === "module" ? REGLES.seuilModule : REGLES.seuilMission);
    const reussi = bonnes >= seuil;
    let nouveauxBadges = [];
    if (reussi) {
      const cible = type === "module" ? e.modules : e.mf;
      if (!cible[id]) cible[id] = aujourdhuiIso();
      nouveauxBadges = attribuerBadges(c, e);
      if (!ecrireEtat(e)) return { erreur: "Ton téléphone n’a pas pu enregistrer ta progression (navigation privée ?)." };
    }
    return { resultats, bonnes, total: qs.length, seuil, reussi, nouveauxBadges };
  },

  async parcours() {
    const c = await contenus(), e = lireEtat();
    const choisies = e.missions;
    return {
      missions: choisies.slice(),
      parcours: c.parcours.map(p => {
        const mods = c.modules.filter(m => m.ID_Parcours === p.ID_Parcours);
        let suivantTrouve = false;
        const modules = mods.map(m => {
          const fait = !!e.modules[m.ID_Module];
          const disponible = !fait && !suivantTrouve;
          if (!fait) suivantTrouve = true;
          return { id: m.ID_Module, titre: m.Titre, duree: m.Duree, contenu: m.Description, fait, disponible };
        });
        return {
          id: p.ID_Parcours, ordre: p.Ordre, titre: p.Titre, description: p.Description, badge: p.Badge_Associe, famille: p.Famille,
          recommande: !choisies.length || p.Famille === "Socle" || choisies.indexOf(p.Famille) >= 0,
          faits: modules.filter(m => m.fait).length, total: modules.length, modules
        };
      })
    };
  },

  async participerDefi(idDefi) {
    const c = await contenus(), e = lireEtat();
    if (!/^[A-Z0-9-]{2,12}$/.test(idDefi)) return { erreur: "Défi inconnu." };
    if (!e.defis[idDefi]) e.defis[idDefi] = aujourdhuiIso();
    const nouveauxBadges = attribuerBadges(c, e);
    if (!ecrireEtat(e)) return { erreur: "Ton téléphone n’a pas pu enregistrer ta participation." };
    return { ok: true, nouveauxBadges };
  },
  aParticipe(idDefi) { return !!lireEtat().defis[idDefi]; },

  noterRessource(id) {
    const e = lireEtat();
    if (!/^[A-Z0-9-]{2,12}$/.test(id) || e.ressources.indexOf(id) >= 0) return;
    e.ressources.push(id);
    ecrireEtat(e);
  },

  async portfolio() {
    const c = await contenus(), e = lireEtat();
    if (attribuerBadges(c, e).length) ecrireEtat(e);
    const s = score(c, e), pf = parcoursFaits(c, e);
    const missions = {};
    Object.keys(e.mf).forEach(k => { const m = c.mf.filter(x => x.Code_MF === k)[0]; if (m) missions[m.Famille] = (missions[m.Famille] || 0) + 1; });
    const fini = id => pf[id] && pf[id].total > 0 && pf[id].faits === pf[id].total;
    const aFinir = PARCOURS_CERTIFICAT_SOCLE.concat(c.parcours.filter(p => e.missions.indexOf(p.Famille) >= 0).map(p => p.ID_Parcours));
    return {
      niveau: niveau(s), score: s, badges: listeBadges(c, e), missionsChoisies: e.missions.slice(), debut: e.debut,
      parcours: c.parcours.map(p => ({ titre: p.Titre, faits: pf[p.ID_Parcours].faits, total: pf[p.ID_Parcours].total })),
      missions, defis: Object.keys(e.defis).length,
      certificat: e.missions.length > 0 && aFinir.every(fini)
    };
  },

  // Compétences psychosociales : une compétence est acquise quand tous ses modules sont validés.
  async competences() {
    const [c, comps] = await Promise.all([contenus(), lireFeuille("COMPETENCES")]);
    const e = lireEtat();
    const famDomaine = { "Observer": "Voir", "Écouter": "Écouter", "Agir": "Agir", "Protéger": "Protéger" };
    const mfParFamille = {};
    Object.keys(e.mf).forEach(k => { const m = c.mf.filter(x => x.Code_MF === k)[0]; if (m) mfParFamille[m.Famille] = (mfParFamille[m.Famille] || 0) + 1; });
    const liste = comps.map(k => {
      const mods = c.modules.filter(m => m.Competence_Principale === k.ID_Competence);
      const faits = mods.filter(m => e.modules[m.ID_Module]).length;
      const dates = mods.map(m => e.modules[m.ID_Module]).filter(Boolean).sort();
      return {
        id: k.ID_Competence, code: k.Code, domaine: k.Domaine, titre: k.Titre, description: k.Description,
        famille: k.CPS_Famille, cps: k.CPS, faits, total: mods.length,
        modules: mods.map(m => ({ titre: m.Titre, fait: !!e.modules[m.ID_Module] })),
        statut: mods.length && faits === mods.length ? "acquise" : faits ? "en cours" : "à venir",
        date: mods.length && faits === mods.length ? dates[dates.length - 1] : ""
      };
    }).filter(k => k.total > 0);
    const domaines = [...new Set(liste.map(k => k.domaine))].map(d => ({
      nom: d, comps: liste.filter(k => k.domaine === d),
      pratique: famDomaine[d] ? (mfParFamille[famDomaine[d]] || 0) : null
    }));
    const familles = ["Cognitives", "Émotionnelles", "Sociales"].map(f => {
      const l = liste.filter(k => k.famille === f);
      return { nom: f, acquises: l.filter(k => k.statut === "acquise").length, total: l.length,
        cps: [...new Set(l.map(k => k.cps))].map(n => ({ nom: n, acquises: l.filter(k => k.cps === n && k.statut === "acquise").length, total: l.filter(k => k.cps === n).length })) };
    });
    return {
      liste, domaines, familles,
      acquises: liste.filter(k => k.statut === "acquise").length, total: liste.length,
      minutes: c.modules.filter(m => e.modules[m.ID_Module]).reduce((t, m) => t + (parseInt(m.Duree, 10) || 0), 0),
      modulesFaits: Object.keys(e.modules).length, missionsFaites: Object.keys(e.mf).length,
      defis: Object.keys(e.defis).length, debut: e.debut
    };
  },

  // Sauvegarde dans un fichier (pour changer de téléphone) : seulement des codes et des dates.
  exporter() {
    const blob = new Blob([JSON.stringify(lireEtat())], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "sauvegarde-QG-" + aujourdhuiIso() + ".json";
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
  async importer(fichier) {
    if (!fichier || fichier.size > 200000) return { erreur: "Ce fichier n’est pas une sauvegarde du QG." };
    let e;
    try { e = normaliserEtat(JSON.parse(await fichier.text())); } catch (x) { e = null; }
    if (!e) return { erreur: "Ce fichier n’est pas une sauvegarde du QG." };
    if (!ecrireEtat(e)) return { erreur: "Ton téléphone n’a pas pu enregistrer la sauvegarde." };
    return { ok: true };
  }
};
