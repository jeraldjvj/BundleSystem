import { useState, useEffect, useRef } from 'react';
import AiotTable from './AiotTable';
import { aiotService, userService } from '../services/api';

const inputStyle = {
  width: '100%', padding: '0.7rem 0.9rem', border: '1px solid #e0e0e0', borderRadius: '10px',
  fontSize: '0.95rem', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none', boxSizing: 'border-box'
};
const labelStyle = { display: 'block', marginBottom: '0.4rem', fontWeight: 'bold', fontSize: '0.85rem', color: '#333' };
const actionBtn = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  width: '32px', height: '32px', borderRadius: '8px', border: '1px solid',
  cursor: 'pointer', marginRight: '0.4rem', backgroundColor: 'transparent'
};

const fullName = (u) => `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email || `Usuario #${u.userId}`;

function AiotStores() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [form, setForm] = useState({ userId: '', storeName: '', city: '', capacity: '', category: '', bestModel: '' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [editing, setEditing] = useState(null);
  const [deletingStore, setDeletingStore] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    userService.getUsers().then(res => setUsers(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setShowUserDropdown(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const openForm = () => {
    setEditing(null);
    setForm({ userId: '', storeName: '', city: '', capacity: '', category: '', bestModel: '' });
    setUserSearch('');
    setFormError('');
    setShowForm(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      userId: row.userId || '',
      storeName: row.storeName || '',
      city: row.city || '',
      capacity: row.capacity ?? '',
      category: row.category || '',
      bestModel: row.bestModel || '',
    });
    setUserSearch(row.userName || '');
    setFormError('');
    setShowForm(true);
  };

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await aiotService.deleteStore(deletingStore.storesAiotId);
      setDeletingStore(null);
      setRefreshKey(k => k + 1);
    } catch (err) {
      setDeleteError(err.response?.data?.error || 'No se pudo eliminar la tienda. Es posible que tenga registros ST2 asociados.');
    } finally {
      setDeleting(false);
    }
  };

  const filteredUsers = users.filter(u =>
    fullName(u).toLowerCase().includes(userSearch.toLowerCase()) ||
    String(u.miId || '').toLowerCase().includes(userSearch.toLowerCase())
  ).slice(0, 8);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.userId) return setFormError('Selecciona un usuario de la lista');
    if (!form.storeName.trim()) return setFormError('Ingresa el nombre de la tienda');
    if (!form.city.trim()) return setFormError('Ingresa la ciudad');
    if (form.capacity !== '' && Number(form.capacity) < 0) return setFormError('La capacidad no puede ser negativa');
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        user_id: Number(form.userId),
        store_name: form.storeName.trim(),
        city: form.city.trim(),
        capacity: form.capacity === '' ? null : Number(form.capacity),
        category: form.category || null,
        best_model: form.bestModel.trim() || null,
      };
      if (editing) {
        await aiotService.updateStore(editing.storesAiotId, payload);
      } else {
        await aiotService.createStore(payload);
      }
      setShowForm(false);
      setRefreshKey(k => k + 1);
    } catch (err) {
      setFormError(err.response?.data?.error || 'No se pudo guardar la tienda');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'storeName', label: 'Nombre de Tienda', value: r => r.storeName || '', tdStyle: { color: '#1a2340', fontWeight: 600 } },
    { key: 'city', label: 'Ciudad', value: r => r.city || '' },
    { key: 'capacity', label: 'Capacidad', value: r => r.capacity ?? '' },
    { key: 'category', label: 'Categoría', value: r => r.category || '' },
    { key: 'bestModel', label: 'Mejor Modelo', value: r => r.bestModel || '' },
    { key: 'userName', label: 'Nombre de Usuario', value: r => r.userName || '' },
    { key: 'miId', label: 'MI ID', value: r => r.miId || '' },
    {
      key: 'acciones', label: 'Acciones', value: () => '',
      tdStyle: { textAlign: 'center', whiteSpace: 'nowrap' },
      render: (r) => (
        <>
          <button onClick={() => openEdit(r)} title="Editar" style={{ ...actionBtn, color: '#007bff', borderColor: '#007bff' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z"/>
            </svg>
          </button>
          <button onClick={() => { setDeletingStore(r); setDeleteError(''); }} title="Eliminar" style={{ ...actionBtn, color: '#dc3545', borderColor: '#dc3545', marginRight: 0 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
          </button>
        </>
      )
    },
  ];

  return (
    <>
      <AiotTable
        title="Tiendas AIOT"
        subtitle="Tiendas del canal AIOT"
        columns={columns}
        fetchData={aiotService.getStores}
        rowKey="storesAiotId"
        emptyMessage="No hay tiendas AIOT registradas. Usa el botón Agregar Tienda para crear la primera."
        refreshKey={refreshKey}
        headerAction={
          <button onClick={openForm} style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.55rem 1.1rem', borderRadius: '10px', cursor: 'pointer',
            fontSize: '0.875rem', fontWeight: 600, background: 'linear-gradient(135deg, #5470c6, #2d3f6e)',
            color: 'white', border: 'none', boxShadow: '0 4px 14px rgba(84,112,198,0.3)'
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Agregar Tienda
          </button>
        }
      />

      {showForm && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '1rem' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '1.5rem', width: '100%', maxWidth: '430px', boxShadow: '0 20px 60px rgba(0,0,0,0.2)', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 1rem', color: '#1a2340' }}>{editing ? 'Editar Tienda AIOT' : 'Agregar Tienda AIOT'}</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '1rem', position: 'relative' }} ref={dropdownRef}>
                <label style={labelStyle}>Usuario responsable:</label>
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => { setUserSearch(e.target.value); setShowUserDropdown(true); setForm(prev => ({ ...prev, userId: '' })); }}
                  onFocus={() => setShowUserDropdown(true)}
                  placeholder="Buscar por nombre o MI ID..."
                  style={inputStyle}
                />
                {showUserDropdown && (
                  <div style={{ border: '1px solid #e0e0e0', borderRadius: '10px', marginTop: '0.4rem', maxHeight: '220px', overflowY: 'auto', backgroundColor: 'white', boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }}>
                    {filteredUsers.map(u => (
                      <div
                        key={u.userId}
                        onClick={() => {
                          setForm(prev => ({ ...prev, userId: u.userId }));
                          setUserSearch(fullName(u));
                          setShowUserDropdown(false);
                        }}
                        style={{ padding: '0.6rem 0.85rem', cursor: 'pointer', borderBottom: '1px solid #f0f0f0' }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f0f4ff'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <div style={{ fontWeight: 600, color: '#1a2340', fontSize: '0.9rem' }}>{fullName(u)}</div>
                        <div style={{ fontSize: '0.78rem', color: '#888' }}>MI ID: {u.miId} — {u.levelUser}</div>
                      </div>
                    ))}
                    {filteredUsers.length === 0 && (
                      <div style={{ padding: '0.85rem', color: '#888', fontSize: '0.85rem' }}>Sin resultados</div>
                    )}
                  </div>
                )}
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Nombre de la Tienda:</label>
                <input
                  type="text" maxLength={80} value={form.storeName}
                  onChange={(e) => setForm(prev => ({ ...prev, storeName: e.target.value }))}
                  placeholder="Ej: MI STORE CBBA" style={inputStyle}
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Ciudad:</label>
                <input
                  type="text" maxLength={45} value={form.city}
                  onChange={(e) => setForm(prev => ({ ...prev, city: e.target.value }))}
                  placeholder="Ej: Cochabamba" style={inputStyle}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <label style={labelStyle}>Capacidad:</label>
                  <input
                    type="number" min="0" value={form.capacity}
                    onChange={(e) => setForm(prev => ({ ...prev, capacity: e.target.value }))}
                    placeholder="Opcional" style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Categoría:</label>
                  <select value={form.category} onChange={(e) => setForm(prev => ({ ...prev, category: e.target.value }))} style={inputStyle}>
                    <option value="">Sin categoría</option>
                    {['S', 'A', 'B', 'C', 'D'].map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Mejor Modelo:</label>
                <input
                  type="text" maxLength={60} value={form.bestModel}
                  onChange={(e) => setForm(prev => ({ ...prev, bestModel: e.target.value }))}
                  placeholder="Opcional" style={inputStyle}
                />
              </div>
              {formError && (
                <div style={{ padding: '0.7rem 0.85rem', marginBottom: '1rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '8px', fontSize: '0.85rem' }}>
                  {formError}
                </div>
              )}
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button type="submit" disabled={saving} style={{
                  flex: 1, padding: '0.75rem', border: 'none', borderRadius: '10px',
                  background: saving ? '#adb5bd' : 'linear-gradient(135deg, #5470c6, #2d3f6e)',
                  color: 'white', fontWeight: 'bold', cursor: saving ? 'not-allowed' : 'pointer'
                }}>
                  {saving ? 'Guardando...' : editing ? 'Guardar Cambios' : 'Guardar'}
                </button>
                <button type="button" onClick={() => setShowForm(false)} style={{
                  flex: 1, padding: '0.75rem', border: '1px solid #dee2e6', borderRadius: '10px',
                  backgroundColor: 'white', color: '#666', fontWeight: 'bold', cursor: 'pointer'
                }}>
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deletingStore && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '1rem' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '1.5rem', width: '100%', maxWidth: '400px', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <h3 style={{ margin: '0 0 0.75rem', color: '#1a2340' }}>Eliminar Tienda</h3>
            <p style={{ margin: '0 0 1rem', color: '#555', fontSize: '0.9rem' }}>
              Vas a eliminar la tienda <strong>{deletingStore.storeName}</strong> ({deletingStore.city}). Esta acción no se puede deshacer.
            </p>
            {deleteError && (
              <div style={{ padding: '0.7rem 0.85rem', marginBottom: '1rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '8px', fontSize: '0.85rem' }}>
                {deleteError}
              </div>
            )}
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button onClick={handleDelete} disabled={deleting} style={{
                flex: 1, padding: '0.75rem', border: 'none', borderRadius: '10px',
                backgroundColor: deleting ? '#adb5bd' : '#dc3545',
                color: 'white', fontWeight: 'bold', cursor: deleting ? 'not-allowed' : 'pointer'
              }}>
                {deleting ? 'Eliminando...' : 'Eliminar'}
              </button>
              <button onClick={() => setDeletingStore(null)} style={{
                flex: 1, padding: '0.75rem', border: '1px solid #dee2e6', borderRadius: '10px',
                backgroundColor: 'white', color: '#666', fontWeight: 'bold', cursor: 'pointer'
              }}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default AiotStores;
