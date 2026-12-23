-- ============================================================
-- PROJET : GESTION INFIRMERIE (UIDT)
-- ============================================================
CREATE DATABASE gestion_infirmerie CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE gestion_infirmerie;

-- 1. Table des étudiants
CREATE TABLE Etudiant (
    id_etudiant     INT AUTO_INCREMENT PRIMARY KEY,
    numero_etudiant VARCHAR(20) NOT NULL UNIQUE,
    nom             VARCHAR(50) NOT NULL,
    prenom          VARCHAR(50) NOT NULL
);

-- 2. Table des comptes SyGOST simulés (un compte par étudiant)
CREATE TABLE Compte_SyGOST (
    id_compte   INT AUTO_INCREMENT PRIMARY KEY,
    id_etudiant INT NOT NULL,
    solde       DECIMAL(10,2) NOT NULL DEFAULT 0,
    FOREIGN KEY (id_etudiant) REFERENCES Etudiant(id_etudiant) ON DELETE CASCADE
);

-- 3. Table des paiements
CREATE TABLE Paiement (
    id_paiement   INT AUTO_INCREMENT PRIMARY KEY,
    id_etudiant   INT NOT NULL,
    montant       DECIMAL(10,2) NOT NULL,
    date_paiement DATETIME DEFAULT CURRENT_TIMESTAMP,
    statut        VARCHAR(20) NOT NULL, -- 'VALIDE' ou 'REFUSE'
    FOREIGN KEY (id_etudiant) REFERENCES Etudiant(id_etudiant) ON DELETE CASCADE
);

-- 4. Table de la liste d'attente
CREATE TABLE Liste_Attente (
    id_attente       INT AUTO_INCREMENT PRIMARY KEY,
    id_etudiant      INT NOT NULL,
    id_paiement      INT NOT NULL,
    date_inscription DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_etudiant) REFERENCES Etudiant(id_etudiant) ON DELETE CASCADE,
    FOREIGN KEY (id_paiement) REFERENCES Paiement(id_paiement) ON DELETE CASCADE
);

-- ============================================================
-- Données de test
-- ============================================================

INSERT INTO Etudiant (numero_etudiant, nom, prenom) VALUES
('25B2324', 'Gueye',       'Mouhamadou Moustapha'),
('25B1278', 'Mbengue',  'Abdourahmane'),
('25B0023', 'Bousso',   'Sokhna Awa'),
('25B0817', 'Toure',    'Ibrahima');

-- Soldes pour tester les différents cas de paiement :
--25B2324 : solde insuffisant (30 FCFA) -> teste le refus de paiement
-- 25B1278 : solde suffisant (3000 FCFA) -> teste le succès du paiement
--25B0023 : solde suffisant (500 FCFA)
--25B0817: solde suffisant (1000 FCFA)
INSERT INTO Compte_SyGOST (id_etudiant, solde) VALUES
(1, 30.00),
(2, 3000.00),
(3, 500.00),
(4, 1000.00);

-- Vérification de l'insertion
SELECT e.numero_etudiant, e.nom, e.prenom, c.solde AS solde_sygost
FROM Etudiant e
JOIN Compte_SyGOST c ON e.id_etudiant = c.id_etudiant;
