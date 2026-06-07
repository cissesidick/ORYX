// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module 14 : Historique & Audit
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect } from 'react';
import { 
  History, Search, Filter, Download, User, 
  Activity, Calendar, ShieldCheck, Info
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Inp, Sel, Btn, 
  TableHeader, CETag, Stat, AlertBanner 
} from '../ui';
import { query, exportTableCSV } from '../../db/database';

export default function AuditLog({ currentUser, selectedCE }) {
  const [logs, setLogs] = useState([]);
  const [filter, setFilter] = useState({
    action: '',
    module: '',
    user: ''
  });

  const loadData = () => {
    try {
      let sql = 'SELECT * FROM audit_log WHERE 1=1';
      const params = [];

      if (filter.action) { sql += ' AND action = ?'; params.push(filter.action); }
      if (filter.module) { sql += ' AND module = ?'; params.push(filter.module); }
      if (filter.user)   { sql += ' AND login LIKE ?'; params.push(`%${filter.user}%`); }

      sql += ' ORDER BY dt_iso DESC LIMIT 100';
      const res = query(sql, params);
      setLogs(res);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadData(); }, [filter]);

  const handleExport = async () => {
    try {
      const csv = exportTableCSV('audit_log');
      const res = await window.electronAPI.file.exportCSV('audit_log_oryx360.csv', csv);
      if (res.success) alert('Export réussi ! Fichier enregistré dans vos Documents.');
    } catch (e) {
      alert('L\'export n\'est disponible que dans la version Desktop (Electron).');
    }
  };

  const getActionColor = (action) => {
    switch (action) {
      case 'SAISIE':      return 'blue';
      case 'VALIDATION':  return 'green';
      case 'CORRECTION':  return 'orange';
      case 'EXPORT':      return 'purple';
      case 'CONNEXION':   return 'green';
      case 'DECONNEXION': return 'gray';
      default:            return 'gray';
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Historique & Audit</h1>
          <p className="text-muted">Journal immuable de toutes les actions système</p>
        </div>
        <Btn variant="secondary" icon={Download} onClick={handleExport}>Exporter le Journal (CSV)</Btn>
      </div>

      {/* ── Filtres ── */}
      <Card>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 16, alignItems: 'flex-end' }}>
          <Inp label="Rechercher Utilisateur" placeholder="Login..." value={filter.user} onChange={v => setFilter({...filter, user: v})} />
          <Sel label="Filtrer par Action" value={filter.action} onChange={v => setFilter({...filter, action: v})} 
            options={[
              {label: 'Toutes les actions', value: ''},
              {label: 'SAISIE', value: 'SAISIE'},
              {label: 'VALIDATION', value: 'VALIDATION'},
              {label: 'CORRECTION', value: 'CORRECTION'},
              {label: 'CONNEXION', value: 'CONNEXION'},
              {label: 'EXPORT', value: 'EXPORT'}
            ]} 
          />
          <Sel label="Filtrer par Module" value={filter.module} onChange={v => setFilter({...filter, module: v})} 
            options={[
              {label: 'Tous les modules', value: ''},
              {label: 'Auth', value: 'Auth'},
              {label: 'Stocks Butane', value: 'Stocks Butane'},
              {label: 'Stocks Bouteilles', value: 'Stocks Bouteilles'},
              {label: 'Production & BL', value: 'Production & BL'},
              {label: 'Inventaires', value: 'Inventaires'},
              {label: 'Approbations', value: 'Approbations'}
            ]} 
          />
          <Btn variant="secondary" onClick={() => setFilter({action:'', module:'', user:''})}>Réinitialiser</Btn>
        </div>
      </Card>

      {/* ── Liste des Logs ── */}
      <Card>
        <SectionTitle icon={Activity} color="orange">Journal d'Audit (100 dernières actions)</SectionTitle>
        <div className="table-wrap">
          <table className="text-xs">
            <TableHeader cols={[
              { label: 'Date/Heure (ISO)', w: 180 }, 
              { label: 'Utilisateur' }, 
              { label: 'Action' }, 
              { label: 'Module' }, 
              { label: 'CE' }, 
              { label: 'Détail' },
              { label: 'IP' }
            ]} />
            <tbody>
              {logs.map(l => (
                <tr key={l.id}>
                  <td className="mono text-muted">{l.dt_iso}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700 }}>
                        {l.login[0].toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600 }}>{l.login}</div>
                        <div className="text-muted" style={{ fontSize: 9 }}>{l.role}</div>
                      </div>
                    </div>
                  </td>
                  <td><Badge label={l.action} color={getActionColor(l.action)} size="sm" /></td>
                  <td style={{ fontWeight: 600 }}>{l.module}</td>
                  <td>{l.ce_id ? <CETag ce={l.ce_id} /> : '---'}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{l.detail}</td>
                  <td className="mono text-muted">{l.ip_addr}</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr><td colSpan="7" className="text-center text-muted" style={{ padding: 40 }}>Aucune entrée trouvée dans le journal d'audit.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <AlertBanner type="info" icon={ShieldCheck}>
        Ce journal est immuable. Aucune suppression n'est autorisée par le système, conformément aux normes d'audit interne ORYX ENERGIES.
      </AlertBanner>

    </div>
  );
}
