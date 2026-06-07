// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module 7 : Clients & Distributeurs
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect } from 'react';
import { 
  Users, Plus, Search, MapPin, Phone, Mail, 
  ExternalLink, Edit, ShieldCheck, Database, Filter, CheckCircle
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Inp, Sel, Btn, 
  TableHeader, Modal, AlertBanner, CETag 
} from '../ui';
import { query, run, logAudit } from '../../db/database';

export default function Distributeurs({ currentUser, selectedCE }) {
  const [distributeurs, setDistributeurs] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [formData, setFormData] = useState({
    ce_id: selectedCE,
    nom: '',
    code_sage: '',
    contact_nom: '',
    telephone: '',
    email: '',
    categorie: 'Standard'
  });

  const loadData = () => {
    try {
      let sql = 'SELECT * FROM distributeurs WHERE 1=1';
      const params = [];
      
      if (selectedCE) {
        sql += ' AND ce_id = ?';
        params.push(selectedCE);
      }
      
      sql += ' ORDER BY nom ASC';
      const res = query(sql, params);
      setDistributeurs(res);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadData(); }, [selectedCE]);

  const handleSave = (e) => {
    e.preventDefault();
    const res = run(`
      INSERT INTO distributeurs 
      (ce_id, nom, code_sage, contact_nom, telephone, email, categorie, actif)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `, [formData.ce_id, formData.nom, formData.code_sage, formData.contact_nom, formData.telephone, formData.email, formData.categorie]);

    if (res.success) {
      logAudit({ userId: currentUser.id, login: currentUser.login, role: currentUser.role, action: 'ADMIN', module: 'Clients', detail: `Ajout distributeur ${formData.nom}`, ceId: formData.ce_id });
      setShowModal(false);
      loadData();
    } else { alert(res.error); }
  };

  const filtered = distributeurs.filter(d => 
    d.nom.toLowerCase().includes(searchTerm.toLowerCase()) || 
    d.code_sage?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Clients & Distributeurs</h1>
          <p className="text-muted">Gestion du réseau de distribution et liaison Sage X3</p>
        </div>
        <Btn variant="primary" icon={Plus} onClick={() => setShowModal(true)}>Nouveau Distributeur</Btn>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-3">
        <KpiCard icon={Users} label="Distributeurs Actifs" value={distributeurs.length} color="blue" />
        <KpiCard icon={ShieldCheck} label="Catégorie Stratégique" value={distributeurs.filter(d => d.categorie === 'Stratégique').length} color="purple" />
        <KpiCard icon={Database} label="Synchronisés Sage X3" value={distributeurs.filter(d => d.code_sage).length} color="green" />
      </div>

      {/* ── Filtres et Recherche ── */}
      <Card>
        <div style={{ display: 'flex', gap: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              className="form-input" 
              style={{ paddingLeft: 40 }} 
              placeholder="Rechercher par nom ou code Sage..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          <Btn variant="secondary" icon={Filter}>Plus de filtres</Btn>
        </div>
      </Card>

      {/* ── Liste ── */}
      <div className="grid grid-3">
        {filtered.map(d => (
          <Card key={d.id} style={{ position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, left: 0, width: 4, height: '100%', background: d.categorie === 'Stratégique' ? 'var(--accent)' : 'var(--primary)' }}></div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <Badge label={d.categorie.toUpperCase()} color={d.categorie === 'Stratégique' ? 'purple' : 'blue'} size="xs" />
              <div className="mono text-xs font-bold" style={{ color: 'var(--primary)' }}>{d.code_sage || 'SANS CODE'}</div>
            </div>

            <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 4 }}>{d.nom}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16 }} className="text-xs text-muted">
              <MapPin size={12} /> <CETag ce={d.ce_id} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <Users size={14} className="text-muted" /> {d.contact_nom || 'N/A'}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <Phone size={14} className="text-muted" /> {d.telephone || '---'}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <Mail size={14} className="text-muted" /> {d.email || '---'}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <Btn variant="secondary" size="sm" style={{ flex: 1 }} icon={Edit}>Modifier</Btn>
              <Btn variant="secondary" size="sm" icon={ExternalLink} />
            </div>
          </Card>
        ))}
        {filtered.length === 0 && (
          <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
            Aucun distributeur trouvé pour ce centre.
          </div>
        )}
      </div>

      {/* ── Modal Ajout ── */}
      {showModal && (
        <Modal title="Enregistrer un nouveau distributeur" onClose={() => setShowModal(false)}>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="grid grid-2">
              <Inp label="Nom de l'enseigne" required value={formData.nom} onChange={v => setFormData({...formData, nom: v})} />
              <Inp label="Code Sage X3" value={formData.code_sage} onChange={v => setFormData({...formData, code_sage: v})} />
            </div>
            
            <div className="grid grid-2">
              <Sel label="Centre Affecté" required value={formData.ce_id} onChange={v => setFormData({...formData, ce_id: v})}
                options={[
                  {label: 'CE-VRD Vridi', value: 'CE-VRD'},
                  {label: 'CE-ABG Abengourou', value: 'CE-ABG'},
                  {label: 'CE-BKE Bouaké', value: 'CE-BKE'},
                  {label: 'CE-DLA Daloa', value: 'CE-DLA'}
                ]}
              />
              <Sel label="Catégorie Client" required value={formData.categorie} onChange={v => setFormData({...formData, categorie: v})}
                options={[
                  {label: 'Standard', value: 'Standard'},
                  {label: 'Stratégique', value: 'Stratégique'},
                  {label: 'Export', value: 'Export'}
                ]}
              />
            </div>

            <SectionTitle icon={Users} color="gray">Contact Responsable</SectionTitle>
            <Inp label="Nom du contact" value={formData.contact_nom} onChange={v => setFormData({...formData, contact_nom: v})} />
            <div className="grid grid-2">
              <Inp label="Téléphone" value={formData.telephone} onChange={v => setFormData({...formData, telephone: v})} />
              <Inp label="Email" type="email" value={formData.email} onChange={v => setFormData({...formData, email: v})} />
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <Btn variant="secondary" style={{ flex: 1 }} onClick={() => setShowModal(false)}>Annuler</Btn>
              <Btn variant="primary" style={{ flex: 2 }} type="submit" icon={CheckCircle}>Valider la fiche</Btn>
            </div>
          </form>
        </Modal>
      )}

    </div>
  );
}
