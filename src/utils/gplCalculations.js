// ═══════════════════════════════════════════════════════════════
// ORYX360 — Moteur de calcul GPL (Jaugeage citerne/sphère)
// Formules certifiées — Terminal d'Abidjan Vridi
// ═══════════════════════════════════════════════════════════════
import {
  GPL_CONSTANTS, SPHERES,
  BAREME_BUT1, BAREME_BUT2,
  interpolerVolume, lookupVCF
} from '../data/gplTables';

const { Patm, R, M_butane, FACTEUR_VAC_AIR } = GPL_CONSTANTS;

/**
 * Pipeline complet de calcul de stock GPL pour une sphère
 * @param {Object} params
 * @param {string} params.sphere - 'BUT1' ou 'BUT2'
 * @param {number} params.hauteur_mm - Hauteur liquide mesurée (mm)
 * @param {number} params.temperature_liq_c - Température phase liquide (°C)
 * @param {number} params.temperature_vap_c - Température phase vapeur (°C)
 * @param {number} params.pression_bar - Pression relative (bar R)
 * @param {number} params.densite_15c - Densité à 15°C (kg/L Std)
 * @returns {Object} Résultats détaillés du calcul
 */
export function calculerStockGPL({
  sphere = 'BUT2',
  hauteur_mm,
  temperature_liq_c,
  temperature_vap_c,
  pression_bar,
  densite_15c
}) {
  const sphereInfo = SPHERES[sphere];
  if (!sphereInfo) throw new Error(`Sphère inconnue: ${sphere}`);

  const bareme = sphere === 'BUT1' ? BAREME_BUT1 : BAREME_BUT2;

  // ═══ PHASE LIQUIDE ═══

  // 1. Volume observé via table de barémage
  const volume_obs_litres = interpolerVolume(bareme, hauteur_mm);

  // 2. VCF via table ASTM 54E
  const vcf = lookupVCF(temperature_liq_c, densite_15c);

  // 3. Volume corrigé à 15°C
  const volume_15c_litres = Math.ceil(volume_obs_litres * vcf);

  // 4. Masse GPL liquide (kg Vac)
  const masse_liquide_kg = Math.round(volume_15c_litres * densite_15c);

  // ═══ PHASE VAPEUR ═══

  // 5. Pression absolue (Pa)
  const pression_abs_bar = pression_bar + Patm;
  const pression_abs_pa = pression_abs_bar * 100000;

  // 6. Température absolue (K)
  const temperature_vap_k = temperature_vap_c + 273.15;

  // 7. Masse volumique vapeur: ρv = (Pabs × M) / (R × T)
  const masse_vol_vapeur = (pression_abs_pa * M_butane) / (R * temperature_vap_k);

  // 8. Volume vapeur (litres puis m³)
  const volume_vapeur_litres = sphereInfo.capacite_litres - volume_obs_litres;
  const volume_vapeur_m3 = volume_vapeur_litres / 1000;

  // 9. Masse GPL vapeur (kg Vac)
  const masse_vapeur_kg = Math.round(masse_vol_vapeur * volume_vapeur_m3);

  // ═══ TOTAUX ═══

  // 10. Masse totale dans le vide
  const masse_totale_vac = masse_liquide_kg + masse_vapeur_kg;

  // 11. Poids total dans l'air
  const poids_total_air = Math.round(masse_totale_vac * FACTEUR_VAC_AIR);

  // 12. Creux (volume disponible)
  const creux_litres = sphereInfo.capacite_litres - volume_obs_litres;

  // 13. Pourcentage de remplissage
  const pct_remplissage = (volume_obs_litres / sphereInfo.capacite_litres) * 100;

  // 14. Masse en tonnes
  const masse_totale_tonnes = poids_total_air / 1000;

  return {
    // Infos sphère
    sphere: sphereInfo.nom,
    sphere_id: sphere,
    capacite_litres: sphereInfo.capacite_litres,

    // Phase liquide
    hauteur_mm,
    volume_obs_litres,
    vcf,
    volume_15c_litres,
    masse_liquide_kg,

    // Phase vapeur
    temperature_vap_c,
    temperature_vap_k,
    pression_bar,
    pression_abs_bar,
    pression_abs_pa,
    masse_vol_vapeur: Math.round(masse_vol_vapeur * 10000) / 10000,
    volume_vapeur_litres,
    volume_vapeur_m3,
    masse_vapeur_kg,

    // Totaux
    masse_totale_vac,
    poids_total_air,
    masse_totale_tonnes: Math.round(masse_totale_tonnes * 1000) / 1000,
    creux_litres,
    pct_remplissage: Math.round(pct_remplissage * 10) / 10,

    // Paramètres d'entrée
    temperature_liq_c,
    densite_15c,
  };
}

/**
 * Calcul simplifié — masse liquide uniquement (sans phase vapeur)
 * Utile quand on n'a pas les données de pression/température vapeur
 */
export function calculerMasseLiquide(sphere, hauteur_mm, temperature_c, densite_15c) {
  const bareme = sphere === 'BUT1' ? BAREME_BUT1 : BAREME_BUT2;
  const vObs = interpolerVolume(bareme, hauteur_mm);
  const vcf = lookupVCF(temperature_c, densite_15c);
  const v15 = Math.ceil(vObs * vcf);
  return Math.round(v15 * densite_15c);
}

/**
 * Calcul des KPIs de durée pour les camions
 */
export function calculerDureesCamion(heureEntreeDC, heureEntreeCE, heureSortieCE) {
  const parseHeure = (h) => {
    if (!h) return null;
    const [hh, mm] = h.split(':').map(Number);
    return hh * 60 + mm;
  };

  const tEntreeDC = parseHeure(heureEntreeDC);
  const tEntreeCE = parseHeure(heureEntreeCE);
  const tSortieCE = parseHeure(heureSortieCE);

  return {
    duree_attente_min: tEntreeDC && tEntreeCE ? Math.max(0, tEntreeCE - tEntreeDC) : null,
    duree_chargement_min: tEntreeCE && tSortieCE ? Math.max(0, tSortieCE - tEntreeCE) : null,
    duree_gate_to_gate_min: tEntreeDC && tSortieCE ? Math.max(0, tSortieCE - tEntreeDC) : null,
  };
}

/**
 * Calcul du taux de fonctionnement d'un carrousel
 */
export function calculerTauxFonctionnement(duree_shift_min, total_arrets_min) {
  if (!duree_shift_min || duree_shift_min <= 0) return 0;
  return Math.round(((duree_shift_min - total_arrets_min) / duree_shift_min) * 100 * 10) / 10;
}

/**
 * Calcul de la cadence réelle de remplissage
 */
export function calculerCadenceReelle(nb_bouteilles, duree_fonctionnement_min) {
  if (!duree_fonctionnement_min || duree_fonctionnement_min <= 0) return 0;
  const heures = duree_fonctionnement_min / 60;
  return Math.round(nb_bouteilles / heures);
}
