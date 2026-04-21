import React from 'react';
import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Clients from './pages/Clients';
import Releves from './pages/Releves';
import Paiements from './pages/Paiements';

const MOIS_NOMS = ['','Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];

const PAGE_TITLES = {
  '/': 'Tableau de bord',
  '/clients': 'Gestion des Clients',
  '/releves': 'Relevés de Compteurs',
  '/paiements': 'Suivi des Paiements',
};

function Sidebar() {
  const navItems = [
    { to: '/',          icon: '📊', label: 'Tableau de bord',       arLabel: 'لوحة التحكم' },
    { to: '/clients',   icon: '👥', label: 'Clients',                arLabel: 'الزبائن' },
    { to: '/releves',   icon: '📋', label: 'Relevés',                arLabel: 'القراءات' },
    { to: '/paiements', icon: '💳', label: 'Paiements',              arLabel: 'المدفوعات' },
  ];
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="water-icon">💧</div>
        <h1>Tazafat Tagadirt</h1>
        <p>تزفات وتاكاديرت</p>
      </div>
      <nav className="sidebar-nav">
        {navItems.map(item => (
          <NavLink
            key={item.to} to={item.to} end={item.to === '/'}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>
              <div style={{ lineHeight: 1.3 }}>{item.label}</div>
              <div style={{ fontSize: 11, opacity: .7 }}>{item.arLabel}</div>
            </span>
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer">
        <p>v1.0 • Douar Toumanane</p>
      </div>
    </aside>
  );
}

function TopBar() {
  const { pathname } = useLocation();
  const now = new Date();
  return (
    <header className="topbar">
      <h2>{PAGE_TITLES[pathname] || 'Application'}</h2>
      <div className="topbar-right">
        <span style={{ fontSize: 13, color: '#64748b' }}>
          {MOIS_NOMS[now.getMonth()+1]} {now.getFullYear()}
        </span>
        <span className="badge-org">Association Eau Rurale</span>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="layout">
        <Sidebar />
        <div className="main-content">
          <TopBar />
          <Routes>
            <Route path="/"          element={<Dashboard />} />
            <Route path="/clients"   element={<Clients />} />
            <Route path="/releves"   element={<Releves />} />
            <Route path="/paiements" element={<Paiements />} />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}
