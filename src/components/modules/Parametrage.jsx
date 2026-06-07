// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module 13 : Paramétrage & Tarifs (Version Persistante)
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect } from 'react';
import { 
  Settings2, DollarSign, Save, RefreshCw, Info, 
  CheckCircle2, AlertTriangle, Layers, Percent
} from 'lucide-react';
import { 
  Card, SectionTitle, KpiCard, Badge, Inp, Sel, Btn, 
  TableHeader, Modal, AlertBanner 
} from '../ui';
import { query, run, logAudit } from '../../db/database';

export default function Parametrage({ currentUser }) {
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState({
    prix_butane_vrac: '645000',
    seuil_alerte_butane: '15',
    coeff_expansion_astm: '0.0021',
    tarif_b6: '6000',
    'tarif_b12.5': '12500',
    tarif_b28: '28000',
    tarif_b50: '50000'
  });

  const loadData = () => {
    try {
      const res = query('SELECT * FROM config');
      if (res && res.length > 0) {
        const newConfig = {};
        res.forEach(item => {
          newConfig[item.cle] = item.valeur;
        });
        setConfig(prev => ({ ...prev, ...newConfig }));
      }
    } catch (e) { console.error('Erreur chargement config:', e); }
  };

  useEffect(() => { loadData(); }, []);

  const handleChange = (cle, valeur) => {
    setConfig(prev => ({ ...prev, [cle]: valeur }));
  };

  const handleSave = () => {
    setLoading(true);
    try {
      Object.entries(config).forEach(([cle, valeur]) => {
        run('INSERT OR REPLACE INTO config (cle, valeur) VALUES (?, ?)', [cle, valeur]);
      });
      
      logAudit({ 
        userId: currentUser.id, login: currentUser.login, role: currentUser.role, 
        action: 'ADMIN', module: 'Paramétrage', 
        detail: 'Mise à jour des tarifs et constantes globales', ceId: 'HQ' 
      });
      
      alert('Tous les paramètres ont été sauvegardés avec succès !');
    } catch (e) { 
      console.error(e);
      alert('Erreur lors de la sauvegarde.');
    }
    setLoading(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Paramétrage & Tarifs</h1>
          <p className="text-muted">Configuration des prix et des constantes métier</p>
        </div>
        <Btn variant="primary" icon={Save} onClick={handleSave} loading={loading}>Sauvegarder Tout</Btn>
      </div>

      <div className="grid grid-2">
        {/* ── Tarification Butane ── */}
        <Card>
          <SectionTitle icon={DollarSign} color="green">Tarification Butane Vrac</SectionTitle>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Inp 
              label="Prix Butane Vrac (T)" suffix="FCFA" 
              type="number" value={config.prix_butane_vrac} 
              onChange={v => handleChange('prix_butane_vrac', v)} 
            />
            <Inp 
              label="Seuil Alerte Stock Bas" suffix="%" 
              type="number" value={config.seuil_alerte_butane} 
              onChange={v => handleChange('seuil_alerte_butane', v)} 
            />
            <Inp 
              label="Coefficient Expansion (ASTM)" suffix="/°C" 
              value={config.coeff_expansion_astm} 
              onChange={v => handleChange('coeff_expansion_astm', v)} 
            />
          </div>
        </Card>

        {/* ── Tarifs Emballages ── */}
        <Card>
          <SectionTitle icon={Layers} color="blue">Tarifs Consignes (Bouteilles)</SectionTitle>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Inp 
              label="Tarif Consigne B6" suffix="FCFA" 
              type="number" value={config.tarif_b6} 
              onChange={v => handleChange('tarif_b6', v)} 
            />
            <Inp 
              label="Tarif Consigne B12.5" suffix="FCFA" 
              type="number" value={config['tarif_b12.5']} 
              onChange={v => handleChange('tarif_b12.5', v)} 
            />
            <Inp 
              label="Tarif Consigne B28" suffix="FCFA" 
              type="number" value={config.tarif_b28} 
              onChange={v => handleChange('tarif_b28', v)} 
            />
            <Inp 
              label="Tarif Consigne B50" suffix="FCFA" 
              type="number" value={config.tarif_b50} 
              onChange={v => handleChange('tarif_b50', v)} 
            />
          </div>
        </Card>
      </div>

      <AlertBanner type="info" icon={Info}>
        Toutes les modifications effectuées ici sont enregistrées dans la base de données locale et persistent après le redémarrage de l'application.
      </AlertBanner>

    </div>
  );
}
