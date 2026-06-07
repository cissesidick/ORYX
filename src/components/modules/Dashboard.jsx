// ═══════════════════════════════════════════════════════════════
// ORYX360 — Module 1 : Tableau de Bord
// ═══════════════════════════════════════════════════════════════
import React, { useMemo } from 'react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import {
  Droplets, Package, Activity, AlertTriangle, CheckCircle,
  Clock, FileText, RefreshCw, TrendingUp, Building2, Flame
} from 'lucide-react';
import { KpiCard, Badge, SectionTitle, Card, CETag, AlertBanner, ProgressBar } from '../ui';
import { MOCK_CHART_DATA, MOCK_KPI } from '../../data/seedData';

const COLORS = { 'CE-VRD': '#3D91F5', 'CE-ABG': '#00C48C', 'CE-BKE': '#FF6B00', 'CE-DLA': '#A855F7' };

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--surface)', border: '1px solid var(--border-strong)',
      borderRadius: 10, padding: '10px 14px', fontSize: 12
    }}>
      <div style={{ fontWeight: 700, marginBottom: 6, color: 'var(--text-primary)' }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color, display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: p.color, display: 'inline-block' }} />
          {p.name}: <strong>{(p.value || 0).toFixed(1)} T</strong>
        </div>
      ))}
    </div>
  );
};

export default function Dashboard({ currentUser, selectedCE, onSelectCE, onNavigate }) {
  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const kpi = MOCK_KPI;
  const charts = MOCK_CHART_DATA;

  // ── Calcul des 8 KPIs LPG Bouteilles pour l'affichage RAG du tableau de bord ──
  const lpgKpis = useMemo(() => {
    const ceSeed = {
      'CE-VRD': { crt: 96.2, crr: 1.4, trs: 82.4, cur: 84.5, cmr: 3.8, mdr: 0.28, wsc: 3.4, csar: 99.1 },
      'CE-ABG': { crt: 91.8, crr: 2.8, trs: 71.2, cur: 73.2, cmr: 2.6, mdr: 0.74, wsc: 2.1, csar: 97.4 },
      'CE-BKE': { crt: 88.4, crr: 4.2, trs: 62.8, cur: 67.8, cmr: 1.8, mdr: 1.15, wsc: 1.6, csar: 96.1 },
      'CE-DLA': { crt: 97.5, crr: 0.8, trs: 88.2, cur: 89.1, cmr: 4.5, mdr: 0.12, wsc: 4.2, csar: 99.6 },
    };

    const activeSeed = ceSeed[selectedCE] || ceSeed['CE-VRD'];

    const getStatus = (code, val) => {
      if (code === 'CRT') {
        if (val >= 95) return { label: 'Cible', color: 'green' };
        if (val >= 90) return { label: 'Surveillance', color: 'orange' };
        return { label: 'Critique', color: 'red' };
      }
      if (code === 'CRR') {
        if (val <= 2) return { label: 'Cible', color: 'green' };
        if (val <= 3) return { label: 'Surveillance', color: 'orange' };
        return { label: 'Critique', color: 'red' };
      }
      if (code === 'TRS') {
        if (val >= 75) return { label: 'Cible', color: 'green' };
        if (val >= 65) return { label: 'Surveillance', color: 'orange' };
        return { label: 'Critique', color: 'red' };
      }
      if (code === 'CUR') {
        if (val >= 80) return { label: 'Cible', color: 'green' };
        if (val >= 70) return { label: 'Surveillance', color: 'orange' };
        return { label: 'Critique', color: 'red' };
      }
      if (code === 'CMR') {
        if (val >= 3) return { label: 'Cible', color: 'green' };
        if (val >= 2) return { label: 'Surveillance', color: 'orange' };
        return { label: 'Critique', color: 'red' };
      }
      if (code === 'MDR') {
        if (val <= 0.5) return { label: 'Cible', color: 'green' };
        if (val <= 1.0) return { label: 'Surveillance', color: 'orange' };
        return { label: 'Critique', color: 'red' };
      }
      if (code === 'WSC') {
        if (val >= 3) return { label: 'Cible', color: 'green' };
        if (val >= 2) return { label: 'Surveillance', color: 'orange' };
        return { label: 'Critique', color: 'red' };
      }
      if (code === 'CSAR') {
        if (val >= 98) return { label: 'Cible', color: 'green' };
        if (val >= 97) return { label: 'Surveillance', color: 'orange' };
        return { label: 'Critique', color: 'red' };
      }
      return { label: 'Normal', color: 'gray' };
    };

    return [
      { code: 'CRT',  name: 'Cylinder Return Rate',          value: activeSeed.crt,      unit: '%',    status: getStatus('CRT', activeSeed.crt) },
      { code: 'CRR',  name: 'Cylinder Rejection Rate',        value: activeSeed.crr,      unit: '%',    status: getStatus('CRR', activeSeed.crr) },
      { code: 'TRS',  name: 'Taux Rendement Synthétique',   value: activeSeed.trs,      unit: '%',    status: getStatus('TRS', activeSeed.trs) },
      { code: 'CUR',  name: 'Cylinder Utilization Rate',      value: activeSeed.cur,      unit: '%',    status: getStatus('CUR', activeSeed.cur) },
      { code: 'CMR',  name: 'Cylinder Movement Rate',         value: activeSeed.cmr,      unit: 'cyc/m', status: getStatus('CMR', activeSeed.cmr) },
      { code: 'MDR',  name: 'Missing & Damage Rate',          value: activeSeed.mdr,      unit: '%/m',  status: getStatus('MDR', activeSeed.mdr) },
      { code: 'WSC',  name: 'Working Stock Coverage',         value: activeSeed.wsc,      unit: 'j',    status: getStatus('WSC', activeSeed.wsc) },
      { code: 'CSAR', name: 'Cylinder Stock Accuracy Rate',   value: activeSeed.csar,     unit: '%',    status: getStatus('CSAR', activeSeed.csar) }
    ];
  }, [selectedCE]);

  // Calcul alertes documents
  const docsAlerte = useMemo(() => [
    { ce: 'CE-VRD', doc: 'Certificat Réservoir S1', jours: 25, niveau: 'rouge' },
    { ce: 'CE-ABG', doc: 'Agrément Douanier',        jours: 15, niveau: 'rouge' },
    { ce: 'CE-DLA', doc: 'Habilitation Électrique',  jours: -5, niveau: 'expiré' },
  ], []);

  // Réservoirs en cours
  const reservoirsSnap = [
    { ce: 'CE-VRD', nom: 'Sphère S1', stock: 598.8, cap: 800, pct: 74.9 },
    { ce: 'CE-VRD', nom: 'Sphère S2', stock: 210.4, cap: 800, pct: 26.3 },
    { ce: 'CE-ABG', nom: 'Réservoir ABG-1', stock: 88.7, cap: 120, pct: 73.9 },
    { ce: 'CE-BKE', nom: 'Réservoir BKE-1', stock: 111.2, cap: 150, pct: 74.1 },
    { ce: 'CE-DLA', nom: 'Réservoir DLA-1', stock: 69.8, cap: 100, pct: 69.8 },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

      {/* ── En-tête ── */}
      <div className="module-header-flex">
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>Vue 360° Operations</h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2, textTransform: 'capitalize' }}>{today}</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {['CE-VRD', 'CE-ABG', 'CE-BKE', 'CE-DLA'].map(ce => (
            <button
              key={ce}
              onClick={() => onSelectCE?.(ce)}
              className={`ce-tag ce-${ce.toLowerCase().replace('ce-', '')} ${selectedCE === ce ? 'active' : ''}`}
              style={{ cursor: 'pointer', border: selectedCE === ce ? '1.5px solid currentColor' : '1.5px solid transparent', padding: '4px 12px', borderRadius: 6, fontWeight: 700, fontSize: 12 }}
            >
              {ce}
            </button>
          ))}
        </div>
      </div>

      {/* ── Alertes critiques ── */}
      {docsAlerte.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {docsAlerte.map((a, i) => (
            <AlertBanner key={i} type={a.niveau === 'expiré' ? 'danger' : 'warning'} icon={AlertTriangle}>
              <strong>[{a.ce}] {a.doc}</strong> —{' '}
              {a.jours < 0 ? `Expiré il y a ${Math.abs(a.jours)} jours` : `Expire dans ${a.jours} jours`}
            </AlertBanner>
          ))}
        </div>
      )}

      {/* ── KPI Cards ── */}
      <div className="grid grid-4">
        <KpiCard
          icon={Droplets} label="Stock Butane Total" value={(kpi?.stockTotal_t || 0).toFixed(1)} unit="T"
          delta={1.8} deltaLabel="vs hier" color="blue"
        />
        <KpiCard
          icon={Package} label="Bouteilles Pleines" value={(kpi?.bouteilles_pleines || 0).toLocaleString()}
          delta={2.4} deltaLabel="vs hier" color="green"
        />
        <KpiCard
          icon={Activity} label="Taux Rebut Production" value={`${kpi.taux_rebut_pct}%`}
          alert={kpi.taux_rebut_pct > 3 ? '⚠ ALERTE' : null} color="orange"
        />
        <KpiCard
          icon={Clock} label="Approbations en Attente" value={kpi.approbations_att}
          alert={kpi.approbations_att > 5 ? 'URGENT' : null} color={kpi.approbations_att > 0 ? 'red' : 'green'}
        />
        <KpiCard icon={FileText} label="Docs Alerte (J-30)" value={kpi.docs_alerte} color="red" />
        <KpiCard icon={Flame} label="BL du Jour" value={kpi.bl_jour} color="orange" />
        <KpiCard icon={RefreshCw} label="Sync Fichiers" value={`${kpi.sync_pct}%`} color={kpi.sync_pct >= 100 ? 'green' : 'orange'} />
        <KpiCard icon={TrendingUp} label="Taux Remplissage VRD" value={`${kpi.stockVRD_pct}%`} color="blue" />
      </div>

      {/* ── Les 8 KPIs Bouteilles LPG (RAG) ── */}
      <Card style={{ padding: '20px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <SectionTitle icon={Flame} color="orange" sub={`Statut opérationnel en temps réel des bouteilles pour le centre ${selectedCE}`}>
            Les 8 Indicateurs Clés de Performance LPG (RAG)
          </SectionTitle>
          <button
            onClick={() => {
              if (onNavigate) {
                onNavigate('kpis');
              } else {
                alert("Veuillez cliquer sur 'Suivi des KPIs' dans le menu de gauche pour afficher l'historique complet.");
              }
            }}
            style={{
              background: 'rgba(255,107,0,0.1)',
              border: '1.5px solid var(--primary)',
              color: 'var(--primary)',
              borderRadius: 8,
              padding: '8px 16px',
              fontWeight: 700,
              fontSize: 12,
              cursor: 'pointer',
              transition: 'all 0.15s'
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--primary)'; e.currentTarget.style.color = 'white'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,107,0,0.1)'; e.currentTarget.style.color = 'var(--primary)'; }}
          >
            Détails & Graphiques Historiques
          </button>
        </div>

        <div className="grid grid-4" style={{ marginTop: 16, gap: 14 }}>
          {lpgKpis.map(k => (
            <div
              key={k.code}
              style={{
                background: 'var(--bg-muted)',
                border: '1px solid var(--border)',
                borderRadius: 10,
                padding: '12px 14px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 10, fontWeight: 800, padding: '1px 5px', borderRadius: 4, background: 'var(--surface)', fontFamily: 'var(--font-mono)' }}>{k.code}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 90 }} title={k.name}>{k.name}</span>
                </div>
                <div style={{ fontSize: 18, fontWeight: 850, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)', marginTop: 6 }}>
                  {k.value.toFixed(k.code === 'CMR' || k.code === 'MDR' || k.code === 'WSC' ? 2 : 1)}
                  <span style={{ fontSize: 11, fontWeight: 400, marginLeft: 2, color: 'var(--text-secondary)' }}>{k.unit}</span>
                </div>
              </div>
              <Badge label={k.status.label} color={k.status.color} />
            </div>
          ))}
        </div>
      </Card>

      {/* ── Graphiques ── */}
      <div className="grid grid-2" style={{ gap: 20 }}>

        {/* Évolution stocks 7 jours */}
        <Card>
          <SectionTitle icon={Droplets} color="blue" sub="7 derniers jours — Stocks butane vrac (T)">
            Évolution des Stocks
          </SectionTitle>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={charts.evolutionStocks7j} margin={{ top: 5, right: 10, bottom: 0, left: -10 }}>
              <defs>
                {Object.entries(COLORS).map(([ce, c]) => (
                  <linearGradient key={ce} id={`grad${ce}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={c} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={c} stopOpacity={0}   />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="jour" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
              <Area type="monotone" dataKey="vrd" name="CE-VRD" stroke={COLORS['CE-VRD']} fill={`url(#gradCE-VRD)`} strokeWidth={2} dot={false} />
              <Area type="monotone" dataKey="abg" name="CE-ABG" stroke={COLORS['CE-ABG']} fill={`url(#gradCE-ABG)`} strokeWidth={2} dot={false} />
              <Area type="monotone" dataKey="bke" name="CE-BKE" stroke={COLORS['CE-BKE']} fill={`url(#gradCE-BKE)`} strokeWidth={2} dot={false} />
              <Area type="monotone" dataKey="dla" name="CE-DLA" stroke={COLORS['CE-DLA']} fill={`url(#gradCE-DLA)`} strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        {/* Répartition par CE */}
        <Card>
          <SectionTitle icon={Building2} color="purple" sub="Répartition du stock butane par centre d'exploitation">
            Répartition par CE
          </SectionTitle>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <ResponsiveContainer width={180} height={200}>
              <PieChart>
                <Pie data={charts.repartitionCE} cx="50%" cy="50%" innerRadius={55} outerRadius={80}
                  paddingAngle={3} dataKey="value">
                  {charts.repartitionCE.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} stroke="transparent" />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => [`${(v || 0).toFixed(1)} T`, '']} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {charts.repartitionCE.map((item, i) => (
                <div key={i}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                      <span style={{ width: 10, height: 10, borderRadius: 3, background: item.fill, display: 'inline-block' }} />
                      {item.name}
                    </span>
                    <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{(item.value || 0).toFixed(1)} T</span>
                  </div>
                  <ProgressBar value={item.value} max={868.5} color={item.fill} />
                </div>
              ))}
              <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Total</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{(kpi?.stockTotal_t || 0).toFixed(1)} T</span>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* ── Production du jour ── */}
      <Card>
        <SectionTitle icon={Activity} color="orange" sub="Remplissages par type de bouteille — Aujourd'hui">
          Production du Jour par CE
        </SectionTitle>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={charts.productionJour} margin={{ top: 5, right: 10, bottom: 0, left: -10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
            <XAxis dataKey="ce" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border-strong)', borderRadius: 10, fontSize: 12 }} />
            <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
            <Bar dataKey="b6"    name="B6"    fill="#3D91F5" radius={[4,4,0,0]} maxBarSize={32} />
            <Bar dataKey="b125"  name="B12.5" fill="#00C48C" radius={[4,4,0,0]} maxBarSize={32} />
            <Bar dataKey="b15"   name="B15"   fill="#FF6B00" radius={[4,4,0,0]} maxBarSize={32} />
            <Bar dataKey="b25"   name="B25"   fill="#A855F7" radius={[4,4,0,0]} maxBarSize={32} />
            <Bar dataKey="b38"   name="B38"   fill="#FFB347" radius={[4,4,0,0]} maxBarSize={32} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* ── Taux remplissage réservoirs ── */}
      <Card>
        <SectionTitle icon={Droplets} color="blue" sub="État actuel de tous les récipients">
          Taux de Remplissage — Récipients
        </SectionTitle>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {reservoirsSnap.map((r, i) => (
            <div key={i} className="reservoir-row">
              <div>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{r.nom}</span>
                <CETag ce={r.ce} />
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-secondary)', textAlign: 'right' }}>
                {(r.stock || 0).toFixed(1)} / {r.cap} T
              </div>
              <ProgressBar value={r.pct} max={100} />
              <div style={{
                fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, textAlign: 'right',
                color: r.pct < 30 ? 'var(--danger)' : r.pct < 50 ? 'var(--warning)' : 'var(--success)'
              }}>
                {(r.pct || 0).toFixed(1)}%
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* ── Cycle journalier ── */}
      <Card>
        <SectionTitle icon={Clock} color="green" sub="Statut des tâches opérationnelles du jour">
          Cycle Journalier Opérationnel
        </SectionTitle>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Heure</th>
                <th>Acteur</th>
                <th>Action</th>
                <th>Module</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {[
                { h: '06:00', role: 'OP', action: 'Saisie ouverture stocks butane vrac', mod: 'Stocks Butane', done: true },
                { h: '06:30', role: 'OP', action: 'Inventaire ouverture J — stocks bouteilles', mod: 'Inventaires', done: true },
                { h: '07:00', role: 'OP', action: 'Réception camions — BL déchargement', mod: 'Production & BL', done: true },
                { h: '08:00', role: 'OP', action: 'Lancement production — quart Jour', mod: 'Production & BL', done: true },
                { h: '08:30', role: 'CD', action: 'Validation BL et stocks du matin', mod: 'Approbations', done: false, pending: true },
                { h: '10:00', role: 'OP', action: 'Chargement camions — BL chargement', mod: 'Production & BL', done: false },
                { h: '14:00', role: 'OP', action: 'Fin quart Jour — production + arrêts', mod: 'Production & BL', done: false },
                { h: '23:59', role: 'OP', action: 'Clôture J — inventaire final, sync', mod: 'Inventaires', done: false },
              ].map((t, i) => (
                <tr key={i}>
                  <td className="mono">{t.h}</td>
                  <td><Badge label={t.role} color={t.role === 'CD' ? 'blue' : 'gray'} /></td>
                  <td style={{ fontSize: 13 }}>{t.action}</td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{t.mod}</td>
                  <td>
                    {t.done
                      ? <Badge label="✓ Fait" color="green" />
                      : t.pending
                      ? <Badge label="⏳ En attente" color="orange" />
                      : <Badge label="Prévu" color="gray" />
                    }
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

    </div>
  );
}
