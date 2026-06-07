// ═══════════════════════════════════════════════════════════════
// ORYX360 — Composants UI réutilisables
// ═══════════════════════════════════════════════════════════════
import React from 'react';
import { X, TrendingUp, TrendingDown } from 'lucide-react';

// ── Card ──────────────────────────────────────────────────────
export function Card({ children, style, className = '', onClick }) {
  return (
    <div
      className={`card ${className}`}
      style={style}
      onClick={onClick}
    >
      {children}
    </div>
  );
}

// ── KpiCard ───────────────────────────────────────────────────
export function KpiCard({ icon: Icon, label, value, unit = '', delta, deltaLabel, alert, color = 'orange', style }) {
  const colorMap = {
    orange: { '--c1': '#FF6B00', '--c2': '#CC5500', '--icon-bg': 'rgba(255,107,0,0.15)', '--icon-color': '#FF6B00' },
    blue:   { '--c1': '#3D91F5', '--c2': '#1A6FCC', '--icon-bg': 'rgba(61,145,245,0.15)', '--icon-color': '#3D91F5' },
    green:  { '--c1': '#00C48C', '--c2': '#009E71', '--icon-bg': 'rgba(0,196,140,0.15)', '--icon-color': '#00C48C' },
    red:    { '--c1': '#FF4757', '--c2': '#CC2030', '--icon-bg': 'rgba(255,71,87,0.15)', '--icon-color': '#FF4757' },
    purple: { '--c1': '#A855F7', '--c2': '#7C3AED', '--icon-bg': 'rgba(168,85,247,0.15)', '--icon-color': '#A855F7' },
  };
  const vars = colorMap[color] || colorMap.orange;
  return (
    <div className="kpi-card" style={{ ...vars, ...style }}>
      {alert && <span className="kpi-alert">{alert}</span>}
      {Icon && (
        <div className="kpi-icon">
          <Icon size={20} />
        </div>
      )}
      <div className="kpi-value">{value}{unit && <span style={{ fontSize: 14, fontWeight: 400, marginLeft: 4, color: 'var(--text-secondary)' }}>{unit}</span>}</div>
      <div className="kpi-label">{label}</div>
      {delta !== undefined && (
        <div className={`kpi-delta ${delta >= 0 ? 'up' : 'down'}`}>
          {delta >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {' '}{Math.abs(delta)}% {deltaLabel}
        </div>
      )}
    </div>
  );
}

// ── Badge ─────────────────────────────────────────────────────
export function Badge({ label, color = 'gray', dot = false }) {
  return (
    <span className={`badge badge-${color}`}>
      {dot && <span className={`status-dot ${color}`} style={{ width: 6, height: 6 }} />}
      {label}
    </span>
  );
}

// ── Input (Inp) ───────────────────────────────────────────────
export function Inp({ label, value, onChange, suffix, hint, type = 'text', required, disabled, placeholder, className = '', mono }) {
  return (
    <div className="form-group">
      {label && (
        <label className="form-label">
          {label}{required && <span className="req">*</span>}
        </label>
      )}
      <div className={suffix ? 'input-with-suffix' : ''}>
        <input
          type={type}
          value={value ?? ''}
          onChange={e => onChange?.(e.target.value)}
          disabled={disabled}
          placeholder={placeholder}
          className={`form-input ${mono ? 'mono' : ''} ${className}`}
        />
        {suffix && <span className="input-suffix">{suffix}</span>}
      </div>
      {hint && <span className="form-hint">{hint}</span>}
    </div>
  );
}
export const Input = Inp;

// ── Select (Sel) ──────────────────────────────────────────────
export function Sel({ label, value, onChange, options = [], required, disabled, placeholder }) {
  return (
    <div className="form-group">
      {label && (
        <label className="form-label">
          {label}{required && <span className="req">*</span>}
        </label>
      )}
      <select
        value={value ?? ''}
        onChange={e => onChange?.(e.target.value)}
        disabled={disabled}
        className="form-select"
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt, i) => (
          <option key={i} value={opt.value ?? opt}>{opt.label ?? opt}</option>
        ))}
      </select>
    </div>
  );
}
export const Select = Sel;

// ── Button (Btn) ──────────────────────────────────────────────
export function Btn({ children, onClick, variant = 'primary', icon: Icon, disabled, size, style, type = 'button' }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={style}
      className={`btn btn-${variant} ${size === 'sm' ? 'btn-sm' : ''}`}
    >
      {Icon && <Icon size={size === 'sm' ? 14 : 16} />}
      {children}
    </button>
  );
}

// ── SectionTitle ──────────────────────────────────────────────
export function SectionTitle({ icon: Icon, children, sub, color = 'orange' }) {
  const colorMap = {
    orange: { '--icon-bg': 'rgba(255,107,0,0.15)', '--icon-color': '#FF6B00' },
    blue:   { '--icon-bg': 'rgba(61,145,245,0.15)', '--icon-color': '#3D91F5' },
    green:  { '--icon-bg': 'rgba(0,196,140,0.15)', '--icon-color': '#00C48C' },
    red:    { '--icon-bg': 'rgba(255,71,87,0.15)', '--icon-color': '#FF4757' },
    purple: { '--icon-bg': 'rgba(168,85,247,0.15)', '--icon-color': '#A855F7' },
  };
  return (
    <div className="section-title" style={colorMap[color] || colorMap.orange}>
      {Icon && (
        <div className="section-title-icon">
          <Icon size={18} />
        </div>
      )}
      <div>
        <div className="section-title-text">{children}</div>
        {sub && <div className="section-title-sub">{sub}</div>}
      </div>
    </div>
  );
}

// ── Pill ──────────────────────────────────────────────────────
export function Pill({ label, active, onClick }) {
  return (
    <button className={`pill ${active ? 'active' : ''}`} onClick={onClick}>
      {label}
    </button>
  );
}

// ── TableHeader ───────────────────────────────────────────────
export function TableHeader({ cols }) {
  return (
    <thead>
      <tr>
        {cols.map((col, i) => (
          <th key={i} style={{ textAlign: col.right ? 'right' : 'left', width: col.w }}>{col.label}</th>
        ))}
      </tr>
    </thead>
  );
}

// ── Modal ─────────────────────────────────────────────────────
export function Modal({ title, onClose, children, width }) {
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose?.()}>
      <div className="modal" style={width ? { width } : {}}>
        <div className="modal-header">
          <span className="modal-title">{title}</span>
          <button className="btn btn-secondary btn-icon btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ── Progress bar ──────────────────────────────────────────────
export function ProgressBar({ value, max = 100, color }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const c = color || (pct > 70 ? 'green' : pct > 40 ? 'orange' : 'red');
  return (
    <div className="progress-bar">
      <div className="progress-fill" style={{ width: `${pct}%`, background: c === 'green' ? 'linear-gradient(90deg,#00C48C,#00E5A6)' : c === 'orange' ? 'linear-gradient(90deg,#FF6B00,#FF8C33)' : 'linear-gradient(90deg,#FF4757,#FF6B6B)' }} />
    </div>
  );
}

// ── CE Tag ────────────────────────────────────────────────────
export function CETag({ ce }) {
  return <span className={`ce-tag ce-${ce?.toLowerCase().replace('ce-', '')}`}>{ce}</span>;
}

// ── Status dot ────────────────────────────────────────────────
export function StatusDot({ color = 'green' }) {
  return <span className={`status-dot ${color}`} />;
}

// ── Alert banner ──────────────────────────────────────────────
export function AlertBanner({ type = 'warning', icon: Icon, children }) {
  return (
    <div className={`alert alert-${type}`}>
      {Icon && <Icon size={16} style={{ flexShrink: 0, marginTop: 1 }} />}
      <div>{children}</div>
    </div>
  );
}

// ── Stat display ─────────────────────────────────────────────
export function Stat({ value, unit, label, color }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <div className="stat-row">
        <span className="stat-value" style={color ? { color } : {}}>{value}</span>
        {unit && <span className="stat-unit">{unit}</span>}
      </div>
      {label && <div className="text-sm text-muted">{label}</div>}
    </div>
  );
}
