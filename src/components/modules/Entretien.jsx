// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module 17 : Entretien Bouteilles
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect } from 'react';
import { 
  Wrench, Paintbrush, RefreshCw, Plus, History, 
  CheckCircle, AlertTriangle, Info, Save, ShieldCheck, Upload, FileText
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Inp, Sel, Btn, 
  TableHeader, Modal, AlertBanner, Stat, ProgressBar, Pill 
} from '../ui';
import { query, run, logAudit } from '../../db/database';

export default function Entretien({ currentUser, selectedCE }) {
  const [activeTab, setActiveTab] = useState('interne'); // 'interne' | 'externe' | 'destruction'
  const [operations, setOperations] = useState([]);
  const [destructions, setDestructions] = useState([]);
  const [types, setTypes] = useState([]);
  const [fournisseurs, setFournisseurs] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);

  // Formulaire générique
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    type_bouteille: 'B12.5',
    activite: '',
    quantite: '',
    fournisseur_id: '',
    defaut: '',
    nos_serie: '',
    nom_huissier: '',
    prenom_huissier: ''
  });

  const loadData = () => {
    try {
      const res = query(`
        SELECT e.*, u.nom as operateur_nom, t.nom as fournisseur_nom
        FROM entretien_bouteilles e
        LEFT JOIN users u ON e.operateur_id = u.id
        LEFT JOIN transporteurs t ON e.fournisseur_id = t.id
        WHERE e.ce_id=?
        ORDER BY e.date DESC LIMIT 30
      `, [selectedCE]);
      setOperations(res);

      const dest = query(`
        SELECT d.*, u.nom as operateur_nom
        FROM destruction_bouteilles d
        LEFT JOIN users u ON d.operateur_id = u.id
        WHERE d.ce_id=?
        ORDER BY d.date DESC LIMIT 20
      `, [selectedCE]);
      setDestructions(dest);

      setTypes(query('SELECT * FROM types_bouteilles'));
      setFournisseurs(query('SELECT * FROM transporteurs WHERE actif=1'));
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadData(); }, [selectedCE]);

  const handleSave = (e) => {
    e.preventDefault();
    let res;
    if (activeTab === 'destruction') {
      res = run(`
        INSERT INTO destruction_bouteilles (ce_id, date, type_bouteille, nos_serie, nom_huissier, prenom_huissier, operateur_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [selectedCE, formData.date, formData.type_bouteille, formData.nos_serie, formData.nom_huissier, formData.prenom_huissier, currentUser.id]);
    } else {
      res = run(`
        INSERT INTO entretien_bouteilles (ce_id, date, type_entretien, activite, type_bouteille, quantite, fournisseur_id, defaut, operateur_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [selectedCE, formData.date, activeTab, formData.activite, formData.type_bouteille, parseInt(formData.quantite)||0, formData.fournisseur_id, formData.defaut, currentUser.id]);
    }

    if (res.success) {
      logAudit({ 
        userId: currentUser.id, login: currentUser.login, role: currentUser.role, 
        action: 'SAISIE', module: 'Entretien', 
        detail: `${activeTab} : ${formData.type_bouteille} - ${formData.quantite || 'Destruction'}`, 
        ceId: selectedCE 
      });
      setShowModal(false);
      loadData();
    } else { alert(res.error); }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Entretien & Reconditionnement</h1>
          <p className="text-muted">Gestion du parc : Interne, Externe et Destruction</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <div className="pills">
            <Pill label="Interne" active={activeTab === 'interne'} onClick={() => setActiveTab('interne')} />
            <Pill label="Externe" active={activeTab === 'externe'} onClick={() => setActiveTab('externe')} />
            <Pill label="Destruction" active={activeTab === 'destruction'} onClick={() => setActiveTab('destruction')} />
          </div>
          <Btn variant="primary" icon={Plus} onClick={() => setShowModal(true)}>Déclarer une Opération</Btn>
        </div>
      </div>

      {/* ── KPIs ── */}
      <div className="grid grid-3">
        <KpiCard icon={Paintbrush} label="Entretien Interne" value={operations.filter(o => o.type_entretien === 'interne').reduce((a,b)=>a+b.quantite, 0)} color="blue" />
        <KpiCard icon={RefreshCw} label="En Entretien Externe" value={operations.filter(o => o.type_entretien === 'externe' && o.statut === 'en_cours').reduce((a,b)=>a+b.quantite, 0)} color="orange" />
        <KpiCard icon={CheckCircle} label="Détruites" value={destructions.length} color="red" />
      </div>

      {/* ── Affichage des données selon l'onglet ── */}
      {activeTab !== 'destruction' ? (
        <Card>
          <SectionTitle icon={History} color="orange">Journal des opérations : {activeTab.toUpperCase()}</SectionTitle>
          <div className="table-wrap">
            <table>
              <TableHeader cols={[
                { label: 'Date' }, { label: 'Bouteille' }, { label: 'Activité' }, 
                { label: 'Quantité', right: true }, 
                ...(activeTab === 'externe' ? [{ label: 'Fournisseur' }, { label: 'Défaut' }] : []),
                { label: 'Statut' }
              ]} />
              <tbody>
                {operations.filter(o => o.type_entretien === activeTab).map(o => (
                  <tr key={o.id}>
                    <td className="mono">{o.date}</td>
                    <td style={{ fontWeight: 700 }}>{o.type_bouteille}</td>
                    <td><Badge label={o.activite?.toUpperCase() || '--'} color="blue" /></td>
                    <td className="right mono font-bold">{o.quantite.toLocaleString()}</td>
                    {activeTab === 'externe' && (
                      <>
                        <td>{o.fournisseur_nom || 'N/A'}</td>
                        <td className="text-xs">{o.defaut}</td>
                      </>
                    )}
                    <td><Badge label={o.statut} color={o.statut === 'en_cours' ? 'orange' : 'green'} dot /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card>
          <SectionTitle icon={AlertTriangle} color="red">Journal des destructions (Certifiées)</SectionTitle>
          <div className="table-wrap">
            <table>
              <TableHeader cols={[
                { label: 'Date' }, { label: 'Type' }, { label: 'No Série' }, 
                { label: 'Huissier' }, { label: 'Rapport' }, { label: 'Opérateur' }
              ]} />
              <tbody>
                {destructions.map(d => (
                  <tr key={d.id}>
                    <td className="mono">{d.date}</td>
                    <td>{d.type_bouteille}</td>
                    <td className="text-xs">{d.nos_serie}</td>
                    <td className="text-xs">{d.prenom_huissier} {d.nom_huissier}</td>
                    <td><Badge label="CERTIFIÉ" color="red" icon={ShieldCheck} /></td>
                    <td className="text-xs">{d.operateur_nom}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ── Modal Saisie ── */}
      {showModal && (
        <Modal title={`Nouvelle opération : ${activeTab}`} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="grid grid-2">
              <Inp label="Date" type="date" required value={formData.date} onChange={v => setFormData({...formData, date: v})} />
              <Sel label="Type de Bouteille" required value={formData.type_bouteille} onChange={v => setFormData({...formData, type_bouteille: v})}
                options={types.map(t => ({label: t.label, value: t.label}))}
              />
            </div>
            
            {activeTab !== 'destruction' ? (
              <>
                <div className="grid grid-2">
                  <Sel label="Activité" required value={formData.activite} onChange={v => setFormData({...formData, activite: v})}
                    options={activeTab === 'interne' 
                      ? [{label: 'Peinture', value: 'Peinture'}, {label: 'Changement Robinet', value: 'Robinet'}, {label: 'Soudure', value: 'Soudure'}]
                      : [{label: 'Épreuve', value: 'Epreuve'}, {label: 'Lavage', value: 'Lavage'}]
                    }
                  />
                  <Inp label="Quantité" type="number" required value={formData.quantite} onChange={v => setFormData({...formData, quantite: v})} />
                </div>
                {activeTab === 'externe' && (
                  <div className="grid grid-2">
                    <Sel label="Fournisseur" required value={formData.fournisseur_id} onChange={v => setFormData({...formData, fournisseur_id: v})}
                      options={fournisseurs.map(f => ({label: f.nom, value: f.id}))}
                    />
                    <Inp label="Défaut constaté" placeholder="ex: Corrodée, Fuite..." value={formData.defaut} onChange={v => setFormData({...formData, defaut: v})} />
                  </div>
                )}
              </>
            ) : (
              <>
                <Inp label="Numéros de série (séparés par virgule)" placeholder="ex: ORY-001, ORY-002..." value={formData.nos_serie} onChange={v => setFormData({...formData, nos_serie: v})} />
                <div className="grid grid-2">
                  <Inp label="Prénom Huissier" value={formData.prenom_huissier} onChange={v => setFormData({...formData, prenom_huissier: v})} />
                  <Inp label="Nom Huissier" value={formData.nom_huissier} onChange={v => setFormData({...formData, nom_huissier: v})} />
                </div>
                <div className="grid grid-2">
                  <div className="form-group">
                    <label className="form-label">Rapport Huissier</label>
                    <Btn variant="secondary" size="sm" icon={Upload} onClick={() => document.getElementById('rapport-up').click()}>
                      Joindre Rapport
                    </Btn>
                    <input type="file" id="rapport-up" style={{ display: 'none' }} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Certificat Destruction</label>
                    <Btn variant="secondary" size="sm" icon={Upload} onClick={() => document.getElementById('certif-up').click()}>
                      Joindre Certificat
                    </Btn>
                    <input type="file" id="certif-up" style={{ display: 'none' }} />
                  </div>
                </div>
                <AlertBanner type="warning" icon={AlertTriangle}>
                  La destruction est irréversible. Un certificat de destruction sera requis pour l'archivage.
                </AlertBanner>
              </>
            )}

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <Btn variant="secondary" style={{ flex: 1 }} onClick={() => setShowModal(false)}>Annuler</Btn>
              <Btn variant="primary" style={{ flex: 2 }} type="submit" icon={Save}>Valider l'Opération</Btn>
            </div>
          </form>
        </Modal>
      )}

    </div>
  );
}
