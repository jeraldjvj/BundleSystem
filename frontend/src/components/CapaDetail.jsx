import { useState, useEffect } from 'react';
import { capaDatabaseService } from '../services/api';

const ROWS_PER_PAGE = 50;

const thStyle = { padding: '0.9rem 1.25rem', textAlign: 'left', fontWeight: 'bold', color: '#495057', fontSize: '0.85rem' };
const tdStyle = { padding: '0.85rem 1.25rem', color: '#333', fontSize: '0.9rem' };

function formatDate(dateValue) {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (isNaN(d)) return String(dateValue).slice(0, 10);
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function CapaDetail() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const response = await capaDatabaseService.getCapaDatabase();
        setRecords(response.data);
      } catch (err) {
        setError('Error al cargar el detalle de CAPA: ' + err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const totalPages = Math.max(1, Math.ceil(records.length / ROWS_PER_PAGE));
  const page = Math.min(currentPage, totalPages);
  const startIdx = (page - 1) * ROWS_PER_PAGE;
  const pageRows = records.slice(startIdx, startIdx + ROWS_PER_PAGE);

  if (loading) return <div style={{ textAlign: 'center', padding: '2rem', color: '#555' }}>Cargando...</div>;
  if (error) return <div style={{ padding: '1rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px' }}>{error}</div>;

  return (
    <div style={{ padding: '1rem', width: '100%', boxSizing: 'border-box' }}>
      <div style={{ marginBottom: '1.5rem', marginTop: '10px' }}>
        <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Detalle de CAPA</h2>
        <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>{records.length} registro(s)</p>
      </div>

      {records.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888', backgroundColor: 'white', borderRadius: '16px' }}>
          No hay registros en CAPA
        </div>
      ) : (
        <div style={{ overflowX: 'auto', backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'auto', minWidth: '650px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #eee' }}>
                <th style={thStyle}>Nº</th>
                <th style={thStyle}>Usuario</th>
                <th style={thStyle}>Tienda</th>
                <th style={thStyle}>Marca</th>
                <th style={thStyle}>Modelo</th>
                <th style={thStyle}>Cantidad de Ventas</th>
                <th style={thStyle}>Semana</th>
                <th style={thStyle}>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((row, idx) => (
                <tr key={row.capaDatabaseId} style={{ borderBottom: '1px solid #f0f0f0' }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8f9fb'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                  <td style={{ ...tdStyle, color: '#1a2340', fontWeight: 600 }}>{startIdx + idx + 1}</td>
                  <td style={tdStyle}>{row.userName || '—'}</td>
                  <td style={tdStyle}>{row.storeName ? `${row.storeName} (${row.storeCode})` : '—'}</td>
                  <td style={tdStyle}>{row.brandName || '—'}</td>
                  <td style={tdStyle}>{row.brandModelName || `Modelo #${row.brandModelId}`}</td>
                  <td style={tdStyle}>{row.qtySales}</td>
                  <td style={tdStyle}>{row.week}</td>
                  <td style={tdStyle}>{formatDate(row.date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {records.length > ROWS_PER_PAGE && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.9rem', marginTop: '1.25rem', color: '#555' }}>
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              width: '36px', height: '36px', borderRadius: '10px', border: '1px solid #e0e0e0',
              backgroundColor: page === 1 ? '#f5f5f5' : 'white', cursor: page === 1 ? 'not-allowed' : 'pointer', color: '#555'
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          <span style={{ fontSize: '0.9rem' }}>
            Página <strong>{page}</strong> de <strong>{totalPages}</strong>
            <span style={{ color: '#999', marginLeft: '0.5rem' }}>
              ({startIdx + 1}-{Math.min(startIdx + ROWS_PER_PAGE, records.length)} de {records.length})
            </span>
          </span>
          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              width: '36px', height: '36px', borderRadius: '10px', border: '1px solid #e0e0e0',
              backgroundColor: page === totalPages ? '#f5f5f5' : 'white', cursor: page === totalPages ? 'not-allowed' : 'pointer', color: '#555'
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        </div>
      )}
    </div>
  );
}

export default CapaDetail;
