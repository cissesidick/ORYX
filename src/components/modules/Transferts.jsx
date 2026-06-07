// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module 6 : Transferts Inter-CE
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect } from 'react';
import { 
  ArrowRightLeft, Plus, Truck, CheckCircle, 
  MapPin, Calendar, History, Info, Save
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Inp, Sel, Btn, 
  TableHeader, Modal, AlertBanner, CETag 
} from '../ui';
import { query, run, logAudit } from '../../db/database';

export default function Transferts({ currentUser, selectedCE }) {
  const [transferts, setTransferts] = useState([]);
  const [types, setTypes] = useState([]);
  const [camions, setCamions] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    ce_depart: selectedCE,
    ce_arrivee: '',
    camion_id: '',
    type_bouteille: 'B12.5',
    quantite: '',
    etat: 'pleine'
  });

  const loadData = () => {
    try {
      const res = query(`
        SELECT t.*, c.immat as camion_immat, u.nom as operateur_nom
        FROM transferts_inter_ce t
        LEFT JOIN camions c ON t.camion_id = c.id
        LEFT JOIN users u ON t.operateur_id = u.id
        WHERE t.ce_depart=? OR t.ce_arrivee=?
        ORDER BY t.date DESC LIMIT 20
      `, [selectedCE, selectedCE]);
      setTransferts(res);
      setTypes(query('SELECT * FROM types_bouteilles'));
      setCamions(query('SELECT * FROM camions WHERE actif=1'));
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadData(); }, [selectedCE]);

  const handleSave = (e) => {
    e.preventDefault();
    const res = run(`
      INSERT INTO transferts_inter_ce 
      (date, ce_depart, ce_arrivee, camion_id, type_bouteille, quantite, etat, operateur_id, statut)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [formData.date, formData.ce_depart, formData.ce_arrivee, formData.camion_id, formData.type_bouteille, formData.quantite, formData.etat, currentUser.id, 'en_transit']);

    if (res.success) {
      logAudit({ userId: currentUser.id, login: currentUser.login, role: currentUser.role, action: 'SAISIE', module: 'Transferts', detail: `Transfert ${formData.quantite} ${formData.type_bouteille} vers ${formData.ce_arrivee}`, ceId: selectedCE });
      setShowModal(false);
      loadData();
    } else { alert(res.error); }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Transferts Inter-CE</h1>
          <p className="text-muted">Mouvements de stocks entre les différents dépôts</p>
        </div>
        <Btn variant="primary" icon={Plus} onClick={() => setShowModal(true)}>Déclarer un Transfert</Btn>
      </div>

      {/* ── Statistiques ── */}
      <div className="grid grid-3">
        <KpiCard icon={Truck} label="En Transit" value={transferts.filter(t => t.statut === 'en_transit').length} color="orange" />
        <KpiCard icon={ArrowRightLeft} label="Reçus (Mois)" value={transferts.filter(t => t.ce_arrivee === selectedCE && t.statut === 'recu').length} color="green" />
        <KpiCard icon={History} label="Expédiés (Mois)" value={transferts.filter(t => t.ce_depart === selectedCE).length} color="blue" />
      </div>

      {/* ── Liste des Transferts ── */}
      <Card>
        <SectionTitle icon={History} color="orange">Historique des mouvements Inter-CE</SectionTitle>
        <div className="table-wrap">
          <table>
            <TableHeader cols={[
              { label: 'Date' }, { label: 'Départ' }, { label: 'Destination' }, 
              { label: 'Détails' }, { label: 'Camion' }, { label: 'Statut' }, { label: 'Actions' }
            ]} />
            <tbody>
              {transferts.map(t => (
                <tr key={t.id}>
                  <td className="mono">{t.date}</td>
                  <td><CETag ce={t.ce_depart} /></td>
                  <td><CETag ce={t.ce_arrivee} /></td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{t.quantite} × {t.type_bouteille}</div>
                    <div className="text-xs text-muted">{t.etat.toUpperCase()}</div>
                  </td>
                  <td className="mono text-xs">{t.camion_immat}</td>
                  <td>
                    <Badge 
                      label={t.statut === 'en_transit' ? 'EN TRANSIT' : 'REÇU'} 
                      color={t.statut === 'en_transit' ? 'orange' : 'green'} 
                      dot 
                    />
                  </td>
                  <td>
                    {t.ce_arrivee === selectedCE && t.statut === 'en_transit' && (
                      <Btn variant="success" size="sm" icon={CheckCircle}>Réceptionner</Btn>
                    )}
                  </td>
                </tr>
              ))}
              {transferts.length === 0 && (
                <tr><td colSpan="7" className="text-center text-muted" style={{ padding: 40 }}>Aucun transfert enregistré.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ── Modal Saisie ── */}
      {showModal && (
        <Modal title="Nouveau Transfert de Stock" onClose={() => setShowModal(false)}>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="grid grid-2">
              <Inp label="Date d'expédition" type="date" required value={formData.date} onChange={v => setFormData({...formData, date: v})} />
              <Sel label="Centre de Destination" required 
                value={formData.ce_arrivee} onChange={v => setFormData({...formData, ce_arrivee: v})}
                options={[
                  {label: 'CE-VRD Vridi', value: 'CE-VRD'},
                  {label: 'CE-ABG Abengourou', value: 'CE-ABG'},
                  {label: 'CE-BKE Bouaké', value: 'CE-BKE'},
                  {label: 'CE-DLA Daloa', value: 'CE-DLA'}
                ].filter(o => o.value !== selectedCE)}
              />
            </div>

            <div className="grid grid-2">
              <Sel label="Type Bouteille" required 
                value={formData.type_bouteille} onChange={v => setFormData({...formData, type_bouteille: v})}
                options={types.map(t => ({label: t.label, value: t.label}))}
              />
              <Inp label="Quantité" type="number" required value={formData.quantite} onChange={v => setFormData({...formData, quantite: v})} />
            </div>

            <div className="grid grid-2">
              <Sel label="État des bouteilles" required 
                value={formData.etat} onChange={v => setFormData({...formData, etat: v})}
                options={[{label: 'PLEINES', value: 'pleine'}, {label: 'VIDES', value: 'vide'}]}
              />
              <Sel label="Camion de transport" required 
                value={formData.camion_id} onChange={v => setFormData({...formData, camion_id: v})}
                options={camions.map(c => ({label: c.immat, value: c.id}))}
              />
            </div>

            <AlertBanner type="info" icon={Info}>
              Le stock sera déduit de votre centre au départ et ajouté au centre de destination uniquement après validation de la réception par ce dernier.
            </AlertBanner>

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <Btn variant="secondary" style={{ flex: 1 }} onClick={() => setShowModal(false)}>Annuler</Btn>
              <Btn variant="primary" style={{ flex: 2 }} type="submit" icon={Save}>Confirmer l'Expédition</Btn>
            </div>
          </form>
        </Modal>
      )}

    </div>
  );
}
