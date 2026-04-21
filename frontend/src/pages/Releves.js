import React, { useState, useEffect, useCallback } from 'react';
import { api, MOIS_NOMS, formatMontant, downloadPDF } from '../api';

function ReleveModal({ onClose, onSaved }) {
  const now = new Date();
  const [clients, setClients] = useState([]);
  const [form, setForm] = useState({
    client_id: '',
    mois: now.getMonth() + 1,
    annee: now.getFullYear(),
    index_actuel: '',
    index_precedent: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [alert, setAlert] = useState(null);

  useEffect(() => { api.get('/clients').then(setClients); }, []);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const conso = form.index_actuel && form.index_precedent
    ? (parseFloat(form.index_actuel) - parseFloat(form.index_precedent)).toFixed(1)
    : null;
  const montant = conso ? (parseFloat(conso) * 5 + 10).toFixed(2) : null;

  const submit = async () => {
    if (!form.client_id || !form.index_actuel || !form.index_precedent) {
      setError('Tous les champs sont obligatoires');
      return;
    }
    if (parseFloat(form.index_actuel) < parseFloat(form.index_precedent)) {
      setError("L'index actuel doit être supérieur à l'index précédent");
      return;
    }
    setLoading(true);
    const res = await api.post('/releves', {
      ...form,
      index_actuel: parseFloat(form.index_actuel),
      index_precedent: parseFloat(form.index_precedent),
    });
    setLoading(false);
    if (res.error) { setError(res.error); return; }
    if (res.alerte) { setAlert(res.message); return; }
    onSaved(res.id);
  };

  if (alert) return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h3>⚠️ Alerte — تحذير</h3>
        </div>
        <div className="modal-body">
          <div className="alert alert-warning">
            <span style={{ fontSize: 24 }}>⚠️</span>
            <div>
              <strong>Consommation anormale détectée!</strong>
              <p style={{ marginTop: 6, fontSize: 13 }}>{alert}</p>
              <p style={{ marginTop: 6, fontSize: 13 }}>Le relevé a été enregistré. Vérifiez cette consommation.</p>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-primary" onClick={() => onSaved()}>OK, continuer</button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>📋 Nouveau relevé — قراءة جديدة</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {error && <div className="alert alert-danger mb-4">⚠️ {error}</div>}
          <div className="form-grid">
            <div className="form-group">
              <label>Client / الزبون *</label>
              <select value={form.client_id} onChange={e => set('client_id', e.target.value)}>
                <option value="">-- Sélectionner un client --</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>
                    N°{c.numero} — {c.prenom} {c.nom}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-grid form-grid-2">
              <div className="form-group">
                <label>Mois / الشهر</label>
                <select value={form.mois} onChange={e => set('mois', +e.target.value)}>
                  {MOIS_NOMS.slice(1).map((m, i) => <option key={i+1} value={i+1}>{m}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Année / السنة</label>
                <select value={form.annee} onChange={e => set('annee', +e.target.value)}>
                  {[2024,2025,2026].map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </div>
            <div className="form-grid form-grid-2">
              <div className="form-group">
                <label>Index précédent (m³) / القراءة السابقة *</label>
                <input
                  type="number" step="0.1" min="0"
                  value={form.index_precedent} onChange={e => set('index_precedent', e.target.value)}
                  placeholder="Ex: 100.0"
                />
              </div>
              <div className="form-group">
                <label>Index actuel (m³) / القراءة الحالية *</label>
                <input
                  type="number" step="0.1" min="0"
                  value={form.index_actuel} onChange={e => set('index_actuel', e.target.value)}
                  placeholder="Ex: 117.0"
                />
              </div>
            </div>

            {conso && (
              <div style={{
                background: 'linear-gradient(135deg, #0e7490, #0369a1)',
                borderRadius: 12, padding: 16, color: '#fff',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center'
              }}>
                <div>
                  <div style={{ fontSize: 12, opacity: .8 }}>Consommation / الاستهلاك</div>
                  <div style={{ fontSize: 24, fontWeight: 800 }}>{conso} m³</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 12, opacity: .8 }}>Montant à payer / المبلغ</div>
                  <div style={{ fontSize: 24, fontWeight: 800 }}>{montant} DH</div>
                  <div style={{ fontSize: 11, opacity: .7 }}>{conso} × 5 + 10 = {montant} DH</div>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" onClick={submit} disabled={loading}>
            {loading ? <span className="spinner" /> : '💾 Enregistrer'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Releves() {
  const now = new Date();
  const [releves, setReleves] = useState([]);
  const [mois, setMois] = useState(now.getMonth() + 1);
  const [annee, setAnnee] = useState(now.getFullYear());
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    api.get(`/releves?mois=${mois}&annee=${annee}`)
      .then(d => { setReleves(d); setLoading(false); });
  }, [mois, annee]);

  useEffect(() => { load(); }, [load]);

  const handleSaved = (newId) => {
    setShowModal(false);
    setLastSaved(newId);
    load();
  };

  const handlePaiement = async (releve) => {
    const newStatut = releve.statut === 'paye' ? 'impaye' : 'paye';
    await api.patch(`/releves/${releve.id}/paiement`, { statut: newStatut });
    load();
  };

  return (
    <div className="page">
      {showModal && <ReleveModal onClose={() => setShowModal(false)} onSaved={handleSaved} />}

      {lastSaved && (
        <div className="alert alert-success mb-4">
          ✅ Relevé enregistré avec succès !
          <div className="flex gap-2" style={{ marginTop: 8 }}>
            <button
              className="btn btn-success btn-sm"
              onClick={() => downloadPDF(`/api/pdf/avis/${lastSaved}`, `avis_${lastSaved}.pdf`)}
            >
              📄 Télécharger l'Avis
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => setLastSaved(null)}>✕</button>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-6" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div className="flex gap-2 items-center" style={{ flexWrap: 'wrap' }}>
          <select value={mois} onChange={e => setMois(+e.target.value)} style={{ width: 140 }}>
            {MOIS_NOMS.slice(1).map((m, i) => <option key={i+1} value={i+1}>{m}</option>)}
          </select>
          <select value={annee} onChange={e => setAnnee(+e.target.value)} style={{ width: 100 }}>
            {[2024,2025,2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <span className="text-muted">{releves.length} relevé(s)</span>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          ➕ Nouveau relevé
        </button>
      </div>

      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : releves.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <h3>Aucun relevé pour cette période</h3>
            <p>Cliquez sur "Nouveau relevé" pour commencer</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>N°</th>
                  <th>Client</th>
                  <th>Index Préc.</th>
                  <th>Index Act.</th>
                  <th>Conso (m³)</th>
                  <th>Montant</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {releves.map(r => (
                  <tr key={r.id}>
                    <td><span className="badge badge-info">{r.numero}</span></td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{r.prenom} {r.nom}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{r.telephone}</div>
                    </td>
                    <td>{r.index_precedent}</td>
                    <td>{r.index_actuel}</td>
                    <td><strong style={{ color: '#0e7490' }}>{Number(r.consommation).toFixed(1)}</strong></td>
                    <td><strong>{formatMontant(r.montant)}</strong></td>
                    <td>
                      <button
                        onClick={() => handlePaiement(r)}
                        className={`badge ${r.statut === 'paye' ? 'badge-success' : 'badge-danger'}`}
                        style={{ cursor: 'pointer', border: 'none' }}
                        title="Cliquer pour changer le statut"
                      >
                        {r.statut === 'paye' ? '✓ Payé' : '⏳ Impayé'}
                      </button>
                    </td>
                    <td>
                      <div className="flex gap-1">
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => downloadPDF(`/api/pdf/avis/${r.id}`, `avis_${r.numero}_${r.mois}.pdf`)}
                          title="Télécharger l'avis"
                        >
                          📄 Avis
                        </button>
                        {r.statut === 'paye' && (
                          <button
                            className="btn btn-success btn-sm"
                            onClick={() => downloadPDF(`/api/pdf/recu/${r.id}`, `recu_${r.numero}_${r.mois}.pdf`)}
                            title="Télécharger le reçu"
                          >
                            🧾 Reçu
                          </button>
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
