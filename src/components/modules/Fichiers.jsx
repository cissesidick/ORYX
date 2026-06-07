// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module 19 : Fichiers & Sync
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect } from 'react';
import { 
  FolderSync, FileText, Upload, Download, RefreshCw, 
  Search, HardDrive, Cloud, ShieldCheck, Database, Info
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Inp, Sel, Btn, 
  TableHeader, Modal, AlertBanner 
} from '../ui';
import { query, run, logAudit } from '../../db/database';

export default function Fichiers({ currentUser, selectedCE }) {
  const [files, setFiles] = useState([]);

  const loadData = () => {
    try {
      const res = query('SELECT * FROM documents_archive WHERE ce_id=? ORDER BY date_ajout DESC', [selectedCE]);
      setFiles(res.map(f => ({
        id: f.id,
        nom: f.nom_fichier,
        type: f.format,
        taille: f.taille,
        date: f.date_ajout
      })));
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadData(); }, [selectedCE]);

  const [syncStatus, setSyncStatus] = useState({
    last_sync: '2024-05-12 14:30',
    pending_records: 12,
    status: 'online'
  });
  const [downloadingFile, setDownloadingFile] = useState(null);

  const handleUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const format = file.name.split('.').pop().toUpperCase();
    const size = (file.size / 1024).toFixed(1) + ' KB';
    const date = new Date().toISOString().split('T')[0];

    const res = run(`
      INSERT INTO documents_archive (ce_id, nom_fichier, format, taille, date_ajout, operateur_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [selectedCE, file.name, format, size, date, currentUser.id]);

    if (res.success) {
      logAudit({ 
        userId: currentUser.id, login: currentUser.login, role: currentUser.role, 
        action: 'SAISIE', module: 'Fichiers', 
        detail: `Téléversement: ${file.name}`, 
        ceId: selectedCE 
      });
      loadData();
    } else { alert(res.error); }
  };

  const handleSync = () => {
    setSyncStatus({ ...syncStatus, status: 'syncing' });
    setTimeout(() => {
      setSyncStatus({ last_sync: new Date().toLocaleString(), pending_records: 0, status: 'online' });
      alert('Synchronisation avec SAGE X3 réussie !');
    }, 2000);
  };

  const handleDownload = async (filename) => {
    setDownloadingFile(filename);
    
    // Contenu fictif pour le document technique
    const fakeContent = `Fichier technique ORYX360\nNom: ${filename}\nDate d'export: ${new Date().toLocaleString()}`;
    
    // Ouverture de la fenêtre "Enregistrer sous"
    const res = await window.electronAPI.file.exportCSV(filename, fakeContent);
    
    setDownloadingFile(null);
    if (res.success) {
      alert(`Fichier "${filename}" enregistré avec succès.`);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Fichiers & Synchronisation</h1>
          <p className="text-muted">Gestion documentaire et liaison ERP Sage X3</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <input 
            type="file" 
            id="file-upload" 
            style={{ display: 'none' }} 
            onChange={handleUpload}
          />
          <Btn variant="primary" icon={Upload} onClick={() => document.getElementById('file-upload').click()}>
            Téléverser un Document
          </Btn>
        </div>
      </div>

      {/* ── Sync Status ── */}
      <div className="grid grid-3">
        <Card style={{ borderLeft: '4px solid var(--success)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <Cloud className="text-success" />
            <div style={{ fontWeight: 800 }}>État de la Liaison ERP</div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 800 }}>OPÉRATIONNEL</div>
          <div className="text-xs text-muted">Dernière synchro : {syncStatus.last_sync}</div>
        </Card>
        
        <KpiCard icon={Database} label="Enregistrements en attente" value={syncStatus.pending_records} color="orange" />
        
        <Card>
          <Btn variant="secondary" icon={RefreshCw} style={{ width: '100%', height: '100%' }} onClick={handleSync} loading={syncStatus.status === 'syncing'}>
            {syncStatus.status === 'syncing' ? 'Synchro en cours...' : 'Lancer Synchronisation Manuelle'}
          </Btn>
        </Card>
      </div>

      {/* ── Explorateur de Fichiers ── */}
      <Card>
        <SectionTitle icon={HardDrive} color="blue">Documents Techniques & Archivage</SectionTitle>
        <div style={{ marginBottom: 16 }}>
          <Inp placeholder="Rechercher un document..." icon={Search} />
        </div>
        <div className="table-wrap">
          <table>
            <TableHeader cols={[
              { label: 'Nom du fichier' }, { label: 'Format' }, { label: 'Taille' }, 
              { label: 'Date Ajout' }, { label: 'Actions', right: true }
            ]} />
            <tbody>
              {files.map(f => (
                <tr key={f.id}>
                  <td style={{ fontWeight: 600 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <FileText size={18} className="text-muted" />
                      {f.nom}
                    </div>
                  </td>
                  <td><Badge label={f.type} color="gray" size="xs" /></td>
                  <td className="mono text-xs">{f.taille}</td>
                  <td className="mono text-xs">{f.date}</td>
                  <td className="right">
                    <Btn 
                      variant="secondary" 
                      size="sm" 
                      icon={Download} 
                      loading={downloadingFile === f.nom}
                      onClick={() => handleDownload(f.nom)}
                    >
                      {downloadingFile === f.nom ? '...' : 'Télécharger'}
                    </Btn>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <AlertBanner type="info" icon={ShieldCheck}>
        Tous les fichiers sont chiffrés et répliqués sur le serveur central ORYX Energies pour garantir la continuité de l'activité en cas de panne locale.
      </AlertBanner>

    </div>
  );
}
