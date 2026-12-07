import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { api, saveToken, getToken, clearToken } from './api.js';
import { DEFAULT_SETTINGS, getBuckets } from './settings.js';
import { AnimatedValue, ToastBanner, useCardSpotlight } from './components/InteractiveEffects.jsx';
import VaultoAI from './components/VaultoAI.jsx';
import { useLenis } from 'lenis/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowDownLeft, ArrowUpRight, Banknote, CalendarDays, ChartNoAxesCombined, Check,
  ChevronDown, CreditCard, Edit2, Eye, EyeOff, IndianRupee, Landmark, LayoutDashboard, LogOut,
  Menu, Plus, PiggyBank, ReceiptText, ShieldCheck, ShoppingBag, Smartphone,
  TrendingUp, Trash2, Wallet, X,
} from 'lucide-react';
import {
  Area, AreaChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts';

const monthKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
const money = value => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(Number(value) || 0);
const monthLabel = key => {
  const [year, month] = key.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
};
const currentMonth = monthKey();
const monthOptions = Array.from({ length: 12 }, (_, index) => {
  const value = String(index + 1).padStart(2, '0');
  const label = new Date(2000, index, 1).toLocaleDateString('en-IN', { month: 'long' });
  return { value, label };
});

function totals(entries, month) {
  const result = { expense: 0, savings: 0, investment: 0, emergency: 0 };
  entries.filter(entry => entry.month === month).forEach(entry => {
    result[entry.bucket] += entry.direction === 'remove' ? -entry.amount : entry.amount;
  });
  return result;
}

function allocationTargets(income, buckets) {
  return Object.fromEntries(buckets.map(bucket => [
    bucket.id,
    Number((income * bucket.pct / 100).toFixed(2)),
  ]));
}

function monthName(month) {
  const [year, value] = month.split('-').map(Number);
  return new Date(year, value - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

function Brand() {
  return <div className="brand"><span className="brand-icon"><Wallet size={19}/></span>Vaulto</div>;
}

function Auth({ done }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = mode === 'register'
        ? await api.register({ name: name.trim(), email: email.trim(), password })
        : await api.login({ email: email.trim(), password });
      saveToken(result.access_token);
      await done(result.user);
    } catch (requestError) {
      setError(requestError.message || 'Unable to connect to Vaulto. Check that the backend is running.');
    } finally {
      setBusy(false);
    }
  }

  async function guest() {
    setError('');
    setBusy(true);
    try {
      const result = await api.guest();
      saveToken(result.access_token);
      await done(result.user);
    } catch (requestError) {
      setError(requestError.message || 'Unable to connect to Vaulto. Check that the backend is running.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth page-stage">
      <section className="auth-visual">
        <div className="nexora-hero-bg" aria-hidden="true">
          <div className="nexora-sphere-wrap">
            <div className="nexora-sphere"/>
            <div className="nexora-ring nexora-ring-1"/>
            <div className="nexora-ring nexora-ring-2"/>
            <span className="nexora-node nexora-node-1"/>
            <span className="nexora-node nexora-node-2"/>
          </div>
        </div>
        <Brand/>
        <div className="hero-copy">
          <span className="eyebrow-pill"><i className="eyebrow-dot" aria-hidden="true"/> STUDENT POCKET ACCOUNTABILITY</span>
          <h1>Make room for<br/><em>what matters.</em></h1>
          <p>A sharper way to manage your pocket money. Give every rupee a clear purpose, without losing sight of your goals.</p>
        </div>
        <div className="preview spotlight-card">
          <div className="preview-top">
            <div>
              <small>MONTHLY PLAN BASE</small>
              <b>₹20,000</b>
            </div>
            <span className="preview-status">On track</span>
          </div>
          <div className="split"><i/><i/><i/><i/></div>
          <div className="preview-metrics">
            <div><strong>5%</strong><small>Spend</small></div>
            <div><strong>25%</strong><small>Save</small></div>
            <div><strong>25%</strong><small>Invest</small></div>
            <div><strong>45%</strong><small>Protect</small></div>
          </div>
        </div>
        <small className="visual-foot">Built for student financial clarity.</small>
      </section>
      <section className="auth-panel">
        <div className="auth-inner spotlight-card">
          <div className="mobile-brand"><Brand/></div>
          <span className="eyebrow dark">WELCOME TO VAULTO</span>
          <h2>{mode === 'login' ? 'Good to see you.' : 'Start your money journey.'}</h2>
          <p className="muted">{mode === 'login' ? 'Sign in to pick up where you left off.' : 'Create an account and give your money a direction.'}</p>
          <div className="tabs">
            <button className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); }}>Log in</button>
            <button className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setError(''); }}>Register</button>
          </div>
          <form onSubmit={submit}>
            {mode === 'register' && <label>Your name<input required minLength="2" maxLength="80" value={name} onChange={event => setName(event.target.value)} placeholder="Your name"/></label>}
            <label>Email address<input required type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com"/></label>
            <label>Password
              <div className="password">
                <input required minLength={mode === 'register' ? 8 : 1} type={showPassword ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'}/>
                <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button>
              </div>
            </label>
            {mode === 'login' && <div className="forgot">Forgot password?</div>}
            {error && <p className="error" role="alert">{error}</p>}
            <button className="primary wide" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'} <ArrowUpRight size={16}/></button>
          </form>
          <div className="or"><span>or continue with</span></div>
          <button className="guest" onClick={guest} disabled={busy}>Continue as guest <ArrowUpRight size={16}/></button>
          <p className="fine">Your account is securely stored in the Vaulto database.</p>
        </div>
      </section>
    </div>
  );
}

function Header({ page, navigate, user, logout, menuOpen, setMenuOpen }) {
  const links = [
    { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
    { id: 'analytics', label: 'Analytics', Icon: ChartNoAxesCombined },
  ];
  const goTo = nextPage => {
    navigate(nextPage);
    setMenuOpen(false);
  };

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = event => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen, setMenuOpen]);

  return <header className="topbar">
    <Brand/>
    <nav className={menuOpen ? 'header-nav open' : 'header-nav'} aria-label="Main navigation">
      {links.map(({ id, label, Icon }) => <button
        key={id}
        className={page === id ? 'nav active' : 'nav'}
        aria-current={page === id ? 'page' : undefined}
        onClick={() => goTo(id)}
      ><Icon size={17}/>{label}</button>)}
    </nav>
    <button
      type="button"
      className="hamb"
      aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
      aria-expanded={menuOpen}
      onClick={() => setMenuOpen(open => !open)}
    >{menuOpen ? <X size={20}/> : <Menu size={20}/>}</button>
    <div className="top-right">
      <span className="date-chip"><CalendarDays size={15}/>{new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
      <div className="header-profile">
        <div className="header-user"><b>{user.name}</b><small>{user.is_guest ? 'Guest account' : user.email}</small></div>
        <button className="header-logout" onClick={logout} title="Sign out" aria-label="Sign out"><LogOut size={16}/></button>
        <div className="avatar" title={user.name}>{user.name[0].toUpperCase()}</div>
      </div>
    </div>
  </header>;
}
function Ring({ value, color }) {
  const circumference = 2 * Math.PI * 35;
  return <div className="ring"><svg viewBox="0 0 84 84">
    <circle cx="42" cy="42" r="35" className="ring-bg"/>
    <circle cx="42" cy="42" r="35" className="ring-val" style={{ stroke: color, strokeDasharray: circumference, strokeDashoffset: circumference * (1 - Math.min(100, value) / 100) }}/>
  </svg><div><b><AnimatedValue value={value} format={amount => `${Math.round(amount)}%`}/></b><small>of goal</small></div></div>;
}

function BucketCard({ bucket, target, total, add, onEdit, onInspect }) {
  const done = Math.max(0, total);
  const progress = target ? done / target * 100 : 0;
  const remaining = Math.max(0, target - done);
  const Icon = bucket.Icon;
  return <article
    className={`bucket spotlight-card ${bucket.tint}`}
    onClick={() => onInspect(bucket)}
    role="button"
    tabIndex={0}
    onKeyDown={event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onInspect(bucket);
      }
    }}
  >
    <div className="bucket-top"><span className="bucket-icon"><Icon size={19}/></span><span className="allocation">{bucket.pct}% of income</span></div>
    <h3>{bucket.name}</h3>
    <div className="bucket-numbers"><div><strong><AnimatedValue value={done} format={money}/></strong><small>of <AnimatedValue value={target} format={money}/> recommended</small></div><Ring value={progress} color={bucket.color}/></div>
    <div className="track"><i style={{ width: `${Math.min(100, progress)}%`, background: bucket.color, color: bucket.color }}/></div>
    <div className="bucket-foot"><span>{remaining ? <><AnimatedValue value={remaining} format={money}/> to go</> : 'Monthly target reached'}</span><b><AnimatedValue value={progress} format={amount => `${Math.round(amount)}%`}/></b></div>
    <div className="bucket-buttons" onClick={event => event.stopPropagation()}>
      <button onClick={() => add(bucket, 'add')}><Plus size={14}/> Add entry</button>
      <button onClick={() => onEdit(bucket)}><Edit2 size={14}/> Edit</button>
    </div>
  </article>;
}

const QUICK_AMOUNTS = [100, 250, 500, 1000];
const PAYMENT_METHODS = [
  { value: 'Cash', Icon: Banknote },
  { value: 'UPI', Icon: Smartphone },
  { value: 'Net Banking', Icon: Landmark },
  { value: 'Card Payment', Icon: CreditCard },
];

function EntryModal({ bucket, mode, month, close, save }) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => month === currentMonth ? new Date().toISOString().slice(0, 10) : `${month}-01`);
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paymentMenuOpen, setPaymentMenuOpen] = useState(false);
  const [error, setError] = useState('');
  const paymentMenuRef = useRef(null);
  const Icon = bucket.Icon;

  useEffect(() => {
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        if (paymentMenuOpen) setPaymentMenuOpen(false);
        else close();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [close, paymentMenuOpen]);

  useEffect(() => {
    if (!paymentMenuOpen) return undefined;
    const onPointerDown = event => {
      if (paymentMenuRef.current && !paymentMenuRef.current.contains(event.target)) setPaymentMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [paymentMenuOpen]);

  return createPortal(<div className="modal-bg" onMouseDown={close}>
    <div className="modal modal-pop entry-modal" role="dialog" aria-modal="true" aria-label={mode === 'remove' ? 'Record a removal' : 'Add a new entry'} onMouseDown={event => event.stopPropagation()}>
      <div className="modal-head"><div className={`bucket-icon ${bucket.tint}`}><Icon size={19}/></div><div><h3>{mode === 'remove' ? 'Record a removal' : 'Add a new entry'}</h3><small>{bucket.name}</small></div><button className="close" aria-label="Close dialog" onClick={close}><X/></button></div>
      <form onSubmit={event => {
        event.preventDefault();
        if (!title.trim() || Number(amount) <= 0) { setError('Enter a description and an amount greater than zero.'); return; }
        save({ title: title.trim(), amount: Number(amount), date, note: note.trim(), paymentMethod, bucket: bucket.id, direction: mode });
      }}>
        <label>Description<input autoFocus value={title} onChange={event => setTitle(event.target.value)} placeholder="e.g. Monthly contribution"/></label>
        <label>Amount (₹)<div className="amount"><IndianRupee size={16}/><input type="number" min="1" step="1" value={amount} onChange={event => setAmount(event.target.value)} placeholder="0"/></div></label>
        <div className="quick-chips" aria-label="Quick amount presets">
          {QUICK_AMOUNTS.map(preset => (
            <button
              key={preset}
              type="button"
              className="quick-chip"
              onClick={() => setAmount(current => String((Number(current) || 0) + preset))}
            >
              +₹{preset.toLocaleString('en-IN')}
            </button>
          ))}
        </div>
        <div className="payment-field">
          <span className="payment-label">Method of transaction</span>
          <div className="payment-select-wrap" ref={paymentMenuRef}>
            <button
              type="button"
              className={paymentMenuOpen ? 'payment-select open' : 'payment-select'}
              aria-haspopup="listbox"
              aria-expanded={paymentMenuOpen}
              aria-label={`Method of transaction: ${paymentMethod}`}
              onClick={() => setPaymentMenuOpen(open => !open)}
            >
              {(() => {
                const SelectedIcon = PAYMENT_METHODS.find(method => method.value === paymentMethod)?.Icon || Wallet;
                return <><span><SelectedIcon size={15}/>{paymentMethod}</span><ChevronDown size={14}/></>;
              })()}
            </button>
            {paymentMenuOpen && (
              <div className="payment-options" role="listbox" aria-label="Payment methods">
                {PAYMENT_METHODS.map(method => {
                  const MethodIcon = method.Icon;
                  const selected = paymentMethod === method.value;
                  return <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    className={selected ? 'payment-option selected' : 'payment-option'}
                    key={method.value}
                    onClick={() => { setPaymentMethod(method.value); setPaymentMenuOpen(false); }}
                  >
                    <MethodIcon size={14}/><span>{method.value}</span>{selected && <Check size={14}/>}
                  </button>;
                })}
              </div>
            )}
          </div>
        </div>
        <label>Date<input type="date" value={date} onChange={event => setDate(event.target.value)}/></label>
        <label><span>Note <small>(optional)</small></span><textarea rows="2" value={note} onChange={event => setNote(event.target.value)} placeholder="Add a little context..."/></label>
        {error && <p className="error">{error}</p>}
        <div className="modal-actions"><button type="button" className="cancel" onClick={close}>Cancel</button><button className="primary">{mode === 'remove' ? 'Record removal' : 'Save entry'} <ArrowUpRight size={15}/></button></div>
      </form>
    </div>
  </div>, document.body);
}

function BucketInspectorModal({ bucket, target, total, entries, close, onAction, onDelete }) {
  const Icon = bucket.Icon;
  const done = Math.max(0, total);
  const progress = target ? (done / target) * 100 : 0;
  const remaining = Math.max(0, target - done);
  const today = new Date();
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const daysLeft = Math.max(1, daysInMonth - today.getDate() + 1);
  const dailyPace = remaining / daysLeft;

  useEffect(() => {
    const onKeyDown = event => { if (event.key === 'Escape') close(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [close]);

  return createPortal(
    <div className="modal-bg" onMouseDown={close}>
      <div className="modal modal-pop inspector-modal" role="dialog" aria-modal="true" aria-label={`${bucket.name} inspector`} onMouseDown={event => event.stopPropagation()}>
        <div className="modal-head">
          <div className={`bucket-icon ${bucket.tint}`}><Icon size={19}/></div>
          <div>
            <h3>{bucket.name}</h3>
            <small>{bucket.pct}% monthly allocation · {entries.length} {entries.length === 1 ? 'entry' : 'entries'} this month</small>
          </div>
          <button className="close" aria-label="Close inspector" onClick={close}><X/></button>
        </div>

        <div className="inspector-hero">
          <div>
            <small>CURRENT BALANCE</small>
            <strong>{money(done)}</strong>
            <p>{remaining ? `${money(remaining)} remaining of ${money(target)} goal` : `Goal of ${money(target)} reached!`}</p>
          </div>
          <Ring value={progress} color={bucket.color}/>
        </div>

        <div className="inspector-stats">
          <div>
            <small>Recommended target</small>
            <b>{money(target)}</b>
          </div>
          <div>
            <small>Daily pace ({daysLeft}d left)</small>
            <b>{remaining ? `${money(Math.ceil(dailyPace))}/day` : 'On target'}</b>
          </div>
        </div>

        <div className="inspector-list-head">
          <small>THIS MONTH IN {bucket.name.toUpperCase()}</small>
        </div>
        <div className="inspector-entries">
          {entries.length ? entries.map(entry => (
            <div className="inspector-row" key={entry.id}>
              <div>
                <b>{entry.title}</b>
                <small>{new Date(entry.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</small>
              </div>
              <strong className={entry.direction === 'remove' ? 'removed' : ''}>
                {entry.direction === 'remove' ? '−' : '+'}{money(entry.amount)}
              </strong>
              <button type="button" onClick={() => onDelete(entry.id)} title="Delete entry" aria-label={`Delete ${entry.title}`}>
                <Trash2 size={14}/>
              </button>
            </div>
          )) : <div className="empty">No entries recorded in this bucket yet.</div>}
        </div>

        <div className="modal-actions inspector-actions">
          <button type="button" className="cancel" onClick={() => { close(); onAction(bucket, 'remove'); }}>
            <ArrowDownLeft size={15}/> Remove
          </button>
          <button type="button" className="primary" onClick={() => { close(); onAction(bucket, 'add'); }}>
            <Plus size={15}/> Add entry
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function EntryDetailModal({ entry, bucket, income, close, onDelete }) {
  const Icon = bucket.Icon;
  const share = income > 0 ? ((entry.amount / income) * 100).toFixed(1) : '0.0';
  const payment = PAYMENT_METHODS.find(method => method.value === entry.payment_method);
  const PaymentIcon = payment?.Icon || Wallet;

  useEffect(() => {
    const onKeyDown = event => { if (event.key === 'Escape') close(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [close]);

  return createPortal(
    <div className="modal-bg" onMouseDown={close}>
      <div className="modal modal-pop receipt-modal" role="dialog" aria-modal="true" aria-label="Transaction snapshot" onMouseDown={event => event.stopPropagation()}>
        <div className="modal-head">
          <div className={`bucket-icon ${bucket.tint}`}><Icon size={19}/></div>
          <div>
            <h3>Transaction snapshot</h3>
            <small>{bucket.name}</small>
          </div>
          <button className="close" aria-label="Close transaction details" onClick={close}><X/></button>
        </div>

        <div className="receipt-amount">
          <span className={entry.direction === 'remove' ? 'receipt-pill removed' : 'receipt-pill added'}>
            <ReceiptText size={13}/> {entry.direction === 'remove' ? 'Entry removed' : 'Entry added'}
          </span>
          <strong>{money(entry.amount)}</strong>
          <p>{entry.title}</p>
        </div>

        <div className="receipt-grid">
          <div>
            <small>Date</small>
            <b>{new Date(entry.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</b>
          </div>
          <div>
            <small>Share of pocket money</small>
            <b>{share}%</b>
          </div>
          <div>
            <small>Bucket</small>
            <b>{bucket.name}</b>
          </div>
          <div>
            <small>Method of transaction</small>
            <b className="receipt-method"><PaymentIcon size={14}/>{entry.payment_method || 'Not specified'}</b>
          </div>
        </div>

        {entry.note?.trim() && (
          <section className="receipt-note">
            <small>Note</small>
            <p>{entry.note}</p>
          </section>
        )}

        <div className="modal-actions">
          <button type="button" className="cancel" onClick={close}>Close</button>
          <button
            type="button"
            className="danger-btn"
            onClick={() => { onDelete(entry.id); close(); }}
          >
            <Trash2 size={14}/> Delete entry
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function EditCategoryModal({ category, buckets, month, close, onSave }) {
  const [draft, setDraft] = useState(() => buckets.map(bucket => ({ id: bucket.id, name: bucket.name, percentage: String(bucket.pct) })));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = event => { if (event.key === 'Escape' && !saving) close(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [close, saving]);

  const names = draft.map(item => item.name.trim().replace(/\s+/g, ' ').toLocaleLowerCase());
  const namesValid = draft.every(item => item.name.trim().length > 0 && item.name.trim().length <= 40)
    && new Set(names).size === names.length;
  const percentagesValid = draft.every(item => {
    const value = item.percentage.trim();
    return value !== '' && Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 100
      && /^\d{1,3}(?:\.\d{1,2})?$/.test(value);
  });
  const total = percentagesValid ? draft.reduce((sum, item) => sum + Number(item.percentage), 0) : NaN;
  const difference = percentagesValid ? Math.round((100 - total) * 100) / 100 : null;
  const allocationValid = percentagesValid && Math.abs(difference) < 0.000001;
  const canSave = namesValid && allocationValid && !saving;
  const update = (id, field, value) => setDraft(current => current.map(item => item.id === id ? { ...item, [field]: value } : item));

  async function submit(event) {
    event.preventDefault();
    if (!canSave) return;
    setError('');
    setSaving(true);
    const payload = {};
    draft.forEach(item => {
      payload[`${item.id}_name`] = item.name.trim().replace(/\s+/g, ' ');
      payload[`${item.id}_percentage`] = Number(item.percentage);
    });
    try {
      await onSave(month, payload);
      close();
    } catch (saveError) {
      setError(saveError.message || 'Unable to save this month’s category configuration.');
    } finally {
      setSaving(false);
    }
  }

  return createPortal(
    <div className="modal-bg" onMouseDown={event => { if (!saving) close(); }}>
      <div className="modal modal-pop category-editor-modal" role="dialog" aria-modal="true" aria-labelledby="category-editor-title" onMouseDown={event => event.stopPropagation()}>
        <div className="modal-head">
          <div className={`bucket-icon ${category.tint}`}><category.Icon size={19}/></div>
          <div><h3 id="category-editor-title">Edit monthly categories</h3><small>{monthName(month)} · {category.name}</small></div>
          <button className="close" type="button" aria-label="Close category editor" onClick={close} disabled={saving}><X/></button>
        </div>
        <form onSubmit={submit}>
          <p className="category-editor-copy">Edit category names and the complete allocation split for this month. Other months stay unchanged.</p>
          <div className="category-editor-total">
            <span>Allocation total</span>
            <b className={allocationValid ? 'valid' : 'invalid'}>{Number.isFinite(total) ? `${total.toFixed(2)}%` : '—'}</b>
          </div>
          {percentagesValid && !allocationValid && <p className="category-editor-difference" role="status">
            {difference > 0 ? `${difference.toFixed(2)}% remains to allocate.` : `${Math.abs(difference).toFixed(2)}% over the 100% limit.`}
          </p>}
          <div className="category-editor-list">
            {draft.map(item => {
              const itemBucket = buckets.find(bucket => bucket.id === item.id);
              const ItemIcon = itemBucket.Icon;
              return <div className="category-editor-row" key={item.id}>
                <span className={`category-editor-icon ${itemBucket.tint}`}><ItemIcon size={16}/></span>
                <label><span>Category name</span><input maxLength="40" value={item.name} onChange={event => update(item.id, 'name', event.target.value)} aria-label={`${itemBucket.name} category name`}/></label>
                <label className="category-editor-percentage"><span>Allocation</span><div><input type="number" min="0" max="100" step="0.01" value={item.percentage} onChange={event => update(item.id, 'percentage', event.target.value)} aria-label={`${itemBucket.name} allocation percentage`}/><b>%</b></div></label>
              </div>;
            })}
          </div>
          {!namesValid && <p className="error" role="alert">Names must be non-empty, at most 40 characters, and unique ignoring case and extra spaces.</p>}
          {percentagesValid === false && <p className="error" role="alert">Enter percentages from 0 to 100 with up to two decimal places.</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button type="button" className="cancel" onClick={close} disabled={saving}>Cancel</button>
            <button type="submit" className="primary" disabled={!canSave}>{saving ? 'Saving…' : 'Save changes'} <ArrowUpRight size={15}/></button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

const CATEGORY_COLORS = ['#EF3B3A', '#22C55E', '#F59E0B', '#60A5FA', '#C084FC', '#2DD4BF', '#F472B6', '#A3E635', '#FB923C', '#818CF8'];
const ANALYTICS_PAYMENT_METHODS = [{ name: 'Cash', color: '#EF3B3A' }, { name: 'UPI', color: '#22C55E' }, { name: 'Card Payment', color: '#F59E0B' }, { name: 'Net Banking', color: '#60A5FA' }];
const analyticsTooltipStyle = { background: '#0E0E11', border: '1px solid rgba(255,255,255,.12)', borderRadius: 12, color: '#fff', boxShadow: '0 18px 44px rgba(0,0,0,.72)' };
const signedAmount = entry => entry.direction === 'remove' ? -entry.amount : entry.amount;
const dateText = key => new Date(`${key}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const tickDate = key => new Date(`${key}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const analyticsRange = (selection, entries) => {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const current = monthKey(now);
  if (selection === 'this-month') return { start: `${current}-01`, end: today };
  if (selection === 'last-month') {
    const startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endDate = new Date(now.getFullYear(), now.getMonth(), 0);
    const fmt = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    return { start: fmt(startDate), end: fmt(endDate) };
  }
  if (/^last-[236]$/.test(selection)) {
    const startDate = new Date(now.getFullYear(), now.getMonth() - (Number(selection.slice(5)) - 1), 1);
    return { start: `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}-01`, end: today };
  }
  if (/^year-\d{4}$/.test(selection)) {
    const year = Number(selection.slice(5));
    return { start: `${year}-01-01`, end: year === now.getFullYear() ? today : `${year}-12-31` };
  }
  const dates = entries.map(entry => String(entry.date).slice(0, 10)).filter(date => /^\d{4}-\d{2}-\d{2}$/.test(date)).sort();
  return dates.length ? { start: dates[0], end: dates[dates.length - 1] } : { start: `${current}-01`, end: today };
};
const dateTimeline = ({ start, end }) => {
  const result = [];
  const cursor = new Date(`${start}T12:00:00`);
  const last = new Date(`${end}T12:00:00`);
  while (cursor <= last) {
    result.push(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`);
    cursor.setDate(cursor.getDate() + 1);
  }
  return result;
};
function buildAnalyticsCharts(range, entries, categoryHistory) {
  const dates = dateTimeline(range);
  const visible = entries.filter(entry => {
    const date = String(entry.date).slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= range.start && date <= range.end;
  });
  const fallback = { expense: 'Expense', savings: 'Savings', investment: 'Investment', emergency: 'Emergency' };
  const seriesMap = new Map();
  const incomeByMonth = new Map();
  const paymentTotals = Object.fromEntries(ANALYTICS_PAYMENT_METHODS.map(method => [method.name, 0]));
  visible.forEach(entry => {
    const month = String(entry.date).slice(0, 7);
    if (entry.bucket === 'income') return;
    if (!fallback[entry.bucket]) return;
    const label = (categoryHistory[month] || {})[`${entry.bucket}_name`] || fallback[entry.bucket] || entry.bucket;
    const key = `${entry.bucket}\u0000${label}`;
    if (!seriesMap.has(key)) seriesMap.set(key, { key, dataKey: `category_${seriesMap.size}`, label, color: CATEGORY_COLORS[seriesMap.size % CATEGORY_COLORS.length] });
  });
  const categories = [...seriesMap.values()];
  const rows = dates.map(date => ({ date }));
  rows.forEach(row => {
    categories.forEach(series => { row[series.dataKey] = 0; });
    ANALYTICS_PAYMENT_METHODS.forEach(method => { row[`payment_${method.name}`] = 0; });
  });
  const rowByDate = new Map(rows.map(row => [row.date, row]));
  visible.forEach(entry => {
    const date = String(entry.date).slice(0, 10);
    const row = rowByDate.get(date);
    if (!row) return;
    const method = ANALYTICS_PAYMENT_METHODS.find(item => item.name === entry.payment_method);
    if (method) {
      row[`payment_${method.name}`] += signedAmount(entry);
      paymentTotals[method.name] += signedAmount(entry);
    }
    if (entry.bucket === 'income') {
      const month = date.slice(0, 7);
      const income = incomeByMonth.get(month) || { value: 0 };
      income.value += signedAmount(entry);
      incomeByMonth.set(month, income);
      return;
    }
    if (fallback[entry.bucket]) {
      const label = (categoryHistory[date.slice(0, 7)] || {})[`${entry.bucket}_name`] || fallback[entry.bucket] || entry.bucket;
      const series = seriesMap.get(`${entry.bucket}\u0000${label}`);
      row[series.dataKey] = (row[series.dataKey] || 0) + signedAmount(entry);
    }
  });
  const months = [...new Set(dates.map(date => date.slice(0, 7)))];
  const incomeRows = months.map(month => ({ month, label: monthLabel(month), income: incomeByMonth.has(month) ? Math.max(0, incomeByMonth.get(month).value) : null }));
  const paymentBreakdown = ANALYTICS_PAYMENT_METHODS
    .map(method => ({ name: method.name, color: method.color, value: Math.max(0, paymentTotals[method.name] || 0) }))
    .filter(item => item.value > 0);
  return { rows, categories, incomeRows, paymentBreakdown, hasTransactions: visible.length > 0 };
}

function DatePartDropdown({ label, value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const outside = event => { if (!root.current?.contains(event.target)) setOpen(false); };
    const escape = event => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);
  return <div className="date-part" ref={root}>
    <button type="button" className="date-part-trigger" aria-label={`${label}: ${options.find(option => String(option.value) === String(value))?.label || value}`} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(current => !current)}>
      <span>{options.find(option => String(option.value) === String(value))?.label || value}</span><ChevronDown size={13} aria-hidden="true"/>
    </button>
    {open && <div className="date-part-menu" role="listbox" aria-label={label}>
      {options.map(option => <button type="button" role="option" aria-selected={String(option.value) === String(value)} key={option.value} onClick={() => { onChange(option.value); setOpen(false); }}>{option.label}</button>)}
    </div>}
  </div>;
}

function Overview({ data, buckets, month, onMonthChange, onSetIncome, open, onEditCategory, del, busy, error, user }) {
  const selectedYear = Number(month.slice(0, 4));
  const selectedMonthValue = month.slice(5, 7);
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonthValue = String(today.getMonth() + 1).padStart(2, '0');
  const years = Array.from({ length: currentYear - 1899 }, (_, index) => currentYear - index);
  const income = Number(data.income[month] || 0);
  const currentTotals = totals(data.entries, month);
  const targets = allocationTargets(income, buckets);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(income));
  const [savingIncome, setSavingIncome] = useState(false);
  const [inspectBucket, setInspectBucket] = useState(null);
  const [inspectEntry, setInspectEntry] = useState(null);
  const [fromMonth, setFromMonth] = useState(currentMonth);
  const [toMonth, setToMonth] = useState(currentMonth);
  const [rangeError, setRangeError] = useState('');
  const [categoryHistory, setCategoryHistory] = useState({});
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    if (!editing) setValue(String(income));
  }, [income, month, editing]);

  const entryYears = useMemo(() => {
    const values = new Set([new Date().getFullYear(), ...data.entries.map(entry => Number(String(entry.date).slice(0, 4))).filter(Number.isFinite)]);
    return [...values].sort((a, b) => b - a);
  }, [data.entries]);

  useEffect(() => {
    if (!entryYears.length) return undefined;
    let active = true;
    setHistoryLoading(true);
    api.monthlyCategoryHistory(Math.min(...entryYears), Math.max(...entryYears)).then(rows => {
      if (active) setCategoryHistory(Object.fromEntries(rows.map(row => [`${row.year}-${String(row.month).padStart(2, '0')}`, row])));
    }).catch(() => {}).finally(() => { if (active) setHistoryLoading(false); });
    return () => { active = false; };
  }, [entryYears]);

  const range = useMemo(() => ({ start: `${fromMonth}-01`, end: `${toMonth}-31` }), [fromMonth, toMonth]);
  const charts = useMemo(() => buildAnalyticsCharts(range, data.entries, categoryHistory), [range, data.entries, categoryHistory]);
  const dayInterval = Math.max(0, Math.ceil(charts.rows.length / 10) - 1);
  const axisTick = { fill: '#8e8e98', fontSize: 11 };
  const amountTick = val => val >= 1000 ? `₹${(val / 1000).toLocaleString('en-IN')}k` : `₹${val}`;
  const grid = <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="rgba(255,255,255,.07)"/>;
  const totalPayments = charts.paymentBreakdown.reduce((sum, item) => sum + item.value, 0);
  const recordedIncomeRows = charts.incomeRows.filter(row => row.income !== null);
  const latestIncomePoint = recordedIncomeRows.length ? recordedIncomeRows[recordedIncomeRows.length - 1] : null;
  const totalTrackedActivity = charts.categories.reduce((sum, series) => (
    sum + charts.rows.reduce((rowSum, row) => rowSum + (Number(row[series.dataKey]) || 0), 0)
  ), 0);

  const monthEntries = data.entries
    .filter(entry => {
      const date = String(entry.date).slice(0, 10);
      return /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= range.start && date <= range.end;
    })
    .slice()
    .sort((a, b) => new Date(b.date) - new Date(a.date) || Number(b.id) - Number(a.id));
  const allocatedTotal = buckets.reduce((sum, bucket) => sum + Math.max(0, currentTotals[bucket.id]), 0);
  const firstName = user?.name?.split(' ')[0] || 'there';

  return <div className="content">
    <div className="welcome">
      <div>
        <span className="eyebrow-pill"><i className="eyebrow-dot" aria-hidden="true"/> YOUR FINANCIAL SNAPSHOT</span>
        <h1>Welcome, <em>{firstName}</em></h1>
        <p>A clear view of where your pocket money goes — and how every rupee builds your future.</p>
      </div>
      <div className="month-anchor">
        <div className="range-selector">
          {[['From', fromMonth, setFromMonth], ['To', toMonth, setToMonth]].map(([label, selected, setter]) => <div className="range-endpoint" key={label}>
            <span>{label}</span><div className="month-selector">
              <DatePartDropdown label={`${label} month`} value={selected.slice(5, 7)} options={monthOptions.map(option => ({ value: option.value, label: option.label }))} onChange={value => { const next = `${selected.slice(0, 4)}-${value}`; if (label === 'From' && next > toMonth) setRangeError('From month must be on or before To month.'); else { setter(next); setRangeError(''); } }}/>
              <DatePartDropdown label={`${label} year`} value={selected.slice(0, 4)} options={years.map(year => ({ value: String(year), label: String(year) }))} onChange={value => { const next = `${value}-${selected.slice(5, 7)}`; if (label === 'From' && next > toMonth) setRangeError('From month must be on or before To month.'); else { setter(next); setRangeError(''); } }}/>
            </div>
          </div>)}
        </div>
      </div>
    </div>

    {error && <p className="error" role="alert">{error}</p>}
    {rangeError && <p className="error" role="alert">{rangeError}</p>}

    <section className="income-card spotlight-card"><div>
      <span className="income-label"><Wallet size={16}/> MONTHLY INCOME</span>
      {editing ? <div className="income-edit">₹<input type="number" min="0" value={value} onChange={event => setValue(event.target.value)}/><button disabled={savingIncome} onClick={async () => { setSavingIncome(true); const saved = await onSetIncome(Math.max(0, Number(value) || 0), month); setSavingIncome(false); if (saved) setEditing(false); }}><Check size={16}/></button><button onClick={() => setEditing(false)}><X size={16}/></button></div> : <div className="income-number"><AnimatedValue value={income} format={money}/> <button onClick={() => { setValue(String(income)); setEditing(true); }}>Edit income <ArrowUpRight size={13}/></button></div>}
      <p>Your income is the starting point for this month's pocket money plan.</p>
    </div><div className="income-stats"><div><small>Allocated so far</small><b><AnimatedValue value={allocatedTotal} format={money}/></b></div></div><span className="rupee-art">$</span></section>

    <div className="section-title"><div><small>YOUR PERSONAL ALLOCATION PLAN</small><h2>Your monthly buckets</h2><p>Recommended amounts based on your income. Click any card to inspect details or log an entry.</p></div></div>
    <div className="bucket-grid">{buckets.map(bucket => <BucketCard key={bucket.id} bucket={bucket} income={income} target={Number(targets[bucket.id] || 0)} total={currentTotals[bucket.id]} add={open} onEdit={onEditCategory} onInspect={setInspectBucket}/>)}</div>

    <section className="dashboard-analytics-section" aria-label="Dashboard analytics">
      <div className="section-title dashboard-analytics-head">
        <div>
          <small>FINANCIAL OVERVIEW</small>
          <h2>Analytics &amp; Cashflow</h2>
          <p>Track where your money goes alongside payment methods and monthly income trends.</p>
        </div>
      </div>

      <div className="dashboard-analytics-grid">
        <article className="chart-card spotlight-card dashboard-main-chart">
          <div className="chart-head">
            <div>
              <small>PRIMARY SPENDING &amp; ALLOCATION</small>
              <h2>Where your money goes</h2>
              <p>Tracked category amounts across the selected duration.</p>
            </div>
            <div className="chart-head-tags">
              {totalTrackedActivity > 0 && <span className="chart-tag chart-tag-accent">{money(totalTrackedActivity)} tracked</span>}
              <span className="chart-tag">INR · ₹</span>
            </div>
          </div>
          <div className="chart dashboard-primary-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart key={`${range.start}-${range.end}`} data={charts.rows} margin={{ top: 14, right: 18, left: 4, bottom: 4 }}>
                <defs>
                  <filter id="dashCurveGlow" x="-10%" y="-20%" width="120%" height="140%">
                    <feDropShadow dx="0" dy="0" stdDeviation="3.5" floodColor="#EF3B3A" floodOpacity="0.45"/>
                  </filter>
                  {charts.categories.map((series, index) => (
                    <linearGradient key={series.dataKey} id={`dashCatFill_${index}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={series.color} stopOpacity={index === 0 ? 0.36 : 0.14}/>
                      <stop offset="65%" stopColor={series.color} stopOpacity={index === 0 ? 0.1 : 0.03}/>
                      <stop offset="100%" stopColor={series.color} stopOpacity="0"/>
                    </linearGradient>
                  ))}
                </defs>
                {grid}
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={axisTick} tickFormatter={tickDate} interval={dayInterval} minTickGap={20}/>
                <YAxis axisLine={false} tickLine={false} tick={axisTick} tickFormatter={amountTick} width={60}/>
                <Tooltip labelFormatter={dateText} formatter={(val, name) => [money(val), name]} contentStyle={analyticsTooltipStyle} cursor={{ stroke: 'rgba(239, 59, 58, .45)', strokeDasharray: '3 3' }}/>
                <Legend iconType="circle" wrapperStyle={{ color: '#a1a1aa', fontSize: 12, paddingTop: 14 }}/>
                {charts.categories.map((series, index) => (
                  <Area
                    key={series.dataKey}
                    isAnimationActive={false}
                    type="monotone"
                    dataKey={series.dataKey}
                    name={series.label}
                    stroke={series.color}
                    fill={`url(#dashCatFill_${index})`}
                    strokeWidth={index === 0 ? 2.8 : 2.1}
                    style={index === 0 ? { filter: 'url(#dashCurveGlow)' } : undefined}
                    dot={index === 0 && charts.rows.length <= 45 ? { r: 2.5, fill: '#09090b', stroke: series.color, strokeWidth: 1.8 } : false}
                    activeDot={{ r: 5.5, fill: series.color, stroke: '#ffffff', strokeWidth: 1.5 }}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
          {!charts.categories.length && <p className="analytics-empty">{historyLoading ? 'Loading historical category names…' : 'No category transactions in this duration.'}</p>}
        </article>

        <div className="dashboard-side-stack">
          <article className="chart-card spotlight-card dashboard-side-card dashboard-pie-card">
            <div className="chart-head">
              <div>
                <small>PAYMENT BREAKDOWN</small>
                <h2>Method of transaction</h2>
              </div>
              <span className="chart-tag">Share</span>
            </div>
            {charts.paymentBreakdown.length ? (
              <div className="pie-layout">
                <div className="pie-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        isAnimationActive={false}
                        data={charts.paymentBreakdown}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius="56%"
                        outerRadius="86%"
                        paddingAngle={3}
                        stroke="rgba(9,9,11,.85)"
                        strokeWidth={2}
                      >
                        {charts.paymentBreakdown.map(entry => <Cell key={entry.name} fill={entry.color}/>)}
                      </Pie>
                      <Tooltip formatter={(val, name) => [`${money(val)} (${totalPayments ? Math.round((val / totalPayments) * 100) : 0}%)`, name]} contentStyle={analyticsTooltipStyle}/>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pie-center">
                    <small>Total</small>
                    <strong>{amountTick(totalPayments)}</strong>
                  </div>
                </div>
                <ul className="pie-legend">
                  {charts.paymentBreakdown.map(item => (
                    <li key={item.name}>
                      <span className="pie-dot" style={{ background: item.color }}/>
                      <span className="pie-name">{item.name}</span>
                      <b>{totalPayments ? `${Math.round((item.value / totalPayments) * 100)}%` : '0%'}</b>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="analytics-empty side-empty">No payment method activity recorded in this duration.</p>
            )}
          </article>

          <article className="chart-card spotlight-card dashboard-side-card dashboard-income-card">
            <div className="chart-head">
              <div>
                <small>INCOME TREND</small>
                <h2>Monthly income</h2>
              </div>
              <span className="chart-tag">{latestIncomePoint ? money(latestIncomePoint.income) : 'INR · ₹'}</span>
            </div>
            <div className="chart mini-chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart key={`${range.start}-${range.end}`} data={charts.incomeRows} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashboardIncomeFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#EF3B3A" stopOpacity=".34"/>
                      <stop offset="100%" stopColor="#EF3B3A" stopOpacity="0"/>
                    </linearGradient>
                  </defs>
                  {grid}
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#8e8e98', fontSize: 10 }} interval="preserveStartEnd" minTickGap={18}/>
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#8e8e98', fontSize: 10 }} tickFormatter={amountTick} width={50}/>
                  <Tooltip labelFormatter={(_, payload) => payload?.[0]?.payload?.month ? monthLabel(payload[0].payload.month) : ''} formatter={val => [money(val), 'Income']} contentStyle={analyticsTooltipStyle}/>
                  <Area isAnimationActive={false} type="monotone" dataKey="income" name="Income" stroke="#EF3B3A" fill="url(#dashboardIncomeFill)" strokeWidth={2.4} connectNulls={false} dot={{ r: 3, fill: '#EF3B3A' }} activeDot={{ r: 5, fill: '#FF5B5A', stroke: '#09090b', strokeWidth: 2 }}/>
                </AreaChart>
              </ResponsiveContainer>
            </div>
            {!charts.incomeRows.some(row => row.income !== null) && <p className="analytics-empty side-empty">No saved income records in this duration.</p>}
          </article>
        </div>
      </div>
    </section>

    <VaultoAI startMonth={fromMonth} endMonth={toMonth}/>

    <section className="activity-panel spotlight-card">
      <div className="activity-heading">
        <span className="activity-heading-icon"><ReceiptText size={18}/></span>
        <div><h2>Your Activities</h2></div>
      </div>
      <div className="activity-list">{busy ? <div className="empty">Loading your financial records…</div> : monthEntries.length ? monthEntries.map(entry => {
      const bucket = buckets.find(item => item.id === entry.bucket)
        || (entry.bucket === 'income' ? { id: 'income', name: 'Income', tint: 'mint', Icon: Wallet } : null);
      if (!bucket) return null;
      const Icon = bucket.Icon;
      return <div
        className="activity-row"
        key={entry.id}
        onClick={() => setInspectEntry({ entry, bucket })}
        role="button"
        tabIndex={0}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setInspectEntry({ entry, bucket });
          }
        }}
      >
        <span className={`activity-icon entry-icon ${bucket.tint}`}><Icon size={17}/></span>
        <div className="activity-name">
          <b>{entry.title}</b>
          {entry.note && <small className="activity-note">{entry.note}</small>}
        </div>
        <span className="activity-meta">{bucket.name} · {new Date(entry.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
        <strong className="activity-amount">{money(entry.amount)}</strong>
        <span className={entry.direction === 'remove' ? 'activity-status removed' : 'activity-status added'}>{entry.direction === 'remove' ? 'Entry removed' : 'Entry added'}</span>
        <button onClick={event => { event.stopPropagation(); del(entry.id); }} title="Delete entry" aria-label={`Delete ${entry.title}`}><Trash2 size={15}/></button>
      </div>;
    }) : <div className="empty">No activities found for this date range.</div>}</div>
    </section>
    <p className="disclaimer"><ShieldCheck size={14}/> Planning guideline, not financial advice. {buckets.find(bucket => bucket.id === 'investment')?.name} values show contributions only — not market returns.</p>

    {inspectBucket && (
      <BucketInspectorModal
        bucket={inspectBucket}
        target={Number(targets[inspectBucket.id] || 0)}
        total={currentTotals[inspectBucket.id]}
        entries={monthEntries.filter(entry => entry.bucket === inspectBucket.id)}
        close={() => setInspectBucket(null)}
        onAction={open}
        onDelete={del}
      />
    )}
    {inspectEntry && (
      <EntryDetailModal
        entry={inspectEntry.entry}
        bucket={inspectEntry.bucket}
        income={income}
        close={() => setInspectEntry(null)}
        onDelete={del}
      />
    )}
  </div>;
}

function Analytics({ data, buckets }) {
  const [duration, setDuration] = useState('last-6');
  const [chartMotionDisabled, setChartMotionDisabled] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [visibleCharts, setVisibleCharts] = useState(() => new Set());
  const [categoryHistory, setCategoryHistory] = useState({});
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const range = useMemo(() => analyticsRange(duration, data.entries), [duration, data.entries]);
  const years = useMemo(() => {
    const values = new Set([new Date().getFullYear(), ...data.entries.map(entry => Number(String(entry.date).slice(0, 4))).filter(Number.isFinite)]);
    return [...values].sort((a, b) => b - a);
  }, [data.entries]);
  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotionPreference = () => setChartMotionDisabled(motionPreference.matches);
    motionPreference.addEventListener?.('change', updateMotionPreference);
    return () => motionPreference.removeEventListener?.('change', updateMotionPreference);
  }, []);
  useEffect(() => {
    const cards = [...document.querySelectorAll('.analytics-page .chart-card')];
    const triggers = cards.map((card, index) => ScrollTrigger.create({
      trigger: card,
      start: 'top 90%',
      once: true,
      onEnter: () => setVisibleCharts(previous => previous.has(index) ? previous : new Set([...previous, index])),
    }));
    return () => triggers.forEach(trigger => trigger.kill());
  }, []);
  useEffect(() => {
    if (!years.length) return undefined;
    let active = true;
    setHistoryLoading(true);
    setHistoryError('');
    api.monthlyCategoryHistory(Math.min(...years), Math.max(...years)).then(rows => {
      if (active) setCategoryHistory(Object.fromEntries(rows.map(row => [`${row.year}-${String(row.month).padStart(2, '0')}`, row])));
    }).catch(error => { if (active) setHistoryError(error.message || 'Unable to load historical category labels.'); })
      .finally(() => { if (active) setHistoryLoading(false); });
    return () => { active = false; };
  }, [years]);
  const charts = useMemo(() => buildAnalyticsCharts(range, data.entries, categoryHistory), [range, data.entries, categoryHistory]);
  const yearsDescending = [...years].sort((a, b) => b - a);
  const dayInterval = Math.max(0, Math.ceil(charts.rows.length / 12) - 1);
  const axisTick = { fill: '#8e8e98', fontSize: 11 };
  const amountTick = value => value >= 1000 ? `₹${(value / 1000).toLocaleString('en-IN')}k` : `₹${value}`;
  const grid = <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="rgba(255,255,255,.07)"/>;
  const durationSelector = <label className="analytics-duration"><CalendarDays size={15}/><span className="sr-only">Analytics duration</span><select value={duration} onChange={event => setDuration(event.target.value)}><option value="all">All</option><option value="this-month">This month</option><option value="last-month">Last month</option><option value="last-2">Last 2 months</option><option value="last-3">Last 3 months</option><option value="last-6">Last 6 months</option>{yearsDescending.map(year => <option key={year} value={`year-${year}`}>{year}</option>)}</select><ChevronDown size={14}/></label>;
  return <div className="content analytics-page">
    <div className="welcome"><div><span className="eyebrow-pill"><i className="eyebrow-dot" aria-hidden="true"/> YOUR MONEY, OVER TIME</span><h1>Financial <em>analytics.</em></h1><p>Explore your actual income and transaction activity.</p></div>{durationSelector}</div>
    {historyError && <p className="error" role="alert">{historyError}</p>}
    <section className="chart-card spotlight-card"><div className="chart-head"><div><small>DAILY CATEGORY ACTIVITY</small><h2>Where your money goes</h2><p>Actual tracked amounts over the selected duration.</p></div><span className="chart-tag">INR · ₹</span></div>
      <div className="chart analytics-chart"><ResponsiveContainer width="100%" height="100%"><LineChart key={`${range.start}-${range.end}`} data={charts.rows} margin={{ top: 12, right: 18, left: 4, bottom: 4 }}>{grid}<XAxis dataKey="date" axisLine={false} tickLine={false} tick={axisTick} tickFormatter={tickDate} interval={dayInterval} minTickGap={20}/><YAxis axisLine={false} tickLine={false} tick={axisTick} tickFormatter={amountTick} width={64}/><Tooltip labelFormatter={dateText} formatter={(value, name) => [money(value), name]} contentStyle={analyticsTooltipStyle}/><Legend iconType="circle" wrapperStyle={{ color: '#a1a1aa', fontSize: 12, paddingTop: 16 }}/>{charts.categories.map(series => <Line {...(!chartMotionDisabled && visibleCharts.has(0) ? { isAnimationActive: true, animationDuration: 680, animationEasing: 'ease-out' } : { isAnimationActive: false })} key={series.dataKey} type="linear" dataKey={series.dataKey} name={series.label} stroke={series.color} strokeWidth={2.2} dot={false} activeDot={{ r: 5 }}/>)}</LineChart></ResponsiveContainer></div>
      {!charts.categories.length && <p className="analytics-empty">{historyLoading ? 'Loading historical category names…' : 'No category transactions in this duration.'}</p>}
    </section>
    <section className="chart-card spotlight-card"><div className="chart-head"><div><small>MONTHLY TOTALS</small><h2>Your monthly income</h2><p>Total income over the selected duration.</p></div><span className="chart-tag">INR · ₹</span></div>
      <div className="chart analytics-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart key={`${range.start}-${range.end}`} data={charts.incomeRows} margin={{ top: 12, right: 18, left: 4, bottom: 4 }}><defs><linearGradient id="analyticsIncomeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#EF3B3A" stopOpacity=".3"/><stop offset="100%" stopColor="#EF3B3A" stopOpacity="0"/></linearGradient></defs>{grid}<XAxis dataKey="label" axisLine={false} tickLine={false} tick={axisTick} interval="preserveStartEnd" minTickGap={24}/><YAxis axisLine={false} tickLine={false} tick={axisTick} tickFormatter={amountTick} width={64}/><Tooltip labelFormatter={(_, payload) => payload?.[0]?.payload?.month ? monthLabel(payload[0].payload.month) : ''} formatter={value => [money(value), 'Income']} contentStyle={analyticsTooltipStyle}/><Legend iconType="circle" wrapperStyle={{ color: '#a1a1aa', fontSize: 12, paddingTop: 16 }}/><Area {...(!chartMotionDisabled && visibleCharts.has(1) ? { isAnimationActive: true, animationDuration: 680, animationEasing: 'ease-out' } : { isAnimationActive: false })} type="linear" dataKey="income" name="Income" stroke="#EF3B3A" fill="url(#analyticsIncomeFill)" strokeWidth={2.8} connectNulls={false} dot={{ r: 4, fill: '#EF3B3A' }} activeDot={{ r: 6, fill: '#FF5B5A', stroke: '#09090b', strokeWidth: 2 }}/></AreaChart></ResponsiveContainer></div>
      {!charts.incomeRows.some(row => row.income !== null) && <p className="analytics-empty">No saved income records in this duration.</p>}
    </section>
    <section className="chart-card spotlight-card"><div className="chart-head"><div><small>DAILY PAYMENT ACTIVITY</small><h2>How you paid</h2><p>Amount by transaction method over the selected duration.</p></div><span className="chart-tag">INR · ₹</span></div>
      <div className="chart analytics-chart"><ResponsiveContainer width="100%" height="100%"><LineChart key={`${range.start}-${range.end}`} data={charts.rows} margin={{ top: 12, right: 18, left: 4, bottom: 4 }}>{grid}<XAxis dataKey="date" axisLine={false} tickLine={false} tick={axisTick} tickFormatter={tickDate} interval={dayInterval} minTickGap={20}/><YAxis axisLine={false} tickLine={false} tick={axisTick} tickFormatter={amountTick} width={64}/><Tooltip labelFormatter={dateText} formatter={(value, name) => [money(value), name]} contentStyle={analyticsTooltipStyle}/><Legend iconType="circle" wrapperStyle={{ color: '#a1a1aa', fontSize: 12, paddingTop: 16 }}/>{ANALYTICS_PAYMENT_METHODS.map(method => <Line {...(!chartMotionDisabled && visibleCharts.has(2) ? { isAnimationActive: true, animationDuration: 680, animationEasing: 'ease-out' } : { isAnimationActive: false })} key={method.name} type="linear" dataKey={`payment_${method.name}`} name={method.name} stroke={method.color} strokeWidth={2.2} dot={false} activeDot={{ r: 5 }}/>)}</LineChart></ResponsiveContainer></div>
      {!charts.hasTransactions && <p className="analytics-empty">No transactions in this duration. Payment methods show zero activity.</p>}
    </section>
    <p className="disclaimer">Analytics show recorded transactions. Investment values represent contributions, not market returns.</p>
  </div>;
}
export default function App() {
  useCardSpotlight();
  const lenis = useLenis();

  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [data, setData] = useState({ income: {}, entries: [], targets: {} });
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [page, setPage] = useState('overview');
  const [modal, setModal] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);
  const [menu, setMenu] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const monthRequestRef = useRef(0);
  const buckets = useMemo(() => getBuckets(settings), [settings]);

  const showToast = useCallback((title, subtitle = '', tone = 'success') => {
    setToast({ title, subtitle, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => () => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
  }, []);

  async function loadFinancialData() {
    setBusy(true);
    setError('');
    try {
      const [summary, records] = await Promise.all([api.summary(currentMonth), api.transactions()]);
      const entries = records.map(record => {
        const date = record.transaction_date;
        return { id: record.id, bucket: record.category, direction: record.direction, amount: Number(record.amount), title: record.description, note: record.note || '', payment_method: record.payment_method ?? null, date, month: String(date).slice(0, 7) };
      });
      const income = {};
      for (const record of records) {
        if (record.category === 'income') {
          const month = String(record.transaction_date).slice(0, 7);
          income[month] = (income[month] || 0) + (record.direction === 'remove' ? -Number(record.amount) : Number(record.amount));
        }
      }
      for (const month of Object.keys(income)) income[month] = Math.max(0, income[month]);
      income[currentMonth] = Number(summary.income) || 0;
      setData({ income, entries, targets: summary.allocation_targets });
    } catch (requestError) {
      setError(requestError.message || 'Unable to load your financial data.');
    } finally {
      setBusy(false);
    }
  }

  async function loadMonthSettings(month) {
    setError('');
    const savedSettings = await api.monthlyCategorySettings(month);
    setSettings(savedSettings);
    setSettingsLoaded(true);
    return savedSettings;
  }

  async function loadSettings() {
    await loadMonthSettings(selectedMonth);
    await loadFinancialData();
  }

  useEffect(() => {
    let active = true;
    const token = getToken();
    if (!token) { setAuthChecked(true); return () => { active = false; }; }
    api.me().then(async currentUser => {
      if (!active) return;
      setUser(currentUser);
      try {
        const savedSettings = await api.monthlyCategorySettings(selectedMonth);
        if (!active) return;
        setSettings(savedSettings);
        setSettingsLoaded(true);
        await loadFinancialData();
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load your monthly category configuration.');
      }
    }).catch(() => {
      if (active) { clearToken(); setUser(null); }
    }).finally(() => { if (active) setAuthChecked(true); });
    return () => { active = false; };
  }, []);

  async function handleAuth(currentUser) {
    setUser(currentUser);
    setError('');
    try {
      const savedSettings = await api.monthlyCategorySettings(selectedMonth);
      setSettings(savedSettings);
      setSettingsLoaded(true);
      await loadFinancialData();
      showToast(`Welcome back, ${currentUser.name.split(' ')[0]}`, 'Your pocket money dashboard is ready.', 'sparkle');
    } catch (requestError) {
      setError(requestError.message || 'Unable to load your monthly category configuration.');
    }
  }

  async function retrySettings() {
    try {
      await loadSettings();
    } catch (requestError) {
      setError(requestError.message || 'Unable to load your monthly category configuration.');
    }
  }

  async function logout() {
    clearToken();
    setUser(null);
    setSettings(DEFAULT_SETTINGS);
    setSettingsLoaded(false);
    setData({ income: {}, entries: [], targets: {} });
    setEditingCategory(null);
    setSelectedMonth(currentMonth);
    setError('');
  }

  function navigate(nextPage) {
    setPage(nextPage);
    if (lenis) lenis.scrollTo(0, { duration: 0.75 });
    else window.scrollTo({ top: 0, behavior: 'auto' });
  }

  async function selectMonth(month) {
    if (month === selectedMonth) return;
    const requestId = ++monthRequestRef.current;
    setError('');
    try {
      const savedSettings = await api.monthlyCategorySettings(month);
      if (requestId !== monthRequestRef.current) return;
      setSettings(savedSettings);
      setSelectedMonth(month);
    } catch (requestError) {
      if (requestId === monthRequestRef.current) setError(requestError.message || 'Unable to load that month’s category configuration.');
    }
  }

  async function saveMonthSettings(month, payload) {
    const savedSettings = await api.updateMonthlyCategorySettings(month, payload);
    if (month === selectedMonth) setSettings(savedSettings);
    showToast('Monthly categories saved', `${monthName(month)} configuration updated.`, 'sparkle');
    return savedSettings;
  }

  async function saveEntry(entry) {
    setError('');
    try {
      await api.createTransaction({ category: entry.bucket, direction: entry.direction, amount: entry.amount, description: entry.title, note: entry.note || null, payment_method: entry.paymentMethod, transaction_date: entry.date });
      setModal(null);
      await loadFinancialData();
      showToast(
        entry.direction === 'remove' ? 'Removal recorded' : 'Entry logged',
        `${entry.title} · ${money(entry.amount)}`,
        'sparkle',
      );
    } catch (requestError) {
      setError(requestError.message || 'Unable to save this transaction.');
    }
  }

  async function deleteEntry(id) {
    setError('');
    try {
      await api.deleteTransaction(id);
      await loadFinancialData();
      showToast('Entry removed', 'Your monthly totals have been recalculated.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete this transaction.');
    }
  }

  async function setIncome(nextIncome, month = currentMonth) {
    const previous = Number(data.income[month] || 0);
    const difference = nextIncome - previous;
    if (!difference) return true;
    try {
      await api.createTransaction({
        category: 'income',
        direction: difference > 0 ? 'add' : 'remove',
        amount: Math.abs(difference),
        description: difference > 0 ? 'Monthly income added' : 'Monthly income adjustment',
        transaction_date: month === currentMonth ? new Date().toISOString().slice(0, 10) : `${month}-01`,
      });
      await loadFinancialData();
      showToast('Monthly income updated', `New monthly target base: ${money(nextIncome)}`, 'sparkle');
      return true;
    } catch (requestError) {
      setError(requestError.message || 'Unable to update income.');
      return false;
    }
  }

  if (!authChecked) return <div className="auth"><section className="auth-panel"><div className="auth-inner"><Brand/><p className="muted">Connecting securely to Vaulto…</p></div></section></div>;
  if (!user) return <Auth done={handleAuth}/>;
  if (!settingsLoaded) return <div className="auth"><section className="auth-panel"><div className="auth-inner"><Brand/><h2>Loading your monthly plan</h2>{error && <p className="error" role="alert">{error}</p>}<button className="primary" onClick={retrySettings}>Retry <ArrowUpRight size={15}/></button></div></section></div>;

  return <div className="app">
    <Header page={page} navigate={navigate} user={user} logout={logout} menuOpen={menu} setMenuOpen={setMenu}/>
    <main>
      {error && page !== 'overview' && <p className="error app-error" role="alert">{error}</p>}
      <div key={page} className="page-stage">
        {page === 'overview' && <Overview data={data} buckets={buckets} month={selectedMonth} onMonthChange={selectMonth} onSetIncome={setIncome} open={(bucket, mode) => setModal({ bucket, mode })} onEditCategory={setEditingCategory} del={deleteEntry} busy={busy} error={error} user={user}/>}
        {page === 'analytics' && <Analytics data={data} buckets={buckets}/>}
      </div>
    </main>
    {modal && <EntryModal bucket={modal.bucket} mode={modal.mode} month={selectedMonth} close={() => setModal(null)} save={saveEntry}/>}
    {editingCategory && <EditCategoryModal category={editingCategory} buckets={buckets} month={selectedMonth} close={() => setEditingCategory(null)} onSave={saveMonthSettings}/>}
    <ToastBanner toast={toast} onDismiss={() => setToast(null)}/>
  </div>;
}
