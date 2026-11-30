import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import {
  Activity, ArrowDownToLine, BarChart3, CalendarDays, Check, ChevronDown,
  CircleDollarSign, ClipboardList, Cloud, FileSpreadsheet, FileText, LayoutDashboard,
  LogOut, Menu, Moon, Package, Plus, Search, Settings, Shirt, ShoppingBag, Sun, Trash2,
  TrendingUp, Wallet, X, Zap
} from 'lucide-react';
import './style.css';

// Brand assets live in /public/brand (generated from the official logo; artwork is not redrawn).
const BRAND = { name: 'STREET MOB CLOTHING', tagline: 'WEAR YOUR ATTITUDE', logo: '/brand/logo-256.webp', logoLarge: '/brand/logo-512.webp', monogram: '/brand/monogram-96.png' };
const THEME_KEY = 'street-mob-theme';
function readTheme() {
  try { return localStorage.getItem(THEME_KEY) || 'dark'; } catch { return 'dark'; }
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey && !supabaseUrl.includes('YOUR_PROJECT') ? createClient(supabaseUrl, supabaseKey) : null;
const STORAGE = 'street-mob-billing-v1';
const money = n => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(n || 0));
const dateKey = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`; };
const today = dateKey(new Date());
const categories = ['T-Shirt', 'Shirt', 'Track Pant', 'Shorts', 'Other'];
const emptyProduct = { name: '', category: 'T-Shirt', price: '', sizes: 'S, M, L, XL', colors: '', active: true };

function readLocal() {
  try { return JSON.parse(localStorage.getItem(STORAGE)) || { products: [], sales: [] }; }
  catch { return { products: [], sales: [] }; }
}
function App() {
  const [data, setData] = useState(readLocal);
  const [page, setPage] = useState('billing');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [cart, setCart] = useState([]);
  const [payment, setPayment] = useState('Cash');
  const [receivedAmount, setReceivedAmount] = useState('');
  const [discount, setDiscount] = useState('');
  const [customer, setCustomer] = useState('');
  const [notice, setNotice] = useState('');
  const [productModal, setProductModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [reportFrom, setReportFrom] = useState(today);
  const [reportTo, setReportTo] = useState(today);
  const [mobileNav, setMobileNav] = useState(false);
  const [ownerEmail, setOwnerEmail] = useState('');
  const [password, setPassword] = useState('');
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(!!supabase);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState('');
  const [theme, setTheme] = useState(readTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* storage unavailable */ }
  }, [theme]);
  useEffect(() => { localStorage.setItem(STORAGE, JSON.stringify(data)); }, [data]);
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data: d }) => { setSession(d.session); setAuthLoading(false); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => listener.subscription.unsubscribe();
  }, []);
  useEffect(() => { if (supabase && session) loadCloud(); }, [session]);

  async function loadCloud() {
    setSyncing(true); setSyncError('');
    const [p, s] = await Promise.all([
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase.from('sales').select('*, sale_items(*)').order('created_at', { ascending: false })
    ]);
    if (p.error || s.error) setSyncError(p.error?.message || s.error?.message || 'Could not load cloud records.');
    else setData({ products: (p.data || []).map(row => ({ id: row.id, name: row.name, category: row.category, price: Number(row.price), sizes: row.sizes || [], colors: row.colors || [], active: row.active })), sales: (s.data || []).map(row => ({ id: row.id, billNo: row.bill_no, createdAt: row.created_at, customer: row.customer || '', payment: row.payment_method, discount: Number(row.discount || 0), total: Number(row.total), receivedAmount: Number(row.received_amount || row.total), changeDue: Number(row.change_due || 0), items: (row.sale_items || []).map(i => ({ productId: i.product_id, name: i.product_name, category: i.category, size: i.size, color: i.color, price: Number(i.unit_price), qty: Number(i.quantity), lineTotal: Number(i.line_total) })) })) });
    setSyncing(false);
  }
  async function login(e) {
    e.preventDefault(); if (!supabase) return;
    setAuthLoading(true); const { error } = await supabase.auth.signInWithPassword({ email: ownerEmail, password });
    if (error) setNotice(error.message); setAuthLoading(false);
  }
  async function logout() { if (supabase) await supabase.auth.signOut(); setSession(null); }

  const todaySales = data.sales.filter(s => dateKey(s.createdAt) === today);
  const todayTotal = todaySales.reduce((a, s) => a + s.total, 0);
  const todayItems = todaySales.reduce((a, s) => a + s.items.reduce((x, i) => x + i.qty, 0), 0);
  const reportSales = useMemo(() => data.sales.filter(s => dateKey(s.createdAt) >= reportFrom && dateKey(s.createdAt) <= reportTo), [data.sales, reportFrom, reportTo]);
  const filteredProducts = data.products.filter(p => p.active && (category === 'All' || p.category === category) && p.name.toLowerCase().includes(search.toLowerCase()));
  const subtotal = cart.reduce((a, i) => a + i.price * i.qty, 0);
  const discountValue = Math.min(subtotal, Math.max(0, Number(discount || 0)));
  const total = Math.max(0, subtotal - discountValue);
  const cashReceived = payment === 'Cash' ? Number(receivedAmount === '' ? total : receivedAmount) : total;
  const changeDue = payment === 'Cash' ? Math.max(0, cashReceived - total) : 0;
  const cashShort = payment === 'Cash' && cashReceived < total;
  const notify = msg => { setNotice(msg); window.setTimeout(() => setNotice(''), 3000); };

  function addToCart(p) {
    setCart(old => [...old, { productId: p.id, name: p.name, category: p.category, price: p.price, qty: 1, size: p.sizes?.[0] || '', color: p.colors?.[0] || '' }]);
  }
  function updateCart(index, field, value) { setCart(old => old.map((item, i) => i === index ? { ...item, [field]: value } : item)); }
  function removeCart(index) { setCart(old => old.filter((_, i) => i !== index)); }
  async function saveBill() {
    if (!cart.length) return notify('Add at least one product to the bill.');
    if (payment === 'Cash' && cashShort) return notify('Cash received is less than the bill total.');
    const now = new Date(); const billNo = `SM-${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}-${Math.random().toString(36).slice(2,7).toUpperCase()}`;
    const sale = { id: crypto.randomUUID(), billNo, createdAt: now.toISOString(), customer: customer.trim(), payment, discount: discountValue, total, receivedAmount: payment === 'Cash' ? cashReceived : total, changeDue, items: cart.map(i => ({ ...i, lineTotal: i.price * i.qty })) };
    if (supabase && session) {
      const { data: inserted, error } = await supabase.from('sales').insert({ bill_no: billNo, customer: sale.customer || null, payment_method: payment, discount: discountValue, total, received_amount: sale.receivedAmount, change_due: sale.changeDue }).select().single();
      if (error) return notify(`Save failed: ${error.message}`);
      const rows = sale.items.map(i => ({ sale_id: inserted.id, product_id: i.productId || null, product_name: i.name, category: i.category, size: i.size || null, color: i.color || null, unit_price: i.price, quantity: i.qty, line_total: i.lineTotal }));
      const { error: itemError } = await supabase.from('sale_items').insert(rows);
      if (itemError) { notify(`Bill saved, but item sync failed: ${itemError.message}`); await loadCloud(); return; }
      sale.id = inserted.id;
    }
    setData(old => ({ ...old, sales: [sale, ...old.sales] })); setCart([]); setDiscount(''); setCustomer(''); setPayment('Cash'); setReceivedAmount(''); notify(`Bill ${billNo} saved successfully.`);
  }
  async function saveProduct(e) {
    e.preventDefault();
    if (!productForm.name.trim() || Number(productForm.price) <= 0) return notify('Enter a product name and a valid price.');
    const product = { id: editing?.id || crypto.randomUUID(), name: productForm.name.trim(), category: productForm.category, price: Number(productForm.price), sizes: productForm.sizes.split(',').map(x => x.trim()).filter(Boolean), colors: productForm.colors.split(',').map(x => x.trim()).filter(Boolean), active: true };
    if (supabase && session) {
      const payload = { name: product.name, category: product.category, price: product.price, sizes: product.sizes, colors: product.colors, active: true };
      if (editing) {
        const result = await supabase.from('products').update(payload).eq('id', editing.id);
        if (result.error) return notify(`Product save failed: ${result.error.message}`);
      } else {
        const result = await supabase.from('products').insert(payload).select('id').single();
        if (result.error) return notify(`Product save failed: ${result.error.message}`);
        product.id = result.data.id;
      }
    }
    setData(old => ({ ...old, products: editing ? old.products.map(p => p.id === editing.id ? product : p) : [product, ...old.products] }));
    setProductModal(false); setEditing(null); setProductForm(emptyProduct); notify('Product saved.');
  }
  function openEdit(p) { setEditing(p); setProductForm({ name: p.name, category: p.category, price: p.price, sizes: (p.sizes || []).join(', '), colors: (p.colors || []).join(', '), active: true }); setProductModal(true); }
  async function deleteProduct(p) {
    if (!confirm(`Delete ${p.name}?`)) return;
    if (supabase && session) { const { error } = await supabase.from('products').delete().eq('id', p.id); if (error) return notify(error.message); }
    setData(old => ({ ...old, products: old.products.filter(x => x.id !== p.id) }));
  }
  function exportExcel() {
    const rows = reportSales.flatMap(s => s.items.map(i => ({ 'Bill No': s.billNo, Date: new Date(s.createdAt).toLocaleString('en-IN'), Customer: s.customer || 'Walk-in', Product: i.name, Category: i.category, Size: i.size, Colour: i.color, Quantity: i.qty, 'Unit Price': i.price, 'Line Total': i.lineTotal, Discount: s.discount, 'Bill Total': s.total, Payment: s.payment, 'Cash Received': s.receivedAmount ?? s.total, 'Change Returned': s.changeDue ?? 0 })));
    const summary = [{ 'From': reportFrom, 'To': reportTo, 'Bills': reportSales.length, 'Items Sold': reportSales.reduce((a,s)=>a+s.items.reduce((x,i)=>x+i.qty,0),0), 'Sales Total': reportSales.reduce((a,s)=>a+s.total,0), 'Cash': reportSales.filter(s=>s.payment==='Cash').reduce((a,s)=>a+s.total,0), 'UPI': reportSales.filter(s=>s.payment==='UPI').reduce((a,s)=>a+s.total,0) }];
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary), 'Summary'); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Bill Items'); XLSX.writeFile(wb, `STREET-MOB-Sales-${reportFrom}-to-${reportTo}.xlsx`);
  }
  function exportPDF() {
    const doc = new jsPDF(); doc.setFont('helvetica','bold'); doc.setFontSize(19); doc.text('STREET MOB', 14, 18); doc.setFontSize(10); doc.setFont('helvetica','normal'); doc.text('Sales Report', 14, 25); doc.text(`Period: ${reportFrom} to ${reportTo}`, 14, 32);
    const salesTotal = reportSales.reduce((a,s)=>a+s.total,0); const itemCount = reportSales.reduce((a,s)=>a+s.items.reduce((x,i)=>x+i.qty,0),0);
    doc.setFont('helvetica','bold'); doc.text(`Total Sales: ${money(salesTotal)}`, 14, 44); doc.text(`Bills: ${reportSales.length}    Items Sold: ${itemCount}`, 14, 51);
    const cashReceivedTotal = reportSales.filter(s=>s.payment==='Cash').reduce((a,s)=>a+(s.receivedAmount ?? s.total),0); const changeTotal = reportSales.filter(s=>s.payment==='Cash').reduce((a,s)=>a+(s.changeDue || 0),0);
    doc.setFont('helvetica','normal'); doc.text(`Cash received: ${money(cashReceivedTotal)}    Change returned: ${money(changeTotal)}`, 14, 58);
    let y = 64; doc.setFontSize(9); doc.text('Bill No',14,y); doc.text('Date & Time',57,y); doc.text('Payment',125,y); doc.text('Amount',165,y); y += 6; doc.setFont('helvetica','normal');
    reportSales.forEach(s => { if (y > 275) { doc.addPage(); y = 20; } doc.text(s.billNo,14,y); doc.text(new Date(s.createdAt).toLocaleString('en-IN'),57,y); doc.text(s.payment,125,y); doc.text(money(s.total),165,y); y += 7; });
    doc.save(`STREET-MOB-Sales-${reportFrom}-to-${reportTo}.pdf`);
  }

  if (authLoading) return <div className="center-screen splash"><img className="splash-logo" src={BRAND.logo} alt={BRAND.name} width="160" height="160" /><span className="splash-text">Loading…</span></div>;
  if (supabase && !session) return <div className="login-wrap"><form className="login-card" onSubmit={login}><img className="login-logo" src={BRAND.logoLarge} alt={BRAND.name} width="200" height="200" /><p className="eyebrow">OWNER ACCESS</p><h1>Welcome back.</h1><p className="muted">Sign in to your STREET MOB billing dashboard.</p><label>Email<input type="email" required value={ownerEmail} onChange={e=>setOwnerEmail(e.target.value)} /></label><label>Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)} /></label><button className="primary full" type="submit">Sign in</button><small>Owner account must be created in Supabase Auth first.</small>{notice && <p className="error">{notice}</p>}</form></div>;

  const nav = [ ['billing','Quick Billing',Zap], ['dashboard','Dashboard',LayoutDashboard], ['sales','Sales History',ClipboardList], ['products','Products',Package], ['reports','Reports',BarChart3] ];
  return <div className="app-shell">
    {mobileNav&&<div className="sidebar-scrim" onClick={()=>setMobileNav(false)} />}
    <aside className={`sidebar ${mobileNav?'show':''}`}><div className="brand"><img className="brand-logo" src={BRAND.logo} alt={BRAND.name} width="132" height="132" /><button className="icon-btn mobile-close" aria-label="Close menu" onClick={()=>setMobileNav(false)}><X size={18}/></button></div><div className="nav-label">WORKSPACE</div>{nav.map(([id,label,Icon])=><button key={id} className={`nav-item ${page===id?'active':''}`} onClick={()=>{setPage(id);setMobileNav(false)}}><Icon size={18}/>{label}{id==='billing'&&<span className="nav-hot">FAST</span>}</button>)}<div className="sidebar-bottom"><div className="connection"><span className="dot"/><span>{supabase&&session?'Cloud connected':'Local preview mode'}</span></div>{supabase&&session&&<button className="nav-item" onClick={logout}><LogOut size={17}/>Sign out</button>}<div className="version">STREET MOB BILLING · V1.0</div></div></aside>
    <main className="main"><header className="topbar"><button className="icon-btn menu-toggle" aria-label="Open menu" onClick={()=>setMobileNav(true)}><Menu/></button><img className="topbar-mark" src={BRAND.monogram} alt="" width="34" height="34" /><div><p className="eyebrow">{BRAND.name}</p><h2>{nav.find(n=>n[0]===page)?.[1]}</h2></div><div className="top-actions"><button className="icon-btn theme-btn" aria-label={theme==='dark'?'Switch to light mode':'Switch to dark mode'} title={theme==='dark'?'Light mode':'Dark mode'} onClick={()=>setTheme(t=>t==='dark'?'light':'dark')}>{theme==='dark'?<Sun size={17}/>:<Moon size={17}/>}</button><span className="date-chip"><CalendarDays size={15}/>{new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}</span><div className="avatar">SM</div></div></header>
      {(!supabase || !session) && <div className="preview-banner"><Activity size={16}/><span><b>Local preview:</b> records are saved in this browser only. Connect Supabase to share sales across devices.</span></div>}
      {syncError&&<div className="warning-banner">Cloud sync issue: {syncError}</div>}{syncing&&<div className="sync-line">Syncing records…</div>}
      {page==='billing'&&<section className="page-content"><div className="page-heading"><div><p className="eyebrow">POINT OF SALE</p><h1>Make a sale<span>.</span></h1><p className="muted">Add products, collect payment and save the bill.</p></div><div className="live-pill"><span className="dot"/> READY TO BILL</div></div><div className="billing-layout"><div className="catalog-panel panel"><div className="panel-head"><div><h3>Choose products</h3><p className="muted">Tap a product to add it to the bill.</p></div><span className="count-pill">{filteredProducts.length} products</span></div><div className="search-box"><Search size={17}/><input placeholder="Search products…" value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="category-row"><button className={category==='All'?'selected':''} onClick={()=>setCategory('All')}>All</button>{categories.map(c=><button key={c} className={category===c?'selected':''} onClick={()=>setCategory(c)}>{c}</button>)}</div><div className="product-grid">{filteredProducts.map(p=><button className="product-tile" key={p.id} onClick={()=>addToCart(p)}><span className="product-icon"><Shirt size={21}/></span><b>{p.name}</b><span className="muted small">{p.category}</span><strong>{money(p.price)}</strong><span className="add-indicator"><Plus size={15}/></span></button>)}{!filteredProducts.length&&<div className="empty-state">No products yet. Add products from the Products page.</div>}</div></div><div className="cart-panel panel"><div className="panel-head"><div><h3>Current bill</h3><p className="muted">{cart.length} line items</p></div><button className="text-btn" onClick={()=>setCart([])} disabled={!cart.length}>Clear all</button></div><label className="field-label">Customer name <span className="muted">(optional)</span><input className="field" placeholder="Walk-in customer" value={customer} onChange={e=>setCustomer(e.target.value)}/></label><div className="cart-items">{cart.map((item,index)=><div className="cart-item" key={`${item.productId}-${index}`}><div className="cart-item-top"><div><b>{item.name}</b><small>{item.category} · {money(item.price)}</small></div><button className="icon-btn danger" onClick={()=>removeCart(index)}><Trash2 size={16}/></button></div><div className="cart-options"><select value={item.size} onChange={e=>updateCart(index,'size',e.target.value)}><option value="">Size N/A</option>{(data.products.find(p=>p.id===item.productId)?.sizes||[]).map(s=><option key={s}>{s}</option>)}</select><select value={item.color} onChange={e=>updateCart(index,'color',e.target.value)}><option value="">Colour N/A</option>{(data.products.find(p=>p.id===item.productId)?.colors||[]).map(c=><option key={c}>{c}</option>)}</select><div className="qty-control"><button onClick={()=>updateCart(index,'qty',Math.max(1,item.qty-1))}>−</button><b>{item.qty}</b><button onClick={()=>updateCart(index,'qty',item.qty+1)}>+</button></div><strong>{money(item.price*item.qty)}</strong></div></div>)}{!cart.length&&<div className="cart-empty"><ShoppingBag size={28}/><b>Your bill is empty</b><span>Choose products to start a sale.</span></div>}</div><div className="bill-summary"><div className="summary-line"><span>Subtotal</span><b>{money(subtotal)}</b></div><div className="summary-line discount-line"><label htmlFor="discount">Discount (₹)</label><input id="discount" type="number" min="0" max={subtotal} placeholder="0" value={discount} onChange={e=>setDiscount(e.target.value)}/></div><div className="summary-line total-line"><span>Total payable</span><strong>{money(total)}</strong></div><label className="field-label">Payment method</label><div className="payment-options">{['Cash','UPI'].map(m=><button key={m} className={payment===m?'chosen':''} onClick={()=>{setPayment(m);setReceivedAmount('')}}>{m==='Cash'?<Wallet size={16}/>:<CircleDollarSign size={16}/ >}{m}</button>)}</div>{payment==='Cash'&&<div className="cash-change-box"><label className="field-label" htmlFor="cash-received">Cash received from customer</label><div className="cash-input-wrap"><span>₹</span><input id="cash-received" type="number" min="0" step="0.01" inputMode="decimal" placeholder={String(total)} value={receivedAmount === '' ? String(total) : receivedAmount} onChange={e=>setReceivedAmount(e.target.value)}/></div><div className="cash-change-result"><span>{cashShort?'Amount still needed':'Balance to return'}</span><strong className={cashShort?'short-cash':''}>{money(cashShort?total-cashReceived:changeDue)}</strong></div>{cashShort&&<p className="cash-warning">Collect at least {money(total)} to complete this bill.</p>}</div>}<button className="primary save-bill" onClick={saveBill} disabled={!cart.length||cashShort}><Check size={18}/> SAVE BILL <span>{money(total)}</span></button><p className="secure-note">Bill is saved to your sales records.</p></div></div></div></section>}
      {page==='dashboard'&&<section className="page-content"><div className="page-heading"><div><p className="eyebrow">OVERVIEW</p><h1>Today's snapshot<span>.</span></h1><p className="muted">A quick look at your store performance.</p></div><button className="secondary" onClick={()=>setPage('billing')}><Plus size={16}/> New bill</button></div><div className="stats-grid"><Stat icon={TrendingUp} label="Today's sales" value={money(todayTotal)} tone="red"/><Stat icon={ClipboardList} label="Bills today" value={todaySales.length}/><Stat icon={ShoppingBag} label="Items sold" value={todayItems}/><Stat icon={Wallet} label="Cash received" value={money(todaySales.filter(s=>s.payment==='Cash').reduce((a,s)=>a+s.total,0))}/></div><div className="panel table-panel"><div className="panel-head"><div><h3>Recent bills</h3><p className="muted">Latest saved transactions</p></div><button className="text-btn" onClick={()=>setPage('sales')}>View all →</button></div><SalesTable sales={data.sales.slice(0,7)}/></div></section>}
      {page==='sales'&&<section className="page-content"><div className="page-heading"><div><p className="eyebrow">TRANSACTIONS</p><h1>Sales history<span>.</span></h1><p className="muted">Every saved bill in one place.</p></div><button className="secondary" onClick={()=>setPage('billing')}><Plus size={16}/> New bill</button></div><div className="panel table-panel"><SalesTable sales={data.sales}/></div></section>}
      {page==='products'&&<section className="page-content"><div className="page-heading"><div><p className="eyebrow">CATALOGUE</p><h1>Products<span>.</span></h1><p className="muted">Manage the items available for quick billing.</p></div><button className="primary" onClick={()=>{setEditing(null);setProductForm(emptyProduct);setProductModal(true)}}><Plus size={17}/> Add product</button></div><div className="panel table-panel"><div className="search-box product-search"><Search size={17}/><input placeholder="Search products…" value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="product-list">{data.products.filter(p=>p.name.toLowerCase().includes(search.toLowerCase())).map(p=><div className="product-row" key={p.id}><div className="product-icon"><Shirt size={19}/></div><div className="product-row-name"><b>{p.name}</b><small>{p.category} · Sizes: {(p.sizes||[]).join(', ')||'Not set'} · Colours: {(p.colors||[]).join(', ')||'Not set'}</small></div><strong>{money(p.price)}</strong><button className="text-btn" onClick={()=>openEdit(p)}>Edit</button><button className="icon-btn danger" onClick={()=>deleteProduct(p)}><Trash2 size={16}/></button></div>)}{!data.products.length&&<div className="empty-state">No products added. Add your first product to begin billing.</div>}</div></div></section>}
      {page==='reports'&&<section className="page-content"><div className="page-heading"><div><p className="eyebrow">BUSINESS ANALYTICS</p><h1>Sales reports<span>.</span></h1><p className="muted">Choose a date range and export your records.</p></div></div><div className="panel report-filter"><label>From<input type="date" value={reportFrom} onChange={e=>setReportFrom(e.target.value)}/></label><label>To<input type="date" value={reportTo} onChange={e=>setReportTo(e.target.value)}/></label><button className="secondary" onClick={()=>{setReportFrom(today);setReportTo(today)}}>Today</button><button className="secondary" onClick={()=>{const d=new Date();d.setDate(d.getDate()-((d.getDay()+6)%7));setReportFrom(dateKey(d));const end=new Date(d);end.setDate(d.getDate()+6);setReportTo(dateKey(end)>today?today:dateKey(end))}}>This week</button><button className="secondary" onClick={()=>{const d=new Date();d.setDate(1);setReportFrom(dateKey(d));setReportTo(today)}}>This month</button></div><div className="stats-grid report-stats"><Stat icon={CircleDollarSign} label="Sales total" value={money(reportSales.reduce((a,s)=>a+s.total,0))} tone="red"/><Stat icon={ClipboardList} label="Total bills" value={reportSales.length}/><Stat icon={ShoppingBag} label="Items sold" value={reportSales.reduce((a,s)=>a+s.items.reduce((x,i)=>x+i.qty,0),0)}/><Stat icon={Wallet} label="UPI sales" value={money(reportSales.filter(s=>s.payment==='UPI').reduce((a,s)=>a+s.total,0))}/></div><div className="export-grid"><div className="panel export-card"><div className="export-icon excel"><FileSpreadsheet/></div><div><h3>Excel report</h3><p className="muted">Summary and individual bill items in separate sheets.</p></div><button className="secondary" onClick={exportExcel}><ArrowDownToLine size={16}/> Export .xlsx</button></div><div className="panel export-card"><div className="export-icon pdf"><FileText/></div><div><h3>PDF report</h3><p className="muted">Printable sales summary and bill transactions.</p></div><button className="secondary" onClick={exportPDF}><ArrowDownToLine size={16}/> Export PDF</button></div></div><div className="panel table-panel"><div className="panel-head"><div><h3>Included transactions</h3><p className="muted">{reportFrom} to {reportTo}</p></div><span className="count-pill">{reportSales.length} bills</span></div><SalesTable sales={reportSales}/></div></section>}
      <footer className="footer">{BRAND.name} <span>·</span> {BRAND.tagline}</footer>
    </main>
    {notice&&<div className="toast"><Check size={17}/>{notice}</div>}
    {productModal&&<div className="modal-backdrop" onClick={()=>setProductModal(false)}><form className="modal" onSubmit={saveProduct} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><p className="eyebrow">PRODUCT SETUP</p><h2>{editing?'Edit product':'Add product'}</h2></div><button type="button" className="icon-btn" onClick={()=>setProductModal(false)}><X/></button></div><label>Product name<input required value={productForm.name} onChange={e=>setProductForm({...productForm,name:e.target.value})} placeholder="e.g. Oversized black tee"/></label><div className="form-grid"><label>Category<select value={productForm.category} onChange={e=>setProductForm({...productForm,category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>Selling price (₹)<input required type="number" min="0.01" step="0.01" value={productForm.price} onChange={e=>setProductForm({...productForm,price:e.target.value})} placeholder="499"/></label></div><label>Available sizes <small>(comma separated)</small><input value={productForm.sizes} onChange={e=>setProductForm({...productForm,sizes:e.target.value})} placeholder="S, M, L, XL"/></label><label>Available colours <small>(comma separated)</small><input value={productForm.colors} onChange={e=>setProductForm({...productForm,colors:e.target.value})} placeholder="Black, White, Navy"/></label><div className="modal-actions"><button type="button" className="secondary" onClick={()=>setProductModal(false)}>Cancel</button><button type="submit" className="primary">Save product</button></div></form></div>}
  </div>;
}
function Stat({icon:Icon,label,value,tone}) { return <div className="panel stat-card"><div className={`stat-icon ${tone||''}`}><Icon size={19}/></div><span>{label}</span><strong>{value}</strong></div>; }
function SalesTable({sales}) { return <div className="table-scroll"><table><thead><tr><th>Bill number</th><th>Date & time</th><th>Items</th><th>Payment</th><th className="right">Amount</th></tr></thead><tbody>{sales.map(s=><tr key={s.id}><td><b>{s.billNo}</b></td><td>{new Date(s.createdAt).toLocaleString('en-IN',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</td><td>{s.items.reduce((a,i)=>a+i.qty,0)}</td><td><span className="payment-tag">{s.payment}</span></td><td className="right"><b>{money(s.total)}</b></td></tr>)}{!sales.length&&<tr><td colSpan="5" className="empty-cell">No sales recorded for this view yet.</td></tr>}</tbody></table></div>; }

createRoot(document.getElementById('root')).render(<App/>);
