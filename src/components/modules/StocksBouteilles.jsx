// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module 3 : Stocks Bouteilles
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Package, Plus, Search, Filter, Save, History, 
  ChevronRight, AlertCircle, Info, ArrowRightLeft
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Inp, Sel, Btn, 
  Stat, ProgressBar, Modal, TableHeader, AlertBanner, Pill 
} from '../ui';
import { query, run, logAudit } from '../../db/database';

export default function StocksBouteilles({ currentUser, selectedCE }) {
  const [types, setTypes] = useState([]);
  const [stocks, setStocks] = useState([]);
  const [history, setHistory] = useState([]);
  const [showEntryModal, setShowEntryModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState('summary'); // 'summary' | 'detailed'

  // Formulaire de saisie pour une ligne
  const [entryForm, setEntryForm] = useState({
    type_bouteille: '',
    pleines: 0,
    vides: 0,
    outil: 0,
    tampon: 0,
    defect: 0
  });

  // ── Chargement des données ──────────────────────────────────
  const loadData = () => {
    setLoading(true);
    try {
      const t = query('SELECT * FROM types_bouteilles WHERE ce_only IS NULL OR ce_only=?', [selectedCE]);
      setTypes(t);
      
      const s = query(`
        SELECT * FROM stocks_bouteilles 
        WHERE ce_id=? AND date = (SELECT MAX(date) FROM stocks_bouteilles WHERE ce_id=?)
      `, [selectedCE, selectedCE]);
      setStocks(s);

      const h = query(`
        SELECT s.*, u.nom as operateur_nom
        FROM stocks_bouteilles s
        LEFT JOIN users u ON s.operateur_id = u.id
        WHERE s.ce_id=?
        ORDER BY s.date DESC, s.id DESC
        LIMIT 30
      `, [selectedCE]);
      setHistory(h);
    } catch (e) {
      console.error('StocksBouteilles loadData error:', e);
    }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [selectedCE]);

  // ── Totaux ──────────────────────────────────────────────────
  const totals = useMemo(() => {
    return {
      pleines: stocks.reduce((acc, s) => acc + s.pleines, 0),
      vides:   stocks.reduce((acc, s) => acc + s.vides, 0),
      total:   stocks.reduce((acc, s) => acc + s.pleines + s.vides + s.outil + s.tampon + s.defect, 0),
      defect:  stocks.reduce((acc, s) => acc + s.defect, 0),
    };
  }, [stocks]);

  const handleEntrySubmit = (e) => {
    e.preventDefault();
    const date = new Date().toISOString().split('T')[0];
    
    const res = run(`
      INSERT INTO stocks_bouteilles 
      (date, ce_id, type_bouteille, pleines, vides, outil, tampon, defect, operateur_id, statut)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      date, selectedCE, entryForm.type_bouteille,
      entryForm.pleines, entryForm.vides, entryForm.outil, entryForm.tampon, entryForm.defect,
      currentUser.id, 'saisie'
    ]);

    if (res.success) {
      logAudit({ 
        userId: currentUser.id, login: currentUser.login, role: currentUser.role, 
        action: 'SAISIE', module: 'Stocks Bouteilles', 
        detail: `Mise à jour stock ${entryForm.type_bouteille}: ${entryForm.pleines}P / ${entryForm.vides}V`, 
        ceId: selectedCE 
      });
      setShowEntryModal(false);
      loadData();
    } else {
      alert("Erreur : " + res.error);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Stocks Bouteilles</h1>
          <p className="text-muted">Inventaire des 5 catégories de bouteilles</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <div className="pills">
            <Pill label="Résumé" active={viewMode === 'summary'} onClick={() => setViewMode('summary')} />
            <Pill label="Détails" active={viewMode === 'detailed'} onClick={() => setViewMode('detailed')} />
          </div>
          <Btn variant="primary" icon={Plus} onClick={() => setShowEntryModal(true)}>Point de Stock</Btn>
        </div>
      </div>

      {/* ── KPIs ── */}
      <div className="grid grid-4">
        <KpiCard icon={Package} label="Total Pleines" value={totals.pleines.toLocaleString()} color="green" />
        <KpiCard icon={ArrowRightLeft} label="Total Vides" value={totals.vides.toLocaleString()} color="blue" />
        <KpiCard icon={AlertCircle} label="Défectueuses" value={totals.defect.toLocaleString()} color="red" />
        <KpiCard icon={Package} label="Stock Global" value={totals.total.toLocaleString()} color="orange" />
      </div>

      {/* ── État des stocks par Type ── */}
      <Card>
        <SectionTitle icon={Search} color="orange">Inventaire actuel par type de bouteille</SectionTitle>
        <div className="table-wrap">
          <table>
            <TableHeader cols={[
              { label: 'Bouteille' }, 
              { label: 'Emballage' }, 
              { label: 'Pleines', right: true }, 
              { label: 'Vides', right: true }, 
              { label: 'Outil', right: true }, 
              { label: 'Tampon', right: true }, 
              { label: 'Défect.', right: true },
              { label: 'TOTAL', right: true }
            ]} />
            <tbody>
              {types.map(t => {
                const s = stocks.find(st => st.type_bouteille === t.label) || { pleines:0, vides:0, outil:0, tampon:0, defect:0 };
                const subtotal = s.pleines + s.vides + s.outil + s.tampon + s.defect;
                return (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 700, fontSize: 14 }}>{t.label} <span className="text-xs text-muted" style={{ fontWeight: 400 }}>({t.poids_kg}kg)</span></td>
                    <td><Badge label={t.type_emballage || 'Métallique'} color="gray" size="sm" /></td>
                    <td className="right mono" style={{ color: 'var(--success)', fontWeight: 700 }}>{s.pleines.toLocaleString()}</td>
                    <td className="right mono" style={{ color: 'var(--info)' }}>{s.vides.toLocaleString()}</td>
                    <td className="right mono">{s.outil.toLocaleString()}</td>
                    <td className="right mono">{s.tampon.toLocaleString()}</td>
                    <td className="right mono" style={{ color: 'var(--danger)' }}>{s.defect.toLocaleString()}</td>
                    <td className="right mono" style={{ background: 'var(--glass)', fontWeight: 800 }}>{subtotal.toLocaleString()}</td>
                  </tr>
                );
              })}
              <tr style={{ borderTop: '2px solid var(--border)', background: 'var(--surface-2)' }}>
                <td colSpan="2" style={{ fontWeight: 800 }}>TOTAL GÉNÉRAL</td>
                <td className="right mono" style={{ fontWeight: 800, color: 'var(--success)' }}>{totals.pleines.toLocaleString()}</td>
                <td className="right mono" style={{ fontWeight: 800, color: 'var(--info)' }}>{totals.vides.toLocaleString()}</td>
                <td className="right mono" style={{ fontWeight: 800 }}>{stocks.reduce((acc, s) => acc + s.outil, 0).toLocaleString()}</td>
                <td className="right mono" style={{ fontWeight: 800 }}>{stocks.reduce((acc, s) => acc + s.tampon, 0).toLocaleString()}</td>
                <td className="right mono" style={{ fontWeight: 800, color: 'var(--danger)' }}>{totals.defect.toLocaleString()}</td>
                <td className="right mono" style={{ fontWeight: 900, color: 'var(--primary)' }}>{totals.total.toLocaleString()}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      {/* ── Historique ── */}
      <Card>
        <SectionTitle icon={History} color="blue">Historique des mouvements et points de stock</SectionTitle>
        <div className="table-wrap">
          <table>
            <TableHeader cols={[
              { label: 'Date' }, { label: 'Type' }, { label: 'Pleines', right: true }, 
              { label: 'Vides', right: true }, { label: 'Defect.', right: true }, 
              { label: 'Opérateur' }, { label: 'Action' }
            ]} />
            <tbody>
              {history.map(h => (
                <tr key={h.id}>
                  <td className="mono">{h.date}</td>
                  <td style={{ fontWeight: 600 }}>{h.type_bouteille}</td>
                  <td className="right mono">{h.pleines}</td>
                  <td className="right mono">{h.vides}</td>
                  <td className="right mono text-danger">{h.defect}</td>
                  <td className="text-xs">{h.operateur_nom}</td>
                  <td><Badge label="Point Stock" color="gray" size="sm" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ── Modal de Saisie ── */}
      {showEntryModal && (
        <Modal title="Point de Stock Bouteilles" onClose={() => setShowEntryModal(false)}>
          <form onSubmit={handleEntrySubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <AlertBanner type="info" icon={Info}>
              Saisissez les quantités physiques dénombrées au dépôt pour ce type de bouteille.
            </AlertBanner>

            <Sel 
              label="Type de Bouteille" 
              required 
              value={entryForm.type_bouteille} 
              onChange={v => setEntryForm({...entryForm, type_bouteille: v})}
              options={types.map(t => ({ label: t.label, value: t.label }))}
              placeholder="Sélectionner un type"
            />

            <div className="grid grid-2">
              <Inp label="Pleines" type="number" value={entryForm.pleines} onChange={v => setEntryForm({...entryForm, pleines: parseInt(v)||0})} />
              <Inp label="Vides" type="number" value={entryForm.vides} onChange={v => setEntryForm({...entryForm, vides: parseInt(v)||0})} />
            </div>

            <div className="grid grid-3">
              <Inp label="Outil" type="number" value={entryForm.outil} onChange={v => setEntryForm({...entryForm, outil: parseInt(v)||0})} />
              <Inp label="Tampon" type="number" value={entryForm.tampon} onChange={v => setEntryForm({...entryForm, tampon: parseInt(v)||0})} />
              <Inp label="Défectueuses" type="number" value={entryForm.defect} onChange={v => setEntryForm({...entryForm, defect: parseInt(v)||0})} />
            </div>

            <div style={{ background: 'var(--surface-2)', padding: 16, borderRadius: 8, marginTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="text-muted">Total pour ce type :</span>
              <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--primary)' }}>
                {(entryForm.pleines + entryForm.vides + entryForm.outil + entryForm.tampon + entryForm.defect).toLocaleString()}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <Btn variant="secondary" style={{ flex: 1 }} onClick={() => setShowEntryModal(false)}>Annuler</Btn>
              <Btn variant="primary" style={{ flex: 2 }} type="submit" icon={Save}>Enregistrer</Btn>
            </div>
          </form>
        </Modal>
      )}

    </div>
  );
}
