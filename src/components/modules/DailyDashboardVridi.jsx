// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module : Daily Dashboard Vridi
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Truck, Factory, Clock, CheckCircle2, History, AlertTriangle, 
  BarChart3, RefreshCw, Plus, Users, Thermometer
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Inp, Sel, Btn, 
  Stat, ProgressBar, Modal, TableHeader, AlertBanner, Pill
} from '../ui';
import { query, run, logAudit } from '../../db/database';
import { 
  SHIFTS, CARROUSELS, REGLEURS, CAUSES_ARRETS, 
  STATUTS_CAMION, TYPES_BOUTEILLES 
} from '../../data/gplTables';
import { calculerDureesCamion, calculerTauxFonctionnement, calculerCadenceReelle } from '../../utils/gplCalculations';

export default function DailyDashboardVridi({ currentUser }) {
  const [activeTab, setActiveTab] = useState('camions'); // 'camions' | 'filling' | 'production'
  
  const [camions, setCamions] = useState([]);
  const [remplissages, setRemplissages] = useState([]);
  const [loading, setLoading] = useState(false);

  // Modals
  const [showCamionModal, setShowCamionModal] = useState(false);
  const [showFillingModal, setShowFillingModal] = useState(false);

  // Form Camion
  const [camionForm, setCamionForm] = useState({
    date_rapport: new Date().toISOString().split('T')[0],
    sn: '',
    n_bc: '',
    n_bl: '',
    n_but6: '',
    heure_entree_dc: '',
    heure_entree_ce: '',
    heure_sortie_ce: '',
    statut: 'Chargé',
    transporteur: '',
    camion: '',
    chauffeur: '',
    type_chargement: 'BOUTEILLES',
    destination: '',
    marketeur: '',
    quantites: {}, // { B06: {pleines: 0, vides: 0}, B12.5: {...} }
    quantite_vrac_kg: ''
  });

  // Form Filling
  const [fillingForm, setFillingForm] = useState({
    date_rapport: new Date().toISOString().split('T')[0],
    shift: 1,
    chef_ligne: REGLEURS[0],
    carrousel: 'C1',
    type_bouteille: 'B12.5',
    heure_debut: '',
    heure_fin: '',
    bouteilles_remplies: '',
    bouteilles_rejetees: '',
    arrets: []
  });

  const loadData = () => {
    setLoading(true);
    try {
      const c = query('SELECT * FROM vridi_camions ORDER BY date_rapport DESC, id DESC LIMIT 50');
      setCamions(c);

      const f = query('SELECT * FROM vridi_filling ORDER BY date_rapport DESC, id DESC LIMIT 50');
      setRemplissages(f);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  // ── Handlers Submit ──────────────────────────────────────────

  const handleCamionSubmit = (e) => {
    e.preventDefault();
    
    // Calcul KPIs temps
    const { duree_attente_min, duree_chargement_min, duree_gate_to_gate_min } = calculerDureesCamion(
      camionForm.heure_entree_dc, 
      camionForm.heure_entree_ce, 
      camionForm.heure_sortie_ce
    );

    let charge_jour_meme = 0;
    if (camionForm.heure_entree_dc && camionForm.heure_sortie_ce && camionForm.statut === 'Chargé') {
       // Simplification: si les durées sont valides, on considère chargé le jour même. 
       // En réalité il faudrait comparer les dates si elles étaient saisies, mais là on a que les heures.
       charge_jour_meme = 1;
    }

    const res = run(`
      INSERT INTO vridi_camions (
        date_rapport, sn, n_bc, n_bl, n_but6, heure_entree_dc, heure_entree_ce, heure_sortie_ce,
        statut, transporteur, camion, chauffeur, type_chargement, destination, marketeur,
        quantites, quantite_vrac_kg, duree_attente_min, duree_charge_min, duree_gate2gate_min, charge_jour_meme, operateur_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      camionForm.date_rapport, camionForm.sn, camionForm.n_bc, camionForm.n_bl, camionForm.n_but6,
      camionForm.heure_entree_dc, camionForm.heure_entree_ce, camionForm.heure_sortie_ce,
      camionForm.statut, camionForm.transporteur, camionForm.camion, camionForm.chauffeur,
      camionForm.type_chargement, camionForm.destination, camionForm.marketeur,
      JSON.stringify(camionForm.quantites), camionForm.quantite_vrac_kg || null,
      duree_attente_min, duree_chargement_min, duree_gate_to_gate_min, charge_jour_meme, currentUser.id
    ]);

    if (res.success) {
      logAudit({ userId: currentUser.id, login: currentUser.login, role: currentUser.role, action: 'SAISIE', module: 'Daily Dashboard', detail: `Enregistrement Camion ${camionForm.camion}`, ceId: 'CE-VRD' });
      setShowCamionModal(false);
      loadData();
    } else { alert(res.error); }
  };

  const handleFillingSubmit = (e) => {
    e.preventDefault();
    
    // Calcul temps et KPIs
    const parseHeure = (h) => {
      if (!h) return 0;
      const [hh, mm] = h.split(':').map(Number);
      return hh * 60 + mm;
    };
    
    let duree_shift_min = 0;
    if (fillingForm.heure_debut && fillingForm.heure_fin) {
      const hDeb = parseHeure(fillingForm.heure_debut);
      let hFin = parseHeure(fillingForm.heure_fin);
      if (hFin < hDeb) hFin += 24 * 60; // Dépassement minuit
      duree_shift_min = hFin - hDeb;
    }

    const total_arrets_min = fillingForm.arrets.reduce((acc, a) => acc + (parseInt(a.duree_min)||0), 0);
    const taux_fonct_pct = calculerTauxFonctionnement(duree_shift_min, total_arrets_min);
    const cadence_reelle = calculerCadenceReelle(fillingForm.bouteilles_remplies, duree_shift_min - total_arrets_min);

    const res = run(`
      INSERT INTO vridi_filling (
        date_rapport, shift, chef_ligne, carrousel, type_bouteille, heure_debut, heure_fin,
        bouteilles_remplies, bouteilles_rejetees, arrets, total_arrets_min, taux_fonct_pct, cadence_reelle, operateur_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      fillingForm.date_rapport, fillingForm.shift, fillingForm.chef_ligne, fillingForm.carrousel,
      fillingForm.type_bouteille, fillingForm.heure_debut, fillingForm.heure_fin,
      fillingForm.bouteilles_remplies, fillingForm.bouteilles_rejetees,
      JSON.stringify(fillingForm.arrets), total_arrets_min, taux_fonct_pct, cadence_reelle, currentUser.id
    ]);

    if (res.success) {
      logAudit({ userId: currentUser.id, login: currentUser.login, role: currentUser.role, action: 'SAISIE', module: 'Daily Dashboard', detail: `Enregistrement Remplissage Shift ${fillingForm.shift} / ${fillingForm.carrousel}`, ceId: 'CE-VRD' });
      setShowFillingModal(false);
      loadData();
    } else { alert(res.error); }
  };

  // ── KPIs Globaux ─────────────────────────────────────────────

  const kpisCamions = useMemo(() => {
    const ajd = camions.filter(c => c.date_rapport === new Date().toISOString().split('T')[0]);
    const charges = ajd.filter(c => c.statut === 'Chargé');
    
    let totalDureeG2G = 0;
    let countG2G = 0;
    charges.forEach(c => {
      if (c.duree_gate2gate_min) {
        totalDureeG2G += c.duree_gate2gate_min;
        countG2G++;
      }
    });
    
    return {
      total_ajd: ajd.length,
      charges_ajd: charges.length,
      attente_ajd: ajd.filter(c => c.statut === 'En attente').length,
      moy_gate2gate: countG2G > 0 ? Math.round(totalDureeG2G / countG2G) : 0
    };
  }, [camions]);

  const kpisFilling = useMemo(() => {
    const ajd = remplissages.filter(r => r.date_rapport === new Date().toISOString().split('T')[0]);
    const total_bouteilles = ajd.reduce((acc, r) => acc + (r.bouteilles_remplies || 0), 0);
    const total_rejets = ajd.reduce((acc, r) => acc + (r.bouteilles_rejetees || 0), 0);
    
    let tauxSum = 0, cadenceSum = 0;
    ajd.forEach(r => { tauxSum += r.taux_fonct_pct; cadenceSum += r.cadence_reelle; });
    
    return {
      total_bouteilles,
      total_rejets,
      moy_taux: ajd.length > 0 ? (tauxSum / ajd.length).toFixed(1) : 0,
      moy_cadence: ajd.length > 0 ? Math.round(cadenceSum / ajd.length) : 0
    };
  }, [remplissages]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── En-tête ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: 'linear-gradient(135deg, var(--primary), var(--accent))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <BarChart3 size={24} />
          </div>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800 }}>Daily Dashboard Vridi</h1>
            <p className="text-muted" style={{ fontSize: 13 }}>Chargement Camions & Remplissage Bouteilles</p>
          </div>
        </div>
        <div className="pills">
          <Pill label="DATA CAMIONS" active={activeTab === 'camions'} onClick={() => setActiveTab('camions')} />
          <Pill label="DATA FILLING" active={activeTab === 'filling'} onClick={() => setActiveTab('filling')} />
          <Pill label="PRODUCTION (Stocks)" active={activeTab === 'production'} onClick={() => setActiveTab('production')} />
        </div>
      </div>

      {/* ==============================================================================
          ONGLET 1 : DATA CAMIONS
          ============================================================================== */}
      {activeTab === 'camions' && (
        <>
          <div className="grid grid-4">
            <KpiCard icon={Truck} label="Camions Total (Jour)" value={kpisCamions.total_ajd} color="blue" />
            <KpiCard icon={CheckCircle2} label="Chargés" value={kpisCamions.charges_ajd} color="green" />
            <KpiCard icon={Clock} label="En attente" value={kpisCamions.attente_ajd} color="orange" />
            <KpiCard icon={History} label="Temps moyen G2G" value={kpisCamions.moy_gate2gate} unit="min" color="purple" />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 8 }}>
            <SectionTitle icon={Truck} color="blue" sub="Suivi des flux véhicules">Data Camions</SectionTitle>
            <div style={{ display: 'flex', gap: 10 }}>
              <Btn variant="secondary" icon={RefreshCw} onClick={loadData}>Actualiser</Btn>
              <Btn variant="primary" icon={Plus} onClick={() => setShowCamionModal(true)}>Saisir Camion</Btn>
            </div>
          </div>

          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-wrap">
              <table>
                <TableHeader cols={[
                  { label: 'Date' }, { label: 'Camion' }, { label: 'Transporteur' }, { label: 'Statut' },
                  { label: 'Type' }, { label: 'Entrée CE' }, { label: 'Sortie CE' }, 
                  { label: 'Attente', right: true }, { label: 'Charge', right: true }, { label: 'G2G', right: true }
                ]} />
                <tbody>
                  {camions.map(c => {
                    const errorAttente = c.statut !== 'Chargé' && c.duree_attente_min === null;
                    const errorCharge = c.statut !== 'Chargé' && c.duree_charge_min === null;
                    
                    return (
                      <tr key={c.id}>
                        <td className="mono">{c.date_rapport}</td>
                        <td className="mono" style={{ fontWeight: 700 }}>{c.camion}</td>
                        <td className="text-xs">{c.transporteur}</td>
                        <td>
                          <Badge 
                            label={c.statut} 
                            color={c.statut === 'Chargé' ? 'green' : c.statut === 'En attente' ? 'orange' : 'red'} 
                          />
                        </td>
                        <td><Badge label={c.type_chargement} color="gray" /></td>
                        <td className="mono">{c.heure_entree_ce || '--:--'}</td>
                        <td className="mono">{c.heure_sortie_ce || '--:--'}</td>
                        <td className="right mono">
                          {errorAttente ? <span style={{ color: 'var(--danger)', fontWeight: 700 }}>#Error</span> : `${c.duree_attente_min || 0}m`}
                        </td>
                        <td className="right mono">
                          {errorCharge ? <span style={{ color: 'var(--danger)', fontWeight: 700 }}>#Error</span> : `${c.duree_charge_min || 0}m`}
                        </td>
                        <td className="right mono" style={{ fontWeight: 700, color: 'var(--primary)' }}>
                          {c.duree_gate2gate_min ? `${c.duree_gate2gate_min}m` : '--'}
                        </td>
                      </tr>
                    );
                  })}
                  {camions.length === 0 && (
                    <tr><td colSpan="10" className="text-center text-muted" style={{ padding: 40 }}>Aucune donnée camion</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* ==============================================================================
          ONGLET 2 : DATA FILLING
          ============================================================================== */}
      {activeTab === 'filling' && (
        <>
          <div className="grid grid-4">
            <KpiCard icon={Factory} label="Bouteilles Remplies (Jour)" value={kpisFilling.total_bouteilles.toLocaleString()} color="blue" />
            <KpiCard icon={AlertTriangle} label="Bouteilles Rejetées" value={kpisFilling.total_rejets} color="red" />
            <KpiCard icon={Clock} label="Taux Fonctionnement" value={kpisFilling.moy_taux} unit="%" color="orange" />
            <KpiCard icon={History} label="Cadence Moyenne" value={kpisFilling.moy_cadence} unit="btl/h" color="purple" />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 8 }}>
            <SectionTitle icon={Factory} color="green" sub="Données de remplissage par carrousel">Data Filling</SectionTitle>
            <div style={{ display: 'flex', gap: 10 }}>
              <Btn variant="secondary" icon={RefreshCw} onClick={loadData}>Actualiser</Btn>
              <Btn variant="primary" icon={Plus} onClick={() => setShowFillingModal(true)}>Saisir Remplissage</Btn>
            </div>
          </div>

          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-wrap">
              <table>
                <TableHeader cols={[
                  { label: 'Date' }, { label: 'Shift' }, { label: 'Chef de ligne' }, { label: 'Carrousel' },
                  { label: 'Type Bouteille' }, { label: 'Horaires' }, { label: 'Total Btl.', right: true }, 
                  { label: 'Arrêts (m)', right: true }, { label: 'Taux Fonc.', right: true }, { label: 'Cadence', right: true }
                ]} />
                <tbody>
                  {remplissages.map(r => (
                    <tr key={r.id}>
                      <td className="mono">{r.date_rapport}</td>
                      <td><Badge label={`Shift ${r.shift}`} color="gray" /></td>
                      <td className="text-xs">{r.chef_ligne}</td>
                      <td><Badge label={r.carrousel} color="blue" /></td>
                      <td>{r.type_bouteille}</td>
                      <td className="mono">{r.heure_debut} - {r.heure_fin}</td>
                      <td className="right mono" style={{ fontWeight: 700 }}>{r.bouteilles_remplies}</td>
                      <td className="right mono" style={{ color: r.total_arrets_min > 30 ? 'var(--danger)' : 'inherit' }}>
                        {r.total_arrets_min}
                      </td>
                      <td className="right mono">
                        <span style={{ color: r.taux_fonct_pct < 80 ? 'var(--danger)' : 'var(--success)', fontWeight: 700 }}>
                          {r.taux_fonct_pct}%
                        </span>
                      </td>
                      <td className="right mono text-primary" style={{ fontWeight: 700 }}>{r.cadence_reelle}</td>
                    </tr>
                  ))}
                  {remplissages.length === 0 && (
                    <tr><td colSpan="10" className="text-center text-muted" style={{ padding: 40 }}>Aucune donnée de remplissage</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* ==============================================================================
          ONGLET 3 : DATA PRODUCTION (Aperçu Stocks)
          ============================================================================== */}
      {activeTab === 'production' && (
        <Card>
          <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
            <Factory size={48} style={{ opacity: 0.2, margin: '0 auto 16px' }} />
            <h3 style={{ fontSize: 18, color: 'var(--text-primary)', marginBottom: 8 }}>Data Production</h3>
            <p>Cet onglet est alimenté automatiquement par les modules "Stocks Butane" et "Inventaires".</p>
            <p style={{ fontSize: 13, marginTop: 16 }}>Il affichera le stock journalier (B06, B12.5, Tonnage gaz) à la clôture.</p>
          </div>
        </Card>
      )}

      {/* ==============================================================================
          MODALS DE SAISIE
          ============================================================================== */}
      
      {/* ── Modal Saisie Camion ── */}
      {showCamionModal && (
        <Modal title="Saisie — Data Camion" onClose={() => setShowCamionModal(false)}>
          <form onSubmit={handleCamionSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="grid grid-3">
              <Inp label="Date rapport" type="date" required value={camionForm.date_rapport} onChange={v => setCamionForm({...camionForm, date_rapport: v})} />
              <Inp label="N° SN" value={camionForm.sn} onChange={v => setCamionForm({...camionForm, sn: v})} />
              <Sel label="Statut" options={STATUTS_CAMION.map(s => ({label: s, value: s}))} value={camionForm.statut} onChange={v => setCamionForm({...camionForm, statut: v})} />
            </div>
            
            <div className="grid grid-3">
              <Inp label="Transporteur" required value={camionForm.transporteur} onChange={v => setCamionForm({...camionForm, transporteur: v})} />
              <Inp label="Camion (Immat)" required value={camionForm.camion} onChange={v => setCamionForm({...camionForm, camion: v})} />
              <Inp label="Chauffeur" value={camionForm.chauffeur} onChange={v => setCamionForm({...camionForm, chauffeur: v})} />
            </div>

            <SectionTitle icon={Clock} color="orange">Horaires (Double Clôture / CE)</SectionTitle>
            <div className="grid grid-3">
              <Inp label="Heure Entrée DC" type="time" value={camionForm.heure_entree_dc} onChange={v => setCamionForm({...camionForm, heure_entree_dc: v})} />
              <Inp label="Heure Entrée CE" type="time" value={camionForm.heure_entree_ce} onChange={v => setCamionForm({...camionForm, heure_entree_ce: v})} />
              <Inp label="Heure Sortie CE" type="time" value={camionForm.heure_sortie_ce} onChange={v => setCamionForm({...camionForm, heure_sortie_ce: v})} />
            </div>

            <SectionTitle icon={Factory} color="blue">Détails Chargement</SectionTitle>
            <div className="grid grid-2">
              <Sel label="Type Chargement" options={[{label:'BOUTEILLES', value:'BOUTEILLES'}, {label:'VRAC', value:'VRAC'}]} value={camionForm.type_chargement} onChange={v => setCamionForm({...camionForm, type_chargement: v})} />
              <Inp label="Destination" value={camionForm.destination} onChange={v => setCamionForm({...camionForm, destination: v})} />
            </div>

            {camionForm.type_chargement === 'VRAC' ? (
              <Inp label="Quantité Vrac (kg)" type="number" required value={camionForm.quantite_vrac_kg} onChange={v => setCamionForm({...camionForm, quantite_vrac_kg: v})} />
            ) : (
              <div style={{ background: 'var(--surface-2)', padding: 16, borderRadius: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>Quantités Bouteilles</div>
                <div className="grid grid-3" style={{ gap: 8 }}>
                  {TYPES_BOUTEILLES.map(t => (
                    <div key={t} style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                      <span style={{ width: 80, fontSize: 12 }}>{t}</span>
                      <Inp placeholder="Pleines" type="number" style={{ height: 32 }}
                        value={camionForm.quantites[t]?.pleines || ''} 
                        onChange={v => setCamionForm({...camionForm, quantites: {...camionForm.quantites, [t]: { ...camionForm.quantites[t], pleines: parseInt(v)||0 }}})} />
                      <Inp placeholder="Vides" type="number" style={{ height: 32 }}
                        value={camionForm.quantites[t]?.vides || ''} 
                        onChange={v => setCamionForm({...camionForm, quantites: {...camionForm.quantites, [t]: { ...camionForm.quantites[t], vides: parseInt(v)||0 }}})} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <Btn variant="secondary" style={{ flex: 1 }} onClick={() => setShowCamionModal(false)}>Annuler</Btn>
              <Btn variant="primary" style={{ flex: 2 }} type="submit">Enregistrer Camion</Btn>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Modal Saisie Filling ── */}
      {showFillingModal && (
        <Modal title="Saisie — Data Filling" onClose={() => setShowFillingModal(false)}>
          <form onSubmit={handleFillingSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="grid grid-2">
              <Inp label="Date rapport" type="date" required value={fillingForm.date_rapport} onChange={v => setFillingForm({...fillingForm, date_rapport: v})} />
              <Sel label="Shift" options={SHIFTS.map(s => ({label: s.label, value: s.id}))} value={fillingForm.shift} onChange={v => setFillingForm({...fillingForm, shift: parseInt(v)})} />
            </div>
            <div className="grid grid-3">
              <Sel label="Chef de ligne (Régleur)" options={REGLEURS.map(r => ({label: r, value: r}))} value={fillingForm.chef_ligne} onChange={v => setFillingForm({...fillingForm, chef_ligne: v})} />
              <Sel label="Carrousel" options={CARROUSELS.map(c => ({label: c.nom, value: c.id}))} value={fillingForm.carrousel} onChange={v => setFillingForm({...fillingForm, carrousel: v})} />
              <Sel label="Type Bouteille" options={[{label:'6kg', value:'6kg'}, {label:'12kg', value:'12kg'}]} value={fillingForm.type_bouteille} onChange={v => setFillingForm({...fillingForm, type_bouteille: v})} />
            </div>

            <div className="grid grid-2">
              <Inp label="Heure Début" type="time" required value={fillingForm.heure_debut} onChange={v => setFillingForm({...fillingForm, heure_debut: v})} />
              <Inp label="Heure Fin" type="time" required value={fillingForm.heure_fin} onChange={v => setFillingForm({...fillingForm, heure_fin: v})} />
            </div>

            <div className="grid grid-2">
              <Inp label="Bouteilles Remplies" type="number" required value={fillingForm.bouteilles_remplies} onChange={v => setFillingForm({...fillingForm, bouteilles_remplies: parseInt(v)||0})} />
              <Inp label="Bouteilles Rejetées" type="number" required value={fillingForm.bouteilles_rejetees} onChange={v => setFillingForm({...fillingForm, bouteilles_rejetees: parseInt(v)||0})} />
            </div>

            <SectionTitle icon={AlertTriangle} color="red">Arrêts</SectionTitle>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {fillingForm.arrets.map((a, i) => (
                <div key={i} className="grid grid-3" style={{ background: 'var(--surface-2)', padding: 10, borderRadius: 8, alignItems: 'end' }}>
                  <Sel label="Cause" options={CAUSES_ARRETS.map(c => ({label: c, value: c}))} value={a.cause} onChange={v => {
                    const newArr = [...fillingForm.arrets];
                    newArr[i].cause = v;
                    setFillingForm({...fillingForm, arrets: newArr});
                  }} />
                  <Inp label="Durée (min)" type="number" value={a.duree_min} onChange={v => {
                    const newArr = [...fillingForm.arrets];
                    newArr[i].duree_min = parseInt(v)||0;
                    setFillingForm({...fillingForm, arrets: newArr});
                  }} />
                  <Btn variant="secondary" onClick={() => {
                    setFillingForm({...fillingForm, arrets: fillingForm.arrets.filter((_, idx) => idx !== i)});
                  }}>Supprimer</Btn>
                </div>
              ))}
              <Btn variant="secondary" icon={Plus} onClick={() => setFillingForm({...fillingForm, arrets: [...fillingForm.arrets, {cause: CAUSES_ARRETS[0], duree_min: 0}]})}>Ajouter un arrêt</Btn>
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <Btn variant="secondary" style={{ flex: 1 }} onClick={() => setShowFillingModal(false)}>Annuler</Btn>
              <Btn variant="primary" style={{ flex: 2 }} type="submit">Enregistrer Remplissage</Btn>
            </div>
          </form>
        </Modal>
      )}

    </div>
  );
}
