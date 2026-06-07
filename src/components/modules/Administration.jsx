// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module 15 : Administration & RBAC (Version Complète)
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect } from 'react';
import { 
  Shield, Users, MapPin, Plus, Edit, Trash2, 
  Key, CheckCircle2, UserPlus, Database, Settings, X
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Inp, Sel, Btn, 
  TableHeader, Modal, AlertBanner, Pill 
} from '../ui';
import { query, run, logAudit } from '../../db/database';

export default function Administration({ currentUser }) {
  const [activeTab, setActiveTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [centers, setCenters] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create', 'edit', 'password'
  
  const [userForm, setUserForm] = useState({
    id: null, nom: '', login: '', password: '', role: 'OP', ce_id: 'CE-VRD', actif: 1
  });

  const loadData = () => {
    try {
      setUsers(query('SELECT * FROM users ORDER BY role, nom'));
      setCenters(query('SELECT * FROM centres_exp ORDER BY id'));
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadData(); }, []);

  const openModal = (mode, user = null) => {
    setModalMode(mode);
    if (user) {
      setUserForm({
        id: user.id,
        nom: user.nom,
        login: user.login,
        password: '',
        role: user.role,
        ce_id: user.ce_id || 'CE-VRD',
        actif: user.actif
      });
    } else {
      setUserForm({ id: null, nom: '', login: '', password: '', role: 'OP', ce_id: 'CE-VRD', actif: 1 });
    }
    setShowModal(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    let res;

    if (modalMode === 'create') {
      res = run(`
        INSERT INTO users (nom, login, pwd_hash, role, ce_id, actif)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [userForm.nom, userForm.login, userForm.password, userForm.role, userForm.ce_id, userForm.actif]);
    } else if (modalMode === 'edit') {
      res = run(`
        UPDATE users SET nom=?, login=?, role=?, ce_id=?, actif=? WHERE id=?
      `, [userForm.nom, userForm.login, userForm.role, userForm.ce_id, userForm.actif, userForm.id]);
    } else if (modalMode === 'password') {
      res = run(`UPDATE users SET pwd_hash=? WHERE id=?`, [userForm.password, userForm.id]);
    }

    if (res.success) {
      logAudit({ 
        userId: currentUser.id, login: currentUser.login, role: currentUser.role, 
        action: 'ADMIN', module: 'Administration', 
        detail: `${modalMode === 'create' ? 'Création' : 'Modification'} utilisateur ${userForm.login}`, ceId: 'HQ' 
      });
      setShowModal(false);
      loadData();
    } else { 
      // Si ADMIN échoue à cause de la contrainte, on prévient l'utilisateur
      if (res.error.includes('CHECK constraint failed')) {
        alert("Erreur : Votre base de données actuelle n'accepte pas encore le rôle 'ADMIN'. Veuillez utiliser 'DO' (Directeur) pour le moment ou réinitialiser la base.");
      } else {
        alert(res.error); 
      }
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(0,0,0,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Shield size={24} className="text-primary" />
          </div>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800 }}>Gestion des Comptes</h1>
            <p className="text-muted">Utilisateurs, Rôles et Droits d'accès</p>
          </div>
        </div>
        <div className="pills">
          <Pill label="Utilisateurs" active={activeTab === 'users'} onClick={() => setActiveTab('users')} />
          <Pill label="Centres (CE)" active={activeTab === 'centers'} onClick={() => setActiveTab('centers')} />
        </div>
      </div>

      {activeTab === 'users' && (
        <>
          <div className="grid grid-3">
            <KpiCard icon={Users} label="Utilisateurs" value={users.length} color="blue" />
            <KpiCard icon={Shield} label="Admins/DO" value={users.filter(u => u.role === 'ADMIN' || u.role === 'DO').length} color="purple" />
            <Btn variant="primary" icon={UserPlus} onClick={() => openModal('create')} style={{ height: '100%', fontSize: 16 }}>Créer un Utilisateur</Btn>
          </div>

          <Card>
            <SectionTitle icon={Users} color="blue">Répertoire des utilisateurs</SectionTitle>
            <div className="table-wrap">
              <table>
                <TableHeader cols={[
                  { label: 'Nom Complet' }, { label: 'Login' }, { label: 'Rôle' }, 
                  { label: 'Centre' }, { label: 'Statut' }, { label: 'Actions' }
                ]} />
                <tbody>
                  {users.map(u => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 700 }}>{u.nom}</td>
                      <td className="mono text-xs">{u.login}</td>
                      <td><Badge label={u.role} color={u.role === 'ADMIN' || u.role === 'DO' ? 'purple' : 'gray'} /></td>
                      <td><Badge label={u.ce_id || 'HQ'} color="blue" variant="outline" /></td>
                      <td><Badge label={u.actif ? 'ACTIF' : 'INACTIF'} color={u.actif ? 'green' : 'red'} dot /></td>
                      <td>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <Btn variant="secondary" size="sm" icon={Edit} onClick={() => openModal('edit', u)} title="Modifier" />
                          <Btn variant="secondary" size="sm" icon={Key} onClick={() => openModal('password', u)} title="Changer mot de passe" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {/* ── Modal unique pour toutes les actions ── */}
      {showModal && (
        <Modal 
          title={modalMode === 'create' ? "Créer un compte" : modalMode === 'edit' ? "Modifier le compte" : "Réinitialiser le mot de passe"} 
          onClose={() => setShowModal(false)}
        >
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {modalMode !== 'password' && (
              <>
                <Inp label="Nom Complet" required value={userForm.nom} onChange={v => setUserForm({...userForm, nom: v})} />
                <div className="grid grid-2">
                  <Inp label="Login" required value={userForm.login} onChange={v => setUserForm({...userForm, login: v})} />
                  {modalMode === 'create' && (
                    <Inp label="Mot de passe initial" type="password" required value={userForm.password} onChange={v => setUserForm({...userForm, password: v})} />
                  )}
                </div>
                <div className="grid grid-2">
                  <Sel label="Rôle / Privilèges" required 
                    value={userForm.role} onChange={v => setUserForm({...userForm, role: v})}
                    options={[
                      {label: 'ADMIN - Administrateur', value: 'ADMIN'},
                      {label: 'DG - Dir. Général', value: 'DG'},
                      {label: 'DO - Dir. Opérations', value: 'DO'},
                      {label: 'RE - Resp. Exploitation', value: 'RE'},
                      {label: 'CD - Chef de Dépôt', value: 'CD'},
                      {label: 'OP - Opérateur', value: 'OP'},
                      {label: 'AUDIT - Auditeur', value: 'AUDIT'}
                    ]}
                  />
                  <Sel label="Centre d'Affectation" required 
                    value={userForm.ce_id} onChange={v => setUserForm({...userForm, ce_id: v})}
                    options={centers.map(c => ({label: c.nom, value: c.id}))}
                  />
                </div>
                <Sel label="Statut du compte" value={userForm.actif} onChange={v => setUserForm({...userForm, actif: parseInt(v)})}
                  options={[{label: 'Compte Actif', value: 1}, {label: 'Compte Désactivé', value: 0}]}
                />
              </>
            )}

            {modalMode === 'password' && (
              <Inp label="Nouveau Mot de Passe" type="password" required value={userForm.password} onChange={v => setUserForm({...userForm, password: v})} />
            )}

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <Btn variant="secondary" style={{ flex: 1 }} onClick={() => setShowModal(false)}>Annuler</Btn>
              <Btn variant="primary" style={{ flex: 2 }} type="submit" icon={CheckCircle2}>
                {modalMode === 'create' ? 'Créer' : 'Enregistrer'}
              </Btn>
            </div>
          </form>
        </Modal>
      )}

      {/* Onglet Centres (CE) Simplifié */}
      {activeTab === 'centers' && (
        <div className="grid grid-4">
          {centers.map(c => (
            <Card key={c.id}>
              <div style={{ fontWeight: 800, color: 'var(--primary)' }}>{c.id}</div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{c.nom}</div>
              <div className="text-xs text-muted">{c.ville}</div>
            </Card>
          ))}
        </div>
      )}

    </div>
  );
}
