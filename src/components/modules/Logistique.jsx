// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module 8 : Transporteurs & Camions
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect } from 'react';
import { 
  Truck, Plus, Search, MapPin, Shield, Edit, 
  Settings, Database, Info, CheckCircle2, UserCheck
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Inp, Sel, Btn, 
  TableHeader, Modal, AlertBanner 
} from '../ui';
import { query, run, logAudit } from '../../db/database';

export default function Logistique({ currentUser, selectedCE }) {
  const [transporteurs, setTransporteurs] = useState([]);
  const [camions, setCamions] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    nom: '',
    code_interne: '',
    contact: '',
    telephone: ''
  });

  const loadData = () => {
    try {
      setTransporteurs(query('SELECT * FROM transporteurs ORDER BY nom'));
      setCamions(query(`
        SELECT c.*, t.nom as transporteur_nom 
        FROM camions c 
        LEFT JOIN transporteurs t ON c.transporteur_id = t.id 
        ORDER BY c.immat
      `));
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadData(); }, []);

  const handleSave = (e) => {
    e.preventDefault();
    const res = run(`
      INSERT INTO transporteurs (nom, code_interne, contact, telephone, actif)
      VALUES (?, ?, ?, ?, 1)
    `, [formData.nom, formData.code_interne, formData.contact, formData.telephone]);

    if (res.success) {
      logAudit({ userId: currentUser.id, login: currentUser.login, role: currentUser.role, action: 'ADMIN', module: 'Logistique', detail: `Ajout transporteur ${formData.nom}`, ceId: 'HQ' });
      setShowModal(false);
      loadData();
    } else { alert(res.error); }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Transporteurs & Camions</h1>
          <p className="text-muted">Gestion de la flotte logistique et des prestataires</p>
        </div>
        <Btn variant="primary" icon={Plus} onClick={() => setShowModal(true)}>Ajouter un Transporteur</Btn>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-3">
        <KpiCard icon={UserCheck} label="Transporteurs Agréés" value={transporteurs.length} color="blue" />
        <KpiCard icon={Truck} label="Camions Référencés" value={camions.length} color="orange" />
        <KpiCard icon={Shield} label="Conformité Flotte" value="100%" color="green" />
      </div>

      {/* ── Liste Transporteurs ── */}
      <div className="grid grid-2">
        <Card>
          <SectionTitle icon={Database} color="blue">Sociétés de Transport</SectionTitle>
          <div className="table-wrap">
            <table>
              <TableHeader cols={[{label: 'Nom'}, {label: 'Code'}, {label: 'Contact'}, {label: 'Statut'}]} />
              <tbody>
                {transporteurs.map(t => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 700 }}>{t.nom}</td>
                    <td className="mono text-xs">{t.code_interne || '---'}</td>
                    <td className="text-xs">{t.contact}</td>
                    <td><Badge label="ACTIF" color="green" size="xs" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <SectionTitle icon={Truck} color="orange">Parc de Camions</SectionTitle>
          <div className="table-wrap">
            <table>
              <TableHeader cols={[{label: 'Immat.'}, {label: 'Type'}, {label: 'Capacité (T)'}, {label: 'Transporteur'}]} />
              <tbody>
                {camions.map(c => (
                  <tr key={c.id}>
                    <td className="mono" style={{ fontWeight: 700 }}>{c.immat}</td>
                    <td><Badge label={c.type?.toUpperCase() || 'PLATEAU'} color="gray" size="xs" /></td>
                    <td className="right mono">{c.cap_tonnes || '--'}</td>
                    <td className="text-xs">{c.transporteur_nom}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* ── Alerte Conformité ── */}
      <AlertBanner type="info" icon={Info}>
        Chaque camion doit être associé à un transporteur agréé pour être sélectionnable dans les modules de Production et de Réception.
      </AlertBanner>

      {/* ── Modal Ajout ── */}
      {showModal && (
        <Modal title="Enregistrer un nouveau transporteur" onClose={() => setShowModal(false)}>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Inp label="Nom de la société" required value={formData.nom} onChange={v => setFormData({...formData, nom: v})} />
            <Inp label="Code Interne (ex: TR-01)" value={formData.code_interne} onChange={v => setFormData({...formData, code_interne: v})} />
            
            <div className="grid grid-2">
              <Inp label="Nom du contact" required value={formData.contact} onChange={v => setFormData({...formData, contact: v})} />
              <Inp label="Téléphone" required value={formData.telephone} onChange={v => setFormData({...formData, telephone: v})} />
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <Btn variant="secondary" style={{ flex: 1 }} onClick={() => setShowModal(false)}>Annuler</Btn>
              <Btn variant="primary" style={{ flex: 2 }} type="submit" icon={CheckCircle2}>Valider le Transporteur</Btn>
            </div>
          </form>
        </Modal>
      )}

    </div>
  );
}
