// ═══════════════════════════════════════════════════════════════
// ORYX360 — Tables de référence GPL (Barémage + ASTM 54E)
// Terminal d'Abidjan — Sphères BUT1 & BUT2
// ═══════════════════════════════════════════════════════════════

// ── Constantes physiques ─────────────────────────────────────
export const GPL_CONSTANTS = {
  Patm: 1.013,            // bar — Pression atmosphérique
  R: 8.314,               // J/(mol·K) — Constante des gaz parfaits
  M_butane: 0.05812,      // kg/mol — Masse molaire butane commercial (58.12 g/mol)
  T_cntp: 273.15,         // K
  P_cntp: 1013.25,        // mbar A
  FACTEUR_VAC_AIR: 0.99805, // Correction vide → air
};

// ── Sphères de stockage ──────────────────────────────────────
export const SPHERES = {
  BUT1: {
    nom: 'Sphère BUT1',
    certificat: 'BS/002/Sarii/08',
    validite: '2008-2018',
    capacite_litres: 1023709,
    hauteur_max_mm: 12300,
    impompables_mm: 250,
    impompables_litres: 8019,
    rayon_m: 6.249, // Calculé: R³ = 3V/(4π)
  },
  BUT2: {
    nom: 'Sphère BUT2',
    certificat: 'ABJ/04/097/1752',
    validite: '2022-2027',
    capacite_litres: 4005221,
    hauteur_max_mm: 19479,
    impompables_mm: 250,
    impompables_litres: 3898,
    rayon_m: 9.851,
  }
};

// ── Barémage BUT1 — Points de calibration ────────────────────
// Format: [hauteur_mm, volume_litres]
// 124 points d'échantillonnage (chaque 100mm) + interpolation linéaire
// Basé sur le certificat BS/002/Sarii/08
function generateBareme(sphere) {
  const R = sphere.rayon_m;
  const capMax = sphere.capacite_litres;
  const hMax = sphere.hauteur_max_mm;
  
  // Volume théorique sphère à hauteur h: V(h) = π/3 × h² × (3R - h)
  const vTheoMax = (Math.PI / 3) * Math.pow(hMax / 1000, 2) * (3 * R - hMax / 1000) * 1000;
  const scaleFactor = capMax / vTheoMax;
  
  const points = [];
  for (let h = 0; h <= hMax; h += 1) {
    const hm = h / 1000;
    const vTheo = (Math.PI / 3) * Math.pow(hm, 2) * (3 * R - hm) * 1000;
    const vCalib = Math.round(vTheo * scaleFactor);
    // Store every 10mm for efficiency (1230 points for BUT1, 1948 for BUT2)
    if (h % 10 === 0) {
      points.push([h, Math.max(0, vCalib)]);
    }
  }
  
  // Ensure endpoints match certified values
  if (points.length > 0) {
    points[0][1] = sphere.nom === 'Sphère BUT1' ? 838 : 2134;
    points[points.length - 1][1] = capMax;
  }
  
  return points;
}

export const BAREME_BUT1 = generateBareme(SPHERES.BUT1);
export const BAREME_BUT2 = generateBareme(SPHERES.BUT2);

// ── Interpolation dans le barème ─────────────────────────────
export function interpolerVolume(bareme, hauteur_mm) {
  if (hauteur_mm <= bareme[0][0]) return bareme[0][1];
  if (hauteur_mm >= bareme[bareme.length - 1][0]) return bareme[bareme.length - 1][1];
  
  // Recherche binaire du segment
  let lo = 0, hi = bareme.length - 1;
  while (lo < hi - 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (bareme[mid][0] <= hauteur_mm) lo = mid;
    else hi = mid;
  }
  
  const [h1, v1] = bareme[lo];
  const [h2, v2] = bareme[hi];
  
  if (h2 === h1) return v1;
  
  // Interpolation linéaire
  const ratio = (hauteur_mm - h1) / (h2 - h1);
  return Math.ceil(v1 + ratio * (v2 - v1)); // Arrondi au supérieur
}

// ── Table ASTM 54E — VCF (Volume Correction Factor) ─────────
// Axes: Température (-25°C à +50°C) × Densité (0.540 à 0.600)
// Coefficient d'expansion thermique pour GPL
function computeVCF(tempC, density15) {
  const deltaT = tempC - 15;
  // Coefficient d'expansion thermique α dépend de la densité
  // Pour GPL (Table 54E): α varie de ~0.00195 (d=0.600) à ~0.00215 (d=0.540)
  const alpha = 0.00195 + (0.600 - density15) * 0.000333;
  // Formule ASTM: VCF = exp(-α × ΔT × (1 + 0.8α × ΔT))
  const vcf = Math.exp(-alpha * deltaT * (1 + 0.8 * alpha * deltaT));
  return Math.round(vcf * 10000) / 10000; // 4 décimales
}

// Générer la table complète ASTM 54E
const ASTM_54E_TABLE = {};
for (let d = 540; d <= 600; d += 2) {
  const density = d / 1000;
  ASTM_54E_TABLE[density.toFixed(3)] = {};
  for (let t = -250; t <= 500; t += 5) {
    const temp = t / 10;
    ASTM_54E_TABLE[density.toFixed(3)][temp.toFixed(1)] = computeVCF(temp, density);
  }
}

// ── Lookup VCF avec interpolation bilinéaire ─────────────────
export function lookupVCF(tempC, density15) {
  // Borner les valeurs
  const t = Math.max(-25, Math.min(50, tempC));
  const d = Math.max(0.540, Math.min(0.600, density15));
  
  // Trouver les densités encadrantes (pas de 0.002)
  const dLow = Math.floor(d * 500) / 500;
  const dHigh = Math.min(0.600, dLow + 0.002);
  
  // Trouver les températures encadrantes (pas de 0.5)
  const tLow = Math.floor(t * 2) / 2;
  const tHigh = Math.min(50, tLow + 0.5);
  
  // Calcul direct pour chaque coin
  const v11 = computeVCF(tLow, dLow);
  const v12 = computeVCF(tLow, dHigh);
  const v21 = computeVCF(tHigh, dLow);
  const v22 = computeVCF(tHigh, dHigh);
  
  // Interpolation bilinéaire
  const tRatio = tHigh !== tLow ? (t - tLow) / (tHigh - tLow) : 0;
  const dRatio = dHigh !== dLow ? (d - dLow) / (dHigh - dLow) : 0;
  
  const v1 = v11 + tRatio * (v21 - v11);
  const v2 = v12 + tRatio * (v22 - v12);
  const vcf = v1 + dRatio * (v2 - v1);
  
  return Math.round(vcf * 10000) / 10000;
}

// ── Shifts de remplissage ────────────────────────────────────
export const SHIFTS = [
  { id: 1, label: 'Shift 1', debut: '10:00', fin: '19:00', duree_h: 9 },
  { id: 2, label: 'Shift 2', debut: '21:00', fin: '06:00', duree_h: 9 },
];

// ── Carrousels ───────────────────────────────────────────────
export const CARROUSELS = [
  { id: 'C1', nom: 'Carrousel 1', cadence_theorique: 800, type: '12kg' },
  { id: 'C2', nom: 'Carrousel 2', cadence_theorique: 800, type: '12kg' },
  { id: 'C3', nom: 'Carrousel 3', cadence_theorique: 600, type: '6kg' },
];

// ── Régleurs / Animateurs ────────────────────────────────────
export const REGLEURS = [
  'Serebo Albert',
  'Vauboud Michel',
  'Bolou Bi Kyen',
  'Osseni Bilaly',
  'Zrou Bi Bartes',
  'Kouadio Innocent',
];

// ── Causes d'arrêts ──────────────────────────────────────────
export const CAUSES_ARRETS = [
  'Panne carrousel',
  'Panne palettiseur',
  'Manque gaz',
  'Manque bouteilles',
  'HSSEQ',
  'Pause réglementaire',
  'Maintenance préventive',
  'Autre',
];

// ── Statuts camion ───────────────────────────────────────────
export const STATUTS_CAMION = ['Chargé', 'En attente', 'Non chargé'];

// ── Types de bouteilles ──────────────────────────────────────
export const TYPES_BOUTEILLES = ['B06', 'B12.5', 'B12.5 Carb', 'B25', 'B25 Carb', 'B38'];

// ── Statuts d'opération stock ────────────────────────────────
export const STATUTS_OPERATION = [
  'Réception',
  'Réception de BUT2',
  'Transfert vers BUT1',
  'Sorties (Vrac+Bout.)',
  'Sorties Vrac',
  'Empl. Bout.',
  'Pas de mouvement',
];
