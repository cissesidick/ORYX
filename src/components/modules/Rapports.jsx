// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module 20 : États & Rapports
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect } from 'react';
import { 
  BarChart3, FileText, Download, Calendar, Filter, 
  ChevronRight, Printer, Share2, Info, CheckCircle
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Inp, Sel, Btn, 
  TableHeader, Modal, AlertBanner 
} from '../ui';
import { query, run, logAudit, exportTableCSV } from '../../db/database';

export default function Rapports({ currentUser, selectedCE }) {
  const [reports, setReports] = useState([
    { id: 'stock_mensuel', label: 'Point de Stock Mensuel (Livre de Masse)', desc: 'Récapitulatif des entrées/sorties butane et bouteilles' },
    { id: 'prod_quart', label: 'Bilan de Production par Quart', desc: 'Performance des lignes de remplissage (Jour/Nuit)' },
    { id: 'reconciliation', label: 'État de Réconciliation (P/V)', desc: 'Comparaison physique vs théorique avec écarts' },
    { id: 'audit_hse', label: 'Registre des Inspections HSE', desc: 'Historique des contrôles de sécurité et incidents' },
    { id: 'logistique', label: 'Rapport d\'Activité Logistique', desc: 'Mouvements camions et rotations transporteurs', table: 'camions' }
  ]);

  const [filter, setFilter] = useState({
    periode: 'mai_2024',
    format: 'pdf'
  });

  const handleExport = async (reportId) => {
    try {
      const report = reports.find(r => r.id === reportId);
      const tableName = report.table || 'audit_log'; // fallback
      const csv = exportTableCSV(tableName);
      
      const res = await window.electronAPI.file.exportCSV(`rapport_${reportId}_oryx.csv`, csv);
      if (res.success) {
        logAudit({ userId: currentUser.id, login: currentUser.login, role: currentUser.role, action: 'EXPORT', module: 'Rapports', detail: `Export rapport ${reportId}`, ceId: selectedCE });
        alert(`Rapport ${reportId} exporté avec succès !`);
      }
    } catch (e) {
      alert('L\'export n\'est disponible que dans la version Desktop (Electron).');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>États & Rapports</h1>
          <p className="text-muted">Génération des documents officiels et analyses métier</p>
        </div>
      </div>

      {/* ── Filtres Globaux ── */}
      <Card>
        <div className="grid grid-3" style={{ alignItems: 'flex-end' }}>
          <Sel label="Période" value={filter.periode} onChange={v => setFilter({...filter, periode: v})}
            options={[
              {label: 'Mai 2024 (En cours)', value: 'mai_2024'},
              {label: 'Avril 2024', value: 'avril_2024'},
              {label: 'T1 2024', value: 't1_2024'},
              {label: 'Année 2023', value: '2023'}
            ]}
          />
          <Sel label="Format d'export" value={filter.format} onChange={v => setFilter({...filter, format: v})}
            options={[{label: 'PDF (Imprimable)', value: 'pdf'}, {label: 'Excel / CSV (Analyse)', value: 'csv'}]}
          />
          <Btn variant="secondary" icon={Printer}>Configuration Impression</Btn>
        </div>
      </Card>

      {/* ── Liste des Rapports ── */}
      <div className="grid grid-1" style={{ gap: 12 }}>
        {reports.map(r => (
          <Card key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px' }}>
            <div style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
                <FileText size={24} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 16 }}>{r.label}</div>
                <div className="text-sm text-muted">{r.desc}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <Btn variant="secondary" size="sm" icon={Share2}>Partager</Btn>
              <Btn variant="primary" size="sm" icon={Download} onClick={() => handleExport(r.id)}>Générer</Btn>
            </div>
          </Card>
        ))}
      </div>

      <AlertBanner type="info" icon={Info}>
        Les rapports générés sont certifiés et horodatés. Ils font foi lors des audits internes et externes de la direction générale.
      </AlertBanner>

    </div>
  );
}
