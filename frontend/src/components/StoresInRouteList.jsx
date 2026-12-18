import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { storesInRouteService, userService } from '../services/api';
import StoresInRouteImport from './StoresInRouteImport';

const thStyle = { padding: '0.9rem 1.25rem', textAlign: 'left', fontWeight: 'bold', color: '#495057', fontSize: '0.85rem', verticalAlign: 'top' };
const tdStyle = { padding: '0.85rem 1.25rem', color: '#333', fontSize: '0.9rem' };
const inputStyle = {
  width: '100%', padding: '0.7rem 0.9rem', border: '1px solid #e0e0e0', borderRadius: '10px',
  fontSize: '0.95rem', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none', boxSizing: 'border-box'
};
const actionBtn = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  width: '32px', height: '32px', borderRadius: '8px', border: '1px solid',
  cursor: 'pointer', marginRight: '0.4rem', backgroundColor: 'transparent'
};
const headerBtn = {
  display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
  padding: '0.55rem 1.1rem', borderRadius: '10px', cursor: 'pointer',
  fontSize: '0.875rem', fontWeight: 600
};

const fullName = (u) => `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email || `Usuario #${u.userId}`;

function StoresInRouteList() {
  const { user: authUser } = useAuth();
  const readOnly = authUser?.levelUser === 'Inspector';
  const [entries, setEntries] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({});
  const [activeFilter, setActiveFilter] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 100;

  const [showImport, setShowImport] = useState(false);
  const [reassigning, setReassigning] = useState(null);
  const [userSearch, setUserSearch] = useState('');
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [savingReassign, setSavingReassign] = useState(false);
  const [reassignError, setReassignError] = useState('');
  const userDropdownRef = useRef(null);

  const [deletingEntry, setDeletingEntry] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [entriesRes, usersRes] = await Promise.all([
        storesInRouteService.getAll(),
        userService.getUsers(),
      ]);
      setEntries(entriesRes.data);
      setUsers(usersRes.data);
      setError('');
    } catch (err) {
      setError('Error al cargar tiendas en ruta: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (userDropdownRef.current && !userDropdownRef.current.contains(e.target)) {
        setShowUserDropdown(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const columns = [
    { key: 'storeCode', label: 'Código', value: e => e.storeCode },
    { key: 'storeName', label: 'Nombre', value: e => e.storeName || '' },
    { key: 'city', label: 'Ciudad', value: e => e.city || '' },
    { key: 'userName', label: 'Nombre de Usuario', value: e => e.userName || '' },
    { key: 'miId', label: 'MI ID', value: e => e.miId || '' },
  ];

  const filteredEntries = entries.filter(e =>
    columns.every(c => {
      const f = (filters[c.key] || '').toLowerCase();
      if (!f) return true;
      return String(c.value(e) ?? '').toLowerCase().includes(f);
    })
  );

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / pageSize));
  const paginatedEntries = filteredEntries.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const openReassign = (entry) => {
    setReassigning(entry);
    setUserSearch('');
    setSelectedUserId('');
    setReassignError('');
    setShowUserDropdown(false);
  };

  const filteredUsers = users.filter(u =>
    String(u.userId) !== String(reassigning?.userId) &&
    (fullName(u).toLowerCase().includes(userSearch.toLowerCase()) ||
      String(u.miId || '').toLowerCase().includes(userSearch.toLowerCase()) ||
      String(u.email || '').toLowerCase().includes(userSearch.toLowerCase()))
  ).slice(0, 8);

  const handleReassign = async (e) => {
    e.preventDefault();
    if (!selectedUserId) {
      setReassignError('Selecciona un usuario de la lista');
      return;
    }
    setSavingReassign(true);
    setReassignError('');
    try {
      await storesInRouteService.update(reassigning.storesInRouteId, { user_id: parseInt(selectedUserId) });
      setReassigning(null);
      loadData();
    } catch (err) {
      setReassignError(err.response?.data?.error || err.message || 'Error al reasignar la tienda');
    } finally {
      setSavingReassign(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await storesInRouteService.remove(deletingEntry.storesInRouteId);
      setDeletingEntry(null);
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al eliminar el registro: ' + err.message);
      setDeletingEntry(null);
    } finally {
      setDeleting(false);
    }
  };

  if (showImport) {
    return (
      <StoresInRouteImport
        onImportComplete={() => { setShowImport(false); loadData(); }}
        onCancel={() => setShowImport(false)}
      />
    );
  }

  return (
    <div style={{ padding: '1rem', width: '100%', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Tiendas en Ruta</h2>
          <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>{filteredEntries.length} de {entries.length} tienda(s)</p>
        </div>
        {!readOnly && (
          <button onClick={() => setShowImport(true)} style={{ ...headerBtn, background: 'linear-gradient(135deg, #5470c6, #2d3f6e)', color: 'white', border: 'none', boxShadow: '0 4px 14px rgba(84,112,198,0.3)' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
            Importar datos
          </button>
        )}
      </div>

      {error && (
        <div style={{ padding: '0.85rem 1rem', marginBottom: '1.25rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px', fontSize: '0.875rem', whiteSpace: 'pre-line' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888' }}>Cargando...</div>
      ) : entries.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888', backgroundColor: 'white', borderRadius: '16px' }}>
          No hay tiendas en ruta registradas. Usa el botón "Importar datos" para agregarlas desde un archivo Excel.
        </div>
      ) : (
        <div style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '750px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #eee' }}>
                {columns.map(col => (
                  <th key={col.key} style={thStyle}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      {col.label}
                      <button
                        onClick={() => setActiveFilter(activeFilter === col.key ? null : col.key)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: activeFilter === col.key || filters[col.key] ? '#5470c6' : '#adb5bd' }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                        </svg>
                      </button>
                    </div>
                    {activeFilter === col.key && (
                      <input
                        autoFocus
                        type="text"
                        placeholder="Buscar..."
                        value={filters[col.key] || ''}
                        onChange={(e) => {
                          setFilters(prev => ({ ...prev, [col.key]: e.target.value }));
                          setCurrentPage(1);
                        }}
                        style={{ width: '100%', marginTop: '0.5rem', padding: '0.35rem 0.6rem', border: '1px solid #e0e0e0', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 'normal', boxSizing: 'border-box', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none' }}
                      />
                    )}
                  </th>
                ))}
                {!readOnly && <th style={{ ...thStyle, textAlign: 'center' }}>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {paginatedEntries.map((entry) => (
                <tr key={entry.storesInRouteId} style={{ borderBottom: '1px solid #f0f0f0' }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8f9fb'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                  <td style={{ ...tdStyle, color: '#1a2340', fontWeight: 600 }}>{entry.storeCode}</td>
                  <td style={tdStyle}>{entry.storeName || '-'}</td>
                  <td style={tdStyle}>{entry.city || '-'}</td>
                  <td style={tdStyle}>{entry.userName || '-'}</td>
                  <td style={tdStyle}>{entry.miId || '-'}</td>
                  {!readOnly && (
                    <td style={{ ...tdStyle, textAlign: 'center', whiteSpace: 'nowrap' }}>
                      <button
                        onClick={() => openReassign(entry)}
                        title="Reasignar Tienda"
                        style={{ ...actionBtn, color: '#17a2b8', borderColor: '#17a2b8' }}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M1.2 18c0-3.5 1.7-5.2 3.8-5.2s3.8 1.7 3.8 5.2"></path>
                          <circle cx="5" cy="6.5" r="2.5"></circle>
                          <path d="M15.2 18c0-3.5 1.7-5.2 3.8-5.2s3.8 1.7 3.8 5.2"></path>
                          <circle cx="19" cy="6.5" r="2.5"></circle>
                          <path d="M10 10.5h4"></path>
                          <path d="M12.5 9l1.7 1.5-1.7 1.5"></path>
                          <path d="M14 14.5h-4"></path>
                          <path d="M11.5 13l-1.7 1.5 1.7 1.5"></path>
                        </svg>
                      </button>
                      <button
                        onClick={() => setDeletingEntry(entry)}
                        title="Eliminar"
                        style={{ ...actionBtn, color: '#dc3545', borderColor: '#dc3545', marginRight: 0 }}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                        </svg>
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {paginatedEntries.length === 0 && (
                <tr>
                  <td colSpan={columns.length + (readOnly ? 0 : 1)} style={{ ...tdStyle, textAlign: 'center', color: '#888', padding: '2rem' }}>
                    No se encontraron tiendas con los filtros aplicados
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', marginTop: '1.25rem' }}>
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            style={{ padding: '0.45rem 1rem', borderRadius: '8px', border: '1px solid #ddd', backgroundColor: 'white', cursor: currentPage === 1 ? 'not-allowed' : 'pointer', color: currentPage === 1 ? '#adb5bd' : '#2d3f6e', fontWeight: 600, fontSize: '0.85rem' }}
          >
            Anterior
          </button>
          <span style={{ fontSize: '0.85rem', color: '#666' }}>Página {currentPage} de {totalPages}</span>
          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            style={{ padding: '0.45rem 1rem', borderRadius: '8px', border: '1px solid #ddd', backgroundColor: 'white', cursor: currentPage === totalPages ? 'not-allowed' : 'pointer', color: currentPage === totalPages ? '#adb5bd' : '#2d3f6e', fontWeight: 600, fontSize: '0.85rem' }}
          >
            Siguiente
          </button>
        </div>
      )}

      {/* Modal de reasignación */}
      {reassigning && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '16px', width: '100%', maxWidth: '480px', overflow: 'hidden', boxShadow: '0 12px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ background: 'linear-gradient(135deg, #1a2340, #2d3f6e)', padding: '1.25rem 1.5rem', color: 'white' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Reasignar Tienda</h3>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.82rem', opacity: 0.75 }}>
                {reassigning.storeName} ({reassigning.storeCode}) — actualmente asignada a {reassigning.userName || 'sin usuario'}
              </p>
            </div>
            <form onSubmit={handleReassign} style={{ padding: '1.5rem' }}>
              {reassignError && (
                <div style={{ padding: '0.7rem 0.9rem', marginBottom: '1rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px', fontSize: '0.85rem' }}>
                  {reassignError}
                </div>
              )}
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '0.9rem' }}>Nuevo usuario:</label>
              <div ref={userDropdownRef} style={{ position: 'relative', marginBottom: '1.25rem' }}>
                <input
                  type="text"
                  placeholder="Buscar por nombre, MI ID o correo..."
                  value={userSearch}
                  onChange={(e) => { setUserSearch(e.target.value); setShowUserDropdown(true); }}
                  onFocus={() => setShowUserDropdown(true)}
                  style={inputStyle}
                />
                {showUserDropdown && userSearch && (
                  <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, backgroundColor: 'white', border: '1px solid #e0e0e0', borderRadius: '10px', marginTop: '4px', maxHeight: '220px', overflowY: 'auto', zIndex: 10, boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }}>
                    {filteredUsers.length === 0 ? (
                      <div style={{ padding: '0.75rem 1rem', color: '#888', fontSize: '0.85rem' }}>Sin resultados</div>
                    ) : filteredUsers.map(u => (
                      <div
                        key={u.userId}
                        onClick={() => {
                          setSelectedUserId(String(u.userId));
                          setUserSearch(`${fullName(u)} — MI ID: ${u.miId || '-'}`);
                          setShowUserDropdown(false);
                        }}
                        style={{ padding: '0.65rem 1rem', cursor: 'pointer', fontSize: '0.88rem', color: '#333', borderBottom: '1px solid #f0f0f0', display: 'flex', flexDirection: 'column', gap: '0.1rem' }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f0f4ff'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <strong style={{ display: 'block', whiteSpace: 'normal', wordBreak: 'break-word' }}>{fullName(u)}</strong>
                        <span style={{ color: '#888', fontSize: '0.8rem' }}>MI ID: {u.miId || '-'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  type="submit"
                  disabled={savingReassign}
                  style={{ flex: 1, padding: '0.75rem', border: 'none', borderRadius: '10px', cursor: savingReassign ? 'not-allowed' : 'pointer', background: 'linear-gradient(135deg, #5470c6, #2d3f6e)', color: 'white', fontWeight: 'bold', fontSize: '0.95rem' }}
                >
                  {savingReassign ? 'Guardando...' : 'Reasignar'}
                </button>
                <button
                  type="button"
                  onClick={() => setReassigning(null)}
                  style={{ flex: 1, padding: '0.75rem', backgroundColor: 'white', color: '#555', border: '1px solid #ddd', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.95rem' }}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de confirmación de eliminación */}
      {deletingEntry && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '16px', width: '100%', maxWidth: '420px', padding: '2rem', textAlign: 'center', boxShadow: '0 12px 40px rgba(0,0,0,0.2)' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#fdecea', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#dc3545" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
            </div>
            <h3 style={{ margin: '0 0 0.5rem', color: '#1a2340' }}>¿Eliminar registro?</h3>
            <p style={{ margin: '0 0 1.5rem', color: '#666', fontSize: '0.9rem' }}>
              Vas a quitar <strong>{deletingEntry.storeName} ({deletingEntry.storeCode})</strong> de la ruta de {deletingEntry.userName || 'su usuario'}. Esta acción no se puede deshacer.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={() => setDeletingEntry(null)}
                style={{ flex: 1, padding: '0.7rem', backgroundColor: 'white', color: '#555', border: '1px solid #ddd', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.9rem' }}
              >
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                style={{ flex: 1, padding: '0.7rem', border: 'none', borderRadius: '10px', backgroundColor: '#dc3545', color: 'white', cursor: deleting ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '0.9rem' }}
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

export default StoresInRouteList;
