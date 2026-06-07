// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module 11 : HSE & Sécurité
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, Flame, CheckCircle, AlertTriangle, 
  Plus, History, ClipboardCheck, Info, FileText, Download, Upload
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Inp, Sel, Btn, 
  TableHeader, Modal, AlertBanner, Stat, ProgressBar 
} from '../ui';
import { query, run, logAudit } from '../../db/database';

export default function HSE({ currentUser, selectedCE }) {
  const [inspections, setInspections] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    type_inspection: 'test_incendie',
    objet: '',
    statut_resultat: 'conforme',
    observations: ''
  });

  const loadData = () => {
    try {
      const res = query(`
        SELECT h.*, u.nom as inspecteur_nom
        FROM hse_inspections h
        LEFT JOIN users u ON h.inspecteur_id = u.id
        WHERE h.ce_id=?
        ORDER BY h.date DESC LIMIT 20
      `, [selectedCE]);
      setInspections(res);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadData(); }, [selectedCE]);

  const handleSave = (e) => {
    e.preventDefault();
    const res = run(`
      INSERT INTO hse_inspections 
      (ce_id, date, type_inspection, objet, statut_resultat, observations, inspecteur_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [selectedCE, formData.date, formData.type_inspection, formData.objet, formData.statut_resultat, formData.observations, currentUser.id]);

    if (res.success) {
      logAudit({ userId: currentUser.id, login: currentUser.login, role: currentUser.role, action: 'SAISIE', module: 'HSE', detail: `Inspection ${formData.type_inspection}: ${formData.statut_resultat}`, ceId: selectedCE });
      setShowModal(false);
      loadData();
    } else { alert(res.error); }
  };

  const handleDownload = async (insp) => {
    setDownloadingId(insp.id);
    const fakeContent = `Rapport HSE #${insp.id}\nType: ${insp.type_inspection}\nDate: ${insp.date}\nResultat: ${insp.statut_resultat}`;
    const res = await window.electronAPI.file.exportCSV(`Rapport_HSE_${insp.id}.txt`, fakeContent);
    setDownloadingId(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>HSE & Sécurité Dépôt</h1>
          <p className="text-muted">Contrôle des équipements de sécurité et gestion des incidents</p>
        </div>
        <Btn variant="primary" icon={Plus} onClick={() => setShowModal(true)}>Nouvelle Inspection HSE</Btn>
      </div>

      {/* ── KPIs HSE ── */}
      <div className="grid grid-3">
        <KpiCard icon={Flame} label="Dernier Test Incendie" value={inspections.find(i => i.type_inspection === 'test_incendie')?.date || '--'} color="red" />
        <KpiCard icon={CheckCircle} label="Taux de Conformité" value="95%" color="green" />
        <KpiCard icon={AlertTriangle} label="Actions Correctives" value="2" color="orange" />
      </div>

      {/* ── Liste des Inspections ── */}
      <Card>
        <SectionTitle icon={ClipboardCheck} color="blue">Journal des inspections périodiques</SectionTitle>
        <div className="table-wrap">
          <table>
            <TableHeader cols={[
              { label: 'Date' }, { label: 'Type' }, { label: 'Objet / Zone' }, 
              { label: 'Résultat' }, { label: 'Inspecteur' }, { label: 'Observations' }
            ]} />
            <tbody>
              {inspections.map(i => (
                <tr key={i.id}>
                  <td className="mono">{i.date}</td>
                  <td>
                    <Badge 
                      label={i.type_inspection.replace('_', ' ').toUpperCase()} 
                      color={i.type_inspection === 'test_incendie' ? 'red' : 'blue'} 
                    />
                  </td>
                  <td style={{ fontWeight: 600 }}>{i.objet}</td>
                  <td>
                    <Badge 
                      label={i.statut_resultat.toUpperCase()} 
                      color={i.statut_resultat === 'conforme' ? 'green' : 'orange'} 
                      dot 
                    />
                  </td>
                  <td className="text-xs">{i.inspecteur_nom}</td>
                  <td className="text-xs text-muted" title={i.observations}>
                    {i.observations ? (i.observations.substring(0, 40) + '...') : '---'}
                  </td>
                  <td className="right">
                    <Btn 
                      variant="secondary" 
                      size="sm" 
                      icon={Download} 
                      loading={downloadingId === i.id}
                      onClick={() => handleDownload(i)}
                    >
                      {downloadingId === i.id ? '...' : 'Rapport'}
                    </Btn>
                  </td>
                </tr>
              ))}
              {inspections.length === 0 && (
                <tr><td colSpan="6" className="text-center text-muted" style={{ padding: 40 }}>Aucune inspection enregistrée pour ce centre.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ── Rappel Sécurité ── */}
      <AlertBanner type="warning" icon={ShieldAlert}>
        Tout incident ou quasi-incident doit être signalé immédiatement via ce module pour garantir le suivi des actions correctives.
      </AlertBanner>

      {/* ── Modal Saisie ── */}
      {showModal && (
        <Modal title="Enregistrer une inspection HSE" onClose={() => setShowModal(false)}>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="grid grid-2">
              <Inp label="Date du contrôle" type="date" required value={formData.date} onChange={v => setFormData({...formData, date: v})} />
              <Sel label="Type d'inspection" required 
                value={formData.type_inspection} onChange={v => setFormData({...formData, type_inspection: v})}
                options={[
                  {label: 'Test Incendie (Pompes/Canons)', value: 'test_incendie'},
                  {label: 'Visite de Sécurité (VSS)', value: 'vss'},
                  {label: 'Contrôle ÉPI', value: 'epi'},
                  {label: 'Audit HSE Mensuel', value: 'audit_mensuel'}
                ]}
              />
            </div>

            <Inp label="Objet / Zone contrôlée" placeholder="ex: Pompe incendie P101, Zone remplissage..." required value={formData.objet} onChange={v => setFormData({...formData, objet: v})} />

            <Sel label="Résultat de l'inspection" required 
              value={formData.statut_resultat} onChange={v => setFormData({...formData, statut_resultat: v})}
              options={[
                {label: 'Conforme', value: 'conforme'},
                {label: 'Non-Conforme (Action requise)', value: 'non_conforme'},
                {label: 'Observation Mineure', value: 'observation'}
              ]}
            />

            <div className="form-group">
              <label className="form-label">Observations / Détails</label>
              <textarea className="form-input" style={{ minHeight: 100 }} value={formData.observations} onChange={e => setFormData({...formData, observations: e.target.value})} placeholder="Détaillez les points de contrôle ou les anomalies constatées..." />
            </div>

            <div className="form-group">
              <label className="form-label">Rapport ou Photos (Scan)</label>
              <Btn variant="secondary" size="sm" icon={Upload} onClick={() => document.getElementById('hse-up').click()}>
                Joindre un document
              </Btn>
              <input type="file" id="hse-up" style={{ display: 'none' }} />
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <Btn variant="secondary" style={{ flex: 1 }} onClick={() => setShowModal(false)}>Annuler</Btn>
              <Btn variant="primary" style={{ flex: 2 }} type="submit" icon={FileText}>Valider l'Inspection</Btn>
            </div>
          </form>
        </Modal>
      )}

    </div>
  );
}
