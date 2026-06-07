// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module 4 : Production & Bons de Livraison
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect, useMemo } from 'react';
import { 
  ClipboardList, Plus, Truck, Factory, History, Save, 
  ArrowUpRight, ArrowDownLeft, Clock, User, CheckCircle, AlertTriangle, Package
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Inp, Sel, Btn, 
  Stat, Modal, TableHeader, AlertBanner, Pill 
} from '../ui';
import { query, run, logAudit } from '../../db/database';

export default function ProductionBL({ currentUser, selectedCE }) {
  const [activeTab, setActiveTab] = useState('camions'); // 'camions' | 'bl' | 'production' | 'retraits'
  const [bls, setBls] = useState([]);
  const [productions, setProductions] = useState([]);
  const [mouvements, setMouvements] = useState([]);
  const [retraits, setRetraits] = useState([]);
  const [distributeurs, setDistributeurs] = useState([]);
  const [camions, setCamions] = useState([]);
  const [lignes, setLignes] = useState([]);
  const [types, setTypes] = useState([]);
  
  const [showBlModal, setShowBlModal] = useState(false);
  const [showProdModal, setShowProdModal] = useState(false);
  const [showMvtModal, setShowMvtModal] = useState(false);
  const [showRetraitModal, setShowRetraitModal] = useState(false);

  // Formulaires
  const [blForm, setBlForm] = useState({
    num_bl: '',
    type_bl: 'chargement',
    distributeur_id: '',
    camion_id: '',
    quart: 'Jour',
    bouteilles: {} // { B6: 120, ... }
  });

  const [prodForm, setProdForm] = useState({
    ligne_id: '',
    quart: 'Jour',
    heure_debut: '07:00',
    heure_fin: '14:00',
    index_debut: '',
    index_fin: '',
    remplissages: {},
    arrets: []
  });

  const [mvtForm, setMvtForm] = useState({
    type_mvt: 'entree',
    immat_tracteur: '',
    immat_plateau: '',
    distributeur_id: '',
    chauffeur: ''
  });

  const [retraitForm, setRetraitForm] = useState({
    ligne_id: '',
    type_retrait: 'Rebut',
    type_bouteille: 'B12.5',
    quantite: ''
  });

  const generateBLNum = () => {
    const dateStr = new Date().toISOString().split('T')[0].replace(/-/g, '');
    const rand = Math.floor(Math.random() * 999).toString().padStart(3, '0');
    return `BL-${dateStr}-${rand}`;
  };

  // ── Chargement des données ──────────────────────────────────
  const loadData = () => {
    try {
      const b = query(`
        SELECT b.*, d.nom as dist_nom, c.immat as camion_immat, u.nom as operateur_nom
        FROM bons_livraison b
        LEFT JOIN distributeurs d ON b.distributeur_id = d.id
        LEFT JOIN camions c ON b.camion_id = c.id
        LEFT JOIN users u ON b.operateur_id = u.id
        WHERE b.ce_id=?
        ORDER BY b.date DESC, b.id DESC LIMIT 20
      `, [selectedCE]);
      setBls(b);

      const p = query(`
        SELECT p.*, l.nom as ligne_nom, u.nom as operateur_nom
        FROM production p
        LEFT JOIN lignes_prod l ON p.ligne_id = l.id
        LEFT JOIN users u ON p.operateur_id = u.id
        WHERE p.ce_id=?
        ORDER BY p.date DESC, p.id DESC LIMIT 20
      `, [selectedCE]);
      setProductions(p);

      const m = query(`
        SELECT m.*, d.nom as dist_nom, u.nom as operateur_nom
        FROM mouvements_camions m
        LEFT JOIN distributeurs d ON m.distributeur_id = d.id
        LEFT JOIN users u ON m.operateur_id = u.id
        WHERE m.ce_id=?
        ORDER BY m.date DESC, m.heure DESC LIMIT 20
      `, [selectedCE]);
      setMouvements(m);

      const r = query(`
        SELECT r.*, l.nom as ligne_nom, u.nom as operateur_nom
        FROM retraits_bouteilles r
        LEFT JOIN lignes_prod l ON r.ligne_id = l.id
        LEFT JOIN users u ON r.operateur_id = u.id
        WHERE r.ce_id=?
        ORDER BY r.date DESC LIMIT 20
      `, [selectedCE]);
      setRetraits(r);

      setDistributeurs(query('SELECT * FROM distributeurs WHERE ce_id=? AND actif=1', [selectedCE]));
      setCamions(query('SELECT * FROM camions WHERE actif=1'));
      setLignes(query('SELECT * FROM lignes_prod WHERE ce_id=? AND actif=1', [selectedCE]));
      setTypes(query('SELECT * FROM types_bouteilles WHERE ce_only IS NULL OR ce_only=?', [selectedCE]));
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadData(); }, [selectedCE]);

  const handleBlSubmit = (e) => {
    e.preventDefault();
    const date = new Date().toISOString().split('T')[0];
    const hour = new Date().toTimeString().slice(0,5);
    
    // Serialization JSON pour SQLite
    const bottleData = JSON.stringify(blForm.bouteilles);
    
    const res = run(`
      INSERT INTO bons_livraison 
      (num_bl, date, heure_debut, ce_id, distributeur_id, camion_id, quart, type_bl, ${blForm.type_bl === 'chargement' ? 'charge_pleines' : 'decharge_vides'}, operateur_id, statut)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      blForm.num_bl, date, hour, selectedCE, blForm.distributeur_id, 
      blForm.camion_id, blForm.quart, blForm.type_bl, bottleData,
      currentUser.id, 'saisie'
    ]);

    if (res.success) {
      logAudit({ userId: currentUser.id, login: currentUser.login, role: currentUser.role, action: 'SAISIE', module: 'Production & BL', detail: `Création BL ${blForm.type_bl} ${blForm.num_bl}`, ceId: selectedCE });
      setShowBlModal(false);
      loadData();
    } else { alert(res.error); }
  };

  const handleProdSubmit = (e) => {
    e.preventDefault();
    const date = new Date().toISOString().split('T')[0];
    const bottleData = JSON.stringify(prodForm.remplissages);
    const arretsData = JSON.stringify(prodForm.arrets);
    const tonnage = (parseFloat(prodForm.index_fin) - parseFloat(prodForm.index_debut)) || 0;

    const res = run(`
      INSERT INTO production 
      (date, ce_id, quart, ligne_id, heure_debut, heure_fin, remplissages, arrets, index_debut, index_fin, tonnage_calcule, operateur_id, statut)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      date, selectedCE, prodForm.quart, prodForm.ligne_id, 
      prodForm.heure_debut, prodForm.heure_fin, bottleData, arretsData,
      prodForm.index_debut, prodForm.index_fin, tonnage,
      currentUser.id, 'saisie'
    ]);

    if (res.success) {
      logAudit({ userId: currentUser.id, login: currentUser.login, role: currentUser.role, action: 'SAISIE', module: 'Production', detail: `Production quart ${prodForm.quart} - ${tonnage.toFixed(2)}T`, ceId: selectedCE });
      setShowProdModal(false);
      loadData();
    } else { alert(res.error); }
  };

  const handleMvtSubmit = (e) => {
    e.preventDefault();
    const date = new Date().toISOString().split('T')[0];
    const hour = new Date().toTimeString().slice(0,5);

    const res = run(`
      INSERT INTO mouvements_camions (date, heure, type_mvt, immat_tracteur, immat_plateau, distributeur_id, chauffeur, ce_id, operateur_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [date, hour, mvtForm.type_mvt, mvtForm.immat_tracteur, mvtForm.immat_plateau, mvtForm.distributeur_id, mvtForm.chauffeur, selectedCE, currentUser.id]);

    if (res.success) {
      logAudit({ userId: currentUser.id, login: currentUser.login, role: currentUser.role, action: 'SAISIE', module: 'Logistique', detail: `Mouvement ${mvtForm.type_mvt} : ${mvtForm.immat_tracteur}`, ceId: selectedCE });
      setShowMvtModal(false);
      loadData();
    } else { alert(res.error); }
  };

  const handleRetraitSubmit = (e) => {
    e.preventDefault();
    const date = new Date().toISOString().split('T')[0];

    const res = run(`
      INSERT INTO retraits_bouteilles (date, ligne_id, type_retrait, type_bouteille, quantite, ce_id, operateur_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [date, retraitForm.ligne_id, retraitForm.type_retrait, retraitForm.type_bouteille, retraitForm.quantite, selectedCE, currentUser.id]);

    if (res.success) {
      logAudit({ userId: currentUser.id, login: currentUser.login, role: currentUser.role, action: 'SAISIE', module: 'Production', detail: `Retrait ${retraitForm.type_retrait} : ${retraitForm.quantite} ${retraitForm.type_bouteille}`, ceId: selectedCE });
      setShowRetraitModal(false);
      loadData();
    } else { alert(res.error); }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(255,107,0,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
            <ClipboardList size={24} />
          </div>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800 }}>Production & BL</h1>
            <p className="text-muted">Gestion des flux camions et rapports de remplissage</p>
          </div>
        </div>
        <div className="pills">
          <Pill label="Mouvements Camions" active={activeTab === 'camions'} onClick={() => setActiveTab('camions')} />
          <Pill label="Bons de Livraison" active={activeTab === 'bl'} onClick={() => setActiveTab('bl')} />
          <Pill label="Rapports Production" active={activeTab === 'production'} onClick={() => setActiveTab('production')} />
          <Pill label="Retraits Bouteilles" active={activeTab === 'retraits'} onClick={() => setActiveTab('retraits')} />
        </div>
      </div>

      {/* ── Onglet : Mouvements Camions ── */}
      {activeTab === 'camions' && (
        <>
          <div className="grid grid-3">
            <KpiCard icon={Truck} label="Camions sur site" value={mouvements.filter(m => m.type_mvt === 'entree').length - mouvements.filter(m => m.type_mvt === 'sortie').length} color="blue" />
            <KpiCard icon={ArrowUpRight} label="Entrées (Auj.)" value={mouvements.filter(m => m.type_mvt === 'entree').length} color="green" />
            <Btn variant="primary" icon={Plus} onClick={() => setShowMvtModal(true)} style={{ height: '100%', fontSize: 16 }}>Enregistrer Entrée/Sortie</Btn>
          </div>

          <Card>
            <SectionTitle icon={History} color="blue">Historique des entrées et sorties</SectionTitle>
            <div className="table-wrap">
              <table>
                <TableHeader cols={[
                  { label: 'Heure' }, { label: 'Type' }, { label: 'Immat. Tracteur' }, 
                  { label: 'Immat. Plateau' }, { label: 'Distributeur' }, { label: 'Chauffeur' }, 
                  { label: 'Opérateur' }
                ]} />
                <tbody>
                  {mouvements.map(m => (
                    <tr key={m.id}>
                      <td className="mono">{m.heure}</td>
                      <td><Badge label={m.type_mvt === 'entree' ? 'ENTRÉE' : 'SORTIE'} color={m.type_mvt === 'entree' ? 'green' : 'red'} /></td>
                      <td className="mono" style={{ fontWeight: 700 }}>{m.immat_tracteur}</td>
                      <td className="mono">{m.immat_plateau || '--'}</td>
                      <td>{m.dist_nom}</td>
                      <td>{m.chauffeur}</td>
                      <td className="text-xs">{m.operateur_nom}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* ── Onglet : Bons de Livraison ── */}
      {activeTab === 'bl' && (
        <>
          <div className="grid grid-3">
            <KpiCard icon={Truck} label="BL Chargés (Auj.)" value={bls.filter(b => b.type_bl === 'chargement').length} color="green" />
            <KpiCard icon={ArrowDownLeft} label="BL Déchargés (Auj.)" value={bls.filter(b => b.type_bl === 'dechargement').length} color="blue" />
            <Btn variant="primary" icon={Plus} onClick={() => {
              setBlForm({ ...blForm, num_bl: generateBLNum() });
              setShowBlModal(true);
            }} style={{ height: '100%', fontSize: 16 }}>Nouveau Bon de Livraison</Btn>
          </div>

          <Card>
            <SectionTitle icon={History} color="orange">Flux Camions — Journal des BL</SectionTitle>
            <div className="table-wrap">
              <table>
                <TableHeader cols={[
                  { label: 'Date/Heure' }, { label: 'No BL' }, { label: 'Type' }, 
                  { label: 'Distributeur' }, { label: 'Camion' }, { label: 'Quart' }, 
                  { label: 'Opérateur' }, { label: 'Statut' }
                ]} />
                <tbody>
                  {bls.map(b => (
                    <tr key={b.id}>
                      <td className="mono">{b.date} <span className="text-muted">{b.heure_debut}</span></td>
                      <td className="mono" style={{ fontWeight: 700 }}>{b.num_bl}</td>
                      <td>
                        <Badge label={b.type_bl.toUpperCase()} color={b.type_bl === 'chargement' ? 'green' : 'blue'} />
                      </td>
                      <td>{b.dist_nom}</td>
                      <td className="mono">{b.camion_immat}</td>
                      <td><Badge label={b.quart} color="gray" /></td>
                      <td className="text-xs">{b.operateur_nom}</td>
                      <td><Badge label={b.statut} color={b.statut === 'saisie' ? 'orange' : 'green'} dot /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* ── Onglet : Production ── */}
      {activeTab === 'production' && (
        <>
          <div className="grid grid-3">
            <KpiCard icon={Factory} label="Production Estimée (T)" value={productions.reduce((acc, p) => acc + (p.tonnage_calcule || 0), 0).toFixed(2)} color="orange" />
            <KpiCard icon={Clock} label="Dernier Quart" value={productions[0]?.quart || '--'} color="blue" />
            <Btn variant="primary" icon={Plus} onClick={() => setShowProdModal(true)} style={{ height: '100%', fontSize: 16 }}>Nouveau Rapport de Production</Btn>
          </div>

          <Card>
            <SectionTitle icon={History} color="purple">Rapports de Production par Quart</SectionTitle>
            <div className="table-wrap">
              <table>
                <TableHeader cols={[
                  { label: 'Date' }, { label: 'Ligne' }, { label: 'Quart' }, 
                  { label: 'Index (Av/Ap)', right: true }, { label: 'Tonnage', right: true }, 
                  { label: 'Remplissages' }, { label: 'Statut' }
                ]} />
                <tbody>
                  {productions.map(p => {
                    const r = JSON.parse(p.remplissages || '{}');
                    const total = Object.values(r).reduce((a, b) => a + (parseInt(b)||0), 0);
                    return (
                      <tr key={p.id}>
                        <td className="mono">{p.date}</td>
                        <td style={{ fontWeight: 600 }}>{p.ligne_nom}</td>
                        <td><Badge label={p.quart} color={p.quart === 'Jour' ? 'orange' : 'purple'} /></td>
                        <td className="right mono text-xs">{p.index_debut} / {p.index_fin}</td>
                        <td className="right mono" style={{ fontWeight: 700, color: 'var(--primary)' }}>{p.tonnage_calcule?.toFixed(2)} T</td>
                        <td>
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            {Object.entries(r).map(([type, qty]) => (
                              <span key={type} className="text-xs" style={{ background: 'var(--surface-2)', padding: '2px 6px', borderRadius: 4 }}>
                                <strong>{type}</strong>: {qty}
                              </span>
                            ))}
                            <strong style={{ marginLeft: 4, color: 'var(--primary)' }}>Σ {total}</strong>
                          </div>
                        </td>
                        <td><Badge label={p.statut} color="orange" dot /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* ── Onglet : Retraits ── */}
      {activeTab === 'retraits' && (
        <>
          <div className="grid grid-2">
            <KpiCard icon={Package} label="Total Retraits (Auj.)" value={retraits.reduce((acc, r) => acc + r.quantite, 0)} color="red" />
            <Btn variant="primary" icon={Plus} onClick={() => setShowRetraitModal(true)} style={{ height: '100%', fontSize: 16 }}>Nouveau Retrait</Btn>
          </div>

          <Card>
            <SectionTitle icon={History} color="red">Journal des retraits de bouteilles</SectionTitle>
            <div className="table-wrap">
              <table>
                <TableHeader cols={[
                  { label: 'Date' }, { label: 'Ligne' }, { label: 'Type' }, 
                  { label: 'Bouteille' }, { label: 'Quantité', right: true }, { label: 'Opérateur' }
                ]} />
                <tbody>
                  {retraits.map(r => (
                    <tr key={r.id}>
                      <td className="mono">{r.date}</td>
                      <td>{r.ligne_nom}</td>
                      <td><Badge label={r.type_retrait} color="gray" /></td>
                      <td>{r.type_bouteille}</td>
                      <td className="right mono" style={{ fontWeight: 700 }}>{r.quantite}</td>
                      <td className="text-xs">{r.operateur_nom}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* ── Modal BL ── */}
      {showBlModal && (
        <Modal title="Nouveau Bon de Livraison" onClose={() => setShowBlModal(false)}>
          <form onSubmit={handleBlSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="grid grid-2">
              <Inp label="Numéro BL (Auto)" required value={blForm.num_bl} readOnly style={{ background: 'var(--surface-2)', pointerEvents: 'none' }} />
              <Sel label="Type de Flux" options={[{label:'Chargement (Pleines)', value:'chargement'}, {label:'Déchargement (Vides)', value:'dechargement'}]} value={blForm.type_bl} onChange={v => setBlForm({...blForm, type_bl: v})} />
            </div>
            <div className="grid grid-2">
              <Sel label="Distributeur" required options={distributeurs.map(d => ({label: d.nom, value: d.id}))} value={blForm.distributeur_id} onChange={v => setBlForm({...blForm, distributeur_id: v})} />
              <Sel label="Camion" required options={camions.map(c => ({label: c.immat, value: c.id}))} value={blForm.camion_id} onChange={v => setBlForm({...blForm, camion_id: v})} />
            </div>
            
            <SectionTitle icon={Package} color="gray">Quantités par type</SectionTitle>
            <div className="grid grid-4">
              {types.map(t => (
                <Inp key={t.id} label={t.label} type="number" 
                  value={blForm.bouteilles[t.label] || ''} 
                  onChange={v => setBlForm({...blForm, bouteilles: {...blForm.bouteilles, [t.label]: parseInt(v)||0}})} 
                />
              ))}
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <Btn variant="secondary" style={{ flex: 1 }} onClick={() => setShowBlModal(false)}>Annuler</Btn>
              <Btn variant="primary" style={{ flex: 2 }} type="submit" icon={CheckCircle}>Enregistrer le BL</Btn>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Modal Production ── */}
      {showProdModal && (
        <Modal title="Nouveau Rapport de Production" onClose={() => setShowProdModal(false)}>
          <form onSubmit={handleProdSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="grid grid-2">
              <Sel label="Ligne de Production" required options={lignes.map(l => ({label: l.nom, value: l.id}))} value={prodForm.ligne_id} onChange={v => setProdForm({...prodForm, ligne_id: v})} />
              <Sel label="Quart" options={[{label:'Jour', value:'Jour'}, {label:'Nuit', value:'Nuit'}]} value={prodForm.quart} onChange={v => setProdForm({...prodForm, quart: v})} />
            </div>
            <div className="grid grid-2">
              <Inp label="Index Compteur Début" type="number" required value={prodForm.index_debut} onChange={v => setProdForm({...prodForm, index_debut: v})} />
              <Inp label="Index Compteur Fin" type="number" required value={prodForm.index_fin} onChange={v => setProdForm({...prodForm, index_fin: v})} />
            </div>

            <SectionTitle icon={Clock} color="red">Arrêts de production</SectionTitle>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {prodForm.arrets.map((a, i) => (
                <div key={i} className="grid grid-3" style={{ background: 'var(--surface-2)', padding: 10, borderRadius: 8 }}>
                  <Inp label="Motif" value={a.motif} onChange={v => {
                    const newArrets = [...prodForm.arrets];
                    newArrets[i].motif = v;
                    setProdForm({...prodForm, arrets: newArrets});
                  }} />
                  <Inp label="Durée (min)" type="number" value={a.duree} onChange={v => {
                    const newArrets = [...prodForm.arrets];
                    newArrets[i].duree = parseInt(v)||0;
                    setProdForm({...prodForm, arrets: newArrets});
                  }} />
                  <Btn variant="secondary" onClick={() => {
                    const newArrets = prodForm.arrets.filter((_, idx) => idx !== i);
                    setProdForm({...prodForm, arrets: newArrets});
                  }} style={{ marginTop: 24 }}>Supprimer</Btn>
                </div>
              ))}
              <Btn variant="secondary" icon={Plus} onClick={() => setProdForm({...prodForm, arrets: [...prodForm.arrets, {motif:'', duree:0}]})}>Ajouter un arrêt</Btn>
            </div>

            {prodForm.arrets.some(a => a.duree > 25) && (
              <AlertBanner type="warning" icon={AlertTriangle}>
                Attention : Un arrêt de plus de 25 minutes nécessite une justification détaillée et une validation superviseur.
              </AlertBanner>
            )}

            <SectionTitle icon={Factory} color="purple">Remplissages effectués</SectionTitle>
            <div className="grid grid-4">
              {types.map(t => (
                <Inp key={t.id} label={t.label} type="number" 
                  value={prodForm.remplissages[t.label] || ''} 
                  onChange={v => setProdForm({...prodForm, remplissages: {...prodForm.remplissages, [t.label]: parseInt(v)||0}})} 
                />
              ))}
            </div>

            <div style={{ background: 'var(--surface-2)', padding: 12, borderRadius: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="text-muted">Tonnage Calculé :</span>
                <span style={{ fontWeight: 800, color: 'var(--primary)' }}>{(parseFloat(prodForm.index_fin) - parseFloat(prodForm.index_debut) || 0).toFixed(2)} T</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <Btn variant="secondary" style={{ flex: 1 }} onClick={() => setShowProdModal(false)}>Annuler</Btn>
              <Btn variant="primary" style={{ flex: 2 }} type="submit" icon={Save}>Enregistrer la Production</Btn>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Modal Mouvement Camion ── */}
      {showMvtModal && (
        <Modal title="Enregistrement Mouvement Camion" onClose={() => setShowMvtModal(false)}>
          <form onSubmit={handleMvtSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Sel label="Type de Mouvement" options={[{label:'ENTRÉE', value:'entree'}, {label:'SORTIE', value:'sortie'}]} value={mvtForm.type_mvt} onChange={v => setMvtForm({...mvtForm, type_mvt: v})} />
            
            <div className="grid grid-2">
              <Inp label="Immat. Tracteur" required placeholder="ex: 1234JK01" value={mvtForm.immat_tracteur} onChange={v => setMvtForm({...mvtForm, immat_tracteur: v})} />
              <Inp label="Immat. Plateau" placeholder="ex: 5678AB02" value={mvtForm.immat_plateau} onChange={v => setMvtForm({...mvtForm, immat_plateau: v})} />
            </div>

            <Sel label="Distributeur" options={distributeurs.map(d => ({label: d.nom, value: d.id}))} value={mvtForm.distributeur_id} onChange={v => setMvtForm({...mvtForm, distributeur_id: v})} />
            <Inp label="Nom du Chauffeur" required value={mvtForm.chauffeur} onChange={v => setMvtForm({...mvtForm, chauffeur: v})} />

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <Btn variant="secondary" style={{ flex: 1 }} onClick={() => setShowMvtModal(false)}>Annuler</Btn>
              <Btn variant="primary" style={{ flex: 2 }} type="submit" icon={CheckCircle}>Valider le Mouvement</Btn>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Modal Retrait ── */}
      {showRetraitModal && (
        <Modal title="Nouveau Retrait de Bouteille" onClose={() => setShowRetraitModal(false)}>
          <form onSubmit={handleRetraitSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="grid grid-2">
              <Sel label="Ligne" required options={lignes.map(l => ({label: l.nom, value: l.id}))} value={retraitForm.ligne_id} onChange={v => setRetraitForm({...retraitForm, ligne_id: v})} />
              <Sel label="Type de Retrait" options={[{label:'Rebut', value:'Rebut'}, {label:'Échantillon', value:'Echantillon'}, {label:'Avarie', value:'Avarie'}]} value={retraitForm.type_retrait} onChange={v => setRetraitForm({...retraitForm, type_retrait: v})} />
            </div>
            <div className="grid grid-2">
              <Sel label="Type Bouteille" options={types.map(t => ({label: t.label, value: t.label}))} value={retraitForm.type_bouteille} onChange={v => setRetraitForm({...retraitForm, type_bouteille: v})} />
              <Inp label="Quantité" type="number" required value={retraitForm.quantite} onChange={v => setRetraitForm({...retraitForm, quantite: parseInt(v)||0})} />
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <Btn variant="secondary" style={{ flex: 1 }} onClick={() => setShowRetraitModal(false)}>Annuler</Btn>
              <Btn variant="primary" style={{ flex: 2 }} type="submit" icon={Save}>Enregistrer le Retrait</Btn>
            </div>
          </form>
        </Modal>
      )}

    </div>
  );
}
