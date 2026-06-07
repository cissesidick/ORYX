// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module 9 : Approbations & Workflow
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect, useMemo } from 'react';
import { 
  CheckSquare, Clock, CheckCircle2, XCircle, History, 
  MessageSquare, User, Eye, ArrowRight, ShieldCheck, AlertCircle
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Btn, 
  Modal, TableHeader, AlertBanner, Stat 
} from '../ui';
import { query, run, logAudit } from '../../db/database';

export default function Approbations({ currentUser, selectedCE }) {
  const [demandes, setDemandes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [comment, setComment] = useState('');

  // ── Chargement des demandes ─────────────────────────────────
  const loadData = () => {
    setLoading(true);
    try {
      // Filtrage selon le rôle
      let sql = `
        SELECT c.*, u.nom as demandeur_nom, u.role as demandeur_role
        FROM corrections c
        LEFT JOIN users u ON c.demande_par = u.id
        WHERE 1=1
      `;
      const params = [];

      // Un CD ne voit que son CE
      if (currentUser.role === 'CD') {
        sql += ' AND c.ce_id = ?';
        params.push(currentUser.ce_id);
      }

      sql += ' ORDER BY c.date DESC, c.id DESC';
      
      const res = query(sql, params);
      setDemandes(res);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [selectedCE]);

  // ── Actions de Workflow ──────────────────────────────────────
  const handleAction = (status) => {
    if (!selectedRequest) return;

    // Mise à jour de l'objet approbations (JSON)
    const currentAppr = JSON.parse(selectedRequest.approbations || '{}');
    const roleKey = currentUser.role.toLowerCase();
    currentAppr[roleKey] = {
      user: currentUser.nom,
      date: new Date().toISOString(),
      statut: status,
      motif: comment
    };

    // Détermination du prochain statut global
    let nextGlobalStatus = status;
    if (status === 'approuve') {
      if (currentUser.role === 'CD') nextGlobalStatus = 'en_attente_re';
      else if (currentUser.role === 'RE') nextGlobalStatus = 'en_attente_do';
      else if (currentUser.role === 'DO') nextGlobalStatus = 'approuve';
    } else {
      // Si rejeté, le statut devient rejeté_role
      nextGlobalStatus = `rejete_${roleKey}`;
    }

    const res = run(`
      UPDATE corrections 
      SET statut = ?, approbations = ? 
      WHERE id = ?
    `, [nextGlobalStatus, JSON.stringify(currentAppr), selectedRequest.id]);

    if (res.success) {
      logAudit({ 
        userId: currentUser.id, login: currentUser.login, role: currentUser.role, 
        action: 'VALIDATION', module: 'Approbations', 
        detail: `${status.toUpperCase()} demande ID ${selectedRequest.id}`, 
        ceId: selectedRequest.ce_id 
      });
      setSelectedRequest(null);
      setComment('');
      loadData();
    } else { alert(res.error); }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'en_attente_cd': return <Badge label="Attente CD" color="orange" dot />;
      case 'en_attente_re': return <Badge label="Attente RE" color="blue" dot />;
      case 'en_attente_do': return <Badge label="Attente DO" color="purple" dot />;
      case 'approuve':      return <Badge label="APPROUVÉ" color="green" dot />;
      default:              return <Badge label="REJETÉ" color="red" dot />;
    }
  };

  const stats = useMemo(() => {
    return {
      pending: demandes.filter(d => !['approuve','rejete_cd','rejete_re','rejete_do'].includes(d.statut)).length,
      approved: demandes.filter(d => d.statut === 'approuve').length,
    };
  }, [demandes]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Approbations & Workflow</h1>
          <p className="text-muted">Circuit de validation des corrections et inventaires</p>
        </div>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-3">
        <KpiCard icon={Clock} label="Demandes en Attente" value={stats.pending} color={stats.pending > 0 ? 'orange' : 'gray'} />
        <KpiCard icon={ShieldCheck} label="Approbations du Mois" value={stats.approved} color="green" />
        <KpiCard icon={CheckSquare} label="Taux de Conformité" value="98%" color="blue" />
      </div>

      {/* ── Liste des Demandes ── */}
      <Card>
        <SectionTitle icon={Clock} color="orange">Demandes en attente de décision</SectionTitle>
        <div className="table-wrap">
          <table>
            <TableHeader cols={[
              { label: 'Date' }, { label: 'CE' }, { label: 'Module' }, 
              { label: 'Champ' }, { label: 'Demandeur' }, { label: 'Statut' }, { label: 'Action' }
            ]} />
            <tbody>
              {demandes.map(d => (
                <tr key={d.id}>
                  <td className="mono">{d.date}</td>
                  <td><Badge label={d.ce_id} color="gray" size="sm" /></td>
                  <td style={{ fontWeight: 600 }}>{d.module}</td>
                  <td className="mono text-xs">{d.champ}</td>
                  <td>
                    <div className="text-sm">{d.demandeur_nom}</div>
                    <div className="text-xs text-muted">{d.demandeur_role}</div>
                  </td>
                  <td>{getStatusBadge(d.statut)}</td>
                  <td>
                    <Btn variant="secondary" size="sm" icon={Eye} onClick={() => setSelectedRequest(d)}>Examiner</Btn>
                  </td>
                </tr>
              ))}
              {demandes.length === 0 && (
                <tr><td colSpan="7" className="text-center text-muted" style={{ padding: 40 }}>Aucune demande d'approbation en cours.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ── Modal d'Examination ── */}
      {selectedRequest && (
        <Modal title="Détail de la demande d'approbation" onClose={() => setSelectedRequest(null)} width="600px">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div style={{ background: 'var(--surface-2)', padding: 16, borderRadius: 12 }}>
                <div className="text-xs text-muted mb-2 uppercase">Valeur Avant</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--danger)', textDecoration: 'line-through' }}>
                  {selectedRequest.avant}
                </div>
              </div>
              <div style={{ background: 'var(--surface-2)', padding: 16, borderRadius: 12 }}>
                <div className="text-xs text-muted mb-2 uppercase">Valeur Après</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--success)' }}>
                  {selectedRequest.apres}
                </div>
              </div>
            </div>

            <Card style={{ background: 'var(--glass)', borderStyle: 'dashed' }}>
              <div style={{ display: 'flex', gap: 10 }}>
                <MessageSquare size={18} className="text-muted" />
                <div>
                  <div className="text-xs font-bold text-muted mb-1">MOTIF DE LA DEMANDE</div>
                  <div className="text-sm">{selectedRequest.motif}</div>
                </div>
              </div>
            </Card>

            {/* Historique du Workflow */}
            <div>
              <div className="text-xs font-bold text-muted mb-3 uppercase">Circuit de Validation</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {['CD', 'RE', 'DO'].map((role, i) => {
                  const appr = JSON.parse(selectedRequest.approbations || '{}')[role.toLowerCase()];
                  return (
                    <div key={role} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 12px', borderRadius: 8, background: appr ? 'var(--glass)' : 'transparent', border: '1px solid var(--border)' }}>
                      <div style={{ width: 24, height: 24, borderRadius: '50%', background: appr ? 'var(--success)' : 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyCenter: 'center', color: 'white' }}>
                        {appr ? <CheckCircle2 size={14} /> : <span style={{ fontSize: 10 }}>{i+1}</span>}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div className="text-sm font-bold">{role} — {appr ? appr.user : 'En attente'}</div>
                        {appr && <div className="text-xs text-muted">{appr.date} {appr.motif && `• "${appr.motif}"`}</div>}
                      </div>
                      {appr && <Badge label={appr.statut.toUpperCase()} color={appr.statut === 'approuve' ? 'green' : 'red'} size="sm" />}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Zone de décision (si autorisé) */}
            {((currentUser.role === 'CD' && selectedRequest.statut === 'en_attente_cd') ||
              (currentUser.role === 'RE' && selectedRequest.statut === 'en_attente_re') ||
              (currentUser.role === 'DO' && selectedRequest.statut === 'en_attente_do')) && (
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 20, marginTop: 10 }}>
                <label className="form-label">Commentaire / Motif de décision</label>
                <textarea 
                  className="form-input" 
                  style={{ minHeight: 80, marginBottom: 16 }}
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  placeholder="Expliquez votre décision si nécessaire..."
                />
                <div style={{ display: 'flex', gap: 12 }}>
                  <Btn variant="danger" style={{ flex: 1 }} icon={XCircle} onClick={() => handleAction('rejete')}>Rejeter</Btn>
                  <Btn variant="success" style={{ flex: 2 }} icon={CheckCircle2} onClick={() => handleAction('approuve')}>Approuver la demande</Btn>
                </div>
              </div>
            )}

            <Btn variant="secondary" onClick={() => setSelectedRequest(null)}>Fermer</Btn>
          </div>
        </Modal>
      )}

    </div>
  );
}
