// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module 18 : Magasin PdR (Pièces de Rechange)
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect } from 'react';
import { 
  Store, Plus, Search, Package, ArrowUpRight, ArrowDownLeft, 
  AlertTriangle, History, Info, Save, Layers
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Inp, Sel, Btn, 
  TableHeader, Modal, AlertBanner, Stat 
} from '../ui';
import { query, run, logAudit } from '../../db/database';

export default function Magasin({ currentUser, selectedCE }) {
  const [stock, setStock] = useState([]);
  const [mouvements, setMouvements] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [formData, setFormData] = useState({
    article_id: '',
    type_mvt: 'entree',
    quantite: '',
    motif: '',
    date: new Date().toISOString().split('T')[0]
  });

  const loadData = () => {
    try {
      const s = query('SELECT * FROM pdr_articles WHERE ce_id=? AND actif=1', [selectedCE]);
      setStock(s);
      
      const m = query(`
        SELECT m.*, a.libelle as label, a.reference as ref
        FROM magasin_pdr m
        LEFT JOIN pdr_articles a ON m.article_id = a.id
        WHERE m.ce_id=?
        ORDER BY m.date DESC, m.id DESC LIMIT 20
      `, [selectedCE]);
      setMouvements(m);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadData(); }, [selectedCE]);

  const handleSave = (e) => {
    e.preventDefault();
    const qty = parseInt(formData.quantite) || 0;
    const article = stock.find(s => s.id === parseInt(formData.article_id));
    
    if (!article) return;

    const newStock = formData.type_mvt === 'entree' 
      ? article.stock_actuel + qty 
      : article.stock_actuel - qty;

    const res = run(`
      INSERT INTO magasin_pdr (date, ce_id, article_id, type_mvt, quantite, motif, stock_apres, operateur_id, section)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [formData.date, selectedCE, formData.article_id, formData.type_mvt, qty, formData.motif, newStock, currentUser.id, 'PDR']);

    if (res.success) {
      // Mise à jour du stock actuel dans la table articles
      run('UPDATE pdr_articles SET stock_actuel = ? WHERE id = ?', [newStock, formData.article_id]);
      
      logAudit({ userId: currentUser.id, login: currentUser.login, role: currentUser.role, action: 'SAISIE', module: 'Magasin', detail: `${formData.type_mvt} de ${qty} sur article ${article.libelle}`, ceId: selectedCE });
      setShowModal(false);
      loadData();
    } else { alert(res.error); }
  };

  const filteredStock = stock.filter(s => s.libelle.toLowerCase().includes(searchTerm.toLowerCase()) || s.reference.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Magasin Pièces de Rechange</h1>
          <p className="text-muted">Gestion des stocks techniques et consommables</p>
        </div>
        <Btn variant="primary" icon={Plus} onClick={() => setShowModal(true)}>Mouvement de Stock</Btn>
      </div>

      {/* ── KPIs ── */}
      <div className="grid grid-3">
        <KpiCard icon={Layers} label="Articles Référencés" value={stock.length} color="blue" />
        <KpiCard icon={AlertTriangle} label="Alertes Rupture" value={stock.filter(s => s.stock_actuel <= s.seuil_alerte).length} color="red" />
        <KpiCard icon={Package} label="Valeur Estimée" value="4.2M FCFA" color="green" />
      </div>

      {/* ── Inventaire Magasin ── */}
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <SectionTitle icon={Store} color="blue">État de l'Inventaire</SectionTitle>
          <div style={{ width: 300 }}>
            <Inp placeholder="Rechercher article ou réf..." value={searchTerm} onChange={v => setSearchTerm(v)} />
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <TableHeader cols={[
              { label: 'Référence' }, { label: 'Désignation Article' }, 
              { label: 'Stock Actuel', right: true }, { label: 'Unité' }, 
              { label: 'Seuil Alerte', right: true }, { label: 'Statut' }
            ]} />
            <tbody>
              {filteredStock.map(s => (
                <tr key={s.id}>
                  <td className="mono text-xs font-bold">{s.reference}</td>
                  <td style={{ fontWeight: 600 }}>{s.libelle}</td>
                  <td className="right mono font-bold" style={{ color: s.stock_actuel <= s.seuil_alerte ? 'var(--danger)' : 'inherit' }}>{s.stock_actuel.toLocaleString()}</td>
                  <td>{s.unite}</td>
                  <td className="right mono text-muted">{s.seuil_alerte.toLocaleString()}</td>
                  <td>
                    <Badge 
                      label={s.stock_actuel <= s.seuil_alerte ? 'CRITIQUE' : 'OK'} 
                      color={s.stock_actuel <= s.seuil_alerte ? 'red' : 'green'} 
                      dot 
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ── Historique Mouvements ── */}
      <Card>
        <SectionTitle icon={History} color="orange">Derniers mouvements (Entrées / Sorties)</SectionTitle>
        <div className="table-wrap">
          <table>
            <TableHeader cols={[
              { label: 'Date' }, { label: 'Type' }, { label: 'Article' }, 
              { label: 'Quantité', right: true }, { label: 'Motif / Destination' }
            ]} />
            <tbody>
              {mouvements.map(m => (
                <tr key={m.id}>
                  <td className="mono">{m.date}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: m.type_mvt === 'entree' ? 'var(--success)' : 'var(--danger)', fontWeight: 700, fontSize: 11 }}>
                      {m.type_mvt === 'entree' ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}
                      {m.type_mvt.toUpperCase()}
                    </div>
                  </td>
                  <td style={{ fontWeight: 600 }}>{m.label} <span className="text-muted text-xs mono">({m.ref})</span></td>
                  <td className="right mono font-bold">{m.quantite.toLocaleString()}</td>
                  <td className="text-xs text-muted">{m.motif}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ── Modal Saisie ── */}
      {showModal && (
        <Modal title="Enregistrer un mouvement de stock" onClose={() => setShowModal(false)}>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Sel label="Article concerné" required value={formData.article_id} onChange={v => setFormData({...formData, article_id: v})}
              options={stock.map(s => ({label: `${s.reference} - ${s.libelle}`, value: s.id}))}
            />
            <div className="grid grid-2">
              <Sel label="Type de mouvement" required value={formData.type_mvt} onChange={v => setFormData({...formData, type_mvt: v})}
                options={[{label: 'ENTRÉE (Réception)', value: 'entree'}, {label: 'SORTIE (Consommation)', value: 'sortie'}]}
              />
              <Inp label="Quantité" type="number" required value={formData.quantite} onChange={v => setFormData({...formData, quantite: v})} />
            </div>

            <Inp label="Motif ou Destination" placeholder="ex: Commande n°123, Maintenance Ligne A..." required value={formData.motif} onChange={v => setFormData({...formData, motif: v})} />

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <Btn variant="secondary" style={{ flex: 1 }} onClick={() => setShowModal(false)}>Annuler</Btn>
              <Btn variant="primary" style={{ flex: 2 }} type="submit" icon={Save}>Valider le Mouvement</Btn>
            </div>
          </form>
        </Modal>
      )}

    </div>
  );
}
