// ═══════════════════════════════════════════════════════════════
// ORYX360 — Espace Interactif Solutions JGere Stations
// ═══════════════════════════════════════════════════════════════
import React, { useState, useMemo } from 'react';
import {
  Store, Building2, User, Landmark, ShieldCheck, QrCode, CreditCard,
  Smartphone, MapPin, Bell, Receipt, Award, Database, TrendingUp,
  AlertTriangle, Check, RefreshCw, Send, Sparkles, Map, Battery, Wifi, AlertCircle
} from 'lucide-react';
import { Card, SectionTitle, Badge, Btn, Inp, Sel, Modal, ProgressBar, AlertBanner } from '../ui';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, Tooltip
} from 'recharts';

export default function JGere({ currentUser, selectedCE }) {
  // ── État global du simulateur ──
  const [activeTab, setActiveTab] = useState('entreprise'); // entreprise, gerant, client, pos
  const [showAdvantageInfo, setShowAdvantageInfo] = useState(false);
  const [transactions, setTransactions] = useState([
    { id: 'TX-1001', station: 'Vridi Shell', produit: 'Super', volume: 45, montant: 39150, paiement: 'Espèces', date: 'Aujourd\'hui 14:32', statut: 'Validé' },
    { id: 'TX-1002', station: 'Cocody Sud', produit: 'Gasoil', volume: 120, montant: 92400, paiement: 'Mobile Money', date: 'Aujourd\'hui 14:15', statut: 'Validé' },
    { id: 'TX-1003', station: 'Plateau Centre', produit: 'Lubrifiant 4L', volume: 1, montant: 18500, paiement: 'Bon valeur', date: 'Aujourd\'hui 13:40', statut: 'Validé' },
    { id: 'TX-1004', station: 'Yopougon Gare', produit: 'GPL 12.5kg', volume: 2, montant: 10400, paiement: 'QR Code', date: 'Hier 18:22', statut: 'Validé' },
    { id: 'TX-1005', station: 'Vridi Shell', produit: 'Super', volume: 30, montant: 26100, paiement: 'Espèces', date: 'Hier 17:05', statut: 'Validé' },
  ]);

  const [clients, setClients] = useState([
    { id: 'CL-778', nom: 'Mamadou Diop', telephone: '+225 07 45 88 12', points: 1450, codeQR: 'JG-MAMADOU-778' },
    { id: 'CL-779', nom: 'Awa Koné', telephone: '+225 05 12 99 44', points: 2840, codeQR: 'JG-AWA-779' },
    { id: 'CL-780', nom: 'Jean-Marc Kouamé', telephone: '+225 01 02 03 04', points: 650, codeQR: 'JG-JEANMARC-780' },
  ]);

  const [activeClientQR, setActiveClientQR] = useState(null); // Client pour la modal QR Code

 
  const [gerantStocks, setGerantStocks] = useState([
    { produit: 'Super', cuve: 'Cuve 1', stock: 12400, cap: 20000, statut: 'Normal' },
    { produit: 'Gasoil', cuve: 'Cuve 2', stock: 4500, cap: 20000, statut: 'Alerte Stock Bas' },
    { produit: 'Gaz GPL', cuve: 'Rack Bouteilles', stock: 85, cap: 150, statut: 'Normal' },
  ]);

  // État de facturation POS
  const [posProduct, setPosProduct] = useState('Super');
  const [posVolume, setPosVolume] = useState('');
  const [posAmount, setPosAmount] = useState('');
  const [posPayment, setPosPayment] = useState('Espèces');
  const [posClientQR, setPosClientQR] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [syncStatus, setSyncStatus] = useState('Synchro OK');

  // Avantages Clés
  const advantages = [
    { title: '1. Gestion centralisée', desc: 'Vue globale en temps réel et coordination fluide Entreprise / Gérant de station.' },
    { title: '2. Optimisation stocks', desc: 'Alertes automatiques de seuils bas, relevés et analyses régulières pour réapprovisionnement.' },
    { title: '3. Transparence totale', desc: 'Historique exhaustif de chaque transaction et traçabilité horodatée.' },
    { title: '4. Expérience client', desc: 'Paiements multiples, système de fidélité par QR Code et interface de suivi personnelle.' },
    { title: '5. Automatisation', desc: 'Clôture journalière automatique et synchronisation ERP via API transparente.' },
    { title: '6. Flexibilité', desc: 'Supporte tous les modes d\'exploitation : COCO, CODO, DODO. Géolocalisation temps réel.' },
    { title: '7. Rapports & Analyses', desc: 'Génération instantanée de documents financiers, graphiques de vente et prévisions.' },
    { title: '8. Fiabilité & Sécurité', desc: 'Authentification individuelle robuste et sécurité des transactions mobiles/QR.' },
    { title: '9. Rentabilité accrue', desc: 'Réduction radicale des pertes opérationnelles et identification des leviers de vente.' },
    { title: '10. Simplicité d\'usage', desc: 'Design moderne, intuitif et prise en main immédiate par les pompistes.' },
  ];

  // Calcul du Chiffre d'Affaires total
  const statsEntreprise = useMemo(() => {
    const total = transactions.reduce((acc, t) => acc + t.montant, 0);
    const vol = transactions.reduce((acc, t) => acc + t.volume, 0);
    return { ca: total, vol: vol };
  }, [transactions]);

  // Traitement d'une vente au POS (Caisse)
  const handlePOSSale = (e) => {
    e.preventDefault();
    if (!posVolume || !posAmount) {
      alert("Veuillez saisir le volume et le montant.");
      return;
    }

    const txId = 'TX-' + Math.floor(1000 + Math.random() * 9000);
    const newTx = {
      id: txId,
      station: 'Vridi Shell',
      produit: posProduct,
      volume: Number(posVolume),
      montant: Number(posAmount),
      paiement: posPayment,
      date: 'Aujourd\'hui ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      statut: 'Validé'
    };

    // Mettre à jour les transactions
    setTransactions(prev => [newTx, ...prev]);

    // Mettre à jour les points de fidélité si un QR Code client est saisi
    let ptsGagnes = 0;
    if (posPayment === 'QR Code' || posClientQR) {
      ptsGagnes = Math.floor(Number(posAmount) * 0.05); // 5% du montant en points
      setClients(prev => prev.map(c => {
        if (c.codeQR === posClientQR || c.id === 'CL-780') {
          return { ...c, points: c.points + ptsGagnes };
        }
        return c;
      }));
    }

    // Déduire les stocks de la station
    setGerantStocks(prev => prev.map(s => {
      if (s.produit === posProduct && posProduct !== 'Gaz GPL') {
        const rest = Math.max(0, s.stock - Number(posVolume));
        return { ...s, stock: rest, statut: rest < 5000 ? 'Alerte Stock Bas' : 'Normal' };
      }
      if (s.produit === 'Gaz GPL' && posProduct.includes('GPL')) {
        const rest = Math.max(0, s.stock - Number(posVolume));
        return { ...s, stock: rest, statut: rest < 30 ? 'Alerte Stock Bas' : 'Normal' };
      }
      return s;
    }));

    // Créer le reçu de caisse virtuel
    setReceipt({
      txId: txId,
      station: 'STATION SHELL - VRIDI',
      produit: posProduct,
      volume: posVolume,
      montant: posAmount,
      paiement: posPayment,
      points: ptsGagnes,
      date: new Date().toLocaleString('fr-FR')
    });

    // Reset formulaire POS
    setPosVolume('');
    setPosAmount('');
    setPosClientQR('');

    // Notification de synchro
    setSyncStatus('Envoi au siège…');
    setTimeout(() => setSyncStatus('Synchro OK'), 1500);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── En-tête de page & Pitch Commercial ── */}
      <div className="module-header-flex" style={{ borderBottom: '1px solid var(--border)', paddingBottom: 16 }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 22, fontWeight: 900, color: 'var(--text-primary)' }}>
            <span style={{ background: 'linear-gradient(135deg, var(--primary), var(--accent))', padding: '4px 10px', borderRadius: 8, color: 'white', fontSize: 16, fontWeight: 900 }}>JGere</span>
            Solution Digitale Stations-Service
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>Visualisez et testez la puissance de la suite de gestion de stations-service.</p>
        </div>
        <div>
          <Btn variant="secondary" icon={Award} onClick={() => setShowAdvantageInfo(true)}>Découvrir les 10 Avantages</Btn>
        </div>
      </div>

      {/* ── Sélecteur Premium d'Interface (Cockpit) ── */}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <div style={{ display: 'flex', background: 'var(--bg-muted)', border: '1px solid var(--border)', borderRadius: 12, padding: 4, width: '100%', maxWidth: 700 }}>
          {[
            { id: 'entreprise', label: 'Entreprise (Siège)', icon: Building2, color: 'blue' },
            { id: 'gerant',     label: 'Gérant (Station)', icon: User,      color: 'orange' },
            { id: 'client',     label: 'Application Client',icon: Smartphone,color: 'purple' },
            { id: 'pos',        label: 'Caisse POS (Ventes)', icon: CreditCard, color: 'green' }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setReceipt(null); }}
                style={{
                  flex: 1,
                  border: 'none',
                  background: isActive ? 'var(--surface)' : 'none',
                  color: isActive ? 'var(--primary)' : 'var(--text-primary)',
                  padding: '10px 12px',
                  borderRadius: 10,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  boxShadow: isActive ? 'var(--shadow-sm)' : 'none',
                  borderWidth: 1,
                  borderStyle: 'solid',
                  borderColor: isActive ? 'var(--border-strong)' : 'transparent',
                  transition: 'all 0.15s'
                }}
              >
                <Icon size={14} style={{ color: isActive ? 'var(--primary)' : 'var(--text-muted)' }} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── CONTENU : INTERFACE ENTREPRISE ── */}
      {activeTab === 'entreprise' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          
          <AlertBanner type="success" icon={Sparkles}>
            <strong>Interface Entreprise (Siège)</strong> — Permet aux directeurs de suivre les ventes consolidées en temps réel, de configurer le programme de fidélité et d'analyser les stocks de l'ensemble du réseau.
          </AlertBanner>

          {/* KPI Cards Siège */}
          <div className="grid grid-4">
            <Card style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)', fontSize: 12 }}>
                <Landmark size={16} /> Chiffre d'Affaires
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', marginTop: 8 }}>
                {statsEntreprise.ca.toLocaleString()} <span style={{ fontSize: 13, fontWeight: 400 }}>FCFA</span>
              </div>
              <div style={{ fontSize: 11, color: 'var(--success)', fontWeight: 600, marginTop: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
                <TrendingUp size={12} /> +12.4% vs hier
              </div>
            </Card>

            <Card style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)', fontSize: 12 }}>
                <Database size={16} /> Volume Total Carburant
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', marginTop: 8 }}>
                {statsEntreprise.vol.toLocaleString()} <span style={{ fontSize: 13, fontWeight: 400 }}>Litres</span>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 6 }}>
                Consolidé sur 4 stations
              </div>
            </Card>

            <Card style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)', fontSize: 12 }}>
                <Award size={16} /> Points Fidélité Distribués
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', marginTop: 8 }}>
                {clients.reduce((acc, c) => acc + c.points, 0).toLocaleString()} <span style={{ fontSize: 13, fontWeight: 400 }}>Pts</span>
              </div>
              <div style={{ fontSize: 11, color: 'var(--primary)', fontWeight: 600, marginTop: 6 }}>
                3 clients actifs simulés
              </div>
            </Card>

            <Card style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)', fontSize: 12 }}>
                <AlertTriangle size={16} color="var(--warning)" /> Alertes Cuves Bas
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--warning)', marginTop: 8 }}>
                1 <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-secondary)' }}>Alerte</span>
              </div>
              <div style={{ fontSize: 11, color: 'var(--danger)', fontWeight: 600, marginTop: 6 }}>
                Gasoil (Vridi Shell)
              </div>
            </Card>
          </div>

          <div className="grid grid-3" style={{ gap: 20 }}>
            {/* Transactions du réseau */}
            <Card style={{ gridColumn: 'span 2', padding: 20 }}>
              <SectionTitle icon={Receipt} color="blue">Transactions Réseau Récentes (Temps Réel)</SectionTitle>
              <div className="table-wrap" style={{ marginTop: 12 }}>
                <table>
                  <thead>
                    <tr>
                      <th>ID Vente</th>
                      <th>Station</th>
                      <th>Produit</th>
                      <th style={{ textAlign: 'right' }}>Quantité</th>
                      <th style={{ textAlign: 'right' }}>Montant</th>
                      <th>Moyen Paiement</th>
                      <th>Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map(t => (
                      <tr key={t.id}>
                        <td className="mono">{t.id}</td>
                        <td style={{ fontWeight: 600 }}>{t.station}</td>
                        <td>{t.produit}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{t.volume} L</td>
                        <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{t.montant.toLocaleString()} F</td>
                        <td><Badge label={t.paiement} color={t.paiement === 'QR Code' ? 'purple' : t.paiement === 'Mobile Money' ? 'orange' : t.paiement === 'Espèces' ? 'green' : 'blue'} /></td>
                        <td><Badge label={t.statut} color="green" dot /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Clients Programme Fidélité */}
            <Card style={{ padding: 20 }}>
              <SectionTitle icon={Award} color="purple">Base Fidélité & Clients</SectionTitle>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
                {clients.map(c => (
                  <div key={c.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 12, background: 'var(--bg-muted)', border: '1px solid var(--border)', borderRadius: 8 }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700 }}>{c.nom}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{c.telephone}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 800 }}>{c.points} pts</div>
                      <button
                        onClick={() => setActiveClientQR(c)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary)', fontSize: 11, display: 'flex', alignItems: 'center', gap: 4, marginTop: 2, padding: 0 }}
                      >
                        <QrCode size={11} /> Carte
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ── CONTENU : INTERFACE GÉRANT ── */}
      {activeTab === 'gerant' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          
          <AlertBanner type="warning" icon={ShieldCheck}>
            <strong>Interface Gérant — Console Station (Vridi Shell)</strong> — Conçue pour la gestion locale de la station : saisie des relevés d'index de pompes, suivi du niveau des cuves de stockage et synchronisation journalière.
          </AlertBanner>

          <div className="grid grid-3" style={{ gap: 20 }}>
            {/* Niveaux des cuves */}
            <Card style={{ gridColumn: 'span 2', padding: 20 }}>
              <SectionTitle icon={Database} color="orange">État Actuel des Cuves de Stockage</SectionTitle>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 16 }}>
                {gerantStocks.map((s, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '140px 1fr 100px', gap: 16, alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700 }}>{s.produit}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{s.cuve}</div>
                    </div>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-secondary)', marginBottom: 4 }}>
                        <span>Remplissage</span>
                        <span style={{ fontFamily: 'var(--font-mono)' }}>{s.stock.toLocaleString()} / {s.cap.toLocaleString()} L</span>
                      </div>
                      <ProgressBar value={s.stock} max={s.cap} />
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <Badge label={s.statut} color={s.statut === 'Normal' ? 'green' : 'red'} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Actions de clôture */}
            <Card style={{ padding: 20, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <SectionTitle icon={RefreshCw} color="blue">Rapport Journalier</SectionTitle>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
                  Pour soumettre et figer les chiffres d'aujourd'hui, le gérant valide les index de pompes.
                </div>

                <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span>Index d'ouverture :</span>
                    <span style={{ fontFamily: 'var(--font-mono)' }}>450,220 L</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span>Index de fermeture (saisi) :</span>
                    <span style={{ fontFamily: 'var(--font-mono)' }}>450,480 L</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span>Volume débité :</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>260 L</span>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 20 }}>
                <Btn
                  variant="primary"
                  icon={Send}
                  onClick={() => alert("Index validés et clôture journalière envoyée au siège avec succès !")}
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  Valider & Clôturer la Journée
                </Btn>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ── CONTENU : INTERFACE CLIENT ── */}
      {activeTab === 'client' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24, alignItems: 'center' }}>
          
          <div style={{ width: '100%', maxWidth: 700 }}>
            <AlertBanner type="purple" icon={Sparkles}>
              <strong>Interface Client — Simulation Mobile App</strong> — Offre au client une fidélisation par QR Code, un relevé de points, l'historique de ses achats en station et la carte des stations de proximité.
            </AlertBanner>
          </div>

          {/* Simulation Smartphone */}
          <div style={{
            width: 320,
            height: 600,
            background: 'var(--surface)',
            border: '8px solid #222',
            borderRadius: 36,
            boxShadow: 'var(--shadow-lg)',
            overflow: 'hidden',
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            fontFamily: 'system-ui, sans-serif'
          }}>
            {/* Barre de statut téléphone */}
            <div style={{ height: 26, background: '#1c1c1e', padding: '0 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'white', fontSize: 10, fontWeight: 600 }}>
              <span>15:15</span>
              <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                <Wifi size={10} />
                <Battery size={12} />
              </div>
            </div>

            {/* En-tête App Client */}
            <div style={{ background: 'linear-gradient(135deg, var(--primary), var(--accent))', padding: '20px 16px', color: 'white', position: 'relative' }}>
              <div style={{ display: 'flex', justifySelf: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 11, opacity: 0.8 }}>Bienvenue,</div>
                  <div style={{ fontSize: 15, fontWeight: 800 }}>Jean-Marc Kouamé</div>
                </div>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: 10 }}>
                  <Badge label="1,450 Pts" color="orange" />
                </div>
              </div>

              {/* Points */}
              <div style={{ marginTop: 14, background: 'rgba(255,255,255,0.12)', padding: 10, borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontSize: 10, opacity: 0.8, display: 'block' }}>Votre Niveau</span>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>Client Gold</span>
                </div>
                <button
                  onClick={() => setActiveClientQR(clients.find(c => c.id === 'CL-780'))}
                  style={{ background: 'white', border: 'none', color: 'var(--primary)', padding: '6px 12px', borderRadius: 6, fontSize: 11, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                >
                  <QrCode size={12} /> Scanner QR
                </button>
              </div>
            </div>

            {/* Zone Scrollable App Client */}
            <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 14, background: 'var(--bg-muted)' }}>
              
              {/* Promo Push */}
              <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 10, display: 'flex', gap: 10, alignItems: 'center' }}>
                <Bell size={18} color="var(--primary)" />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)' }}>Promo Lubrifiants !</div>
                  <div style={{ fontSize: 10, color: 'var(--text-secondary)' }}>Profitez de -10% de réduction chez Cocody Sud.</div>
                </div>
              </div>

              {/* Solde & Transactions */}
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: 6 }}>Historique des achats</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {[
                    { id: '1', date: 'Aujourd\'hui 14:15', st: 'Cocody Sud', lit: '120 L', val: '92,400 F' },
                    { id: '2', date: 'Hier 18:22', st: 'Yopougon Gare', lit: 'GPL 12.5kg', val: '10,400 F' },
                    { id: '3', date: '08 mai, 12:30', st: 'Vridi Shell', lit: '40 L', val: '34,800 F' }
                  ].map(item => (
                    <div key={item.id} style={{ background: 'var(--surface)', padding: 10, borderRadius: 10, border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                      <div>
                        <div style={{ fontWeight: 700 }}>{item.st}</div>
                        <div style={{ fontSize: 9, color: 'var(--text-muted)', marginTop: 2 }}>{item.date}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 800 }}>{item.val}</div>
                        <div style={{ fontSize: 9, color: 'var(--text-secondary)', marginTop: 2 }}>{item.lit}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Localisation Interactive des stations */}
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: 6 }}>Stations Proches</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {[
                    { name: 'Vridi Shell', dist: '800 m', act: 'Ouverte' },
                    { name: 'Cocody Sud', dist: '3.4 km', act: 'Ouverte' },
                    { name: 'Plateau Centre', dist: '5.2 km', act: 'Fermée' },
                  ].map((st, i) => (
                    <div key={i} style={{ background: 'var(--surface)', padding: 10, borderRadius: 10, border: '1px solid var(--border)', display: 'flex', justifySelf: 'space-between', alignItems: 'center', fontSize: 11 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <MapPin size={14} color="var(--primary)" />
                        <div>
                          <div style={{ fontWeight: 700 }}>{st.name}</div>
                          <div style={{ fontSize: 9, color: 'var(--text-muted)' }}>Dist. {st.dist}</div>
                        </div>
                      </div>
                      <Badge label={st.act} color={st.act === 'Ouverte' ? 'green' : 'red'} />
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* ── CONTENU : INTERFACE POS (CAISSE ENREGISTREUSE) ── */}
      {activeTab === 'pos' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          
          <AlertBanner type="success" icon={CreditCard}>
            <strong>Interface Point de Vente (POS) / Caisse Tactile</strong> — Outil servant aux pompistes pour facturer rapidement, enregistrer les paiements (espèces, mobile money, bon valeur, QR code) et attribuer les points.
          </AlertBanner>

          <div className="grid grid-3" style={{ gap: 20 }}>
            
            {/* Terminal de facturation */}
            <Card style={{ gridColumn: 'span 2', padding: 20 }}>
              <SectionTitle icon={Receipt} color="green">Nouvelle Vente Rapide (Tactile)</SectionTitle>
              
              <form onSubmit={handlePOSSale} style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
                
                {/* Choix du produit */}
                <div>
                  <label style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>Sélectionner Produit</label>
                  <div style={{ display: 'flex', gap: 10 }}>
                    {[
                      { name: 'Super', sub: '870 F/L' },
                      { name: 'Gasoil', sub: '770 F/L' },
                      { name: 'Gaz GPL', sub: '5,200 F/B' },
                      { name: 'Lubrifiants', sub: 'Bouteille' }
                    ].map(p => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => {
                          setPosProduct(p.name);
                          // Si un volume existe, recalculer le prix
                          if (posVolume) {
                            const prix = p.name === 'Super' ? 870 : p.name === 'Gasoil' ? 770 : p.name === 'Gaz GPL' ? 5200 : 18500;
                            setPosAmount(Math.floor(Number(posVolume) * prix));
                          }
                        }}
                        style={{
                          flex: 1,
                          padding: '12px 6px',
                          borderRadius: 8,
                          border: posProduct === p.name ? '2px solid var(--success)' : '1px solid var(--border)',
                          background: posProduct === p.name ? 'rgba(0,196,140,0.06)' : 'var(--surface)',
                          cursor: 'pointer',
                          transition: 'all 0.15s'
                        }}
                      >
                        <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-primary)' }}>{p.name}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-secondary)', marginTop: 2 }}>{p.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Saisie Volume / Montant */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <Inp
                    label="Volume / Quantité"
                    type="number"
                    value={posVolume}
                    onChange={v => {
                      setPosVolume(v);
                      const prix = posProduct === 'Super' ? 870 : posProduct === 'Gasoil' ? 770 : posProduct === 'Gaz GPL' ? 5200 : 18500;
                      setPosAmount(Math.floor(Number(v) * prix));
                    }}
                    placeholder="ex: 30"
                    suffix={posProduct === 'Gaz GPL' ? 'Bouteille(s)' : posProduct === 'Lubrifiants' ? 'Bidon(s)' : 'Litres'}
                  />

                  <Inp
                    label="Montant Total à payer"
                    type="number"
                    value={posAmount}
                    onChange={m => {
                      setPosAmount(m);
                      const prix = posProduct === 'Super' ? 870 : posProduct === 'Gasoil' ? 770 : posProduct === 'Gaz GPL' ? 5200 : 18500;
                      setPosVolume((Number(m) / prix).toFixed(2));
                    }}
                    placeholder="Montant FCFA"
                    suffix="FCFA"
                  />
                </div>

                {/* Paiement */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>Méthode de Paiement</label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {['Espèces', 'Mobile Money', 'Bon valeur', 'QR Code'].map(pay => (
                        <button
                          key={pay}
                          type="button"
                          onClick={() => {
                            setPosPayment(pay);
                            if (pay === 'QR Code') {
                              setPosClientQR('JG-JEANMARC-780'); // Auto-remplissage pour la démo
                            }
                          }}
                          style={{
                            flex: 1,
                            padding: '10px 4px',
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            border: posPayment === pay ? '1.5px solid var(--success)' : '1px solid var(--border)',
                            background: posPayment === pay ? 'rgba(0,196,140,0.06)' : 'var(--surface)',
                            cursor: 'pointer'
                          }}
                        >
                          {pay}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Inp
                    label="QR Code Fidélité Client (Optionnel)"
                    value={posClientQR}
                    onChange={setPosClientQR}
                    placeholder="JG-CLIENT-XXX"
                    hint="Scannez ou saisissez le code fidélité pour accumuler 5% en points."
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    Statut connexion caisse : <Badge label={syncStatus} color={syncStatus === 'Synchro OK' ? 'green' : 'orange'} />
                  </div>
                  <Btn variant="primary" type="submit" icon={Check} style={{ width: 160, justifyContent: 'center' }}>Valider la Vente</Btn>
                </div>

              </form>
            </Card>

            {/* Reçu virtuel de caisse */}
            <Card style={{ padding: 20, background: '#1c1c1e', color: 'white', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, borderBottom: '1px dashed rgba(255,255,255,0.15)', paddingBottom: 10 }}>
                <Receipt size={16} color="var(--primary)" />
                <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.5px' }}>TICKET DE CAISSE VIRTUEL</span>
              </div>

              {receipt ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12 }}>
                  <div style={{ textAlign: 'center', fontWeight: 800, color: 'var(--primary)', fontSize: 14 }}>{receipt.station}</div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, borderBottom: '1px dashed rgba(255,255,255,0.15)', paddingBottom: 10, marginTop: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Ticket N° :</span>
                      <span className="mono" style={{ fontWeight: 700 }}>{receipt.txId}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Date :</span>
                      <span>{receipt.date}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, borderBottom: '1px dashed rgba(255,255,255,0.15)', paddingBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
                      <span>Produit :</span>
                      <span>{receipt.produit}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Volume :</span>
                      <span>{receipt.volume} {receipt.produit.includes('Gaz') ? 'bouteille(s)' : 'L'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 950, color: '#00C48C', marginTop: 4 }}>
                      <span>MONTANT :</span>
                      <span>{Number(receipt.montant).toLocaleString()} F</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Mode de paiement :</span>
                      <span>{receipt.paiement}</span>
                    </div>
                    {receipt.points > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#FF6B00', fontWeight: 700 }}>
                        <span>Points gagnés :</span>
                        <span>+{receipt.points} pts</span>
                      </div>
                    )}
                  </div>

                  <div style={{ textAlign: 'center', marginTop: 16, fontSize: 10, color: 'var(--text-muted)' }}>
                    Merci de votre confiance !<br />
                    Ticket envoyé instantanément vers la console Entreprise.
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, gap: 10, color: 'var(--text-muted)', textAlign: 'center', fontSize: 12 }}>
                  <AlertCircle size={24} />
                  Aucune transaction active.<br />
                  Validez une vente pour générer le reçu.
                </div>
              )}
            </Card>

          </div>
        </div>
      )}

      {/* ── MODAL : LES 10 AVANTAGES ── */}
      {showAdvantageInfo && (
        <Modal title="Les 10 Avantages Clés de la Suite JGere" onClose={() => setShowAdvantageInfo(false)} width={600}>
          <div style={{ padding: 20 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: '60vh', overflowY: 'auto', paddingRight: 8 }}>
              {advantages.map((a, i) => (
                <div key={i} style={{ display: 'flex', gap: 12, padding: 12, background: 'var(--bg-muted)', border: '1px solid var(--border)', borderRadius: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 8, background: 'rgba(255,107,0,0.1)', color: 'var(--primary)', fontWeight: 800, fontSize: 13 }}>
                    {i+1}
                  </div>
                  <div>
                    <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{a.title.split('. ')[1]}</h3>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>{a.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
              <Btn variant="primary" onClick={() => setShowAdvantageInfo(false)}>Fermer la Présentation</Btn>
            </div>
          </div>
        </Modal>
      )}

      {/* ── MODAL : QR CODE CLIENT FIDÉLITÉ ── */}
      {activeClientQR && (
        <Modal title={`Carte de Fidélité Digitale — ${activeClientQR.nom}`} onClose={() => setActiveClientQR(null)} width={380}>
          <div style={{ padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            
            {/* Visualisation Carte */}
            <div style={{
              width: '100%',
              aspectRatio: '1.6 / 1',
              background: 'linear-gradient(135deg, #1A365D, #2A4365)',
              borderRadius: 16,
              padding: 16,
              color: 'white',
              boxShadow: 'var(--shadow-md)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              position: 'relative',
              overflow: 'hidden'
            }}>
              {/* Filigrane */}
              <div style={{ position: 'absolute', right: -20, bottom: -20, opacity: 0.1, pointerEvents: 'none' }}>
                <QrCode size={140} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <span style={{ fontSize: 9, textTransform: 'uppercase', opacity: 0.7, letterSpacing: '0.8px' }}>Solution Fidélisation</span>
                  <div style={{ fontSize: 16, fontWeight: 900, marginTop: 2, color: 'var(--primary)' }}>JGere Pay</div>
                </div>
                <Badge label="NIVEAU GOLD" color="orange" />
              </div>

              <div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{activeClientQR.nom}</div>
                <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', opacity: 0.8, marginTop: 4 }}>QR Code: {activeClientQR.codeQR}</div>
              </div>
            </div>

            {/* QR Code Simulé */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, marginTop: 10 }}>
              <div style={{ padding: 12, background: 'white', border: '1.5px solid var(--border)', borderRadius: 12 }}>
                <QrCode size={150} color="#222" />
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>{activeClientQR.codeQR}</div>
            </div>

            <div style={{ width: '100%', borderTop: '1px solid var(--border)', paddingTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
              <Btn variant="secondary" onClick={() => setActiveClientQR(null)}>Fermer</Btn>
            </div>

          </div>
        </Modal>
      )}

    </div>
  );
}
