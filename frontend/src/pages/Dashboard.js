import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { api, MOIS_NOMS, formatMontant } from '../api';

export default function Dashboard() {
  const now = new Date();
  const [mois, setMois] = useState(now.getMonth() + 1);
  const [annee, setAnnee] = useState(now.getFullYear());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get(`/dashboard?mois=${mois}&annee=${annee}`)
      .then(d => { setData(d); setLoading(false); });
  }, [mois, annee]);

  const years = [2024, 2025, 2026];

  if (loading) return (
    <div className="page loading-center"><div className="spinner" /></div>
  );

  const { stats, statsPrev, topConsommateurs, alertes } = data;
  const deltaConso = statsPrev?.total_conso
    ? (((stats.total_conso - statsPrev.total_conso) / statsPrev.total_conso) * 100).toFixed(1)
    : null;

  const chartData = topConsommateurs.map(c => ({
    name: `${c.prenom} ${c.nom.charAt(0)}.`,
    consommation: Number(c.consommation).toFixed(1),
    montant: Number(c.montant).toFixed(2),
  }));

  return (
    <div className="page">
      {/* Filters */}
      <div className="flex items-center gap-3 mb-6" style={{ flexWrap: 'wrap' }}>
        <select value={mois} onChange={e => setMois(+e.target.value)} style={{ width: 150 }}>
          {MOIS_NOMS.slice(1).map((m, i) => <option key={i+1} value={i+1}>{m}</option>)}
        </select>
        <select value={annee} onChange={e => setAnnee(+e.target.value)} style={{ width: 100 }}>
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <span className="text-muted">— Rapport de {MOIS_NOMS[mois]} {annee}</span>
      </div>

      {/* Alerts */}
      {alertes.length > 0 && (
        <div className="alert alert-warning mb-4">
          <span style={{ fontSize: 20 }}>⚠️</span>
          <div>
            <strong>Consommation anormale détectée / استهلاك غير طبيعي</strong>
            <div style={{ marginTop: 6, fontSize: 13 }}>
              {alertes.map((a, i) => (
                <div key={i}>• {a.prenom} {a.nom} (N°{a.numero}) — {Number(a.consommation).toFixed(1)} m³</div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card" style={{ '--accent': '#0e7490' }}>
          <div className="stat-icon">💧</div>
          <div className="stat-value">{Number(stats.total_conso || 0).toFixed(1)}</div>
          <div className="stat-label">Total consommé (m³)</div>
          {deltaConso && (
            <div className="stat-sub" style={{ color: deltaConso > 0 ? '#dc2626' : '#059669' }}>
              {deltaConso > 0 ? '↑' : '↓'} {Math.abs(deltaConso)}% vs mois précédent
            </div>
          )}
        </div>

        <div className="stat-card" style={{ '--accent': '#059669' }}>
          <div className="stat-icon">💰</div>
          <div className="stat-value" style={{ fontSize: 22 }}>{formatMontant(stats.revenus_collectes)}</div>
          <div className="stat-label">Revenus collectés</div>
          <div className="stat-sub">{stats.nb_payes || 0} paiements reçus</div>
        </div>

        <div className="stat-card" style={{ '--accent': '#dc2626' }}>
          <div className="stat-icon">⏳</div>
          <div className="stat-value" style={{ fontSize: 22 }}>{formatMontant(stats.revenus_en_attente)}</div>
          <div className="stat-label">Impayés en attente</div>
          <div className="stat-sub">{stats.nb_impayes || 0} foyers concernés</div>
        </div>

        <div className="stat-card" style={{ '--accent': '#d97706' }}>
          <div className="stat-icon">🏠</div>
          <div className="stat-value">{stats.total_releves || 0}</div>
          <div className="stat-label">Relevés ce mois</div>
          <div className="stat-sub">
            {stats.nb_payes || 0} payés / {stats.nb_impayes || 0} impayés
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ gap: 20 }}>
        {/* Chart */}
        <div className="card">
          <h3 style={{ marginBottom: 20, fontSize: 15, fontWeight: 700 }}>
            📈 Top 5 Consommateurs — أكثر الزبائن استهلاكاً
          </h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 0, right: 0, bottom: 0, left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(v, n) => [n === 'consommation' ? `${v} m³` : `${v} DH`, n === 'consommation' ? 'Consommation' : 'Montant']}
                />
                <Bar dataKey="consommation" fill="#0e7490" radius={[6,6,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ padding: 40 }}>
              <div>Aucun relevé pour cette période</div>
            </div>
          )}
        </div>

        {/* Top list */}
        <div className="card">
          <h3 style={{ marginBottom: 16, fontSize: 15, fontWeight: 700 }}>
            🏆 Classement des foyers — ترتيب المنازل
          </h3>
          {topConsommateurs.length === 0 ? (
            <div className="empty-state" style={{ padding: 30 }}>
              <div>Aucun relevé pour cette période</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {topConsommateurs.map((c, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 14px', background: i === 0 ? '#fef9c3' : '#f8fafc',
                  borderRadius: 10, border: `1px solid ${i === 0 ? '#fde047' : '#e2e8f0'}`
                }}>
                  <span style={{ fontSize: 20, width: 28, textAlign: 'center' }}>
                    {['🥇','🥈','🥉','4️⃣','5️⃣'][i]}
                  </span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{c.prenom} {c.nom}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>N°{c.numero}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, color: '#0e7490' }}>{Number(c.consommation).toFixed(1)} m³</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{formatMontant(c.montant)}</div>
                  </div>
                  <span className={`badge ${c.statut === 'paye' ? 'badge-success' : 'badge-danger'}`}>
                    {c.statut === 'paye' ? '✓' : '⏳'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Summary */}
      {statsPrev && (
        <div className="card" style={{ marginTop: 20 }}>
          <h3 style={{ marginBottom: 16, fontSize: 15, fontWeight: 700 }}>
            📊 Comparaison avec le mois précédent — مقارنة مع الشهر الماضي
          </h3>
          <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap' }}>
            <div>
              <div className="text-muted">Consommation {MOIS_NOMS[mois]}</div>
              <div style={{ fontSize: 22, fontWeight: 700 }}>{Number(stats.total_conso || 0).toFixed(1)} m³</div>
            </div>
            <div style={{ color: '#64748b', alignSelf: 'center', fontSize: 24 }}>vs</div>
            <div>
              <div className="text-muted">Mois précédent</div>
              <div style={{ fontSize: 22, fontWeight: 700 }}>{Number(statsPrev.total_conso || 0).toFixed(1)} m³</div>
            </div>
            {deltaConso && (
              <div style={{ alignSelf: 'center' }}>
                <span style={{
                  fontSize: 16, fontWeight: 700,
                  color: deltaConso > 0 ? '#dc2626' : '#059669',
                  background: deltaConso > 0 ? '#fee2e2' : '#d1fae5',
                  padding: '6px 14px', borderRadius: 20
                }}>
                  {deltaConso > 0 ? '↑ +' : '↓ '}{deltaConso}%
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
