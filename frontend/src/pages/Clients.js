import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api';

function ClientModal({ client, onClose, onSaved }) {
  const isEdit = !!client?.id;
  const [form, setForm] = useState({
    numero: client?.numero || '',
    nom: client?.nom || '',
    prenom: client?.prenom || '',
    telephone: client?.telephone || '',
    adresse: client?.adresse || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.numero || !form.nom || !form.prenom) { setError('Numéro, nom et prénom sont obligatoires'); return; }
    setLoading(true);
    let res;
    if (isEdit) res = await api.put(`/clients/${client.id}`, form);
    else res = await api.post('/clients', form);
    setLoading(false);
    if (res.error) { setError(res.error); return; }
    onSaved();
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>{isEdit ? '✏️ Modifier le client' : '➕ Nouveau client — زبون جديد'}</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {error && <div className="alert alert-danger mb-4">{error}</div>}
          <div className="form-grid form-grid-2">
            <div className="form-group">
              <label>N° Client * / رقم الزبون</label>
              <input type="number" value={form.numero} onChange={e => set('numero', e.target.value)} disabled={isEdit} placeholder="Ex: 1" />
            </div>
            <div className="form-group">
              <label>Téléphone / الهاتف</label>
              <input value={form.telephone} onChange={e => set('telephone', e.target.value)} placeholder="06XXXXXXXX" />
            </div>
            <div className="form-group">
              <label>Prénom * / الاسم الشخصي</label>
              <input value={form.prenom} onChange={e => set('prenom', e.target.value)} placeholder="Prénom" />
            </div>
            <div className="form-group">
              <label>Nom * / اسم العائلة</label>
              <input value={form.nom} onChange={e => set('nom', e.target.value)} placeholder="Nom de famille" />
            </div>
            <div className="form-group" style={{ gridColumn: '1/-1' }}>
              <label>Adresse / العنوان</label>
              <input value={form.adresse} onChange={e => set('adresse', e.target.value)} placeholder="Douar, numéro..." />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" onClick={submit} disabled={loading}>
            {loading ? <span className="spinner" /> : (isEdit ? '💾 Enregistrer' : '➕ Ajouter')}
          </button>
        </div>
      </div>
    </div>
  );
}

function HistoriqueModal({ client, onClose }) {
  const [historique, setHistorique] = useState([]);
  const MOIS_NOMS = ['','Jan','Fév','Mar','Avr','Mai','Jui','Jul','Aoû','Sep','Oct','Nov','Déc'];

  useEffect(() => {
    api.get(`/clients/${client.id}/historique`).then(setHistorique);
  }, [client.id]);

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 600 }}>
        <div className="modal-header">
          <h3>📋 Historique — {client.prenom} {client.nom}</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {historique.length === 0 ? (
            <div className="empty-state">Aucun relevé disponible</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Mois / الشهر</th>
                    <th>Conso (m³)</th>
                    <th>Montant</th>
                    <th>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {historique.map((h, i) => (
                    <tr key={i}>
                      <td>{MOIS_NOMS[h.mois]} {h.annee}</td>
                      <td><strong>{Number(h.consommation).toFixed(1)}</strong></td>
                      <td>{Number(h.montant).toFixed(2)} DH</td>
                      <td>
                        <span className={`badge ${h.statut === 'paye' ? 'badge-success' : 'badge-danger'}`}>
                          {h.statut === 'paye' ? '✓ Payé' : '⏳ Impayé'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Fermer</button>
        </div>
      </div>
    </div>
  );
}

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'add' | {client} | 'history'
  const [histClient, setHistClient] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    api.get(`/clients${search ? `?search=${encodeURIComponent(search)}` : ''}`)
      .then(d => { setClients(d); setLoading(false); });
  }, [search]);

  useEffect(() => { load(); }, [load]);

  const deleteClient = async (client) => {
    if (!window.confirm(`Supprimer ${client.prenom} ${client.nom} ?`)) return;
    await api.delete(`/clients/${client.id}`);
    load();
  };

  return (
    <div className="page">
      {modal === 'add' && (
        <ClientModal onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />
      )}
      {modal && modal.id && (
        <ClientModal client={modal} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />
      )}
      {histClient && (
        <HistoriqueModal client={histClient} onClose={() => setHistClient(null)} />
      )}

      <div className="flex items-center justify-between mb-6" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 style={{ fontWeight: 700, fontSize: 16 }}>
            👥 Liste des Bénéficiaires — قائمة المستفيدين
          </h3>
          <p className="text-muted">{clients.length} client(s) trouvé(s)</p>
        </div>
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          <div className="search-box">
            <span className="search-icon">🔍</span>
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Rechercher par nom ou N°..."
              style={{ width: 250 }}
            />
          </div>
          <button className="btn btn-primary" onClick={() => setModal('add')}>
            ➕ Ajouter client
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : clients.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">👤</div>
            <h3>Aucun client trouvé</h3>
            <p>Ajoutez votre premier bénéficiaire</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>N°</th>
                  <th>Prénom / الاسم الشخصي</th>
                  <th>Nom / اسم العائلة</th>
                  <th>Téléphone</th>
                  <th>Adresse</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {clients.map(c => (
                  <tr key={c.id}>
                    <td><span className="badge badge-info">{c.numero}</span></td>
                    <td style={{ fontWeight: 600 }}>{c.prenom}</td>
                    <td>{c.nom}</td>
                    <td>{c.telephone || <span className="text-muted">—</span>}</td>
                    <td style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {c.adresse || <span className="text-muted">—</span>}
                    </td>
                    <td>
                      <div className="flex gap-2">
                        <button className="btn btn-outline btn-sm" onClick={() => setHistClient(c)} title="Historique">
                          📋
                        </button>
                        <button className="btn btn-outline btn-sm" onClick={() => setModal(c)} title="Modifier">
                          ✏️
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => deleteClient(c)} title="Supprimer">
                          🗑️
                        </button>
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
