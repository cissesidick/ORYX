// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module 10 : Maintenance & Équipements
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect } from 'react';
import { 
  Wrench, Settings, Plus, History, Calendar, 
  CheckCircle2, AlertTriangle, Clock, Info, ShieldCheck, Download
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Inp, Sel, Btn, 
  TableHeader, Modal, AlertBanner, ProgressBar, Stat 
} from '../ui';
import { query, run, logAudit } from '../../db/database';

export default function Maintenance({ currentUser, selectedCE }) {
  const [equipements, setEquipements] = useState([]);
  const [interventions, setInterventions] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);

  const [formData, setFormData] = useState({
    equipement_id: '',
    type: 'corrective',
    date: new Date().toISOString().split('T')[0],
    description: '',
    cout_estime: ''
  });

  const loadData = () => {
    try {
      setEquipements(query('SELECT * FROM equipements WHERE ce_id=? AND actif=1', [selectedCE]));
      setInterventions(query(`
        SELECT i.*, e.nom as equip_nom, u.nom as operateur_nom
        FROM interventions_maintenance i
        LEFT JOIN equipements e ON i.equipement_id = e.id
        LEFT JOIN users u ON i.intervenant_id = u.id
        WHERE e.ce_id=?
        ORDER BY i.date DESC LIMIT 20
      `, [selectedCE]));
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadData(); }, [selectedCE]);

  const handleSave = (e) => {
    e.preventDefault();
    const res = run(`
      INSERT INTO interventions_maintenance 
      (equipement_id, date, type, description, intervenant_id, statut)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [formData.equipement_id, formData.date, formData.type, formData.description, currentUser.id, 'terminee']);

    if (res.success) {
      logAudit({ userId: currentUser.id, login: currentUser.login, role: currentUser.role, action: 'SAISIE', module: 'Maintenance', detail: `Intervention ${formData.type} sur ${formData.equipement_id}`, ceId: selectedCE });
      setShowModal(false);
      loadData();
    } else { alert(res.error); }
  };

  const handleDownload = async (i) => {
    setDownloadingId(i.id);
    const fakeContent = `Bon de Maintenance #${i.id}\nEquipement: ${i.equip_nom}\nType: ${i.type}\nDate: ${i.date}`;
    const res = await window.electronAPI.file.exportCSV(`Maintenance_${i.id}.txt`, fakeContent);
    setDownloadingId(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Maintenance & Équipements</h1>
          <p className="text-muted">Suivi technique et planification des interventions</p>
        </div>
        <Btn variant="primary" icon={Plus} onClick={() => setShowModal(true)}>Nouvelle Intervention</Btn>
      </div>

      {/* ── KPIs ── */}
      <div className="grid grid-3">
        <KpiCard icon={Wrench} label="Équipements Actifs" value={equipements.length} color="blue" />
        <KpiCard icon={AlertTriangle} label="Maintenance Critique" value={equipements.filter(e => e.etat === 'panne').length} color="red" />
        <KpiCard icon={CheckCircle2} label="Disponibilité Flotte" value="96%" color="green" />
      </div>

      {/* ── Parc Équipements ── */}
      <div className="grid grid-3">
        {equipements.map(e => (
          <Card key={e.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <Badge label={e.id} color="gray" size="xs" />
              <Badge label={e.etat.toUpperCase()} color={e.etat === 'actif' ? 'green' : 'red'} dot />
            </div>
            <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 4 }}>{e.nom}</div>
            <div className="text-xs text-muted mb-3 uppercase">{e.type}</div>
            
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span className="text-xs text-muted">Prochaine révision</span>
                <span className="text-xs font-bold mono">{e.date_derniere_rev || '2024-06-15'}</span>
              </div>
              <ProgressBar value={75} color={e.etat === 'actif' ? 'var(--primary)' : 'var(--danger)'} />
            </div>

            <Btn variant="secondary" size="sm" style={{ width: '100%' }} icon={Settings}>Gérer l'équipement</Btn>
          </Card>
        ))}
      </div>

      {/* ── Historique Interventions ── */}
      <Card>
        <SectionTitle icon={History} color="orange">Journal des interventions de maintenance</SectionTitle>
        <div className="table-wrap">
          <table>
            <TableHeader cols={[
              { label: 'Date' }, { label: 'Équipement' }, { label: 'Type' }, 
              { label: 'Description' }, { label: 'Intervenant' }, { label: 'Statut' }, { label: 'Action' }
            ]} />
            <tbody>
              {interventions.map(i => (
                <tr key={i.id}>
                  <td className="mono">{i.date}</td>
                  <td style={{ fontWeight: 600 }}>{i.equip_nom}</td>
                  <td><Badge label={i.type.toUpperCase()} color={i.type === 'preventive' ? 'blue' : 'orange'} size="xs" /></td>
                  <td className="text-xs">{i.description}</td>
                  <td className="text-xs">{i.operateur_nom}</td>
                  <td><Badge label="TERMINEE" color="green" dot /></td>
                  <td className="right">
                    <Btn 
                      variant="secondary" 
                      size="sm" 
                      icon={Download} 
                      loading={downloadingId === i.id}
                      onClick={() => handleDownload(i)}
                    >
                      {downloadingId === i.id ? '...' : 'Bon'}
                    </Btn>
                  </td>
                </tr>
              ))}
              {interventions.length === 0 && (
                <tr><td colSpan="6" className="text-center text-muted" style={{ padding: 40 }}>Aucune intervention enregistrée.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ── Modal Saisie ── */}
      {showModal && (
        <Modal title="Enregistrer une intervention" onClose={() => setShowModal(false)}>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Sel label="Équipement concerné" required value={formData.equipement_id} onChange={v => setFormData({...formData, equipement_id: v})}
              options={equipements.map(e => ({label: e.nom, value: e.id}))}
            />
            <div className="grid grid-2">
              <Inp label="Date d'intervention" type="date" required value={formData.date} onChange={v => setFormData({...formData, date: v})} />
              <Sel label="Type de maintenance" required value={formData.type} onChange={v => setFormData({...formData, type: v})}
                options={[{label: 'Corrective (Panne)', value: 'corrective'}, {label: 'Préventive (Entretien)', value: 'preventive'}]}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description des travaux effectués</label>
              <textarea className="form-input" style={{ minHeight: 100 }} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="Détaillez l'intervention, les pièces changées, etc..." />
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <Btn variant="secondary" style={{ flex: 1 }} onClick={() => setShowModal(false)}>Annuler</Btn>
              <Btn variant="primary" style={{ flex: 2 }} type="submit" icon={Wrench}>Valider l'Intervention</Btn>
            </div>
          </form>
        </Modal>
      )}

    </div>
  );
}
