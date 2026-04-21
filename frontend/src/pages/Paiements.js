import React, { useState, useEffect, useCallback } from 'react';
import { api, MOIS_NOMS, formatMontant, downloadPDF } from '../api';

export default function Paiements() {
  const now = new Date();
  const [releves, setReleves] = useState([]);
  const [mois, setMois] = useState(now.getMonth() + 1);
  const [annee, setAnnee] = useState(now.getFullYear());
  const [filtre, setFiltre] = useState('tous');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ mois, annee });
    if (filtre !== 'tous') params.append('statut', filtre);
    api.get(`/releves?${params.toString()}`)
      .then(d => { setReleves(d); setLoading(false); });
  }, [mois, annee, filtre]);

  useEffect(() => { load(); }, [load]);

  const handlePaiement = async (releve, newStatut) => {
    await api.patch(`/releves/${releve.id}/paiement`, { statut: newStatut });
    load();
  };

  const payes   = releves.filter(r => r.statut === 'paye');
  const impayes = releves.filter(r => r.statut === 'impaye');
  const totalPercu    = payes.reduce((s, r) => s + Number(r.montant), 0);
  const totalEnAttente = impayes.reduce((s, r) => s + Number(r.montant), 0);

  const displayed = filtre === 'tous' ? releves : filtre === 'paye' ? payes : impayes;

  return (
    <div className="page">
      {/* Summary cards */}
      <div className="stats-grid mb-6">
        <div className="stat-card" style={{ '--accent': '#059669' }}>
          <div className="stat-icon">✅</div>
          <div className="stat-value">{payes.length}</div>
          <div className="stat-label">Foyers payés</div>
          <div className="stat-sub" style={{ color: '#059669', fontWeight: 600 }}>{formatMontant(totalPercu)}</div>
        </div>
        <div className="stat-card" style={{ '--accent': '#dc2626' }}>
          <div className="stat-icon">❌</div>
          <div className="stat-value">{impayes.length}</div>
          <div className="stat-label">Foyers impayés</div>
          <div className="stat-sub" style={{ color: '#dc2626', fontWeight: 600 }}>{formatMontant(totalEnAttente)}</div>
        </div>
        <div className="stat-card" style={{ '--accent': '#0e7490' }}>
          <div className="stat-icon">📊</div>
          <div className="stat-value">
            {releves.length > 0 ? Math.round(payes.length / releves.length * 100) : 0}%
          </div>
          <div className="stat-label">Taux de recouvrement</div>
          <div style={{
            height: 6, background: '#e2e8f0', borderRadius: 3, marginTop: 8,
            overflow: 'hidden'
          }}>
            <div style={{
              height: '100%', borderRadius: 3, background: '#059669',
              width: `${releves.length > 0 ? (payes.length / releves.length * 100) : 0}%`,
              transition: 'width .5s'
            }} />
          </div>
        </div>
        <div className="stat-card" style={{ '--accent': '#d97706' }}>
          <div className="stat-icon">💰</div>
          <div className="stat-value" style={{ fontSize: 18 }}>{formatMontant(totalPercu + totalEnAttente)}</div>
          <div className="stat-label">Total facturation</div>
          <div className="stat-sub">{releves.length} relevés ce mois</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center justify-between mb-4" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div className="flex gap-2 items-center" style={{ flexWrap: 'wrap' }}>
          <select value={mois} onChange={e => setMois(+e.target.value)} style={{ width: 140 }}>
            {MOIS_NOMS.slice(1).map((m, i) => <option key={i+1} value={i+1}>{m}</option>)}
          </select>
          <select value={annee} onChange={e => setAnnee(+e.target.value)} style={{ width: 100 }}>
            {[2024,2025,2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="flex gap-2">
          {['tous','paye','impaye'].map(f => (
            <button
              key={f}
              className={`btn btn-sm ${filtre === f ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setFiltre(f)}
            >
              {f === 'tous' ? '📋 Tous' : f === 'paye' ? '✅ Payés' : '❌ Impayés'}
            </button>
          ))}
        </div>
      </div>

      {/* Impayés alert */}
      {impayes.length > 0 && filtre !== 'paye' && (
        <div className="alert alert-danger mb-4">
          <span>❌</span>
          <div>
            <strong>{impayes.length} foyer(s) n'ont pas encore payé</strong> — 
            Montant total en attente: <strong>{formatMontant(totalEnAttente)}</strong>
          </div>
        </div>
      )}

      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : displayed.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">💳</div>
            <h3>Aucun relevé trouvé</h3>
            <p>Essayez une autre période ou ajoutez des relevés</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>N°</th>
                  <th>Client</th>
                  <th>Tél / الهاتف</th>
                  <th>Conso (m³)</th>
                  <th>Montant</th>
                  <th>Date paiement</th>
                  <th>Statut / الحالة</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {displayed.map(r => (
                  <tr key={r.id} style={r.statut === 'impaye' ? { background: '#fff7f7' } : {}}>
                    <td><span className="badge badge-info">{r.numero}</span></td>
                    <td style={{ fontWeight: 600 }}>{r.prenom} {r.nom}</td>
                    <td style={{ fontSize: 13 }}>{r.telephone || '—'}</td>
                    <td>{Number(r.consommation).toFixed(1)}</td>
                    <td><strong>{formatMontant(r.montant)}</strong></td>
                    <td style={{ fontSize: 13, color: '#64748b' }}>
                      {r.date_paiement || '—'}
                    </td>
                    <td>
                      <span className={`badge ${r.statut === 'paye' ? 'badge-success' : 'badge-danger'}`}>
                        {r.statut === 'paye' ? '✓ Payé' : '⏳ Impayé'}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
                        {r.statut === 'impaye' ? (
                          <button
                            className="btn btn-success btn-sm"
                            onClick={() => handlePaiement(r, 'paye')}
                          >
                            ✅ Confirmer paiement
                          </button>
                        ) : (
                          <>
                            <button
                              className="btn btn-outline btn-sm"
                              onClick={() => handlePaiement(r, 'impaye')}
                            >
                              ↩ Annuler
                            </button>
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => downloadPDF(`/api/pdf/recu/${r.id}`, `recu_${r.numero}_${r.mois}.pdf`)}
                            >
                              🧾 Reçu
                            </button>
                          </>
                        )}
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => downloadPDF(`/api/pdf/avis/${r.id}`, `avis_${r.numero}.pdf`)}
                        >
                          📄 Avis
                        </button>
                        {r.telephone && (
                          <a
                            href={`https://wa.me/212${r.telephone.replace(/^0/, '')}?text=Bonjour%20${encodeURIComponent(r.prenom)}%2C%20votre%20consommation%20d%27eau%20du%20mois%20est%20de%20${encodeURIComponent(Number(r.consommation).toFixed(1))}m%C2%B3.%20Montant%20%C3%A0%20payer%3A%20${encodeURIComponent(Number(r.montant).toFixed(2))}%20DH.%20Association%20Tazafat%20Tagadirt.`}
                            target="_blank" rel="noreferrer"
                            className="btn btn-sm"
                            style={{ background: '#25d366', color: '#fff', textDecoration: 'none' }}
                          >
                            📱 WhatsApp
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
