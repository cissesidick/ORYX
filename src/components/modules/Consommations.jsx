// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module 16 : Conso. Énergétique
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect } from 'react';
import { 
  Zap, Droplets, Wind, Plus, History, 
  BarChart3, Save, Info, CheckCircle
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Inp, Sel, Btn, 
  TableHeader, Modal, AlertBanner, Stat 
} from '../ui';
import { query, run, logAudit } from '../../db/database';

export default function Consommations({ currentUser, selectedCE }) {
  const [consos, setConsos] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    index_elec: '',
    index_eau: '',
    index_air: '',
    notes: ''
  });

  const loadData = () => {
    try {
      const res = query(`
        SELECT * FROM consommations_nrj 
        WHERE ce_id=? 
        ORDER BY date DESC LIMIT 20
      `, [selectedCE]);
      setConsos(res);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadData(); }, [selectedCE]);

  const handleSave = (e) => {
    e.preventDefault();
    const res = run(`
      INSERT INTO consommations_nrj (ce_id, date, index_elec, index_eau, index_air, operateur_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [selectedCE, formData.date, formData.index_elec, formData.index_eau, formData.index_air, currentUser.id]);

    if (res.success) {
      logAudit({ userId: currentUser.id, login: currentUser.login, role: currentUser.role, action: 'SAISIE', module: 'Consommations', detail: `Relevé compteurs ${formData.date}`, ceId: selectedCE });
      setShowModal(false);
      loadData();
    } else { alert(res.error); }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Consommations Énergétiques</h1>
          <p className="text-muted">Suivi des index électricité, eau et air comprimé</p>
        </div>
        <Btn variant="primary" icon={Plus} onClick={() => setShowModal(true)}>Nouveau Relevé</Btn>
      </div>

      {/* ── KPIs ── */}
      <div className="grid grid-3">
        <KpiCard icon={Zap} label="Électricité (kWh/T)" value="12.4" color="orange" />
        <KpiCard icon={Droplets} label="Eau (m³/T)" value="0.08" color="blue" />
        <KpiCard icon={Wind} label="Air (h/T)" value="4.2" color="gray" />
      </div>

      {/* ── Historique des Relevés ── */}
      <Card>
        <SectionTitle icon={History} color="blue">Historique des relevés compteurs</SectionTitle>
        <div className="table-wrap">
          <table>
            <TableHeader cols={[
              { label: 'Date' }, { label: 'Index Élec (kWh)', right: true }, 
              { label: 'Index Eau (m³)', right: true }, { label: 'Index Air (h)', right: true }, 
              { label: 'Consom. J', right: true }, { label: 'Statut' }
            ]} />
            <tbody>
              {consos.map((c, i) => {
                const prev = consos[i+1];
                const diff = prev ? (c.index_elec - prev.index_elec) : '--';
                return (
                  <tr key={c.id}>
                    <td className="mono">{c.date}</td>
                    <td className="right mono" style={{ color: 'var(--accent)', fontWeight: 700 }}>{c.index_elec.toLocaleString()}</td>
                    <td className="right mono" style={{ color: 'var(--info)' }}>{c.index_eau.toLocaleString()}</td>
                    <td className="right mono">{c.index_air.toLocaleString()}</td>
                    <td className="right mono font-bold">{diff.toLocaleString()}</td>
                    <td><Badge label="RELEVÉ" color="green" size="xs" /></td>
                  </tr>
                );
              })}
              {consos.length === 0 && (
                <tr><td colSpan="6" className="text-center text-muted" style={{ padding: 40 }}>Aucun relevé enregistré.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ── Modal Saisie ── */}
      {showModal && (
        <Modal title="Nouveau Relevé des Compteurs" onClose={() => setShowModal(false)}>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Inp label="Date du relevé" type="date" required value={formData.date} onChange={v => setFormData({...formData, date: v})} />
            
            <div className="grid grid-2">
              <Inp label="Index Électricité" suffix="kWh" type="number" required value={formData.index_elec} onChange={v => setFormData({...formData, index_elec: v})} />
              <Inp label="Index Eau" suffix="m³" type="number" required value={formData.index_eau} onChange={v => setFormData({...formData, index_eau: v})} />
            </div>

            <Inp label="Index Air Comprimé (Horaire)" suffix="h" type="number" required value={formData.index_air} onChange={v => setFormData({...formData, index_air: v})} />

            <AlertBanner type="info" icon={Info}>
              Les index saisis servent à calculer la consommation journalière par soustraction du relevé précédent.
            </AlertBanner>

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <Btn variant="secondary" style={{ flex: 1 }} onClick={() => setShowModal(false)}>Annuler</Btn>
              <Btn variant="primary" style={{ flex: 2 }} type="submit" icon={Save}>Valider le Relevé</Btn>
            </div>
          </form>
        </Modal>
      )}

    </div>
  );
}
