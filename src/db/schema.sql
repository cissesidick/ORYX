-- ═══════════════════════════════════════════════════════════════
-- ORYX360 v4.0.0 — Schéma SQLite complet
-- ═══════════════════════════════════════════════════════════════

PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;

-- ── RÉFÉRENTIELS ─────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS centres_exp (
  id       TEXT PRIMARY KEY,
  nom      TEXT NOT NULL,
  ville    TEXT NOT NULL,
  region   TEXT NOT NULL,
  pays     TEXT DEFAULT 'CI'
);

CREATE TABLE IF NOT EXISTS users (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  nom        TEXT NOT NULL,
  login      TEXT UNIQUE NOT NULL,
  role       TEXT NOT NULL CHECK(role IN ('DO','DG','RE','CD','OP','AUDIT')),
  ce_id      TEXT REFERENCES centres_exp(id),
  pwd_hash   TEXT NOT NULL,
  actif      INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS recipiants (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  type        TEXT NOT NULL CHECK(type IN ('tank','sphere','reserv')),
  nom         TEXT NOT NULL,
  cap_tonnes  REAL NOT NULL,
  ce_id       TEXT NOT NULL REFERENCES centres_exp(id),
  actif       INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS transporteurs (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  nom     TEXT NOT NULL,
  contact TEXT,
  actif   INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS distributeurs (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  ce_id          TEXT NOT NULL REFERENCES centres_exp(id),
  nom            TEXT NOT NULL,
  zone           TEXT,
  contact        TEXT,
  actif          INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS camions (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  immat            TEXT NOT NULL,
  chauffeur        TEXT NOT NULL,
  distributeur_id  INTEGER REFERENCES distributeurs(id),
  transporteur_id  INTEGER REFERENCES transporteurs(id),
  cap_tonnes       REAL,
  actif            INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS types_bouteilles (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  label    TEXT UNIQUE NOT NULL, -- B6, B12.5, etc.
  type_emballage TEXT DEFAULT 'Métallique', -- Métallique, Composite, etc.
  poids_kg REAL NOT NULL,
  ce_only  TEXT REFERENCES centres_exp(id)
);

CREATE TABLE IF NOT EXISTS pdr_articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ce_id TEXT NOT NULL,
  reference TEXT UNIQUE NOT NULL, libelle TEXT NOT NULL,
  unite TEXT DEFAULT 'U', seuil_alerte INTEGER DEFAULT 0,
  stock_actuel INTEGER DEFAULT 0, actif INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS magasin_pdr (
  id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, ce_id TEXT NOT NULL,
  article_id INTEGER, type_mvt TEXT, quantite INTEGER, 
  motif TEXT, stock_apres INTEGER, operateur_id INTEGER
);

CREATE TABLE IF NOT EXISTS lignes_prod (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  ce_id TEXT NOT NULL REFERENCES centres_exp(id),
  nom   TEXT NOT NULL,
  actif INTEGER DEFAULT 1
);

-- ── OPÉRATIONNEL ──────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS stocks_butane (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  date            TEXT NOT NULL,
  ce_id           TEXT NOT NULL REFERENCES centres_exp(id),
  heure           TEXT,
  recipient_id    INTEGER REFERENCES recipiants(id),
  -- Phase liquide
  hauteur_mm      REAL,
  temperature_c   REAL, -- Temp Liquide
  temp_gaz_c      REAL, -- [NEW] Temp Gaz
  pression_bar    REAL, -- [NEW] Pression
  densite_obs     REAL,
  densite_15c     REAL,
  vcf_astm        REAL,
  volume_l        REAL,
  -- Stocks
  ouverture_t     REAL DEFAULT 0,
  entrees_t       REAL DEFAULT 0,
  sorties_t       REAL DEFAULT 0,
  cloture_t       REAL DEFAULT 0,
  sage_x3_t       REAL,
  ecart_t         REAL,
  pct_capacite    REAL,
  operateur_id    INTEGER REFERENCES users(id),
  statut          TEXT DEFAULT 'saisie' CHECK(statut IN ('saisie','valide','corrige'))
);

CREATE TABLE IF NOT EXISTS receptions_butane (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  date            TEXT NOT NULL,
  ce_id           TEXT NOT NULL REFERENCES centres_exp(id),
  type            TEXT NOT NULL CHECK(type IN ('navire','camion','transfert')),
  nom_navire      TEXT,
  port_depart     TEXT,
  transporteur_id INTEGER REFERENCES transporteurs(id),
  camion_id       INTEGER REFERENCES camions(id),
  quantite_t      REAL NOT NULL,
  recipient_id    INTEGER REFERENCES recipiants(id),
  bl_num          TEXT,
  heure_debut     TEXT,
  heure_fin       TEXT,
  operateur_id    INTEGER REFERENCES users(id),
  statut          TEXT DEFAULT 'saisie'
);

CREATE TABLE IF NOT EXISTS transferts_butane (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  date             TEXT NOT NULL,
  ce_origine       TEXT NOT NULL REFERENCES centres_exp(id),
  recipient_origine INTEGER REFERENCES recipiants(id),
  ce_dest          TEXT NOT NULL REFERENCES centres_exp(id),
  recipient_dest   INTEGER REFERENCES recipiants(id),
  quantite_t       REAL NOT NULL,
  bl_num           TEXT,
  camion_id        INTEGER REFERENCES camions(id),
  chauffeur        TEXT,
  statut           TEXT DEFAULT 'en_cours',
  operateur_id     INTEGER REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS stocks_bouteilles (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  date           TEXT NOT NULL,
  ce_id          TEXT NOT NULL REFERENCES centres_exp(id),
  type_bouteille TEXT NOT NULL REFERENCES types_bouteilles(label),
  pleines        INTEGER DEFAULT 0,
  vides          INTEGER DEFAULT 0,
  outil          INTEGER DEFAULT 0,
  tampon         INTEGER DEFAULT 0,
  defect         INTEGER DEFAULT 0,
  operateur_id   INTEGER REFERENCES users(id),
  statut         TEXT DEFAULT 'saisie'
);

CREATE TABLE IF NOT EXISTS bons_livraison (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  num_bl         TEXT NOT NULL,
  date           TEXT NOT NULL,
  heure_debut    TEXT,
  heure_fin      TEXT,
  ce_id          TEXT NOT NULL REFERENCES centres_exp(id),
  distributeur_id INTEGER REFERENCES distributeurs(id),
  camion_id      INTEGER REFERENCES camions(id),
  quart          TEXT CHECK(quart IN ('Jour','Nuit')),
  type_bl        TEXT CHECK(type_bl IN ('dechargement','chargement')),
  -- Déchargement: vides retournées par type (JSON)
  decharge_vides TEXT DEFAULT '{}',
  decharge_defect TEXT DEFAULT '{}',
  source_oryx    INTEGER DEFAULT 1,
  -- Chargement: pleines chargées (JSON)
  charge_pleines TEXT DEFAULT '{}',
  charge_plomb_ok TEXT DEFAULT '{}',
  charge_sans_plomb TEXT DEFAULT '{}',
  charge_rechargees TEXT DEFAULT '{}',
  charge_recond  TEXT DEFAULT '{}',
  operateur_id   INTEGER REFERENCES users(id),
  statut         TEXT DEFAULT 'saisie',
  valide_par     INTEGER REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS production (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  date        TEXT NOT NULL,
  ce_id       TEXT NOT NULL REFERENCES centres_exp(id),
  quart       TEXT NOT NULL CHECK(quart IN ('Jour','Nuit')),
  ligne_id    INTEGER REFERENCES lignes_prod(id),
  heure_debut TEXT,
  heure_fin   TEXT,
  -- Remplissages par type (JSON: {"B6":120,"B12.5":80,...})
  remplissages TEXT DEFAULT '{}',
  -- Performance
  index_debut  REAL,
  index_fin    REAL,
  tonnage_calcule REAL,
  -- Rebuts par type (JSON)
  rebuts       TEXT DEFAULT '{}',
  -- Arrêts (JSON array: [{heure_deb,heure_fin,duree,motif,obs}])
  arrets       TEXT DEFAULT '[]',
  operateur_id INTEGER REFERENCES users(id),
  statut       TEXT DEFAULT 'saisie'
);

CREATE TABLE IF NOT EXISTS mouvements_camions (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  date             TEXT NOT NULL,
  heure            TEXT NOT NULL,
  type_mvt         TEXT NOT NULL CHECK(type_mvt IN ('entree','sortie')),
  immat_tracteur   TEXT NOT NULL,
  immat_plateau    TEXT,
  distributeur_id  INTEGER REFERENCES distributeurs(id),
  chauffeur        TEXT,
  ce_id            TEXT NOT NULL REFERENCES centres_exp(id),
  operateur_id     INTEGER REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS retraits_bouteilles (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  date             TEXT NOT NULL,
  ligne_id         INTEGER REFERENCES lignes_prod(id),
  type_retrait     TEXT NOT NULL,
  type_bouteille   TEXT REFERENCES types_bouteilles(label),
  quantite         INTEGER NOT NULL,
  ce_id            TEXT NOT NULL REFERENCES centres_exp(id),
  operateur_id     INTEGER REFERENCES users(id)
);

-- ── DAILY DASHBOARD VRIDI ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS vridi_camions (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  date_rapport     TEXT NOT NULL,
  sn               TEXT,
  n_bc             TEXT,
  n_bl             TEXT,
  n_but6           TEXT,
  heure_entree_dc  TEXT,
  heure_entree_ce  TEXT,
  heure_sortie_ce  TEXT,
  statut           TEXT CHECK(statut IN ('Chargé', 'En attente', 'Non chargé')),
  transporteur     TEXT,
  camion           TEXT,
  chauffeur        TEXT,
  type_chargement  TEXT CHECK(type_chargement IN ('BOUTEILLES', 'VRAC')),
  destination      TEXT,
  marketeur        TEXT,
  -- Quantités (JSON: {"B06": {"pleines": 10, "vides": 10}, ...})
  quantites        TEXT DEFAULT '{}',
  quantite_vrac_kg REAL,
  duree_attente_min INTEGER,
  duree_charge_min  INTEGER,
  duree_gate2gate_min INTEGER,
  charge_jour_meme INTEGER DEFAULT 0,
  operateur_id     INTEGER REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS vridi_filling (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  date_rapport     TEXT NOT NULL,
  shift            INTEGER, -- 1 ou 2
  chef_ligne       TEXT,
  carrousel        TEXT,
  type_bouteille   TEXT,
  heure_debut      TEXT,
  heure_fin        TEXT,
  bouteilles_remplies INTEGER DEFAULT 0,
  bouteilles_rejetees INTEGER DEFAULT 0,
  -- Arrêts (JSON: [{"cause": "Panne carrousel", "duree_min": 15}])
  arrets           TEXT DEFAULT '[]',
  total_arrets_min INTEGER DEFAULT 0,
  taux_fonct_pct   REAL,
  cadence_reelle   REAL,
  operateur_id     INTEGER REFERENCES users(id)
);

-- ── INVENTAIRE & RÉCONCILIATION ───────────────────────────────

CREATE TABLE IF NOT EXISTS inventaires (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  date         TEXT NOT NULL,
  ce_id        TEXT NOT NULL REFERENCES centres_exp(id),
  type         TEXT NOT NULL CHECK(type IN ('ouverture','cloture','fin_mois')),
  -- Sections I..VI (JSON par type_bouteille)
  section_i    TEXT DEFAULT '{}',
  section_ii   TEXT DEFAULT '{}',
  section_iii  TEXT DEFAULT '{}',
  section_iv   TEXT DEFAULT '{}',
  section_iv2  TEXT DEFAULT '{}',
  section_v    TEXT DEFAULT '{}',
  section_vi   TEXT DEFAULT '{}',
  operateur_id INTEGER REFERENCES users(id),
  statut       TEXT DEFAULT 'saisie'
);

CREATE TABLE IF NOT EXISTS conso_energetique (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  date         TEXT NOT NULL,
  ce_id        TEXT NOT NULL REFERENCES centres_exp(id),
  type         TEXT NOT NULL CHECK(type IN ('electricite','eau','butane','gasoil')),
  equipement   TEXT NOT NULL,
  index_debut  REAL NOT NULL,
  index_fin    REAL NOT NULL,
  conso        REAL GENERATED ALWAYS AS (index_fin - index_debut) STORED,
  cout_fcfa    REAL,
  operateur_id INTEGER REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS consommations_nrj (
  id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, ce_id TEXT NOT NULL REFERENCES centres_exp(id),
  index_elec REAL, index_eau REAL, index_air REAL, 
  conso_elec REAL, conso_eau REAL, conso_air REAL,
  operateur_id INTEGER REFERENCES users(id), statut TEXT DEFAULT 'saisie'
);

CREATE TABLE IF NOT EXISTS entretien_bouteilles (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  date           TEXT NOT NULL,
  ce_id          TEXT NOT NULL REFERENCES centres_exp(id),
  type_entretien TEXT NOT NULL CHECK(type_entretien IN ('interne','externe')),
  activite       TEXT, -- Liste déroulante (Sablage, Peinture, etc.)
  type_bouteille TEXT REFERENCES types_bouteilles(label),
  quantite       INTEGER NOT NULL,
  fournisseur_id INTEGER REFERENCES transporteurs(id), -- Ou une table dédiée si besoin
  defaut         TEXT,
  date_retour    TEXT,
  statut         TEXT DEFAULT 'en_cours',
  notes          TEXT,
  operateur_id   INTEGER REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS destruction_bouteilles (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  date           TEXT NOT NULL,
  ce_id          TEXT NOT NULL REFERENCES centres_exp(id),
  type_bouteille TEXT REFERENCES types_bouteilles(label),
  nos_serie      TEXT, -- JSON ou liste séparée par virgule
  fournisseur_id INTEGER REFERENCES transporteurs(id),
  nom_huissier   TEXT,
  prenom_huissier TEXT,
  rapport_path   TEXT,
  certificat_path TEXT,
  operateur_id   INTEGER REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS magasin_pdr (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  date            TEXT NOT NULL,
  ce_id           TEXT NOT NULL REFERENCES centres_exp(id),
  section         TEXT NOT NULL CHECK(section IN ('A','B','C')),
  type_mvt        TEXT NOT NULL,
  reference_piece TEXT NOT NULL,
  libelle         TEXT NOT NULL,
  quantite        INTEGER NOT NULL,
  stock_apres     INTEGER,
  operateur_id    INTEGER REFERENCES users(id)
);

-- ── GOUVERNANCE ───────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS corrections (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  date         TEXT NOT NULL,
  ce_id        TEXT NOT NULL REFERENCES centres_exp(id),
  module       TEXT NOT NULL,
  champ        TEXT NOT NULL,
  avant        TEXT,
  apres        TEXT NOT NULL,
  motif        TEXT NOT NULL,
  demande_par  INTEGER NOT NULL REFERENCES users(id),
  -- Approbations (JSON: {cd:{user,dt,statut}, re:{...}, do:{...}})
  approbations TEXT DEFAULT '{}',
  statut       TEXT DEFAULT 'en_attente_cd'
    CHECK(statut IN ('en_attente_cd','en_attente_re','en_attente_do','approuve','rejete_cd','rejete_re','rejete_do'))
);

CREATE TABLE IF NOT EXISTS documents_legaux (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  ce_id           TEXT NOT NULL REFERENCES centres_exp(id),
  type_doc        TEXT NOT NULL,
  numero          TEXT,
  date_debut      TEXT NOT NULL,
  date_expiration TEXT NOT NULL,
  fichier_path    TEXT,
  notes           TEXT,
  actif           INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS fichiers_sync (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  ce_id              TEXT NOT NULL REFERENCES centres_exp(id),
  code_fichier       TEXT NOT NULL,
  chemin_local       TEXT,
  chemin_sharepoint  TEXT,
  last_sync          TEXT,
  statut_sync        TEXT DEFAULT 'ok' CHECK(statut_sync IN ('ok','en_attente','erreur'))
);

CREATE TABLE IF NOT EXISTS documents_archive (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ce_id TEXT NOT NULL REFERENCES centres_exp(id),
  nom_fichier TEXT NOT NULL, format TEXT, taille TEXT, date_ajout TEXT,
  chemin_local TEXT, operateur_id INTEGER REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS audit_log (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  dt_iso   TEXT NOT NULL DEFAULT (datetime('now')),
  user_id  INTEGER REFERENCES users(id),
  login    TEXT NOT NULL,
  role     TEXT NOT NULL,
  action   TEXT NOT NULL CHECK(action IN ('SAISIE','VALIDATION','CORRECTION','CONSULTATION','CONNEXION','EXPORT','DECONNEXION')),
  module   TEXT NOT NULL,
  detail   TEXT,
  ce_id    TEXT,
  ip_addr  TEXT
);

-- ── INDEX ─────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_stocks_butane_date_ce   ON stocks_butane(date, ce_id);
CREATE INDEX IF NOT EXISTS idx_stocks_bouteilles_date  ON stocks_bouteilles(date, ce_id);
CREATE INDEX IF NOT EXISTS idx_production_date_ce      ON production(date, ce_id);
CREATE INDEX IF NOT EXISTS idx_bons_date_ce            ON bons_livraison(date, ce_id);
CREATE INDEX IF NOT EXISTS idx_inventaires_date_ce     ON inventaires(date, ce_id);
CREATE INDEX IF NOT EXISTS idx_audit_dt                ON audit_log(dt_iso);
CREATE INDEX IF NOT EXISTS idx_corrections_statut      ON corrections(statut);
CREATE INDEX IF NOT EXISTS idx_docs_expiration         ON documents_legaux(date_expiration);
