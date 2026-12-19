import { useState, useEffect } from 'react';
import * as XLSX from 'xlsx-js-style';
import { saleService } from '../services/api';
import { useAuth } from '../context/AuthContext';

// creationTime llega como fecha ISO; el navegador la convierte a la hora
// local de Bolivia, igual que en Detalle de Entrega
const dateDisplay = (t) => new Date(t).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
const timeDisplay = (t) => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false });

const inputStyle = {
  width: '100%', padding: '0.7rem', border: '1px solid #e0e0e0', borderRadius: '10px',
  fontSize: '0.95rem', boxSizing: 'border-box', backgroundColor: '#f8f9fa', color: '#333', outline: 'none'
};

function SaleDetail() {
  const { user } = useAuth();
  const [sales, setSales] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({});
  const [activeFilter, setActiveFilter] = useState(null);
  const [editingSale, setEditingSale] = useState(null);
  const [deletingSale, setDeletingSale] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [updatingDistributors, setUpdatingDistributors] = useState(false);
  const [distributorMsg, setDistributorMsg] = useState('');
  const pageSize = 50;

  useEffect(() => { setPage(1); }, [filters]);

  const level = user?.levelUser?.toLowerCase();
  const canSeeProfiles = level !== 'field force';
  const isOfficeManager = user?.levelUser === 'Office Manager';

  const load = async () => {
    try {
      const res = await saleService.getSales();
      setSales(res.data);
    } catch (err) {
      setError('Error al cargar las ventas: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [user]);

  const handleUpdateDistributors = async () => {
    setUpdatingDistributors(true);
    setDistributorMsg('');
    setError('');
    try {
      const res = await saleService.updateDistributors();
      const { total, matched, updated } = res.data;
      setDistributorMsg(`Verificación completada: ${matched} de ${total} ventas tienen su IMEI en la base de datos. Se actualizó el distribuidor en ${updated} venta(s).`);
      await load();
    } catch (err) {
      setError('Error al actualizar distribuidores: ' + (err.response?.data?.error || err.message));
    } finally {
      setUpdatingDistributors(false);
    }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '2rem' }}>Cargando ventas…</div>;
  if (error && !sales) return <div style={{ padding: '1rem', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '4px' }}>{error}</div>;

  const modelLabel = (s) => `${s.modelName || 'Desconocido'}${s.ram && s.rom ? ` (${s.ram}/${s.rom})` : ''}`;

  const columns = [
    { key: 'usuario', label: 'Usuario', value: s => s.registered_by },
    { key: 'imei', label: 'IMEI', value: s => s.imei1 },
    { key: 'modelo', label: 'Modelo', value: modelLabel },
    { key: 'tienda', label: 'Tienda', value: s => s.storeName || s.storeCode },
    { key: 'ff', label: 'Encargado de FF', value: s => s.ffManagerName },
    { key: 'ciudad', label: 'Ciudad', value: s => s.city },
    { key: 'distribuidor', label: 'Distribuidor', value: s => s.distributorName },
    { key: 'estado', label: 'Estado', value: s => s.status },
    {
      key: 'fecha', label: 'Fecha',
      value: s => dateDisplay(s.creationTime),
      filterValue: s => {
        const d = new Date(s.creationTime);
        const p = n => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
      }
    },
  ];

  const filteredSales = sales.filter(s =>
    columns.every(c => {
      const f = (filters[c.key] || '').toLowerCase();
      if (!f) return true;
      const val = c.filterValue ? c.filterValue(s) : c.value(s);
      return String(val ?? '').toLowerCase().includes(f);
    })
  );

  // Fechas unicas con ventas, mas reciente primero
  const fechaColDef = columns.find(c => c.key === 'fecha');
  const dateCounts = {};
  sales.forEach(sale => {
    const key = fechaColDef.filterValue(sale);
    if (key && key !== 'NaN-NaN-NaN') dateCounts[key] = (dateCounts[key] || 0) + 1;
  });
  const dateOptions = Object.keys(dateCounts).sort().reverse().map(key => {
    const d = new Date(key + 'T12:00:00');
    let label = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    label = label.charAt(0).toUpperCase() + label.slice(1);
    return { value: key, label: `${label} (${dateCounts[key]})` };
  });

  const totalPages = Math.max(1, Math.ceil(filteredSales.length / pageSize));
  const pageSales = filteredSales.slice((page - 1) * pageSize, page * pageSize);

  const exportToExcel = () => {
    const exportCols = [
      { label: 'Nombre de Usuario', value: s => s.registered_by, onlyAdmin: true },
      { label: 'Mi ID', value: s => s.mi_id, onlyAdmin: true },
      { label: 'IMEI', value: s => s.imei1 },
      { label: 'Modelo Smartphone', value: modelLabel },
      { label: 'Nombre de Tienda', value: s => s.storeName },
      { label: 'Codigo de Tienda', value: s => s.storeCode },
      { label: 'Encargado de FF', value: s => s.ffManagerName },
      { label: 'MI ID de Encargado', value: s => s.ffManagerMiId },
      { label: 'Ciudad', value: s => s.city, onlyAdmin: true },
      { label: 'Distribuidor', value: s => s.distributorName },
      { label: 'Estado', value: s => s.status },
    ].filter(c => canSeeProfiles || !c.onlyAdmin);
    const headers = ['Nº', ...exportCols.map(c => c.label), 'Fecha de Venta'];
    const rows = filteredSales.map((s, i) => [
      i + 1,
      ...exportCols.map(c => c.value(s) || '—'),
      (() => { const t = new Date(s.creationTime); const p = n => String(n).padStart(2, '0'); return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())} ${p(t.getHours())}:${p(t.getMinutes())}:${p(t.getSeconds())}`; })(),
    ]);
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    ws['!cols'] = headers.map((_, i) => ({ wch: i === 0 ? 5 : 22 }));
    const headerStyle = {
      fill: { fgColor: { rgb: '2D3F6E' } },
      font: { color: { rgb: 'FFFFFF' }, bold: true, sz: 11 },
      alignment: { horizontal: 'center', vertical: 'center' }
    };
    headers.forEach((_, i) => {
      const cell = ws[XLSX.utils.encode_cell({ r: 0, c: i })];
      if (cell) cell.s = headerStyle;
    });
    ws['!rows'] = [{ hpt: 22 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Ventas');
    const now = new Date();
    const p = n => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}_${p(now.getHours())}-${p(now.getMinutes())}-${p(now.getSeconds())}`;
    XLSX.writeFile(wb, `detalle_ventas_${stamp}.xlsx`);
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saleService.updateSale(editingSale.salesId, {
        imei_1: editingSale.imei1,
        store_code: editingSale.storeCode,
        status: editingSale.status,
      });
      setEditingSale(null);
      await load();
    } catch (err) {
      setError('Error al actualizar la venta: ' + (err.response?.data?.error || err.message));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await saleService.deleteSale(deletingSale.salesId);
      setDeletingSale(null);
      await load();
    } catch (err) {
      setError('Error al eliminar la venta: ' + (err.response?.data?.error || err.message));
      setDeletingSale(null);
    } finally {
      setDeleting(false);
    }
  };

  const filterInputStyle = { width: '100%', marginTop: '0.5rem', padding: '0.35rem 0.6rem', border: '1px solid #e0e0e0', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 'normal', boxSizing: 'border-box', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none' };
  const thBase = { padding: '0.9rem 1.25rem', color: '#495057', fontWeight: 'bold', fontSize: '0.85rem', verticalAlign: 'middle', whiteSpace: 'nowrap' };

  const renderFilterableHeader = (col, isDate = false) => (
    <th key={col.key} style={{ ...thBase, textAlign: 'left' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span>{col.label}</span>
        <button
          onClick={() => setActiveFilter(activeFilter === col.key ? null : col.key)}
          style={{ padding: '0.25rem', backgroundColor: 'transparent', border: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', color: filters[col.key] ? '#5470c6' : '#6c757d' }}
          title={`Buscar en ${col.label}`}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {isDate ? (
              <>
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
              </>
            ) : (
              <>
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </>
            )}
          </svg>
        </button>
      </div>
      {activeFilter === col.key && (
        isDate ? (
          <input
            type="date"
            autoFocus
            value={filters[col.key] || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, [col.key]: e.target.value }))}
            style={filterInputStyle}
          />
        ) : (
          <input
            type="text"
            autoFocus
            placeholder={`Buscar ${col.label}...`}
            value={filters[col.key] || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, [col.key]: e.target.value }))}
            style={filterInputStyle}
          />
        )
      )}
    </th>
  );

  const visibleColumns = columns.filter(col =>
    col.key !== 'fecha' && (canSeeProfiles || (col.key !== 'usuario' && col.key !== 'ciudad'))
  );
  const fechaCol = columns.find(c => c.key === 'fecha');

  return (
    <div style={{ padding: '1rem', width: '100%', boxSizing: 'border-box' }}>
      <div style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', padding: '1.25rem', minWidth: 0, boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <h3 style={{ margin: 0, color: '#1a2340', fontSize: '1rem' }}>Ventas Registradas ({filteredSales.length} de {sales.length})</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.85rem', color: '#555', whiteSpace: 'nowrap' }}>Filtrar por fecha:</span>
              <select
                value={filters.fecha || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, fecha: e.target.value }))}
                style={{
                  padding: '0.5rem 0.7rem', borderRadius: '10px', border: '1px solid #c7d3f0',
                  fontSize: '0.85rem', color: '#2d3f6e', backgroundColor: '#eef2fb', outline: 'none',
                  cursor: 'pointer', maxWidth: '320px'
                }}
                title="Filtrar por fecha de venta"
              >
                <option value="">Todas las fechas ({sales.length} ventas)</option>
                {dateOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
          <button
            onClick={exportToExcel}
            disabled={filteredSales.length === 0}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.55rem 1.1rem', borderRadius: '10px', cursor: filteredSales.length === 0 ? 'not-allowed' : 'pointer',
              fontSize: '0.85rem', fontWeight: 600, backgroundColor: '#eef2fb', color: '#2d3f6e', border: '1px solid #c7d3f0'
            }}
            title="Exportar las ventas mostradas a Excel"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Exportar
          </button>
          {isOfficeManager && (
            <button
              onClick={handleUpdateDistributors}
              disabled={updatingDistributors}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.55rem 1.1rem', borderRadius: '10px', cursor: updatingDistributors ? 'not-allowed' : 'pointer',
                fontSize: '0.85rem', fontWeight: 600, backgroundColor: updatingDistributors ? '#e9ecef' : '#eef9f0', color: updatingDistributors ? '#888' : '#1e7e34', border: '1px solid #b7e4c7'
              }}
              title="Vuelve a verificar los IMEI de todas las ventas en la base de datos y actualiza el distribuidor"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
              </svg>
              {updatingDistributors ? 'Actualizando...' : 'Actualizar datos de Distribuidor'}
            </button>
          )}
          </div>
        </div>
        {error && <div style={{ padding: '0.85rem 1rem', marginBottom: '1rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px', fontSize: '0.875rem' }}>{error}</div>}
        {distributorMsg && <div style={{ padding: '0.85rem 1rem', marginBottom: '1rem', backgroundColor: '#d4edda', color: '#155724', borderRadius: '10px', fontSize: '0.875rem' }}>{distributorMsg}</div>}
        {sales.length === 0 ? (
          <p style={{ color: '#666' }}>No hay ventas registradas.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem', tableLayout: 'auto', minWidth: '800px' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #eee' }}>
                  <th style={{ padding: '0.9rem 0.5rem', width: '48px', textAlign: 'center', color: '#495057', fontWeight: 'bold', fontSize: '0.85rem', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>Nº</th>
                  {visibleColumns.map(col => renderFilterableHeader(col))}
                  {renderFilterableHeader(fechaCol, true)}
                  <th style={{ ...thBase, textAlign: 'center' }}>Hora</th>
                  {isOfficeManager && (
                    <th style={{ ...thBase, textAlign: 'center' }}>Acciones</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {pageSales.map((s, i) => (
                  <tr key={s.salesId} style={{ borderBottom: '1px solid #f0f0f0' }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8f9fb'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                    <td style={{ padding: '0.5rem', textAlign: 'center', color: '#666' }}>{(page - 1) * pageSize + i + 1}</td>
                    {canSeeProfiles && <td style={{ padding: '0.5rem', color: '#333', fontWeight: 500 }}>{s.registered_by || '-'}</td>}
                    <td style={{ padding: '0.5rem', color: '#666', fontFamily: 'monospace' }}>{s.imei1}</td>
                    <td style={{ padding: '0.5rem', color: '#666' }}>{modelLabel(s)}</td>
                    <td style={{ padding: '0.5rem', color: '#666' }}>{s.storeName || s.storeCode}</td>
                    <td style={{ padding: '0.5rem', color: '#666' }}>{s.ffManagerName || '-'}</td>
                    {canSeeProfiles && <td style={{ padding: '0.5rem', color: '#666' }}>{s.city || '-'}</td>}
                    <td style={{ padding: '0.5rem', color: '#666' }}>{s.distributorName || '-'}</td>
                    <td style={{ padding: '0.5rem' }}>
                      <span style={{
                        padding: '0.2rem 0.65rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700,
                        backgroundColor: s.status === 'Repetido' ? '#f8d7da' : s.status === 'Subido a XR' ? '#cce5ff' : '#d4edda',
                        color: s.status === 'Repetido' ? '#721c24' : s.status === 'Subido a XR' ? '#004085' : '#155724'
                      }}>
                        {s.status}
                      </span>
                    </td>
                    <td style={{ padding: '0.5rem', color: '#333' }}>{dateDisplay(s.creationTime)}</td>
                    <td style={{ padding: '0.5rem', color: '#333', textAlign: 'center' }}>{timeDisplay(s.creationTime)}</td>
                    {isOfficeManager && (
                      <td style={{ padding: '0.5rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <button
                          onClick={() => setEditingSale({ ...s })}
                          title="Editar"
                          style={{
                            padding: '0.4rem', borderRadius: '8px', cursor: 'pointer',
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                            marginRight: '0.4rem', border: '1px solid #007bff', backgroundColor: 'transparent', color: '#007bff'
                          }}
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5a2.121 2.121 0 0 1 3-3L18.5 2.5z"></path>
                          </svg>
                        </button>
                        <button
                          onClick={() => setDeletingSale(s)}
                          title="Eliminar"
                          style={{
                            padding: '0.4rem', borderRadius: '8px', cursor: 'pointer',
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                            border: '1px solid #dc3545', backgroundColor: 'transparent', color: '#dc3545'
                          }}
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            <line x1="10" y1="11" x2="10" y2="17"></line>
                            <line x1="14" y1="11" x2="14" y2="17"></line>
                          </svg>
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
                {filteredSales.length === 0 && (
                  <tr>
                    <td colSpan="11" style={{ padding: '1.5rem', textAlign: 'center', color: '#999', fontSize: '0.9rem' }}>
                      No se encontraron resultados para los filtros aplicados
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        {filteredSales.length > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              style={{
                padding: '0.45rem 0.8rem', border: '1px solid #ddd', borderRadius: '8px',
                backgroundColor: page === 1 ? '#f5f5f5' : 'white',
                color: page === 1 ? '#aaa' : '#2d3f6e',
                cursor: page === 1 ? 'not-allowed' : 'pointer',
                display: 'inline-flex', alignItems: 'center', fontWeight: 'bold'
              }}
              title="Página anterior"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <span style={{ fontSize: '0.85rem', color: '#555' }}>
              Página <strong>{page}</strong> de <strong>{totalPages}</strong>
              <span style={{ color: '#999', marginLeft: '0.5rem' }}>
                ({(page - 1) * pageSize + 1}-{Math.min(page * pageSize, filteredSales.length)} de {filteredSales.length})
              </span>
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              style={{
                padding: '0.45rem 0.8rem', border: '1px solid #ddd', borderRadius: '8px',
                backgroundColor: page === totalPages ? '#f5f5f5' : 'white',
                color: page === totalPages ? '#aaa' : '#2d3f6e',
                cursor: page === totalPages ? 'not-allowed' : 'pointer',
                display: 'inline-flex', alignItems: 'center', fontWeight: 'bold'
              }}
              title="Página siguiente"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>
        )}
      </div>

      {/* Modal de edición */}
      {editingSale && (
        <div
          onClick={() => setEditingSale(null)}
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 2000,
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
            <h3 style={{ margin: '0 0 1rem', color: '#1a2340' }}>Editar Venta</h3>
            <form onSubmit={handleEdit}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '0.9rem' }}>IMEI 1:</label>
                <input
                  type="text"
                  value={editingSale.imei1}
                  onChange={(e) => setEditingSale(prev => ({ ...prev, imei1: e.target.value.toUpperCase().replace(/[^0-9A-Z/]/g, '').slice(0, 15) }))}
                  maxLength={15}
                  required
                  style={inputStyle}
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '0.9rem' }}>Código de Tienda:</label>
                <input
                  type="text"
                  value={editingSale.storeCode}
                  onChange={(e) => setEditingSale(prev => ({ ...prev, storeCode: e.target.value }))}
                  maxLength={45}
                  required
                  style={inputStyle}
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '0.9rem' }}>Estado:</label>
                <select
                  value={editingSale.status}
                  onChange={(e) => setEditingSale(prev => ({ ...prev, status: e.target.value }))}
                  required
                  style={{ ...inputStyle, cursor: 'pointer' }}
                >
                  <option value="Valido">Valido</option>
                  <option value="Repetido">Repetido</option>
                  <option value="Subido a XR">Subido a XR</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setEditingSale(null)}
                  style={{ flex: 1, padding: '0.75rem', backgroundColor: 'white', color: '#555', border: '1px solid #ddd', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ flex: 1, padding: '0.75rem', backgroundColor: '#5470c6', color: 'white', border: 'none', borderRadius: '10px', cursor: saving ? 'not-allowed' : 'pointer', fontWeight: 'bold' }}
                >
                  {saving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de confirmación de eliminación */}
      {deletingSale && (
        <div
          onClick={() => !deleting && setDeletingSale(null)}
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 2000,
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
            <h3 style={{ margin: '0 0 1rem', color: '#dc3545' }}>¿Eliminar venta?</h3>
            <p style={{ margin: '0 0 1.5rem', color: '#666', fontSize: '0.9rem' }}>
              Vas a eliminar la venta del IMEI <strong>{deletingSale.imei1}</strong>. Esta acción no se puede deshacer.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={() => setDeletingSale(null)}
                disabled={deleting}
                style={{ flex: 1, padding: '0.75rem', backgroundColor: 'white', color: '#555', border: '1px solid #ddd', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                style={{ flex: 1, padding: '0.75rem', backgroundColor: '#dc3545', color: 'white', border: 'none', borderRadius: '10px', cursor: deleting ? 'not-allowed' : 'pointer', fontWeight: 'bold' }}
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

export default SaleDetail;
