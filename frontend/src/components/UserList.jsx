import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { userService, API_BASE } from '../services/api';

function UserList({ onEdit, onRefresh, onCreate }) {
  const { user: authUser } = useAuth();
  const readOnly = authUser?.levelUser === 'Inspector';
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({});
  const [activeFilter, setActiveFilter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadUsers();
  }, [onRefresh]);

  const columns = [
    { key: 'fullName', label: 'Nombre Completo', value: u => `${u.firstName || ''} ${u.lastName || ''}`.trim() },
    { key: 'miId', label: 'MI ID', value: u => u.miId || '' },
    { key: 'email', label: 'Email', value: u => u.email || '' },
    { key: 'levelUser', label: 'Nivel', value: u => u.levelUser || '' },
    { key: 'departmentArea', label: 'Departamento', value: u => u.departmentArea || '' },
    { key: 'city', label: 'Ciudad', value: u => u.city || '' },
    { key: 'status', label: 'Estado', value: u => u.status || '' },
  ];

  const filteredUsers = users.filter(u =>
    columns.every(c => {
      const f = (filters[c.key] || '').toLowerCase();
      if (!f) return true;
      return String(c.value(u) ?? '').toLowerCase().includes(f);
    })
  );

  const loadUsers = async () => {
    try {
      setLoading(true);
      const response = await userService.getUsers();
      setUsers(response.data);
    } catch (err) {
      setError('Error al cargar usuarios: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '2rem' }}>Cargando...</div>;
  if (error) return <div style={{ padding: '0.85rem 1.25rem', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '4px' }}>{error}</div>;

  return (
    <div style={{ padding: '1rem', width: '100%', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', marginTop: '10px', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Gestión de Usuarios</h2>
          <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>{filteredUsers.length} de {users.length} usuario(s)</p>
        </div>
        {!readOnly && (<button onClick={onCreate} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.15rem', background: 'linear-gradient(135deg, #5470c6, #2d3f6e)', color: 'white', border: 'none', borderRadius: '10px', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600, boxShadow: '0 4px 14px rgba(84,112,198,0.3)' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Crear Usuario
        </button>)}
      </div>

      {users.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888', backgroundColor: 'white', borderRadius: '16px' }}>
          No hay usuarios registrados
        </div>
      ) : (
        <div style={{ overflowX: 'auto', backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'auto', minWidth: '800px' }}>
          <thead>
            <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #eee' }}>
              <th style={{ padding: '0.9rem 1.25rem', textAlign: 'center', fontWeight: 'bold', color: '#495057', fontSize: '0.85rem', verticalAlign: 'middle' }}>Foto de Perfil</th>
              {columns.map(col => (
                <th key={col.key} style={{ padding: '0.9rem 1.25rem', textAlign: 'left', fontWeight: 'bold', color: '#495057', fontSize: '0.85rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span>{col.label}</span>
                    <button
                      onClick={() => setActiveFilter(activeFilter === col.key ? null : col.key)}
                      style={{
                        padding: '0.25rem',
                        backgroundColor: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        color: filters[col.key] ? '#007bff' : '#6c757d'
                      }}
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
                      style={{
                        width: '100%',
                        marginTop: '0.5rem',
                        padding: '0.35rem 0.6rem',
                        border: '1px solid #e0e0e0',
                        borderRadius: '6px',
                        fontSize: '0.8rem',
                        fontWeight: 'normal',
                        boxSizing: 'border-box',
                        backgroundColor: '#f8f9fa',
                        color: '#333',
                        colorScheme: 'light',
                        outline: 'none'
                      }}
                    />
                  )}
                </th>
              ))}
              {!readOnly && (<th style={{ padding: '0.9rem 1.25rem', textAlign: 'center', fontWeight: 'bold', color: '#495057', fontSize: '0.85rem' }}>Acciones</th>)}
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((user) => {
              const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
              const initials = ((user.firstName?.charAt(0) || '') + (user.lastName?.charAt(0) || '')).toUpperCase() || user.email?.charAt(0).toUpperCase() || 'U';
              const photoUrl = user.profilePicture
                ? (user.profilePicture.startsWith('http') ? user.profilePicture : `${API_BASE}/uploads/${user.profilePicture}`)
                : null;
              return (
              <tr key={user.userId} style={{ borderBottom: '1px solid #f0f0f0' }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8f9fb'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                <td style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt={fullName}
                      style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #dee2e6', display: 'inline-block' }}
                    />
                  ) : (
                    <div style={{
                      width: '42px', height: '42px', borderRadius: '50%', margin: '0 auto',
                      background: 'linear-gradient(135deg, #5470c6, #2d3f6e)', color: 'white',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 'bold', fontSize: '0.95rem', border: '2px solid #dee2e6'
                    }}>
                      {initials}
                    </div>
                  )}
                </td>
                {columns.map(col => (
                  <td key={col.key} style={{ padding: '0.85rem 1.25rem', color: '#333' }}>
                    {col.key === 'status' ? (
                      <span style={{
                        padding: '0.25rem 0.75rem', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 'bold',
                        backgroundColor: user.status === 'active' ? '#d4edda' : '#f8d7da',
                        color: user.status === 'active' ? '#155724' : '#721c24',
                        border: `1px solid ${user.status === 'active' ? '#c3e6cb' : '#f5c6cb'}`
                      }}>
                        {user.status === 'active' ? 'Active' : 'Inactive'}
                      </span>
                    ) : (
                      col.value(user) || '-'
                    )}
                  </td>
                ))}
                {!readOnly && (<td style={{ padding: '0.85rem 1.25rem', textAlign: 'center' }}>
                  <button
                    onClick={() => onEdit(user)}
                    title="Editar"
                    style={{
                      padding: '0.4rem', backgroundColor: 'transparent', color: '#007bff',
                      border: '1px solid #007bff', borderRadius: '6px', cursor: 'pointer',
                      marginRight: '0.5rem', display: 'inline-flex', alignItems: 'center'
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                      <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z"/>
                    </svg>
                  </button>
                </td>)}
              </tr>
              );
            })}
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={columns.length + 2} style={{ padding: '2rem', textAlign: 'center', color: '#666' }}>
                  No se encontraron resultados con los filtros aplicados
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}

export default UserList;
