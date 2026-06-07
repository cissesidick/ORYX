// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module 12 : Documents Légaux
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect, useMemo } from 'react';
import { 
  FileText, Plus, Search, Calendar, AlertTriangle, 
  CheckCircle, Clock, Download, ExternalLink, ShieldAlert, Upload
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Inp, Sel, Btn, 
  Modal, TableHeader, AlertBanner, ProgressBar, CETag 
} from '../ui';
import { query, run, logAudit } from '../../db/database';

export default function DocumentsLegaux({ currentUser, selectedCE }) {
  const [documents, setDocuments] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);

  const [formData, setFormData] = useState({
    ce_id: selectedCE || 'CE-VRD',
    type_doc: '',
    numero: '',
    date_debut: '',
    date_expiration: '',
    notes: ''
  });

  const loadData = () => {
    setLoading(true);
    try {
      let sql = 'SELECT * FROM documents_legaux WHERE actif=1';
      const params = [];
      
      if (currentUser.role === 'CD' || currentUser.role === 'OP') {
        sql += ' AND ce_id = ?';
        params.push(selectedCE);
      }
      
      sql += ' ORDER BY date_expiration ASC';
      const res = query(sql, params);
      setDocuments(res);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [selectedCE]);

  const handleSave = (e) => {
    e.preventDefault();
    const res = run(`
      INSERT INTO documents_legaux 
      (ce_id, type_doc, numero, date_debut, date_expiration, notes, actif)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `, [formData.ce_id, formData.type_doc, formData.numero, formData.date_debut, formData.date_expiration, formData.notes]);

    if (res.success) {
      logAudit({ userId: currentUser.id, login: currentUser.login, role: currentUser.role, action: 'SAISIE', module: 'Documents Légaux', detail: `Ajout document ${formData.type_doc}`, ceId: formData.ce_id });
      setShowModal(false);
      loadData();
    } else { alert(res.error); }
  };

  const handleDownload = async (doc) => {
    setDownloadingId(doc.id);
    // On simule un contenu de fichier (PDF fictif)
    const fakeContent = `Document: ${doc.type_doc}\nNumero: ${doc.numero}\nCentre: ${doc.ce_id}\nExpire le: ${doc.date_expiration}`;
    
    // Appel à l'API Electron qui ouvre la fenêtre "Enregistrer sous"
    const res = await window.electronAPI.file.exportCSV(`${doc.type_doc.replace(/ /g, '_')}.txt`, fakeContent);
    
    setDownloadingId(null);
    if (res.success) {
      alert(`Le document a été enregistré avec succès.`);
    }
  };

  const [selectedFile, setSelectedFile] = useState(null);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) setSelectedFile(file);
  };

  const getExpirationStatus = (dateExp) => {
    const today = new Date();
    const exp = new Date(dateExp);
    const diffDays = Math.ceil((exp - today) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return { label: `EXPIRÉ (${Math.abs(diffDays)}j)`, color: 'red', level: 3 };
    if (diffDays <= 30) return { label: `CRITIQUE (${diffDays}j)`, color: 'red', level: 2 };
    if (diffDays <= 90) return { label: `ALERTE (${diffDays}j)`, color: 'orange', level: 1 };
    return { label: `VALIDE (${diffDays}j)`, color: 'green', level: 0 };
  };

  const stats = useMemo(() => {
    const critical = documents.filter(d => getExpirationStatus(d.date_expiration).level >= 2).length;
    const expired = documents.filter(d => getExpirationStatus(d.date_expiration).level === 3).length;
    return { critical, expired, total: documents.length };
  }, [documents]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Documents Légaux & Conformité</h1>
          <p className="text-muted">Suivi des licences, certificats et épreuves réglementaires</p>
        </div>
        <Btn variant="primary" icon={Plus} onClick={() => setShowModal(true)}>Ajouter un Document</Btn>
      </div>

      {/* ── KPIs ── */}
      <div className="grid grid-3">
        <KpiCard icon={ShieldAlert} label="Documents Expirés" value={stats.expired} color={stats.expired > 0 ? 'red' : 'gray'} />
        <KpiCard icon={AlertTriangle} label="Alertes J-30" value={stats.critical - stats.expired} color="orange" />
        <KpiCard icon={FileText} label="Total Documents" value={stats.total} color="blue" />
      </div>

      {/* ── Liste des Documents ── */}
      <Card>
        <SectionTitle icon={Search} color="blue">Répertoire des documents de conformité</SectionTitle>
        <div className="table-wrap">
          <table>
            <TableHeader cols={[
              { label: 'Centre' }, { label: 'Type de Document' }, { label: 'Numéro/Référence' }, 
              { label: 'Expiration' }, { label: 'Statut' }, { label: 'Actions' }
            ]} />
            <tbody>
              {documents.map(d => {
                const status = getExpirationStatus(d.date_expiration);
                return (
                  <tr key={d.id}>
                    <td><CETag ce={d.ce_id} /></td>
                    <td style={{ fontWeight: 600 }}>{d.type_doc}</td>
                    <td className="mono text-xs">{d.numero || '---'}</td>
                    <td className="mono">{d.date_expiration}</td>
                    <td><Badge label={status.label} color={status.color} dot /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <Btn 
                          variant="secondary" 
                          size="sm" 
                          icon={Download} 
                          loading={downloadingId === d.id}
                          onClick={() => handleDownload(d)}
                        >
                          {downloadingId === d.id ? 'Téléchargement...' : 'Télécharger'}
                        </Btn>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {documents.length === 0 && (
                <tr><td colSpan="6" className="text-center text-muted" style={{ padding: 40 }}>Aucun document enregistré.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ── Rappel Sécurité ── */}
      <AlertBanner type="info" icon={Clock}>
        Le système génère des notifications automatiques sur le tableau de bord pour tous les documents arrivant à expiration dans moins de 90 jours.
      </AlertBanner>

      {/* ── Modal Ajout ── */}
      {showModal && (
        <Modal title="Enregistrer un nouveau document" onClose={() => setShowModal(false)}>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Sel 
              label="Centre d'Exploitation" 
              required 
              value={formData.ce_id} 
              onChange={v => setFormData({...formData, ce_id: v})}
              options={[
                {label: 'CE-VRD Vridi', value: 'CE-VRD'},
                {label: 'CE-ABG Abengourou', value: 'CE-ABG'},
                {label: 'CE-BKE Bouaké', value: 'CE-BKE'},
                {label: 'CE-DLA Daloa', value: 'CE-DLA'}
              ]}
            />
            
            <Inp label="Type de Document" placeholder="ex: Certificat d'épreuve S1" required value={formData.type_doc} onChange={v => setFormData({...formData, type_doc: v})} />
            <Inp label="Numéro / Référence" placeholder="ex: LIC-2024-001" value={formData.numero} onChange={v => setFormData({...formData, numero: v})} />

            <div className="grid grid-2">
              <Inp label="Date d'émission" type="date" required value={formData.date_debut} onChange={v => setFormData({...formData, date_debut: v})} />
              <Inp label="Date d'expiration" type="date" required value={formData.date_expiration} onChange={v => setFormData({...formData, date_expiration: v})} />
            </div>

            <Inp label="Notes / Observations" value={formData.notes} onChange={v => setFormData({...formData, notes: v})} />
            
            <div className="form-group">
              <label className="form-label">Scan du document (PDF/JPG)</label>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <Btn variant="secondary" icon={Upload} onClick={() => document.getElementById('doc-up').click()}>
                  {selectedFile ? 'Changer le fichier' : 'Choisir un fichier'}
                </Btn>
                {selectedFile && <div className="text-xs text-success mono">{selectedFile.name}</div>}
                <input type="file" id="doc-up" style={{ display: 'none' }} onChange={handleFileSelect} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
              <Btn variant="secondary" style={{ flex: 1 }} onClick={() => setShowModal(false)}>Annuler</Btn>
              <Btn variant="primary" style={{ flex: 2 }} type="submit" icon={CheckCircle}>Enregistrer le Document</Btn>
            </div>
          </form>
        </Modal>
      )}

    </div>
  );
}
