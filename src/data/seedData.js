// ═══════════════════════════════════════════════════════════════
// ORYX360 — Données de démonstration initiales (Seed Data)
// ═══════════════════════════════════════════════════════════════

export const SEED_DATA = {
  centres: [
    { id: 'CE-VRD', nom: 'Dépôt Vridi (HQ)', ville: 'Abidjan', region: 'Lagunes' },
    { id: 'CE-ABG', nom: 'Dépôt Abengourou', ville: 'Abengourou', region: 'Indénié-Djuablin' },
    { id: 'CE-BKE', nom: 'Dépôt Bouaké', ville: 'Bouaké', region: 'Gbêkê' }
  ],
  users: [
    { nom: 'Jean Marc', login: 'jean marc', pwd: 'jean123', role: 'ADMIN', ce_id: null },
    { nom: 'Jean-Marc Kouamé', login: 'jm.kouame', pwd: 'admin123', role: 'DO', ce_id: null },
    { nom: 'Koffi Assoumou', login: 'k.assoumou', pwd: 'admin123', role: 'RE', ce_id: 'CE-VRD' },
    { nom: 'Bakary Traoré', login: 'b.traore', pwd: 'admin123', role: 'CD', ce_id: 'CE-VRD' },
    { nom: 'Yao Kpan', login: 'y.kpan', pwd: 'admin123', role: 'OP', ce_id: 'CE-VRD' }
  ],
  recipiants: [
    { type: 'Sphère', nom: 'S101', cap: 2000, ce_id: 'CE-VRD' },
    { type: 'Cigare', nom: 'C201', cap: 500, ce_id: 'CE-VRD' }
  ],
  types_bouteilles: [
    { label: 'B6', poids_kg: 6 },
    { label: 'B12.5', poids_kg: 12.5 },
    { label: 'B28', poids_kg: 28 },
    { label: 'B50', poids_kg: 50 }
  ],
  transporteurs: [{ nom: 'ORYX LOGISTICS', contact: 'M. Touré' }],
  distributeurs: [{ ce_id: 'CE-VRD', nom: 'SOCIÉTÉ IVOIRIENNE DE GAZ', zone: 'Abidjan Sud', contact: 'M. Koné' }],
  camions: [{ immat: '1234JK01', chauffeur: 'Moussa Konaté', dist_id: 1, trans_id: 1, cap: 25 }],
  lignes_prod: [{ ce_id: 'CE-VRD', nom: 'Carrousel A (B12.5)' }],
  articles_pdr: [
    { ce_id: 'CE-VRD', ref: 'RBN-001', label: 'Robinet SRG B12.5', unite: 'U', seuil: 100, stock: 450 },
    { ce_id: 'CE-VRD', ref: 'JNT-002', label: 'Joint Néoprène 20mm', unite: 'U', seuil: 500, stock: 1200 },
    { ce_id: 'CE-VRD', ref: 'PNT-OR', label: 'Peinture Orange RAL 2004', unite: 'Fut', seuil: 20, stock: 15 },
    { ce_id: 'CE-VRD', ref: 'SPP-09', label: 'Soupape Sécurité Carrousel', unite: 'U', seuil: 5, stock: 4 }
  ],
  documents_defaut: [
    { ce_id: 'CE-VRD', nom: 'Plan_Masse_VRD_2024.pdf', format: 'PDF', taille: '4.2 KB', date: '2024-03-12' },
    { ce_id: 'CE-VRD', nom: 'Certificat_Calibration_Jauge_P1.pdf', format: 'PDF', taille: '1.1 KB', date: '2024-04-05' },
    { ce_id: 'CE-VRD', nom: 'Manuel_Securite_Incendie.pdf', format: 'PDF', taille: '2.5 KB', date: '2024-01-20' }
  ]
};

export function buildSeedSQL() {
  const sql = [];
  SEED_DATA.centres.forEach(c => sql.push(`INSERT OR IGNORE INTO centres_exp (id, nom, ville, region) VALUES ('${c.id}', '${c.nom}', '${c.ville}', '${c.region}')`));
  SEED_DATA.users.forEach(u => sql.push(`INSERT OR IGNORE INTO users (nom, login, pwd_hash, role, ce_id) VALUES ('${u.nom}', '${u.login}', '${u.pwd}', '${u.role}', ${u.ce_id ? `'${u.ce_id}'` : 'NULL'})`));
  SEED_DATA.recipiants.forEach(r => sql.push(`INSERT OR IGNORE INTO recipiants (type, nom, cap_tonnes, ce_id) VALUES ('${r.type}', '${r.nom}', ${r.cap}, '${r.ce_id}')`));
  SEED_DATA.types_bouteilles.forEach(t => sql.push(`INSERT OR IGNORE INTO types_bouteilles (label, poids_kg) VALUES ('${t.label}', ${t.poids_kg})`));
  SEED_DATA.transporteurs.forEach(t => sql.push(`INSERT OR IGNORE INTO transporteurs (nom, contact) VALUES ('${t.nom}', '${t.contact}')`));
  SEED_DATA.distributeurs.forEach(d => sql.push(`INSERT OR IGNORE INTO distributeurs (ce_id, nom, zone, contact) VALUES ('${d.ce_id}', '${d.nom}', '${d.zone}', '${d.contact}')`));
  SEED_DATA.camions.forEach(c => sql.push(`INSERT OR IGNORE INTO camions (immat, chauffeur, distributeur_id, transporteur_id, cap_tonnes) VALUES ('${c.immat}', '${c.chauffeur}', ${c.dist_id || 'NULL'}, ${c.trans_id || 'NULL'}, ${c.cap})`));
  SEED_DATA.lignes_prod.forEach(l => sql.push(`INSERT OR IGNORE INTO lignes_prod (ce_id, nom) VALUES ('${l.ce_id}', '${l.nom}')`));
  SEED_DATA.articles_pdr.forEach(a => sql.push(`INSERT OR IGNORE INTO pdr_articles (ce_id, reference, libelle, unite, seuil_alerte, stock_actuel) VALUES ('${a.ce_id}', '${a.ref}', '${a.label}', '${a.unite}', ${a.seuil}, ${a.stock})`));
  SEED_DATA.documents_defaut.forEach(d => sql.push(`INSERT OR IGNORE INTO documents_archive (ce_id, nom_fichier, format, taille, date_ajout) VALUES ('${d.ce_id}', '${d.nom}', '${d.format}', '${d.taille}', '${d.date}')`));
  // Config / Paramètres
  const configs = [
    { k: 'prix_butane_vrac', v: '645000' },
    { k: 'seuil_alerte_butane', v: '15' },
    { k: 'coeff_expansion_astm', v: '0.0021' },
    { k: 'tarif_b6', v: '6000' },
    { k: 'tarif_b12.5', v: '12500' },
    { k: 'tarif_b28', v: '28000' },
    { k: 'tarif_b50', v: '50000' }
  ];
  configs.forEach(c => sql.push(`INSERT OR IGNORE INTO config (cle, valeur) VALUES ('${c.k}', '${c.v}')`));

  return sql;
}

// ── DONNÉES DU DASHBOARD ──────────────────────────────────────
export const MOCK_KPI = {
  stockTotal_t: 1240.5,
  bouteilles_pleines: 45200,
  taux_rebut_pct: 1.2,
  approbations_att: 4,
  docs_alerte: 2,
  bl_jour: 12,
  sync_pct: 100,
  stockVRD_pct: 74.9
};

export const MOCK_CHART_DATA = {
  evolutionStocks7j: [
    { jour: 'Lun', vrd: 500, abg: 100, bke: 80, dla: 70 },
    { jour: 'Mar', vrd: 520, abg: 110, bke: 85, dla: 75 },
    { jour: 'Mer', vrd: 480, abg: 105, bke: 90, dla: 80 },
    { jour: 'Jeu', vrd: 550, abg: 120, bke: 95, dla: 85 },
    { jour: 'Ven', vrd: 600, abg: 130, bke: 100, dla: 90 },
    { jour: 'Sam', vrd: 580, abg: 125, bke: 98, dla: 88 },
    { jour: 'Dim', vrd: 598, abg: 122, bke: 96, dla: 86 }
  ],
  repartitionCE: [
    { name: 'CE-VRD', value: 800.5, fill: '#3D91F5' },
    { name: 'CE-ABG', value: 120.2, fill: '#00C48C' },
    { name: 'CE-BKE', value: 150.8, fill: '#FF6B00' },
    { name: 'CE-DLA', value: 110.0, fill: '#A855F7' }
  ],
  productionJour: [
    { ce: 'CE-VRD', b6: 400, b125: 800, b15: 100, b25: 50, b38: 20 },
    { ce: 'CE-ABG', b6: 100, b125: 300, b15: 20, b25: 10, b38: 5 },
    { ce: 'CE-BKE', b6: 150, b125: 400, b15: 30, b25: 15, b38: 10 },
    { ce: 'CE-DLA', b6: 80, b125: 250, b15: 15, b25: 8, b38: 4 }
  ]
};
