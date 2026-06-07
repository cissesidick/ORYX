// ═══════════════════════════════════════════════════════════════
// ORYX360 v4.0.0 — App.jsx
// Composant racine — État global centralisé, routage par rôle
// ═══════════════════════════════════════════════════════════════
import React, { useState, useEffect, useCallback } from 'react';
import './styles/index.css';
import {
  LayoutDashboard, Droplets, Package, ClipboardList, BookOpen,
  Zap, Wrench, Store, CheckSquare, FolderSync, BarChart3,
  FileText, Settings, History, LogOut, Eye, EyeOff,
  Bell, RefreshCw, AlertTriangle, ChevronRight, User, Users
} from 'lucide-react';

// Modules
import Dashboard       from './components/modules/Dashboard';
import StocksButane    from './components/modules/StocksButane';
import StocksBouteilles from './components/modules/StocksBouteilles';
import ProductionBL    from './components/modules/ProductionBL';
import Inventaires     from './components/modules/Inventaires';
import Transferts      from './components/modules/Transferts';
import Distributeurs   from './components/modules/Distributeurs';
import Logistique      from './components/modules/Logistique';
import Maintenance     from './components/modules/Maintenance';
import Parametrage     from './components/modules/Parametrage';
import Approbations    from './components/modules/Approbations';
import DocumentsLegaux from './components/modules/DocumentsLegaux';
import AuditLog        from './components/modules/AuditLog';
import Administration  from './components/modules/Administration';
import HSE             from './components/modules/HSE';
import Consommations   from './components/modules/Consommations';
import Entretien       from './components/modules/Entretien';
import Magasin         from './components/modules/Magasin';
import Fichiers        from './components/modules/Fichiers';
import Rapports        from './components/modules/Rapports';
import Kpis            from './components/modules/Kpis';
import JGere           from './components/modules/JGere';
import DailyDashboardVridi from './components/modules/DailyDashboardVridi';
import { Btn, Badge, Modal, AlertBanner } from './components/ui';

// DB
import { initDB, query, run, logAudit, queryOne } from './db/database';

// ─────────────────────────────────────────────────────────────
// CONFIGURATION RBAC
// ─────────────────────────────────────────────────────────────
const ROLE_LEVEL = { ADMIN: 5, DO: 5, DG: 5, RE: 4, CD: 3, OP: 2, AUDIT: 1 };

const MENU_ITEMS = [
  { id: 'dashboard',    label: 'Tableau de Bord',    icon: LayoutDashboard, section: 'Opérations',   roles: ['ADMIN','DO','DG','RE','CD','OP','AUDIT'] },
  { id: 'vridi-dashboard',label: 'Dashboard Vridi',  icon: ClipboardList,   section: 'Opérations',   roles: ['ADMIN','DO','DG','RE','CD','OP'] },
  { id: 'stocks-butane',label: 'Stocks Butane',      icon: Droplets,        section: 'Opérations',   roles: ['ADMIN','DO','DG','RE','CD','OP'] },
  { id: 'stocks-bouteilles',label: 'Stocks Bouteilles', icon: Package,       section: 'Opérations',   roles: ['ADMIN','DO','DG','RE','CD','OP'] },
  { id: 'production',   label: 'Production & BL',    icon: ClipboardList,   section: 'Opérations',   roles: ['ADMIN','DO','DG','RE','CD','OP'] },
  { id: 'inventaires',  label: 'Inventaires',        icon: BookOpen,        section: 'Opérations',   roles: ['ADMIN','DO','DG','RE','CD','OP'] },
  { id: 'conso',        label: 'Conso. Énergétique', icon: Zap,             section: 'Technique',    roles: ['ADMIN','DO','DG','RE','CD','OP'] },
  { id: 'entretien',    label: 'Entretien Bouteilles',icon: Wrench,          section: 'Technique',    roles: ['ADMIN','DO','DG','RE','CD','OP'] },
  { id: 'magasin',      label: 'Magasin PdR',        icon: Store,           section: 'Technique',    roles: ['ADMIN','DO','DG','RE','CD','OP'] },
  { id: 'jgere',        label: 'Espace JGere Stations', icon: Store,        section: 'Stations',     roles: ['ADMIN','DO','DG','RE','CD','OP','AUDIT'] },
  { id: 'approbations', label: 'Approbations',       icon: CheckSquare,     section: 'Gouvernance',  roles: ['ADMIN','DO','DG','RE','CD'] },
  { id: 'fichiers',     label: 'Fichiers & Sync',    icon: FolderSync,      section: 'Gouvernance',  roles: ['ADMIN','DO','DG','RE','CD'] },
  { id: 'rapports',     label: 'États & Rapports',   icon: BarChart3,       section: 'Gouvernance',  roles: ['ADMIN','DO','DG','RE','CD'] },
  { id: 'kpis',         label: 'Suivi des KPIs',     icon: BarChart3,       section: 'Gouvernance',  roles: ['ADMIN','DO','DG','RE','CD','OP','AUDIT'] },
  { id: 'documents',    label: 'Documents Légaux',   icon: FileText,        section: 'Gouvernance',  roles: ['ADMIN','DO','DG','RE','CD'] },
  { id: 'parametres',   label: 'Paramètres',         icon: Settings,        section: 'Administration', roles: ['ADMIN', 'DO'] },
  { id: 'admin',        label: 'Gestion Comptes',    icon: Users,           section: 'Administration', roles: ['ADMIN', 'DO'] },
  { id: 'audit',        label: 'Historique & Audit', icon: History,         section: 'Administration', roles: ['ADMIN', 'DO','AUDIT'] },
];

// ─────────────────────────────────────────────────────────────
// PLACEHOLDER pour modules non encore développés
// ─────────────────────────────────────────────────────────────
function ModulePlaceholder({ moduleId, label, icon: Icon }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: 20 }}>
      <div style={{
        width: 80, height: 80, borderRadius: 20,
        background: 'linear-gradient(135deg, rgba(255,107,0,0.15), rgba(255,107,0,0.05))',
        border: '1px solid rgba(255,107,0,0.2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}>
        <Icon size={36} color="var(--primary)" />
      </div>
      <div style={{ textAlign: 'center' }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>{label}</h2>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Module en cours de développement — Version v4.0.0</p>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>ID : <code style={{ fontFamily: 'var(--font-mono)' }}>{moduleId}</code></p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// COMPOSANT LOGIN
// ─────────────────────────────────────────────────────────────
function LoginScreen({ onLogin, loading }) {
  const [login, setLogin] = useState('');
  const [pwd, setPwd]     = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!login || !pwd) { setError('Veuillez saisir votre identifiant et mot de passe.'); return; }
    onLogin(login.trim(), pwd);
  };

  const demoAccounts = [
    { login: 'jm.kouame', role: 'DO — Directeur Opérations', color: 'orange' },
    { login: 'k.assoumou', role: 'RE — Resp. Exploitation', color: 'blue' },
    { login: 'b.traore', role: 'CD — Chef de Dépôt VRD', color: 'green' },
    { login: 'y.kpan', role: 'OP — Opérateur VRD', color: 'purple' },
  ];

  return (
    <div className="login-screen">
      <div className="login-container">
        {/* Carte login */}
        <div className="login-card">
          <div className="login-logo">
            <div className="login-logo-mark">O</div>
            <h1 className="login-title">ORYX360</h1>
            <p className="login-sub">Vue 360° des opérations LPG</p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Identifiant</label>
              <input
                id="login-field"
                type="text"
                value={login}
                onChange={e => setLogin(e.target.value)}
                placeholder="ex: jm.kouame"
                className="form-input"
                autoFocus
                autoComplete="username"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Mot de passe</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="password-field"
                  type={showPwd ? 'text' : 'password'}
                  value={pwd}
                  onChange={e => setPwd(e.target.value)}
                  placeholder="••••••••"
                  className="form-input"
                  style={{ paddingRight: 44 }}
                  autoComplete="current-password"
                />
                <button type="button" onClick={() => setShowPwd(!showPwd)}
                  style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div style={{ background: 'rgba(255,71,87,0.1)', border: '1px solid rgba(255,71,87,0.3)', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: 'var(--danger)', display: 'flex', gap: 8, alignItems: 'center' }}>
                <AlertTriangle size={14} /> {error}
              </div>
            )}

            <button id="btn-connexion" type="submit" disabled={loading}
              className="btn btn-primary" style={{ justifyContent: 'center', marginTop: 4 }}>
              {loading ? 'Connexion…' : 'Se connecter'}
            </button>
          </form>

          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)' }}>
            <span>ORYX ENERGIES CI</span>
            <span>v4.0.0</span>
          </div>
        </div>

        {/* Comptes démo */}
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 24, width: 280 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 14 }}>
            Comptes Démo — Mot de passe : admin123
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {demoAccounts.map((acc, i) => (
              <button key={i} onClick={() => { setLogin(acc.login); setPwd('admin123'); }}
                style={{
                  background: 'var(--glass)', border: '1px solid var(--border)',
                  borderRadius: 8, padding: '10px 12px', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left',
                  transition: 'all 0.15s'
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(255,107,0,0.4)'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
              >
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: `linear-gradient(135deg, var(--primary), var(--accent))`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <User size={14} color="white" />
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{acc.login}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{acc.role}</div>
                </div>
                <ChevronRight size={14} style={{ marginLeft: 'auto', color: 'var(--text-muted)' }} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// COMPOSANT SPLASH
// ─────────────────────────────────────────────────────────────
function SplashScreen({ message }) {
  return (
    <div className="splash">
      <div className="splash-logo">O</div>
      <div>
        <div className="splash-text">ORYX360</div>
        <div className="splash-sub">ORYX ENERGIES Côte d'Ivoire</div>
      </div>
      <div className="splash-bar"><div className="splash-bar-fill" /></div>
      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{message || 'Initialisation…'}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// APP PRINCIPALE
// ─────────────────────────────────────────────────────────────
export default function App() {
  // ── État global ──────────────────────────────────────────────
  const [dbReady,       setDbReady]      = useState(false);
  const [initMsg,       setInitMsg]      = useState('Démarrage…');
  const [currentUser,   setCurrentUser]  = useState(null);
  const [loginLoading,  setLoginLoading] = useState(false);
  const [activeModule,  setActiveModule] = useState('dashboard');
  const [selectedCE,    setSelectedCE]   = useState('CE-VRD');
  const [sidebarOpen,   setSidebarOpen]  = useState(false);

  // Données opérationnelles
  const [stocksButane,  setStocksButane]  = useState([]);
  const [corrections,   setCorrections]   = useState([]);
  const [documents,     setDocuments]     = useState([]);
  const [pendingCount,  setPendingCount]  = useState(0);

  // ── Init DB ──────────────────────────────────────────────────
  useEffect(() => {
    initDB(setInitMsg)
      .then(() => {
        setDbReady(true);
        loadGlobalData();
      })
      .catch(err => {
        console.error('DB init failed:', err);
        setInitMsg('Erreur : ' + err.message);
      });
  }, []);

  const loadGlobalData = useCallback(() => {
    try {
      const sb = query('SELECT * FROM stocks_butane ORDER BY date DESC LIMIT 50');
      setStocksButane(sb);
      const corr = query("SELECT COUNT(*) as n FROM corrections WHERE statut NOT IN ('approuve','rejete_cd','rejete_re','rejete_do')");
      setPendingCount(corr[0]?.n || 0);
      const docs = query('SELECT * FROM documents_legaux WHERE actif=1 ORDER BY date_expiration ASC');
      setDocuments(docs);
    } catch (e) {
      console.warn('loadGlobalData:', e);
    }
  }, []);

  // ── Login ────────────────────────────────────────────────────
  const handleLogin = useCallback((loginVal, pwd) => {
    setLoginLoading(true);
    setTimeout(() => {
      try {
        const user = queryOne(
          'SELECT * FROM users WHERE login=? AND pwd_hash=? AND actif=1',
          [loginVal, pwd]
        );
        if (user) {
          setCurrentUser(user);
          setSelectedCE(user.ce_id || 'CE-VRD');
          logAudit({ userId: user.id, login: user.login, role: user.role, action: 'CONNEXION', module: 'Auth', detail: 'Login réussi', ceId: user.ce_id });
          // Alerte documents expirés à la connexion
        } else {
          alert('Identifiant ou mot de passe incorrect.');
        }
      } catch (e) {
        console.error('Login error:', e);
        alert('Erreur de connexion. Vérifiez la base de données.');
      }
      setLoginLoading(false);
    }, 400);
  }, []);

  // ── Logout ───────────────────────────────────────────────────
  const handleLogout = useCallback(() => {
    if (currentUser) {
      logAudit({ userId: currentUser.id, login: currentUser.login, role: currentUser.role, action: 'DECONNEXION', module: 'Auth', detail: 'Déconnexion', ceId: currentUser.ce_id });
    }
    setCurrentUser(null);
    setActiveModule('dashboard');
  }, [currentUser]);

  // ── Filtrage menu par rôle ────────────────────────────────────
  const visibleMenu = currentUser
    ? MENU_ITEMS.filter(m => m.roles.includes(currentUser.role))
    : [];

  // ── Rendu module actif ────────────────────────────────────────
  const renderModule = () => {
    const item = MENU_ITEMS.find(m => m.id === activeModule);
    switch (activeModule) {
      case 'dashboard':
        return <Dashboard currentUser={currentUser} selectedCE={selectedCE} onSelectCE={setSelectedCE} onNavigate={setActiveModule} />;
      case 'vridi-dashboard':
        return <DailyDashboardVridi currentUser={currentUser} selectedCE={selectedCE} />;
      case 'conso':
        return <Consommations currentUser={currentUser} selectedCE={selectedCE} />;
      case 'entretien':
        return <Entretien currentUser={currentUser} selectedCE={selectedCE} />;
      case 'magasin':
        return <Magasin currentUser={currentUser} selectedCE={selectedCE} />;
      case 'stocks-butane':
        return <StocksButane currentUser={currentUser} selectedCE={selectedCE} />;
      case 'stocks-bouteilles':
        return <StocksBouteilles currentUser={currentUser} selectedCE={selectedCE} />;
      case 'production':
        return <ProductionBL currentUser={currentUser} selectedCE={selectedCE} />;
      case 'inventaires':
        return <Inventaires currentUser={currentUser} selectedCE={selectedCE} />;
      case 'transferts':
        return <Transferts currentUser={currentUser} selectedCE={selectedCE} />;
      case 'clients':
        return <Distributeurs currentUser={currentUser} selectedCE={selectedCE} />;
      case 'transports':
        return <Logistique currentUser={currentUser} selectedCE={selectedCE} />;
      case 'maintenance':
        return <Maintenance currentUser={currentUser} selectedCE={selectedCE} />;
      case 'parametres':
        return <Parametrage currentUser={currentUser} selectedCE={selectedCE} />;
      case 'approbations':
        return <Approbations currentUser={currentUser} selectedCE={selectedCE} />;
      case 'hse':
        return <HSE currentUser={currentUser} selectedCE={selectedCE} />;
      case 'documents':
        return <DocumentsLegaux currentUser={currentUser} selectedCE={selectedCE} />;
      case 'fichiers':
        return <Fichiers currentUser={currentUser} selectedCE={selectedCE} />;
      case 'rapports':
        return <Rapports currentUser={currentUser} selectedCE={selectedCE} />;
      case 'kpis':
        return <Kpis currentUser={currentUser} selectedCE={selectedCE} />;
      case 'jgere':
        return <JGere currentUser={currentUser} selectedCE={selectedCE} />;
      case 'audit':
        return <AuditLog currentUser={currentUser} selectedCE={selectedCE} />;
      case 'admin':
        return <Administration currentUser={currentUser} selectedCE={selectedCE} />;
      default:
        return <ModulePlaceholder moduleId={activeModule} label={item?.label || activeModule} icon={item?.icon || LayoutDashboard} />;
    }
  };

  // ── Sections de navigation ────────────────────────────────────
  const sections = [...new Set(visibleMenu.map(m => m.section))];

  // ── Initiales utilisateur ────────────────────────────────────
  const initials = currentUser?.nom?.split(' ').map(n => n[0]).slice(0, 2).join('') || '??';

  // ── Rendu conditionnel ────────────────────────────────────────
  if (!dbReady)        return <SplashScreen message={initMsg} />;
  if (!currentUser)    return <LoginScreen onLogin={handleLogin} loading={loginLoading} />;

  // ── App shell ────────────────────────────────────────────────
  const activeItem = MENU_ITEMS.find(m => m.id === activeModule);

  return (
    <div className="app-shell">
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}
      {/* ── Sidebar ── */}
      <aside className={`sidebar ${sidebarOpen ? 'mobile-open' : ''}`}>
        <button className="mobile-close-btn" onClick={() => setSidebarOpen(false)}><LogOut size={20} /></button>
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="logo-mark">O</div>
          <div>
            <div className="logo-text">ORYX360</div>
            <div className="logo-sub">v4.0.0</div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          {sections.map(section => {
            const items = visibleMenu.filter(m => m.section === section);
            return (
              <div key={section} style={{ marginBottom: 8 }}>
                <div className="nav-section">
                  <div className="nav-section-label">{section}</div>
                </div>
                {items.map(item => {
                  const Icon = item.icon;
                  const badge = item.id === 'approbations' && pendingCount > 0 ? pendingCount : null;
                  return (
                    <div
                      key={item.id}
                      id={`nav-${item.id}`}
                      className={`nav-item ${activeModule === item.id ? 'active' : ''}`}
                      onClick={() => {
                        setActiveModule(item.id);
                        setSidebarOpen(false); // Close sidebar on mobile after click
                      }}
                    >
                      <Icon size={16} className="nav-icon" />
                      <span style={{ flex: 1 }}>{item.label}</span>
                      {badge && <span className="nav-badge">{badge}</span>}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Pied sidebar — profil utilisateur */}
        <div className="sidebar-footer">
          <div className="user-card">
            <div className="user-avatar">{initials}</div>
            <div className="user-info">
              <div className="user-name">{currentUser.nom?.split(' ')[0]} {currentUser.nom?.split(' ').slice(-1)[0]}</div>
              <div className="user-role">
                <Badge label={currentUser.role} color={currentUser.role === 'ADMIN' ? 'danger' : currentUser.role === 'DO' ? 'orange' : currentUser.role === 'DG' ? 'purple' : currentUser.role === 'RE' ? 'blue' : currentUser.role === 'CD' ? 'green' : 'gray'} />
                {currentUser.ce_id && <span style={{ marginLeft: 4, fontSize: 11, color: 'var(--text-muted)' }}>{currentUser.ce_id}</span>}
              </div>
            </div>
          </div>
          <button
            id="btn-logout"
            onClick={handleLogout}
            className="btn btn-secondary btn-sm"
            style={{ width: '100%', justifyContent: 'center', marginTop: 8, gap: 6 }}
          >
            <LogOut size={14} /> Déconnexion
          </button>
        </div>
      </aside>

      {/* ── Contenu principal ── */}
      <main className="main-content">
        {/* Topbar */}
        <div className="topbar">
          <button className="mobile-menu-btn" onClick={() => setSidebarOpen(true)}>
            <LayoutDashboard size={20} />
          </button>
          <div>
            <div className="topbar-title">{activeItem?.label || 'ORYX360'}</div>
            <div className="topbar-sub">
              {currentUser.ce_id
                ? `${currentUser.ce_id} — ${currentUser.nom}`
                : `Tous les CE — ${currentUser.nom}`}
            </div>
          </div>
          <div className="topbar-right">
            {/* Alerte documents */}
            {documents.some(d => {
              const jours = Math.ceil((new Date(d.date_expiration) - new Date()) / 86400000);
              return jours <= 30;
            }) && (
              <button
                className="btn btn-danger btn-sm"
                onClick={() => setActiveModule('documents')}
                style={{ gap: 6 }}
              >
                <AlertTriangle size={14} />
                Docs expiration
              </button>
            )}
            {/* Sync */}
            <button className="btn btn-secondary btn-sm" onClick={loadGlobalData} style={{ gap: 6 }}>
              <RefreshCw size={14} /> Actualiser
            </button>
            {/* CE Selector */}
            {!currentUser.ce_id && (
              <div style={{ display: 'flex', gap: 4 }}>
                {['CE-VRD','CE-ABG','CE-BKE','CE-DLA'].map(ce => (
                  <button key={ce}
                    onClick={() => setSelectedCE(ce)}
                    className={`ce-tag ce-${ce.toLowerCase().replace('ce-', '')}`}
                    style={{ cursor: 'pointer', border: selectedCE === ce ? '1.5px solid currentColor' : '1.5px solid transparent', padding: '3px 10px', borderRadius: 5, fontSize: 11, fontWeight: 700 }}
                  >{ce}</button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Page content */}
        <div className="page-content" id="page-content">
          {renderModule()}
        </div>
      </main>
    </div>
  );
}
