import { useState, useEffect } from 'react';

const thStyle = { padding: '0.9rem 1.25rem', textAlign: 'left', fontWeight: 'bold', color: '#495057', fontSize: '0.85rem', verticalAlign: 'top' };
const tdStyle = { padding: '0.85rem 1.25rem', color: '#333', fontSize: '0.9rem' };

// Tabla generica de visualizacion para las paginas de la seccion AIOT:
// columnas con filtro buscable, paginacion y conteo de registros
function AiotTable({ title, subtitle, columns, fetchData, rowKey, emptyMessage, headerAction = null, refreshKey = 0 }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({});
  const [activeFilter, setActiveFilter] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 100;

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetchData();
        setRows(res.data);
        setError('');
      } catch (err) {
        setError('Error al cargar los datos: ' + (err.response?.data?.error || err.message));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [fetchData, refreshKey]);

  const filteredRows = rows.filter(r =>
    columns.every(c => {
      const f = (filters[c.key] || '').toLowerCase();
      if (!f) return true;
      return String(c.value(r) ?? '').toLowerCase().includes(f);
    })
  );

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const paginatedRows = filteredRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div style={{ padding: '1rem', width: '100%', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>{title}</h2>
          <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>
            {subtitle ? `${subtitle} — ` : ''}{filteredRows.length} de {rows.length} registro(s)
          </p>
        </div>
        {headerAction}
      </div>

      {error && (
        <div style={{ padding: '0.85rem 1rem', marginBottom: '1.25rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px', fontSize: '0.875rem' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888' }}>Cargando...</div>
      ) : rows.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888', backgroundColor: 'white', borderRadius: '16px' }}>
          {emptyMessage || 'No hay registros.'}
        </div>
      ) : (
        <div style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '700px' }}>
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
              </tr>
            </thead>
            <tbody>
              {paginatedRows.map((row) => (
                <tr key={row[rowKey]} style={{ borderBottom: '1px solid #f0f0f0' }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8f9fb'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                  {columns.map(col => (
                    <td key={col.key} style={{ ...tdStyle, ...(col.tdStyle || {}) }}>
                      {col.render ? col.render(row) : (col.value(row) ?? '-')}
                    </td>
                  ))}
                </tr>
              ))}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={columns.length} style={{ padding: '2rem', textAlign: 'center', color: '#666' }}>
                    No se encontraron resultados con los filtros aplicados
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', padding: '0.85rem', borderTop: '1px solid #f0f0f0' }}>
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                style={{ padding: '0.35rem 0.9rem', borderRadius: '8px', border: '1px solid #dee2e6', backgroundColor: 'white', color: currentPage === 1 ? '#adb5bd' : '#2d3f6e', cursor: currentPage === 1 ? 'default' : 'pointer', fontSize: '0.85rem' }}
              >
                Anterior
              </button>
              <span style={{ fontSize: '0.85rem', color: '#666' }}>Página {currentPage} de {totalPages}</span>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                style={{ padding: '0.35rem 0.9rem', borderRadius: '8px', border: '1px solid #dee2e6', backgroundColor: 'white', color: currentPage === totalPages ? '#adb5bd' : '#2d3f6e', cursor: currentPage === totalPages ? 'default' : 'pointer', fontSize: '0.85rem' }}
              >
                Siguiente
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default AiotTable;
