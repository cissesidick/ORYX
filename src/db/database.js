// ═══════════════════════════════════════════════════════════════
// ORYX360 — Couche d'accès sql.js (SQLite WebAssembly)
// ═══════════════════════════════════════════════════════════════
import initSqlJs from 'sql.js';
import { SEED_DATA, buildSeedSQL } from '../data/seedData';

let db = null;
let SQL = null;

// ── Persistance via IPC Electron ──────────────────────────────
const isElectron = () => !!window.electronAPI;

async function saveDB() {
  if (!db || !isElectron()) return;
  try {
    const data = db.export();
    await window.electronAPI.db.save(data.buffer);
  } catch (e) {
    console.warn('saveDB error:', e);
  }
}

// ── Initialisation ────────────────────────────────────────────
export async function initDB(onProgress) {
  // Construction du chemin absolu vers le fichier WASM
  const wasmPath = new URL("sql-wasm.wasm", window.location.href).href;
  console.log("Loading WASM from:", wasmPath);
  
  onProgress?.('Chargement du moteur SQLite…');
  SQL = await initSqlJs({ locateFile: () => wasmPath });

  onProgress?.('Lecture de la base de données…');

  let existingData = null;
  if (isElectron()) {
    try {
      existingData = await window.electronAPI.db.load();
    } catch (e) {
      console.warn('No existing DB found, starting fresh.');
    }
  }

  if (existingData) {
    db = new SQL.Database(new Uint8Array(existingData));
    onProgress?.('Base de données chargée.');
    await runSchema(); // S'assurer que les nouvelles tables sont créées
    await insertSeedData(); // Injecter les nouveaux articles (via INSERT OR IGNORE)
  } else {
    db = new SQL.Database();
    onProgress?.('Création du schéma…');
    await runSchema();
    onProgress?.('Insertion des données de démonstration…');
    await insertSeedData();
    await saveDB();
    onProgress?.('Base de données initialisée.');
  }

  return db;
}

// ── Exécution du schéma SQL ───────────────────────────────────
async function runSchema() {
  const schema = getSchemaSQL();
  db.run(schema);
  
  // Migrations pour les installations existantes
  try {
    // Si la table contient 'reference_piece', c'est l'ancien format. On la recrée.
    const columns = db.exec("PRAGMA table_info(magasin_pdr)");
    const hasOldCol = columns[0]?.values.some(c => c[1] === 'reference_piece');
    if (hasOldCol) {
      db.run("DROP TABLE magasin_pdr;");
      db.run(`CREATE TABLE magasin_pdr (
        id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, ce_id TEXT NOT NULL,
        article_id INTEGER, type_mvt TEXT, quantite INTEGER, 
        motif TEXT, stock_apres INTEGER, operateur_id INTEGER, section TEXT
      );`);
    }
  } catch(e) {}

  try { db.run("ALTER TABLE magasin_pdr ADD COLUMN article_id INTEGER;"); } catch(e){}
  try { db.run("ALTER TABLE magasin_pdr ADD COLUMN motif TEXT;"); } catch(e){}
  try { db.run("ALTER TABLE magasin_pdr ADD COLUMN section TEXT;"); } catch(e){}
  
  // Migrations Inventaires
  try {
    const columns = db.exec("PRAGMA table_info(inventaires)");
    const hasOldSections = columns[0]?.values.some(c => c[1] === 'sections');
    if (hasOldSections) {
      db.run("DROP TABLE inventaires;");
      db.run(`CREATE TABLE inventaires (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        date         TEXT NOT NULL,
        ce_id        TEXT NOT NULL,
        type         TEXT NOT NULL,
        section_i    TEXT DEFAULT '{}',
        section_ii   TEXT DEFAULT '{}',
        section_iii  TEXT DEFAULT '{}',
        section_iv   TEXT DEFAULT '{}',
        section_iv2  TEXT DEFAULT '{}',
        section_v    TEXT DEFAULT '{}',
        section_vi   TEXT DEFAULT '{}',
        operateur_id INTEGER,
        statut       TEXT DEFAULT 'saisie'
      );`);
    }
  } catch(e) {}

  try { db.run("ALTER TABLE inventaires ADD COLUMN section_i TEXT DEFAULT '{}';"); } catch(e){}
  try { db.run("ALTER TABLE inventaires ADD COLUMN section_ii TEXT DEFAULT '{}';"); } catch(e){}
  try { db.run("ALTER TABLE inventaires ADD COLUMN section_iii TEXT DEFAULT '{}';"); } catch(e){}
  try { db.run("ALTER TABLE inventaires ADD COLUMN section_iv TEXT DEFAULT '{}';"); } catch(e){}
  try { db.run("ALTER TABLE inventaires ADD COLUMN section_iv2 TEXT DEFAULT '{}';"); } catch(e){}
  try { db.run("ALTER TABLE inventaires ADD COLUMN section_v TEXT DEFAULT '{}';"); } catch(e){}
  try { db.run("ALTER TABLE inventaires ADD COLUMN section_vi TEXT DEFAULT '{}';"); } catch(e){}
  
  // Migrations Stocks Butane
  try { db.run("ALTER TABLE stocks_butane ADD COLUMN densite_obs REAL;"); } catch(e){}
  try { db.run("ALTER TABLE stocks_butane ADD COLUMN densite_15c REAL;"); } catch(e){}
  try { db.run("ALTER TABLE stocks_butane ADD COLUMN vcf_astm REAL;"); } catch(e){}
  try { db.run("ALTER TABLE stocks_butane ADD COLUMN volume_l REAL;"); } catch(e){}
  try { db.run("ALTER TABLE stocks_butane ADD COLUMN sage_x3_t REAL;"); } catch(e){}
  try { db.run("ALTER TABLE stocks_butane ADD COLUMN ecart_t REAL;"); } catch(e){}
  try { db.run("ALTER TABLE stocks_butane ADD COLUMN pct_capacite REAL;"); } catch(e){}
  try { db.run("ALTER TABLE stocks_butane ADD COLUMN ouverture_t REAL DEFAULT 0;"); } catch(e){}
  try { db.run("ALTER TABLE stocks_butane ADD COLUMN entrees_t REAL DEFAULT 0;"); } catch(e){}
  try { db.run("ALTER TABLE stocks_butane ADD COLUMN sorties_t REAL DEFAULT 0;"); } catch(e){}
  try { db.run("ALTER TABLE stocks_butane ADD COLUMN cloture_t REAL DEFAULT 0;"); } catch(e){}
  try { db.run("ALTER TABLE stocks_butane ADD COLUMN temp_gaz_c REAL;"); } catch(e){}
  try { db.run("ALTER TABLE stocks_butane ADD COLUMN pression_bar REAL;"); } catch(e){}

  // Migrations Entretien
  try {
    const columns = db.exec("PRAGMA table_info(entretien_bouteilles)");
    const hasOldCat = columns[0]?.values.some(c => c[1] === 'categorie');
    if (hasOldCat) {
      db.run("DROP TABLE entretien_bouteilles;");
      db.run(`CREATE TABLE entretien_bouteilles (
        id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, ce_id TEXT NOT NULL,
        type_entretien TEXT NOT NULL, activite TEXT, type_bouteille TEXT, quantite INTEGER, 
        fournisseur_id INTEGER, defaut TEXT, date_retour TEXT, statut TEXT DEFAULT 'en_cours',
        notes TEXT, operateur_id INTEGER
      );`);
    }
  } catch(e) {}

  try { db.run("ALTER TABLE entretien_bouteilles ADD COLUMN type_entretien TEXT;"); } catch(e){}
  try { db.run("ALTER TABLE entretien_bouteilles ADD COLUMN activite TEXT;"); } catch(e){}
  try { db.run("ALTER TABLE entretien_bouteilles ADD COLUMN type_bouteille TEXT;"); } catch(e){}
  try { db.run("ALTER TABLE entretien_bouteilles ADD COLUMN quantite INTEGER;"); } catch(e){}
  try { db.run("ALTER TABLE entretien_bouteilles ADD COLUMN fournisseur_id INTEGER;"); } catch(e){}
  try { db.run("ALTER TABLE entretien_bouteilles ADD COLUMN defaut TEXT;"); } catch(e){}
  try { db.run("ALTER TABLE entretien_bouteilles ADD COLUMN date_retour TEXT;"); } catch(e){}
  try { db.run("ALTER TABLE entretien_bouteilles ADD COLUMN statut TEXT DEFAULT 'en_cours';"); } catch(e){}
  try { db.run("ALTER TABLE entretien_bouteilles ADD COLUMN notes TEXT;"); } catch(e){}
}

// ── Seed Data ─────────────────────────────────────────────────
async function insertSeedData() {
  const statements = buildSeedSQL();
  for (const stmt of statements) {
    try { db.run(stmt); } catch (e) { console.warn('Seed error:', stmt, e); }
  }
}

// ── API publique ──────────────────────────────────────────────

/** Lecture — retourne tableau d'objets */
export function query(sql, params = []) {
  if (!db) throw new Error('DB not initialized');
  try {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();
    return rows;
  } catch (e) {
    console.error('query error:', sql, e);
    return [];
  }
}

/** Écriture — retourne { changes, lastInsertRowid } */
export function run(sql, params = []) {
  if (!db) throw new Error('DB not initialized');
  try {
    db.run(sql, params);
    const changes = db.getRowsModified();
    saveDB(); // Persistence asynchrone
    return { success: true, changes };
  } catch (e) {
    console.error('run error:', sql, e);
    return { success: false, error: e.message };
  }
}

/** Requête scalaire */
export function queryOne(sql, params = []) {
  const rows = query(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

/** Export CSV */
export function exportTableCSV(tableName) {
  const rows = query(`SELECT * FROM ${tableName}`);
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(';'),
    ...rows.map(r => headers.map(h => `"${r[h] ?? ''}"`).join(';'))
  ];
  return lines.join('\n');
}

/** Audit log automatique */
export function logAudit({ userId, login, role, action, module, detail, ceId, ip = '127.0.0.1' }) {
  run(
    `INSERT INTO audit_log (user_id, login, role, action, module, detail, ce_id, ip_addr)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [userId, login, role, action, module, detail || '', ceId || null, ip]
  );
}

// ── Schéma embarqué (copie compacte) ─────────────────────────
function getSchemaSQL() {
  return `
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;

-- 7.1 Tables de Référentiel (Données Maîtres)
CREATE TABLE IF NOT EXISTS centres_exp (
  id TEXT PRIMARY KEY, nom TEXT NOT NULL, ville TEXT NOT NULL, region TEXT NOT NULL, pays TEXT DEFAULT 'CI'
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT, nom TEXT NOT NULL, login TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('ADMIN','DO','DG','RE','CD','OP','AUDIT')),
  ce_id TEXT REFERENCES centres_exp(id), pwd_hash TEXT NOT NULL, actif INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS recipiants (
  id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT NOT NULL, nom TEXT NOT NULL, 
  cap_tonnes REAL NOT NULL, ce_id TEXT NOT NULL REFERENCES centres_exp(id), actif INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS transporteurs (
  id INTEGER PRIMARY KEY AUTOINCREMENT, nom TEXT NOT NULL, contact TEXT, actif INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS distributeurs (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ce_id TEXT NOT NULL REFERENCES centres_exp(id),
  nom TEXT NOT NULL, zone TEXT, contact TEXT, actif INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS camions (
  id INTEGER PRIMARY KEY AUTOINCREMENT, immat TEXT NOT NULL, chauffeur TEXT NOT NULL,
  distributeur_id INTEGER REFERENCES distributeurs(id), transporteur_id INTEGER REFERENCES transporteurs(id),
  cap_tonnes REAL, actif INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS types_bouteilles (
  id INTEGER PRIMARY KEY AUTOINCREMENT, label TEXT UNIQUE NOT NULL, 
  type_emballage TEXT DEFAULT 'Métallique', poids_kg REAL NOT NULL, ce_only TEXT
);
CREATE TABLE IF NOT EXISTS lignes_prod (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ce_id TEXT NOT NULL REFERENCES centres_exp(id), nom TEXT NOT NULL, actif INTEGER DEFAULT 1
);

-- 7.2 Tables Opérationnelles (Flux Journaliers)
CREATE TABLE IF NOT EXISTS stocks_butane (
  id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, ce_id TEXT NOT NULL, heure TEXT,
  recipient_id INTEGER REFERENCES recipiants(id), 
  hauteur_mm REAL, temperature_c REAL, temp_gaz_c REAL, pression_bar REAL,
  densite_obs REAL, densite_15c REAL, vcf_astm REAL,
  ouverture_t REAL DEFAULT 0, entrees_t REAL DEFAULT 0, sorties_t REAL DEFAULT 0, 
  cloture_t REAL DEFAULT 0, sage_x3_t REAL, ecart_t REAL,
  pct_capacite REAL, operateur_id INTEGER, statut TEXT DEFAULT 'saisie'
);
CREATE TABLE IF NOT EXISTS receptions_butane (
  id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, ce_id TEXT NOT NULL,
  type TEXT NOT NULL, nom_navire TEXT, transporteur_id INTEGER REFERENCES transporteurs(id),
  camion_id INTEGER REFERENCES camions(id), quantite_t REAL NOT NULL,
  recipient_id INTEGER REFERENCES recipiants(id), bl_num TEXT, operateur_id INTEGER, statut TEXT DEFAULT 'saisie'
);
CREATE TABLE IF NOT EXISTS transferts_butane (
  id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, 
  ce_origine TEXT NOT NULL, recipient_origine INTEGER,
  ce_dest TEXT NOT NULL, recipient_dest INTEGER, quantite_t REAL NOT NULL,
  bl_num TEXT, camion_id INTEGER, chauffeur TEXT, statut TEXT DEFAULT 'en_cours', operateur_id INTEGER
);
CREATE TABLE IF NOT EXISTS stocks_bouteilles (
  id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, ce_id TEXT NOT NULL,
  type_bouteille TEXT NOT NULL, pleines INTEGER DEFAULT 0, vides INTEGER DEFAULT 0,
  outil INTEGER DEFAULT 0, tampon INTEGER DEFAULT 0, defect INTEGER DEFAULT 0,
  operateur_id INTEGER, statut TEXT DEFAULT 'saisie'
);
CREATE TABLE IF NOT EXISTS bons_livraison (
  id INTEGER PRIMARY KEY AUTOINCREMENT, num_bl TEXT UNIQUE NOT NULL, date TEXT NOT NULL, 
  heure TEXT, ce_id TEXT NOT NULL, distributeur_id INTEGER REFERENCES distributeurs(id),
  camion_id INTEGER REFERENCES camions(id), quart TEXT, decharge TEXT DEFAULT '{}',
  charge TEXT DEFAULT '{}', operateur_id INTEGER, statut TEXT DEFAULT 'saisie', valide_par INTEGER
);
CREATE TABLE IF NOT EXISTS production (
  id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, ce_id TEXT NOT NULL, quart TEXT NOT NULL,
  ligne_id INTEGER REFERENCES lignes_prod(id), heure_debut TEXT, heure_fin TEXT,
  remplissages TEXT DEFAULT '{}', rebuts TEXT DEFAULT '{}', arrets TEXT DEFAULT '[]', 
  index_debut REAL, index_fin REAL, tonnage_calcule REAL,
  operateur_id INTEGER, statut TEXT DEFAULT 'saisie'
);

-- 7.2.1 Daily Dashboard Vridi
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
  shift            INTEGER,
  chef_ligne       TEXT,
  carrousel        TEXT,
  type_bouteille   TEXT,
  heure_debut      TEXT,
  heure_fin        TEXT,
  bouteilles_remplies INTEGER DEFAULT 0,
  bouteilles_rejetees INTEGER DEFAULT 0,
  arrets           TEXT DEFAULT '[]',
  total_arrets_min INTEGER DEFAULT 0,
  taux_fonct_pct   REAL,
  cadence_reelle   REAL,
  operateur_id INTEGER
);

CREATE TABLE IF NOT EXISTS mouvements_camions (
  id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, heure TEXT NOT NULL,
  type_mvt TEXT NOT NULL, immat_tracteur TEXT NOT NULL, immat_plateau TEXT,
  distributeur_id INTEGER REFERENCES distributeurs(id), chauffeur TEXT,
  ce_id TEXT NOT NULL, operateur_id INTEGER
);
CREATE TABLE IF NOT EXISTS retraits_bouteilles (
  id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, ligne_id INTEGER REFERENCES lignes_prod(id),
  type_retrait TEXT NOT NULL, type_bouteille TEXT, quantite INTEGER NOT NULL,
  ce_id TEXT NOT NULL, operateur_id INTEGER
);

-- 7.3 Tables d'Inventaire & Réconciliation
CREATE TABLE IF NOT EXISTS inventaires (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  date         TEXT NOT NULL,
  ce_id        TEXT NOT NULL,
  type         TEXT NOT NULL,
  section_i    TEXT DEFAULT '{}',
  section_ii   TEXT DEFAULT '{}',
  section_iii  TEXT DEFAULT '{}',
  section_iv   TEXT DEFAULT '{}',
  section_iv2  TEXT DEFAULT '{}',
  section_v    TEXT DEFAULT '{}',
  section_vi   TEXT DEFAULT '{}',
  operateur_id INTEGER,
  statut       TEXT DEFAULT 'saisie'
);
CREATE TABLE IF NOT EXISTS conso_energetique (
  id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, ce_id TEXT NOT NULL,
  type TEXT NOT NULL, equipement TEXT, index_debut REAL, index_fin REAL, conso REAL, cout_fcfa REAL, operateur_id INTEGER
);
CREATE TABLE IF NOT EXISTS consommations_nrj (
  id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, ce_id TEXT NOT NULL,
  index_elec REAL, index_eau REAL, index_air REAL, 
  conso_elec REAL, conso_eau REAL, conso_air REAL,
  operateur_id INTEGER, statut TEXT DEFAULT 'saisie'
);
CREATE TABLE IF NOT EXISTS entretien_bouteilles (
  id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, ce_id TEXT NOT NULL,
  type_entretien TEXT NOT NULL, activite TEXT, type_bouteille TEXT, quantite INTEGER, 
  fournisseur_id INTEGER, defaut TEXT, date_retour TEXT, statut TEXT DEFAULT 'en_cours',
  notes TEXT, operateur_id INTEGER
);
CREATE TABLE IF NOT EXISTS destruction_bouteilles (
  id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, ce_id TEXT NOT NULL,
  type_bouteille TEXT, nos_serie TEXT, fournisseur_id INTEGER, nom_huissier TEXT,
  prenom_huissier TEXT, rapport_path TEXT, certificat_path TEXT, operateur_id INTEGER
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

-- 7.4 Tables de Gouvernance & Traçabilité
CREATE TABLE IF NOT EXISTS corrections (
  id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, ce_id TEXT NOT NULL,
  module TEXT, champ TEXT, avant TEXT, apres TEXT, motif TEXT, demande_par INTEGER,
  approbations TEXT DEFAULT '{}', -- JSON {cd, re, do}
  statut TEXT DEFAULT 'en_attente_cd'
);
CREATE TABLE IF NOT EXISTS documents_legaux (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ce_id TEXT NOT NULL, type_doc TEXT NOT NULL,
  numero TEXT, date_debut TEXT, date_expiration TEXT, fichier_path TEXT, notes TEXT, actif INTEGER DEFAULT 1
);
CREATE TABLE IF NOT EXISTS fichiers_sync (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ce_id TEXT NOT NULL, 
  code_fichier TEXT NOT NULL, -- F01-F12
  chemin_local TEXT, chemin_sharepoint TEXT, last_sync TEXT, statut_sync TEXT DEFAULT 'ok'
);
CREATE TABLE IF NOT EXISTS documents_archive (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ce_id TEXT NOT NULL,
  nom_fichier TEXT NOT NULL, format TEXT, taille TEXT, date_ajout TEXT,
  chemin_local TEXT, operateur_id INTEGER
);
CREATE TABLE IF NOT EXISTS config (
  cle TEXT PRIMARY KEY, valeur TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT, dt_iso TEXT NOT NULL DEFAULT (datetime('now')),
  user_id INTEGER, login TEXT NOT NULL, role TEXT NOT NULL, action TEXT NOT NULL,
  module TEXT NOT NULL, detail TEXT, ce_id TEXT, ip_addr TEXT
);

-- Index pour la performance
CREATE INDEX IF NOT EXISTS idx_audit_dt ON audit_log(dt_iso);
CREATE INDEX IF NOT EXISTS idx_bl_num ON bons_livraison(num_bl);
CREATE INDEX IF NOT EXISTS idx_stocks_butane_date ON stocks_butane(date, ce_id);
  `;
}
