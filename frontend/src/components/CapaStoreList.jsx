import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { capaStoreService, userService, storeService, brandService } from '../services/api';

const thStyle = { padding: '0.9rem 1.25rem', textAlign: 'left', fontWeight: 'bold', color: '#495057', fontSize: '0.85rem' };
const tdStyle = { padding: '0.85rem 1.25rem', color: '#333', fontSize: '0.9rem' };
const inputStyle = {
  width: '100%', padding: '0.7rem 0.9rem', border: '1px solid #e0e0e0', borderRadius: '10px',
  fontSize: '0.95rem', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none', boxSizing: 'border-box'
};
const labelStyle = { display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '0.9rem' };

const fullName = (u) => `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email || `Usuario #${u.userId}`;

function CapaStoreList() {
  const { user: authUser } = useAuth();
  const readOnly = authUser?.levelUser === 'Inspector';
  const [capaStores, setCapaStores] = useState([]);
  const [users, setUsers] = useState([]);
  const [stores, setStores] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingCapa, setEditingCapa] = useState(null);
  const [deletingCapa, setDeletingCapa] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [filters, setFilters] = useState({});
  const [activeFilter, setActiveFilter] = useState(null);
  const [formData, setFormData] = useState({ user_id: '', store_code: '', best_brand: '', status: 'Activo' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [storeSearch, setStoreSearch] = useState('');
  const [showStoreDropdown, setShowStoreDropdown] = useState(false);
  const storeDropdownRef = useRef(null);
  const userDropdownRef = useRef(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [capaRes, usersRes, storesRes, brandsRes] = await Promise.all([
        capaStoreService.getCapaStores(),
        userService.getUsers(),
        storeService.getStores(),
        brandService.getBrands(),
      ]);
      setCapaStores(capaRes.data);
      setUsers(usersRes.data);
      setStores(storesRes.data);
      setBrands(brandsRes.data);
    } catch (err) {
      setError('Error al cargar tiendas CAPA: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  // Cierra el desplegable de usuario al hacer clic fuera
  useEffect(() => {
    const onClickOutside = (e) => {
      if (userDropdownRef.current && !userDropdownRef.current.contains(e.target)) {
        setShowUserDropdown(false);
      }
      if (storeDropdownRef.current && !storeDropdownRef.current.contains(e.target)) {
        setShowStoreDropdown(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const openForm = () => {
    setEditingCapa(null);
    setFormData({ user_id: '', store_code: '', best_brand: '', status: 'Activo' });
    setUserSearch('');
    setStoreSearch('');
    setFormError('');
    setShowForm(true);
  };

  const openEditForm = (cs) => {
    setEditingCapa(cs);
    setFormData({ user_id: cs.userId, store_code: cs.storeCode, best_brand: cs.bestBrand || '', status: cs.status || 'Activo' });
    setUserSearch('');
    setStoreSearch('');
    setFormError('');
    setShowForm(true);
  };

  const selectedUser = users.find(u => String(u.userId) === String(formData.userId || formData.user_id));
  const filteredUsers = users.filter(u =>
    fullName(u).toLowerCase().includes(userSearch.toLowerCase()) ||
    String(u.email || '').toLowerCase().includes(userSearch.toLowerCase())
  );

  const sortedStores = [...stores].sort((a, b) => (a.storeName || '').localeCompare(b.storeName || ''));
  const selectedStore = stores.find(st => String(st.storeCode) === String(formData.store_code));
  const filteredStores = sortedStores.filter(st =>
    (st.storeName || '').toLowerCase().includes(storeSearch.toLowerCase()) ||
    String(st.storeCode || '').toLowerCase().includes(storeSearch.toLowerCase()) ||
    (st.city || '').toLowerCase().includes(storeSearch.toLowerCase())
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        user_id: parseInt(formData.user_id),
        store_code: formData.store_code,
        best_brand: formData.best_brand,
        status: formData.status,
      };
      if (editingCapa) {
        await capaStoreService.updateCapaStore(editingCapa.capaStoresId, payload);
      } else {
        await capaStoreService.createCapaStore(payload);
      }
      setShowForm(false);
      loadData();
    } catch (err) {
      setFormError(`Error al ${editingCapa ? 'actualizar' : 'crear'} la tienda CAPA: ` + (err.response?.data?.error || err.message));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await capaStoreService.deleteCapaStore(deletingCapa.capaStoresId);
      setDeletingCapa(null);
      loadData();
    } catch (err) {
      alert('Error al eliminar la tienda CAPA: ' + (err.response?.data?.error || err.message));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'id', label: 'ID', value: c => c.capaStoresId },
    { key: 'usuario', label: 'Usuario', value: c => c.userName },
    { key: 'tienda', label: 'Tienda', value: c => `${c.storeName || ''} ${c.storeCode || ''}` },
    { key: 'mejorMarca', label: 'Mejor Marca', value: c => c.bestBrand },
    { key: 'estatus', label: 'Estatus', value: c => c.status },
  ];

  const filteredCapaStores = capaStores.filter(c =>
    columns.every(col => {
      const f = (filters[col.key] || '').toLowerCase();
      if (!f) return true;
      return String(col.value(c) ?? '').toLowerCase().includes(f);
    })
  );

  const filterInputStyle = { width: '100%', marginTop: '0.5rem', padding: '0.35rem 0.6rem', border: '1px solid #e0e0e0', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 'normal', boxSizing: 'border-box', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none' };

  const renderFilterableHeader = (col) => (
    <th key={col.key} style={{ ...thStyle, verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span>{col.label}</span>
        <button
          type="button"
          onClick={() => setActiveFilter(activeFilter === col.key ? null : col.key)}
          style={{ padding: '0.25rem', backgroundColor: 'transparent', border: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', color: filters[col.key] ? '#5470c6' : '#6c757d' }}
          title={`Buscar en ${col.label}`}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
        </button>
      </div>
      {activeFilter === col.key && (
        <input
          type="text"
          autoFocus
          placeholder={`Buscar ${col.label}...`}
          value={filters[col.key] || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, [col.key]: e.target.value }))}
          style={filterInputStyle}
        />
      )}
    </th>
  );

  if (loading) return <div style={{ textAlign: 'center', padding: '2rem', color: '#555' }}>Cargando...</div>;
  if (error) return <div style={{ padding: '1rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px' }}>{error}</div>;

  return (
    <div style={{ padding: '1rem', width: '100%', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', marginTop: '10px', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Tiendas de CAPA</h2>
          <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>{filteredCapaStores.length} de {capaStores.length} registro(s)</p>
        </div>
        {!readOnly && (<button onClick={openForm} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.15rem', background: 'linear-gradient(135deg, #5470c6, #2d3f6e)', color: 'white', border: 'none', borderRadius: '10px', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600, boxShadow: '0 4px 14px rgba(84,112,198,0.3)' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Crear Tienda CAPA
        </button>)}
      </div>

      {capaStores.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888', backgroundColor: 'white', borderRadius: '16px' }}>
          No hay tiendas CAPA registradas
        </div>
      ) : (
        <div style={{ overflowX: 'auto', backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'auto', minWidth: '650px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #eee' }}>
                {columns.map(col => renderFilterableHeader(col))}
                {!readOnly && <th style={{ ...thStyle, textAlign: 'center' }}>Acción</th>}
              </tr>
            </thead>
            <tbody>
              {filteredCapaStores.length === 0 && (
                <tr>
                  <td colSpan={columns.length + (readOnly ? 0 : 1)} style={{ padding: '1.5rem', textAlign: 'center', color: '#999', fontSize: '0.9rem' }}>
                    No se encontraron resultados para los filtros aplicados
                  </td>
                </tr>
              )}
              {filteredCapaStores.map((cs) => (
                <tr key={cs.capaStoresId} style={{ borderBottom: '1px solid #f0f0f0' }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8f9fb'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                  <td style={{ ...tdStyle, color: '#1a2340', fontWeight: 600 }}>{cs.capaStoresId}</td>
                  <td style={tdStyle}>{cs.userName || `Usuario #${cs.userId}`}</td>
                  <td style={tdStyle}>{cs.storeName ? `${cs.storeName} (${cs.storeCode})` : cs.storeCode}</td>
                  <td style={tdStyle}>{cs.bestBrand}</td>
                  <td style={tdStyle}>
                    <span style={{
                      padding: '0.2rem 0.65rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700,
                      backgroundColor: cs.status === 'Activo' ? '#d4edda' : '#f8d7da',
                      color: cs.status === 'Activo' ? '#155724' : '#721c24'
                    }}>
                      {cs.status}
                    </span>
                  </td>
                  {!readOnly && (
                    <td style={{ ...tdStyle, textAlign: 'center', whiteSpace: 'nowrap' }}>
                      <button
                        onClick={() => openEditForm(cs)}
                        title="Editar"
                        style={{
                          padding: '0.4rem', borderRadius: '8px', cursor: 'pointer',
                          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          marginRight: '0.4rem', border: '1px solid #007bff', backgroundColor: 'transparent', color: '#007bff'
                        }}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                      <button
                        onClick={() => setDeletingCapa(cs)}
                        title="Eliminar"
                        style={{
                          padding: '0.4rem', borderRadius: '8px', cursor: 'pointer',
                          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          border: '1px solid #dc3545', backgroundColor: 'transparent', color: '#dc3545'
                        }}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal de creación */}
      {showForm && (
        <div
          onClick={() => !saving && setShowForm(false)}
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 2000,
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'white', borderRadius: '16px', padding: '2rem',
              maxWidth: '450px', width: '100%',
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
            }}
          >
            <h3 style={{ margin: '0 0 1rem', color: '#1a2340' }}>{editingCapa ? 'Editar tienda CAPA' : 'Crear tiendas para CAPA'}</h3>
            {formError && (
              <div style={{ padding: '0.85rem 1rem', marginBottom: '1rem', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '10px', fontSize: '0.875rem' }}>{formError}</div>
            )}
            <form onSubmit={handleSubmit}>
              {/* Usuario con búsqueda */}
              <div style={{ marginBottom: '1rem', position: 'relative' }} ref={userDropdownRef}>
                <label style={labelStyle}>Usuario: *</label>
                <button
                  type="button"
                  onClick={() => setShowUserDropdown(v => !v)}
                  style={{ ...inputStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', textAlign: 'left', color: selectedUser ? '#333' : '#888' }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {selectedUser ? fullName(selectedUser) : 'Selecciona un usuario'}
                  </span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                    <polyline points="6 9 12 15 18 9"/>
                  </svg>
                </button>
                {showUserDropdown && (
                  <div style={{
                    position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50,
                    backgroundColor: 'white', border: '1px solid #e0e0e0', borderRadius: '10px',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.15)', marginTop: '0.25rem', overflow: 'hidden'
                  }}>
                    <div style={{ padding: '0.5rem', borderBottom: '1px solid #f0f0f0' }}>
                      <input
                        type="text"
                        autoFocus
                        placeholder="Buscar usuario..."
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        style={{ ...inputStyle, padding: '0.45rem 0.7rem', fontSize: '0.85rem' }}
                      />
                    </div>
                    <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                      {filteredUsers.length === 0 && (
                        <div style={{ padding: '0.75rem 1rem', color: '#888', fontSize: '0.85rem' }}>Sin resultados</div>
                      )}
                      {filteredUsers.map(u => (
                        <button
                          key={u.userId}
                          type="button"
                          onClick={() => { setFormData(prev => ({ ...prev, user_id: u.userId })); setShowUserDropdown(false); setUserSearch(''); }}
                          style={{
                            width: '100%', padding: '0.6rem 1rem', border: 'none', borderBottom: '1px solid #f5f5f5',
                            backgroundColor: String(formData.user_id) === String(u.userId) ? '#e3ecfd' : 'transparent',
                            cursor: 'pointer', textAlign: 'left', fontSize: '0.875rem', color: '#333'
                          }}
                        >
                          {fullName(u)}
                          <span style={{ display: 'block', fontSize: '0.75rem', color: '#888' }}>{u.levelUser} · {u.email}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {!formData.user_id && <input type="text" required style={{ position: 'absolute', opacity: 0, height: 0, pointerEvents: 'none' }} tabIndex={-1} value="" onChange={() => {}} />}
              </div>

              {/* Tienda con búsqueda */}
              <div style={{ marginBottom: '1rem', position: 'relative' }} ref={storeDropdownRef}>
                <label style={labelStyle}>Tienda: *</label>
                <button
                  type="button"
                  onClick={() => setShowStoreDropdown(v => !v)}
                  style={{ ...inputStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', textAlign: 'left', color: selectedStore ? '#333' : '#888' }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {selectedStore ? `${selectedStore.storeName} · ${selectedStore.city}` : 'Selecciona una tienda'}
                  </span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                    <polyline points="6 9 12 15 18 9"/>
                  </svg>
                </button>
                {showStoreDropdown && (
                  <div style={{
                    position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50,
                    backgroundColor: 'white', border: '1px solid #e0e0e0', borderRadius: '10px',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.15)', marginTop: '0.25rem', overflow: 'hidden'
                  }}>
                    <div style={{ padding: '0.5rem', borderBottom: '1px solid #f0f0f0' }}>
                      <input
                        type="text"
                        autoFocus
                        placeholder="Buscar tienda..."
                        value={storeSearch}
                        onChange={(e) => setStoreSearch(e.target.value)}
                        style={{ ...inputStyle, padding: '0.45rem 0.7rem', fontSize: '0.85rem' }}
                      />
                    </div>
                    <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                      {filteredStores.length === 0 && (
                        <div style={{ padding: '0.75rem 1rem', color: '#888', fontSize: '0.85rem' }}>Sin resultados</div>
                      )}
                      {filteredStores.map(st => (
                        <button
                          key={st.storeCode}
                          type="button"
                          onClick={() => { setFormData(prev => ({ ...prev, store_code: st.storeCode })); setShowStoreDropdown(false); setStoreSearch(''); }}
                          style={{
                            width: '100%', padding: '0.6rem 1rem', border: 'none', borderBottom: '1px solid #f5f5f5',
                            backgroundColor: String(formData.store_code) === String(st.storeCode) ? '#e3ecfd' : 'transparent',
                            cursor: 'pointer', textAlign: 'left', fontSize: '0.875rem', color: '#333'
                          }}
                        >
                          {st.storeName}
                          <span style={{ display: 'block', fontSize: '0.75rem', color: '#888' }}>{st.city} · {st.storeCode}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {!formData.store_code && <input type="text" required style={{ position: 'absolute', opacity: 0, height: 0, pointerEvents: 'none' }} tabIndex={-1} value="" onChange={() => {}} />}
              </div>

              {/* Mejor Marca */}
              <div style={{ marginBottom: '1rem' }}>
                <label htmlFor="best_brand" style={labelStyle}>Mejor Marca: *</label>
                <select
                  id="best_brand"
                  value={formData.best_brand}
                  onChange={(e) => setFormData(prev => ({ ...prev, best_brand: e.target.value }))}
                  required
                  style={{ ...inputStyle, cursor: 'pointer' }}
                >
                  <option value="">Selecciona una marca</option>
                  {brands.map(b => (
                    <option key={b.brandId} value={b.brandName}>{b.brandName}</option>
                  ))}
                </select>
              </div>

              {/* Estatus */}
              <div style={{ marginBottom: '1.5rem' }}>
                <label htmlFor="status" style={labelStyle}>Estatus: *</label>
                <select
                  id="status"
                  value={formData.status}
                  onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}
                  required
                  style={{ ...inputStyle, cursor: 'pointer' }}
                >
                  <option value="Activo">Activo</option>
                  <option value="Inactivo">Inactivo</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                  style={{ flex: 1, padding: '0.75rem', backgroundColor: 'white', color: '#555', border: '1px solid #ddd', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ flex: 1, padding: '0.75rem', background: 'linear-gradient(135deg, #5470c6, #2d3f6e)', color: 'white', border: 'none', borderRadius: '10px', cursor: saving ? 'not-allowed' : 'pointer', fontWeight: 'bold' }}
                >
                  {saving ? 'Guardando...' : editingCapa ? 'Guardar' : 'Crear'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de confirmación de eliminación */}
      {deletingCapa && (
        <div
          onClick={() => !deleting && setDeletingCapa(null)}
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 2000,
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'white', borderRadius: '16px', padding: '2rem',
              maxWidth: '400px', width: '100%', textAlign: 'center',
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
            }}
          >
            <div style={{
              width: '56px', height: '56px', margin: '0 auto 1rem', borderRadius: '50%',
              backgroundColor: '#fdecea', display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#c0392b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </div>
            <h3 style={{ margin: '0 0 0.5rem', color: '#1a2340' }}>¿Eliminar tienda CAPA?</h3>
            <p style={{ margin: '0 0 1.5rem', color: '#666', fontSize: '0.9rem' }}>
              Se eliminará el registro de <strong>{deletingCapa.storeName || deletingCapa.storeCode}</strong>. Esta acción no se puede deshacer.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={() => setDeletingCapa(null)}
                disabled={deleting}
                style={{ flex: 1, padding: '0.75rem', backgroundColor: 'white', color: '#555', border: '1px solid #ddd', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                style={{ flex: 1, padding: '0.75rem', backgroundColor: '#c0392b', color: 'white', border: 'none', borderRadius: '10px', cursor: deleting ? 'not-allowed' : 'pointer', fontWeight: 'bold' }}
              >
                {deleting ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CapaStoreList;
