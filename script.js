// =====================================================
//  SyGOST : la page appelle les 4 services SOAP en Java
// =====================================================

const NOM_APPLICATION = "SYGOST";
const FRAIS = 50;

const URLS = {
  identification: "http://localhost:8081/identification",
  paiement: "http://localhost:8081/paiement",
  notification: "http://localhost:8081/notification",
  file: "http://localhost:8081/fil-attente"
};

// Namespace par défaut : package sn.uidt.infirmerie.service
// avec @WebService sans targetNamespace.
const NS = "http://service.infirmerie.uidt.sn/";

const colonnes = ["Page web", "Serveur", "Identification",
  "Paiement", "Liste d'attente", "Notification"];

let enCours = false;
let numeroEtape = 0;
let etudiantCourant = null;
let idPaiementCourant = null;

// ----- Affichage de messages -----

function afficherAlerte(texte) {
  const a = document.getElementById("alerte");
  if (!a) return;
  a.textContent = texte;''
  a.classList.toggle("cache", texte === "");
}

function afficherMessage(texte) {
  const m = document.getElementById("message");
  if (!m) return;
  m.textContent = texte;
  m.classList.remove("cache");
  window.setTimeout(() => m.classList.add("cache"), 3500);
}

// Texte à montrer à l'utilisateur quand une erreur arrive
function texteErreur(e) {
  if (e instanceof TypeError) {
    return "Impossible de joindre les services Java (services arrêtés, "
      + "mauvaise adresse ou blocage CORS). Ouvre la console (F12).";
  }
  return e.message;
}

// ----- Les quatre services (cases en haut) -----

function reinitialiserEtapes(ids) {
  ids.forEach(id => {
    const e = document.getElementById(id);
    if (e) e.className = "etape";
  });
}

function marquerEtape(id, etat) {
  const e = document.getElementById(id);
  if (e) e.className = "etape " + etat;
}

// ----- Messages SOAP -----

function enveloppe(contenu) {
  return '<?xml version="1.0" encoding="UTF-8"?>' +
    '<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">' +
    '<soap:Body>' + contenu + '</soap:Body></soap:Envelope>';
}

function echapperXML(v) {
  return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// Lit la valeur de la balise <return> dans la réponse
function valeurRetour(xmlTexte) {
  const doc = new DOMParser().parseFromString(xmlTexte, "text/xml");
  const faute = doc.getElementsByTagNameNS("*", "Fault")[0];
  if (faute) throw new Error(faute.textContent || "Erreur SOAP");
  const retour = doc.getElementsByTagNameNS("*", "return")[0];
  if (retour) return retour.textContent.trim();
  throw new Error("La réponse SOAP ne contient pas de balise return. Vérifie le WSDL.");
}

// Lit le message d'une erreur SOAP (balise <faultstring>)
function messageFaute(xmlTexte) {
  try {
    const doc = new DOMParser().parseFromString(xmlTexte, "text/xml");
    const f = doc.getElementsByTagNameNS("*", "faultstring")[0];
    return f ? f.textContent.trim() : "";
  } catch (e) {
    return "";
  }
}

// ----- Le diagramme (coulisses) -----

function etape(de, vers, texte, xml, reponse = false, erreur = false) {
  numeroEtape++;
  return {de, vers, texte: numeroEtape + ". " + texte,
    xml, reponse, erreur};
}

function creerEntetes() {
  const z = document.getElementById("entetes");
  if (!z || z.dataset.initialise === "oui") return;
  colonnes.forEach((nom, i) => {
    const d = document.createElement("div");
    d.className = "entete";
    d.textContent = nom;
    d.style.gridColumn = (2 * i + 1) + " / span 2";
    z.appendChild(d);
  });
  z.dataset.initialise = "oui";
}

function afficherXml(e) {
  const t = document.getElementById("titre-xml");
  const z = document.getElementById("xml");
  if (t) t.textContent = "Message : " + e.texte;
  if (z) z.textContent = e.xml || "Aucun message XML à afficher.";
}

function ajouterFleche(e) {
  const z = document.getElementById("fleches");
  if (!z) return;
  const ligne = document.createElement("div");
  ligne.className = "fleche";
  if (e.reponse) ligne.classList.add("reponse");
  if (e.erreur) ligne.classList.add("erreur");
  ligne.classList.add(e.de < e.vers ? "vers-droite" : "vers-gauche");
  const debut = Math.min(e.de, e.vers);
  const fin = Math.max(e.de, e.vers);
  ligne.style.gridColumn = (2 * debut + 2) + " / " + (2 * fin + 2);
  const libelle = document.createElement("span");
  libelle.className = "libelle";
  libelle.textContent = e.texte;
  ligne.appendChild(libelle);
  ligne.addEventListener("click", () => afficherXml(e));
  z.appendChild(ligne);
  afficherXml(e);
}

function preparerDiagramme() {
  numeroEtape = 0;
  const f = document.getElementById("fleches");
  if (f) f.innerHTML = "";
  reinitialiserEtapes(["st-ident", "st-paie", "st-liste", "st-notif"]);
}

// ----- Appel d'un service SOAP -----

async function appelerSOAP(url, operation, parametres, depart, arrivee) {
  const contenu = Object.entries(parametres).map(([nom, valeur]) =>
    "<" + nom + ">" + echapperXML(valeur) + "</" + nom + ">"
  ).join("");

  const requete = enveloppe(
    '<m:' + operation + ' xmlns:m="' + NS + '">' + contenu +
    '</m:' + operation + '>'
  );

  ajouterFleche(etape(depart, arrivee, "Requête SOAP : " + operation, requete));

  const response = await fetch(url, {
    method: "POST",
    headers: {"Content-Type": "text/xml; charset=utf-8", "SOAPAction": ""},
    body: requete
  });

  const texte = await response.text();

  ajouterFleche(etape(arrivee, depart, "Réponse SOAP : " + operation,
    texte, true, !response.ok));

  if (!response.ok) {
    throw new Error(messageFaute(texte) ||
      "Erreur HTTP " + response.status + " (vérifie l'adresse du service).");
  }

  return valeurRetour(texte);
}

// ----- Affichage des résultats -----

function afficherEtudiant(nom, prenom, numero) {
  const nomZone = document.getElementById("nom-etudiant");
  const numZone = document.getElementById("num-carte");

  if (nomZone) nomZone.textContent = [prenom, nom].filter(Boolean).join(" ");
  if (numZone) numZone.textContent = "Numéro : " + numero;

  const c2 = document.getElementById("carte2");
  if (c2) c2.classList.remove("cache");

  const bienvenue = document.getElementById("texte-bienvenue");
  if (bienvenue) bienvenue.textContent = "Étudiant identifié avec succès.";

  const b = document.getElementById("bienvenue");
  if (b) b.classList.remove("cache");
}

function afficherFile(resultat) {
  const liste = document.getElementById("liste");
  const vide = document.getElementById("vide");

  if (!liste) return;

  liste.innerHTML = "";

  if (resultat === "FILE_VIDE" || !resultat) {
    if (vide) vide.classList.remove("cache");
    return;
  }

  resultat.split("\n").forEach(ligne => {
    const p = ligne.split("|");
    if (p.length < 4) return;

    const li = document.createElement("li");
    li.textContent = p[2] + " " + p[3] + " — " + p[1];
    liste.appendChild(li);
  });

  if (vide) vide.classList.toggle("cache", liste.children.length > 0);
}

function afficherNotification(texte) {
  const zone = document.getElementById("telephone");
  const vide = document.getElementById("aucun-message");

  if (!zone) return;

  if (vide) vide.classList.add("cache");

  const p = document.createElement("p");
  p.className = "notification";
  p.textContent = texte;
  zone.prepend(p);
}

// ----- Étape 1 : identifier l'étudiant -----

async function rechercher() {
  if (enCours) return;

  const numero = document.getElementById("carte")?.value.trim();

  if (!numero) {
    afficherAlerte("Saisis un numéro étudiant.");
    return;
  }

  enCours = true;
  afficherAlerte("");
  preparerDiagramme();
  etudiantCourant = null;

  const c2 = document.getElementById("carte2");
  if (c2) c2.classList.add("cache");

  try {
    const resultat = await appelerSOAP(URLS.identification,
      "rechercherEtudiant", {numeroEtudiant: numero}, 0, 2);

    if (resultat === "INTROUVABLE") {
      throw new Error("Numéro étudiant introuvable.");
    }

    if (resultat === "ERREUR_BD") {
      throw new Error("Erreur de connexion à la base de données.");
    }

    // Le service peut renvoyer OK|nom|prenom|numero
    // ou directement le nom complet de l'étudiant.
    const p = resultat.split("|");

    if (p[0] === "OK" && p.length >= 3) {
      etudiantCourant = {
        nom: p[1],
        prenom: p[2],
        numero: p[3] || numero
      };

      afficherEtudiant(p[1], p[2], etudiantCourant.numero);

    } else if (resultat.trim() !== "") {
      const identite = resultat.trim();

      etudiantCourant = {
        nom: identite,
        prenom: "",
        numero: numero
      };

      afficherEtudiant(identite, "", numero);

    } else {
      throw new Error("Aucune information reçue pour cet étudiant.");
    }

    marquerEtape("st-ident", "ok");
    afficherMessage("Étudiant identifié. Tu peux effectuer le paiement.");

  } catch (e) {
    marquerEtape("st-ident", "ko");
    afficherAlerte(texteErreur(e));

  } finally {
    enCours = false;
  }
}

// ----- Étape 2 : paiement, file d'attente, notification -----

async function encaisser() {
  if (enCours) return;

  if (!etudiantCourant) {
    afficherAlerte("Identifie d'abord un étudiant.");
    return;
  }

  enCours = true;
  afficherAlerte("");

  try {
    // Le montant est fixé côté serveur (50 FCFA) : le champ de la page n'est pas envoyé.
    const resultat = await appelerSOAP(URLS.paiement,
      "effectuerPaiement", {numeroEtudiant: etudiantCourant.numero}, 0, 3);

    if (resultat.startsWith("REFUSE")) {
      marquerEtape("st-paie", "ko");
      throw new Error("Paiement refusé : solde insuffisant.");
    }

    if (resultat === "INTROUVABLE") {
      throw new Error("Étudiant introuvable dans les comptes.");
    }

    if (resultat === "ERREUR_BD") {
      throw new Error("Erreur de base de données pendant le paiement.");
    }

    const p = resultat.split("|");

    if (p[0] !== "VALIDE" || !p[1]) {
      throw new Error("Réponse Paiement inattendue : " + resultat);
    }

    idPaiementCourant = p[1];
    marquerEtape("st-paie", "ok");

    const ajout = await appelerSOAP(URLS.file, "ajouterEtudiant",
      {numeroEtudiant: etudiantCourant.numero, idPaiement: idPaiementCourant}, 0, 4);

    if (ajout !== "AJOUTE") {
      throw new Error("Paiement accepté, mais inscription à la file impossible : " + ajout);
    }

    marquerEtape("st-liste", "ok");

    const file = await appelerSOAP(URLS.file, "consulterFile", {}, 0, 4);

    if (file === "ERREUR_BD") {
      throw new Error("Impossible de lire la file d'attente.");
    }

    afficherFile(file);

    const msg = "Paiement de " + FRAIS + " FCFA confirmé. Vous êtes inscrit dans la file d'attente.";

    const notif = await appelerSOAP(URLS.notification, "envoyerNotification",
      {numeroEtudiant: etudiantCourant.numero, message: msg}, 0, 5);

    if (!notif.startsWith("NOTIFICATION_SIMULEE")) {
      throw new Error("Réponse notification inattendue : " + notif);
    }

    marquerEtape("st-notif", "ok");
    afficherNotification("Simulation — " + msg);
    afficherMessage("Paiement effectué et étudiant ajouté à la file.");

  } catch (e) {
    afficherAlerte(texteErreur(e));

  } finally {
    enCours = false;
  }
}

// ----- Appeler le suivant -----

async function appelerSuivant() {
  if (enCours) return;

  enCours = true;
  afficherAlerte("");

  try {
    const resultat = await appelerSOAP(URLS.file, "appelerSuivant", {}, 0, 4);

    if (resultat === "FILE_VIDE") {
      afficherMessage("La file d'attente est vide.");
      return;
    }

    if (resultat === "ERREUR_BD") {
      throw new Error("Erreur lors de l'appel du suivant.");
    }

    if (!resultat.startsWith("SUIVANT|")) {
      throw new Error("Réponse inattendue : " + resultat);
    }

    const p = resultat.split("|");

    afficherMessage("Étudiant appelé : " + p[2] + " " + p[3] + " (" + p[1] + ").");

    const file = await appelerSOAP(URLS.file, "consulterFile", {}, 0, 4);
    afficherFile(file);

  } catch (e) {
    afficherAlerte(texteErreur(e));

  } finally {
    enCours = false;
  }
}

// ----- Coulisses et démarrage -----

function basculerCoulisses() {
  const z = document.getElementById("coulisses");
  const b = document.getElementById("btn-coulisses");

  if (!z || !b) return;

  const masquer = !z.classList.contains("cache");
  z.classList.toggle("cache", masquer);
  b.textContent = masquer ? "Afficher" : "Masquer";
}

function initialiserSyGOST() {
  const associer = (id, evt, fn) => {
    const e = document.getElementById(id);
    if (e) e.addEventListener(evt, fn);
  };

  associer("btn-rech", "click", rechercher);
  associer("btn-payer", "click", encaisser);
  associer("btn-suivant", "click", appelerSuivant);
  associer("btn-coulisses", "click", basculerCoulisses);

  associer("btn-fermer", "click", () =>
    document.getElementById("bienvenue")?.classList.add("cache"));

  document.querySelectorAll(".carte-test").forEach(b => {
    b.addEventListener("click", () => {
      const champ = document.getElementById("carte");
      if (champ) champ.value = b.dataset.carte || "";
    });
  });

  document.title = NOM_APPLICATION + " : projet de démonstration";

  const nom = document.getElementById("nom-app");
  if (nom) nom.textContent = NOM_APPLICATION;

  creerEntetes();

  const liste = document.getElementById("liste");
  if (liste) liste.innerHTML = "";

  document.getElementById("vide")?.classList.remove("cache");
  document.getElementById("aucun-message")?.classList.remove("cache");
  document.getElementById("carte2")?.classList.add("cache");
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initialiserSyGOST);
} else {
  initialiserSyGOST();
}