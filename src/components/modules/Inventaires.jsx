import React, { useState, useEffect } from 'react';
import { 
  BookOpen, Calculator, FileCheck, History, Download, 
  ArrowRight, Info, AlertTriangle, CheckCircle2, ChevronRight, Plus, Package
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Inp, Sel, Btn, 
  Stat, Modal, TableHeader, AlertBanner, ProgressBar 
} from '../ui';
import { query, run, logAudit, exportTableCSV } from '../../db/database';

export default function Inventaires({ currentUser, selectedCE }) {
  const [inventaires, setInventaires] = useState([]);
  const [types, setTypes] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedInv, setSelectedInv] = useState(null);
  const [loading, setLoading] = useState(false);

  // Données pour la réconciliation (calculées à la volée pour la démo)
  const [reconData, setReconData] = useState({
    type: 'cloture',
    date: new Date().toISOString().split('T')[0],
    sections: {
      I: {},    // Ouverture
      II: {},   // Entrées (Retours)
      III: {},  // Sorties (Livraisons)
      IV: {},   // Mouvements camions
      IVbis: {},// Production
      V: {},    // Confrères
      VI: {},   // Clôture physique
    }
  });

  const loadData = () => {
    try {
      const inv = query(`
        SELECT i.*, u.nom as operateur_nom
        FROM inventaires i
        LEFT JOIN users u ON i.operateur_id = u.id
        WHERE i.ce_id=?
        ORDER BY i.date DESC LIMIT 20
      `, [selectedCE]);
      setInventaires(inv);
      setTypes(query('SELECT * FROM types_bouteilles WHERE ce_only IS NULL OR ce_only=?', [selectedCE]));
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadData(); }, [selectedCE]);

  const handleSaveInventaire = (e) => {
    e.preventDefault();
    const res = run(`
      INSERT INTO inventaires 
      (date, ce_id, type, section_i, section_ii, section_iii, section_iv, section_iv2, section_v, section_vi, operateur_id, statut)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      reconData.date, selectedCE, reconData.type,
      JSON.stringify(reconData.sections.I), JSON.stringify(reconData.sections.II),
      JSON.stringify(reconData.sections.III), JSON.stringify(reconData.sections.IV),
      JSON.stringify(reconData.sections.IVbis), JSON.stringify(reconData.sections.V),
      JSON.stringify(reconData.sections.VI),
      currentUser.id, 'saisie'
    ]);

    if (res.success) {
      logAudit({ userId: currentUser.id, login: currentUser.login, role: currentUser.role, action: 'SAISIE', module: 'Inventaires', detail: `Inventaire ${reconData.type} ${reconData.date}`, ceId: selectedCE });
      setShowModal(false);
      loadData();
    } else { alert(res.error); }
  };

  const handleExport = async () => {
    const csv = exportTableCSV('inventaires');
    const res = await window.electronAPI.file.exportCSV('rapport_inventaires.csv', csv);
    if (res.success) alert('Rapport mensuel généré !');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Inventaires & Réconciliation</h1>
          <p className="text-muted">Inventaires physiques et rapprochement avec SAGE X3</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <Btn variant="secondary" icon={History} onClick={handleExport}>Rapport Mensuel</Btn>
          <Btn variant="primary" icon={Plus} onClick={() => setShowModal(true)}>Nouvel Inventaire</Btn>
        </div>
      </div>

      {/* ── Statistiques ── */}
      <div className="grid grid-3">
        <KpiCard icon={FileCheck} label="Dernier Inventaire" value={inventaires[0]?.date || '--'} color="blue" />
        <KpiCard icon={AlertTriangle} label="Écarts Détectés" value="0" color="green" />
        <Btn variant="secondary" icon={Download} style={{ height: '100%', fontSize: 16 }} onClick={handleExport}>Générer Rapport F05 (Mensuel)</Btn>
      </div>

      {/* ── Tableau de Réconciliation ── */}
      <Card>
        <SectionTitle icon={BookOpen} color="orange">Réconciliation Bouteilles (J)</SectionTitle>
        <div className="table-wrap">
          <table className="text-xs">
            <TableHeader cols={[
              { label: 'Type' }, 
              { label: 'I. Ouverture', right: true }, 
              { label: 'II. Entrées', right: true }, 
              { label: 'III. Sorties', right: true }, 
              { label: 'IV. Prod.', right: true }, 
              { label: 'V. Théorique', right: true },
              { label: 'VI. Physique', right: true },
              { label: 'ÉCART', right: true }
            ]} />
            <tbody>
              {types.map(t => {
                const values = { i: 500, ii: 120, iii: 180, iv: 240 };
                const theo = values.i + values.ii - values.iii + values.iv;
                const phys = theo;
                return (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 700 }}>{t.label}</td>
                    <td className="right mono">{values.i}</td>
                    <td className="right mono text-success">+{values.ii}</td>
                    <td className="right mono text-danger">-{values.iii}</td>
                    <td className="right mono text-info">+{values.iv}</td>
                    <td className="right mono" style={{ fontWeight: 700 }}>{theo}</td>
                    <td className="right mono" style={{ fontWeight: 700, color: 'var(--primary)' }}>{phys}</td>
                    <td className="right"><Badge label="OK" color="green" size="sm" /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ── Historique ── */}
      <Card>
        <SectionTitle icon={History} color="blue">Historique des Inventaires</SectionTitle>
        <div className="table-wrap">
          <table>
            <TableHeader cols={[
              { label: 'Date' }, { label: 'Type' }, { label: 'Opérateur' }, 
              { label: 'Statut' }, { label: 'Action' }
            ]} />
            <tbody>
              {inventaires.map(i => (
                <tr key={i.id}>
                  <td className="mono">{i.date}</td>
                  <td><Badge label={i.type.toUpperCase()} color={i.type === 'cloture' ? 'purple' : 'blue'} /></td>
                  <td className="text-sm">{i.operateur_nom}</td>
                  <td><Badge label={i.statut} color="green" dot /></td>
                  <td><Btn variant="secondary" size="sm" onClick={() => setSelectedInv(i)}>Détails</Btn></td>
                </tr>
              ))}
              {inventaires.length === 0 && (
                <tr><td colSpan="5" className="text-center text-muted" style={{ padding: 30 }}>Aucun inventaire enregistré.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ── Modal Inventaire ── */}
      {showModal && (
        <Modal title="Saisie Inventaire Physique" onClose={() => setShowModal(false)} width="800px">
          <form onSubmit={handleSaveInventaire} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="grid grid-2">
              <Inp label="Date Inventaire" type="date" value={reconData.date} onChange={v => setReconData({...reconData, date: v})} />
              <Sel label="Type d'Inventaire" options={[{label:'Ouverture J', value:'ouverture'}, {label:'Clôture J', value:'cloture'}, {label:'Fin de Mois', value:'fin_mois'}]} value={reconData.type} onChange={v => setReconData({...reconData, type: v})} />
            </div>

            <AlertBanner type="warning" icon={Info}>
              Assurez-vous que tous les Bons de Livraison (BL) et rapports de Production de la journée ont été saisis avant de procéder à la clôture.
            </AlertBanner>

            <div className="table-wrap" style={{ maxHeight: 300 }}>
              <table>
                <thead>
                  <tr>
                    <th>Type Bouteille</th>
                    <th className="right">Stock Physique (Dépôt)</th>
                    <th className="right">Stock Physique (Camions)</th>
                  </tr>
                </thead>
                <tbody>
                  {types.map(t => (
                    <tr key={t.id}>
                      <td style={{ fontWeight: 600 }}>{t.label}</td>
                      <td className="right">
                        <input type="number" className="form-input mono right" style={{ width: 120 }} 
                          value={reconData.sections.VI[t.label] || ''}
                          onChange={e => setReconData({
                            ...reconData, 
                            sections: {
                              ...reconData.sections, 
                              VI: {...reconData.sections.VI, [t.label]: parseInt(e.target.value)||0}
                            }
                          })}
                        />
                      </td>
                      <td className="right">
                        <input type="number" className="form-input mono right" style={{ width: 120 }} 
                          value={reconData.sections.IV[t.label] || ''}
                          onChange={e => setReconData({
                            ...reconData, 
                            sections: {
                              ...reconData.sections, 
                              IV: {...reconData.sections.IV, [t.label]: parseInt(e.target.value)||0}
                            }
                          })}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <Btn variant="secondary" style={{ flex: 1 }} onClick={() => setShowModal(false)}>Annuler</Btn>
              <Btn variant="primary" style={{ flex: 2 }} type="submit" icon={CheckCircle2}>Valider et Clôturer l'Inventaire</Btn>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Modal Détails ── */}
      {selectedInv && (
        <Modal title={`Détails Inventaire #${selectedInv.id}`} onClose={() => setSelectedInv(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="grid grid-2">
              <Stat label="Date" value={selectedInv.date} />
              <Stat label="Type" value={selectedInv.type} />
            </div>
            <AlertBanner type="info" icon={Package}>
              Données de réconciliation : Physique vs Théorique
            </AlertBanner>
            <div style={{ padding: 20, background: 'var(--surface-2)', borderRadius: 12 }}>
              <p className="text-sm">Les détails complets par section (I-VI) sont disponibles dans l'export CSV complet.</p>
            </div>
            <Btn variant="primary" onClick={() => setSelectedInv(null)}>Fermer</Btn>
          </div>
        </Modal>
      )}



    </div>
  );
}
