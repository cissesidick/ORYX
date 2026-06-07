// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module 2 : Stocks Butane (Vrac) — Calculs Réels GPL
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Droplets, Plus, ArrowUpRight, ArrowDownLeft, RefreshCw, 
  Database, Info, AlertTriangle, CheckCircle2, History, Ship, Truck,
  Thermometer, Gauge, Beaker, Calculator
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Inp, Sel, Btn, 
  Stat, ProgressBar, Modal, TableHeader, AlertBanner 
} from '../ui';
import { query, run, logAudit } from '../../db/database';
import { calculerStockGPL } from '../../utils/gplCalculations';
import { SPHERES, lookupVCF, interpolerVolume, BAREME_BUT1, BAREME_BUT2, GPL_CONSTANTS } from '../../data/gplTables';

export default function StocksButane({ currentUser, selectedCE }) {
  const [recipiants, setRecipiants] = useState([]);
  const [stocks, setStocks] = useState([]);
  const [receptions, setReceptions] = useState([]);
  const [showEntryModal, setShowEntryModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(null); // stock detail
  const [loading, setLoading] = useState(false);

  // Formulaire de saisie
  const [formData, setFormData] = useState({
    recipient_id: '',
    sphere_type: 'BUT2', // BUT1 ou BUT2
    hauteur_mm: '',
    temperature_c: '',
    temp_gaz_c: '',
    pression_bar: '',
    densite_obs: '0.5823',
    sage_x3_t: '',
  });

  // Résultat du calcul en temps réel
  const [calcResult, setCalcResult] = useState(null);

  // ── Chargement des données ──────────────────────────────────
  const loadData = () => {
    setLoading(true);
    try {
      const r = query('SELECT * FROM recipiants WHERE ce_id=? AND actif=1', [selectedCE]);
      setRecipiants(r);
      
      const s = query(`
        SELECT s.*, r.nom as recipient_nom, r.cap_tonnes, u.nom as operateur_nom
        FROM stocks_butane s
        JOIN recipiants r ON s.recipient_id = r.id
        LEFT JOIN users u ON s.operateur_id = u.id
        WHERE s.ce_id=?
        ORDER BY s.date DESC, s.id DESC
        LIMIT 20
      `, [selectedCE]);
      setStocks(s);

      const rec = query(`
        SELECT r.*, t.nom as transporteur_nom, c.immat as camion_immat
        FROM receptions_butane r
        LEFT JOIN transporteurs t ON r.transporteur_id = t.id
        LEFT JOIN camions c ON r.camion_id = c.id
        WHERE r.ce_id=?
        ORDER BY r.date DESC
        LIMIT 10
      `, [selectedCE]);
      setReceptions(rec);
    } catch (e) {
      console.error('StocksButane loadData error:', e);
    }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [selectedCE]);

  // ── Calcul en temps réel avec le moteur GPL ─────────────────
  useEffect(() => {
    const { hauteur_mm, temperature_c, temp_gaz_c, pression_bar, densite_obs, sphere_type } = formData;
    if (hauteur_mm && temperature_c && densite_obs) {
      try {
        const hasVapor = temp_gaz_c && pression_bar;
        if (hasVapor) {
          const result = calculerStockGPL({
            sphere: sphere_type,
            hauteur_mm: parseFloat(hauteur_mm),
            temperature_liq_c: parseFloat(temperature_c),
            temperature_vap_c: parseFloat(temp_gaz_c),
            pression_bar: parseFloat(pression_bar),
            densite_15c: parseFloat(densite_obs),
          });
          setCalcResult(result);
        } else {
          // Calcul simplifié sans phase vapeur
          const bareme = sphere_type === 'BUT1' ? BAREME_BUT1 : BAREME_BUT2;
          const vObs = interpolerVolume(bareme, parseFloat(hauteur_mm));
          const vcf = lookupVCF(parseFloat(temperature_c), parseFloat(densite_obs));
          const v15 = Math.ceil(vObs * vcf);
          const masseLiq = Math.round(v15 * parseFloat(densite_obs));
          setCalcResult({
            sphere: SPHERES[sphere_type].nom,
            volume_obs_litres: vObs,
            vcf,
            volume_15c_litres: v15,
            masse_liquide_kg: masseLiq,
            masse_totale_tonnes: masseLiq / 1000,
            poids_total_air: Math.round(masseLiq * GPL_CONSTANTS.FACTEUR_VAC_AIR),
            pct_remplissage: Math.round((vObs / SPHERES[sphere_type].capacite_litres) * 1000) / 10,
            partial: true,
          });
        }
      } catch (e) {
        console.error('Calcul GPL error:', e);
        setCalcResult(null);
      }
    } else {
      setCalcResult(null);
    }
  }, [formData]);

  const handleSaisieSubmit = (e) => {
    e.preventDefault();
    if (!calcResult) { alert('Calcul incomplet. Vérifiez les données saisies.'); return; }

    const date = new Date().toISOString().split('T')[0];
    const masseT = calcResult.masse_totale_tonnes || (calcResult.masse_liquide_kg / 1000);
    const rec = recipiants.find(r => r.id === parseInt(formData.recipient_id));
    
    const res = run(`
      INSERT INTO stocks_butane 
      (date, ce_id, recipient_id, hauteur_mm, temperature_c, temp_gaz_c, pression_bar, densite_obs, densite_15c, vcf_astm, volume_l, cloture_t, sage_x3_t, ecart_t, pct_capacite, operateur_id, statut)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      date, selectedCE, formData.recipient_id, 
      formData.hauteur_mm, formData.temperature_c, formData.temp_gaz_c, formData.pression_bar, 
      formData.densite_obs, formData.densite_obs, calcResult.vcf,
      calcResult.volume_obs_litres, masseT, formData.sage_x3_t, 
      formData.sage_x3_t ? (masseT - parseFloat(formData.sage_x3_t)) : 0,
      calcResult.pct_remplissage,
      currentUser.id, 'saisie'
    ]);

    if (res.success) {
      logAudit({ 
        userId: currentUser.id, login: currentUser.login, role: currentUser.role, 
        action: 'SAISIE', module: 'Stocks Butane', 
        detail: `Jauge ${formData.sphere_type}: H=${formData.hauteur_mm}mm → ${masseT.toFixed(3)} T (VCF=${calcResult.vcf})`, 
        ceId: selectedCE 
      });
      setShowEntryModal(false);
      setCalcResult(null);
      loadData();
    } else {
      alert("Erreur lors de la sauvegarde : " + res.error);
    }
  };

  // ── KPIs ────────────────────────────────────────────────────
  const kpis = useMemo(() => {
    const lastStocks = recipiants.map(r => stocks.find(s => s.recipient_id === r.id)).filter(Boolean);
    const total = lastStocks.reduce((acc, s) => acc + (s.cloture_t || 0), 0);
    const capTotal = recipiants.reduce((acc, r) => acc + (r.cap_tonnes || 0), 0);
    return {
      total,
      pct: capTotal > 0 ? (total / capTotal) * 100 : 0,
      count: recipiants.length
    };
  }, [recipiants, stocks]);

  // ── Ligne de détail calcul ──────────────────────────────────
  const CalcRow = ({ label, value, unit, highlight, warn }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
      <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: highlight ? 800 : 600, color: highlight ? 'var(--primary)' : warn ? 'var(--danger)' : 'var(--text-primary)' }}>
        {typeof value === 'number' ? value.toLocaleString('fr-FR') : value} {unit && <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{unit}</span>}
      </span>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Stocks Butane (Vrac)</h1>
          <p className="text-muted">Jaugeage certifié — Sphères BUT1 & BUT2 • ASTM 54E</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Btn variant="secondary" icon={RefreshCw} onClick={loadData}>Actualiser</Btn>
          <Btn variant="primary" icon={Plus} onClick={() => setShowEntryModal(true)}>Nouvelle Jauge</Btn>
        </div>
      </div>

      {/* ── KPIs ── */}
      <div className="grid grid-4">
        <KpiCard icon={Droplets} label="Stock Total CE" value={kpis.total.toFixed(2)} unit="T" color="blue" />
        <KpiCard icon={Database} label="Taux Remplissage" value={kpis.pct.toFixed(1)} unit="%" color={kpis.pct > 85 ? 'red' : 'blue'} />
        <KpiCard icon={Info} label="Récipiants Actifs" value={kpis.count} color="gray" />
        <KpiCard icon={Calculator} label="Méthode" value="ASTM 54E" color="green" />
      </div>

      {/* ── Sphères en cours ── */}
      <div className="grid grid-2">
        {recipiants.map(r => {
          const last = stocks.find(s => s.recipient_id === r.id);
          return (
            <Card key={r.id} style={{ cursor: 'pointer' }} onClick={() => last && setShowDetailModal(last)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{r.nom}</div>
                  <div className="text-xs text-muted">{r.type.toUpperCase()} • Capacité {r.cap_tonnes} T</div>
                </div>
                {last && <Badge label={last.statut} color={last.statut === 'valide' ? 'green' : 'orange'} />}
              </div>
              
              <div style={{ display: 'flex', gap: 24, margin: '16px 0' }}>
                <Stat value={last?.cloture_t?.toFixed(2) || '0.00'} unit="T" label="Stock Actuel" color="var(--primary)" />
                <Stat value={last?.temperature_c || '--'} unit="°C" label="T° Liquide" />
                <Stat value={last?.vcf_astm || '--'} unit="" label="VCF" />
                <Stat value={last?.pct_capacite?.toFixed(1) || '0'} unit="%" label="Remplissage" />
              </div>

              <ProgressBar value={last?.pct_capacite || 0} />
              
              <div style={{ marginTop: 12, fontSize: 11, color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                <span>Dernière jauge: {last?.date || 'N/A'}</span>
                <span>Par: {last?.operateur_nom || '---'}</span>
              </div>
            </Card>
          );
        })}
      </div>

      {/* ── Historique des Saisies ── */}
      <Card>
        <SectionTitle icon={History} color="blue">Historique des Saisies Journalières</SectionTitle>
        <div className="table-wrap">
          <table>
            <TableHeader cols={[
              { label: 'Date' }, { label: 'Récipient' }, { label: 'H (mm)', right: true }, 
              { label: 'T.Liq', right: true }, { label: 'T.Gaz', right: true }, { label: 'Pres (b)', right: true },
              { label: 'VCF', right: true }, { label: 'Masse (T)', right: true }, { label: 'Écart X3', right: true }, { label: 'Statut' }
            ]} />
            <tbody>
              {stocks.map(s => (
                <tr key={s.id} style={{ cursor: 'pointer' }} onClick={() => setShowDetailModal(s)}>
                  <td className="mono">{s.date}</td>
                  <td style={{ fontWeight: 600 }}>{s.recipient_nom}</td>
                  <td className="right mono">{s.hauteur_mm}</td>
                  <td className="right mono">{s.temperature_c}</td>
                  <td className="right mono">{s.temp_gaz_c || '--'}</td>
                  <td className="right mono">{s.pression_bar || '--'}</td>
                  <td className="right mono" style={{ color: 'var(--info)' }}>{s.vcf_astm || '--'}</td>
                  <td className="right mono" style={{ color: 'var(--primary)', fontWeight: 700 }}>{s.cloture_t?.toFixed(3)}</td>
                  <td className={`right mono ${Math.abs(s.ecart_t) > 0.5 ? 'badge-red' : ''}`}>{s.ecart_t?.toFixed(3) || '--'}</td>
                  <td><Badge label={s.statut} color={s.statut === 'valide' ? 'green' : 'orange'} dot /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ── Réceptions Navires/Camions ── */}
      <Card>
        <SectionTitle icon={Ship} color="purple">Dernières Réceptions Vrac</SectionTitle>
        <div className="table-wrap">
          <table>
            <TableHeader cols={[
              { label: 'Date' }, { label: 'Type' }, { label: 'Origine / Navire' }, 
              { label: 'Quantité (T)', right: true }, { label: 'BL No' }, { label: 'Transporteur' }, { label: 'Statut' }
            ]} />
            <tbody>
              {receptions.map(r => (
                <tr key={r.id}>
                  <td className="mono">{r.date}</td>
                  <td>
                    {r.type === 'navire' ? <Badge label="NAVIRE" color="purple" icon={Ship} /> : <Badge label="CAMION" color="blue" icon={Truck} />}
                  </td>
                  <td>{r.nom_navire || r.camion_immat || 'Transfert'}</td>
                  <td className="right mono" style={{ fontWeight: 700 }}>{r.quantite_t?.toFixed(2)}</td>
                  <td className="mono">{r.bl_num}</td>
                  <td className="text-xs">{r.transporteur_nom}</td>
                  <td><Badge label="REÇU" color="green" /></td>
                </tr>
              ))}
              {receptions.length === 0 && (
                <tr><td colSpan="7" className="text-center text-muted" style={{ padding: 40 }}>Aucune réception enregistrée pour ce CE.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ── Modal de Saisie Jauge ── */}
      {showEntryModal && (
        <Modal title="Nouvelle Jauge Physique — Calcul ASTM 54E" onClose={() => { setShowEntryModal(false); setCalcResult(null); }}>
          <form onSubmit={handleSaisieSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <AlertBanner type="info" icon={Calculator}>
              Calcul automatique certifié : Barémage → VCF (ASTM 54E) → Masse liquide + vapeur → Poids dans l'air
            </AlertBanner>
            
            <div className="grid grid-2">
              <Sel 
                label="Récipient" required 
                value={formData.recipient_id} 
                onChange={v => setFormData({...formData, recipient_id: v})}
                options={recipiants.map(r => ({ label: `${r.nom} (${r.cap_tonnes}T)`, value: r.id }))}
                placeholder="Sélectionner un récipient"
              />
              <Sel
                label="Sphère de référence" required
                value={formData.sphere_type}
                onChange={v => setFormData({...formData, sphere_type: v})}
                options={[
                  { label: `BUT1 — ${SPHERES.BUT1.capacite_litres.toLocaleString()} L`, value: 'BUT1' },
                  { label: `BUT2 — ${SPHERES.BUT2.capacite_litres.toLocaleString()} L`, value: 'BUT2' },
                ]}
              />
            </div>

            {/* Phase Liquide */}
            <SectionTitle icon={Droplets} color="blue">Phase Liquide</SectionTitle>
            <div className="grid grid-3">
              <Inp label="Hauteur Liquide" suffix="mm" required type="number" value={formData.hauteur_mm} onChange={v => setFormData({...formData, hauteur_mm: v})} />
              <Inp label="Temp. Liquide" suffix="°C" required type="number" step="0.1" value={formData.temperature_c} onChange={v => setFormData({...formData, temperature_c: v})} />
              <Inp label="Densité à 15°C" suffix="kg/L" required type="number" step="0.0001" value={formData.densite_obs} onChange={v => setFormData({...formData, densite_obs: v})} />
            </div>

            {/* Phase Vapeur */}
            <SectionTitle icon={Thermometer} color="red">Phase Vapeur (optionnel)</SectionTitle>
            <div className="grid grid-2">
              <Inp label="Temp. Gaz" suffix="°C" type="number" step="0.1" value={formData.temp_gaz_c} onChange={v => setFormData({...formData, temp_gaz_c: v})} />
              <Inp label="Pression" suffix="bar R" type="number" step="0.001" value={formData.pression_bar} onChange={v => setFormData({...formData, pression_bar: v})} />
            </div>

            {/* Réconciliation */}
            <div className="grid grid-1">
              <Inp label="Stock Sage X3 (optionnel)" suffix="T" type="number" step="0.001" value={formData.sage_x3_t} onChange={v => setFormData({...formData, sage_x3_t: v})} />
            </div>

            {/* ── Résultat du calcul en temps réel ── */}
            {calcResult && (
              <div style={{ background: 'var(--surface-2)', padding: 16, borderRadius: 10, border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: 10, letterSpacing: 0.5 }}>
                  📊 Résultat du calcul — {calcResult.sphere || formData.sphere_type}
                </div>
                
                <CalcRow label="Volume Observé (barémage)" value={calcResult.volume_obs_litres} unit="litres" />
                <CalcRow label="VCF (ASTM 54E)" value={calcResult.vcf} unit="" />
                <CalcRow label="Volume Corrigé à 15°C" value={calcResult.volume_15c_litres} unit="litres Std" />
                <CalcRow label="Masse GPL Liquide" value={calcResult.masse_liquide_kg} unit="kg Vac" />
                
                {!calcResult.partial && (
                  <>
                    <CalcRow label="Masse Vol. Vapeur" value={calcResult.masse_vol_vapeur} unit="kg/m³" />
                    <CalcRow label="Masse GPL Vapeur" value={calcResult.masse_vapeur_kg} unit="kg Vac" />
                    <CalcRow label="Masse Totale (Vide)" value={calcResult.masse_totale_vac} unit="kg Vac" />
                  </>
                )}
                
                <div style={{ marginTop: 10, paddingTop: 10, borderTop: '2px solid var(--primary)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                      {calcResult.partial ? 'Masse Liquide' : 'POIDS TOTAL (Air)'}
                    </span>
                    <span style={{ fontSize: 22, fontWeight: 900, color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>
                      {calcResult.masse_totale_tonnes?.toFixed(3) || (calcResult.masse_liquide_kg / 1000).toFixed(3)} T
                    </span>
                  </div>
                  <ProgressBar value={calcResult.pct_remplissage} />
                  <div className="text-xs text-muted" style={{ marginTop: 6, textAlign: 'right' }}>
                    Remplissage: {calcResult.pct_remplissage}%
                    {calcResult.partial && ' • ⚠ Phase vapeur non calculée'}
                  </div>
                </div>

                {formData.sage_x3_t && (
                  <CalcRow 
                    label="Écart Sage X3" 
                    value={(calcResult.masse_totale_tonnes - parseFloat(formData.sage_x3_t)).toFixed(3)} 
                    unit="T" 
                    warn={Math.abs(calcResult.masse_totale_tonnes - parseFloat(formData.sage_x3_t)) > 0.5}
                  />
                )}
              </div>
            )}

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <Btn variant="secondary" style={{ flex: 1 }} onClick={() => { setShowEntryModal(false); setCalcResult(null); }}>Annuler</Btn>
              <Btn variant="primary" style={{ flex: 2 }} type="submit" disabled={!calcResult}>Valider la Jauge</Btn>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Modal Détail d'une jauge ── */}
      {showDetailModal && (
        <Modal title={`Détail Jauge — ${showDetailModal.recipient_nom}`} onClose={() => setShowDetailModal(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <CalcRow label="Date" value={showDetailModal.date} />
            <CalcRow label="Hauteur" value={showDetailModal.hauteur_mm} unit="mm" />
            <CalcRow label="Température Liquide" value={showDetailModal.temperature_c} unit="°C" />
            <CalcRow label="Température Gaz" value={showDetailModal.temp_gaz_c || 'N/A'} unit="°C" />
            <CalcRow label="Pression" value={showDetailModal.pression_bar || 'N/A'} unit="bar R" />
            <CalcRow label="Densité 15°C" value={showDetailModal.densite_obs} unit="kg/L" />
            <CalcRow label="VCF ASTM 54E" value={showDetailModal.vcf_astm || '--'} />
            <CalcRow label="Volume Observé" value={showDetailModal.volume_l} unit="litres" />
            <CalcRow label="Masse Clôture" value={showDetailModal.cloture_t?.toFixed(3)} unit="T" highlight />
            {showDetailModal.sage_x3_t && <CalcRow label="Stock Sage X3" value={showDetailModal.sage_x3_t} unit="T" />}
            {showDetailModal.ecart_t && <CalcRow label="Écart" value={showDetailModal.ecart_t?.toFixed(3)} unit="T" warn={Math.abs(showDetailModal.ecart_t) > 0.5} />}
            <CalcRow label="Opérateur" value={showDetailModal.operateur_nom || '--'} />
            <CalcRow label="Statut" value={showDetailModal.statut} />
          </div>
        </Modal>
      )}

    </div>
  );
}
