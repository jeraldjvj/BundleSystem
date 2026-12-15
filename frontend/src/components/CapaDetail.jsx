import { useState, useEffect, useRef } from 'react';
import * as XLSX from 'xlsx-js-style';
import { capaDatabaseService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const ROWS_PER_PAGE = 50;

const INPUT_STYLE = { width: '100%', padding: '0.7rem 0.9rem', border: '1px solid #e0e0e0', borderRadius: '10px', fontSize: '0.95rem', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none', boxSizing: 'border-box' };

const thStyle = { padding: '0.9rem 1.25rem', textAlign: 'left', fontWeight: 'bold', color: '#495057', fontSize: '0.85rem' };
const tdStyle = { padding: '0.85rem 1.25rem', color: '#333', fontSize: '0.9rem' };

function formatDate(dateValue) {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (isNaN(d)) return String(dateValue).slice(0, 10);
  const fecha = d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const hora = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  return `${fecha} ${hora}`;
}

function CapaDetail() {
  const { user } = useAuth();
  const readOnly = user?.levelUser === 'Inspector';
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState({});
  const [activeFilter, setActiveFilter] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [deletingRecord, setDeletingRecord] = useState(null);
  const [editForm, setEditForm] = useState({ qty_sales: '', week: '' });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState('');
  const fileInputRef = useRef(null);
  const [importData, setImportData] = useState(null); // { rows, rowErrors }
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);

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

  useEffect(() => { load(); }, []);
  useEffect(() => { setCurrentPage(1); }, [filters]);

  const EXPORT_BRANDS = ['Xiaomi', 'Honor', 'Samsung', 'Infinix', 'Tecno', 'ZTE', 'Motorola'];

  const exportByStore = () => {
    // Agrupar por tienda + semana + ano, sumando por marca
    const groups = new Map();
    const extraBrands = new Set();
    records.forEach(r => {
      const key = `${r.storeCode}|${r.week}|${r.year || ''}`;
      if (!groups.has(key)) {
        groups.set(key, {
          city: r.city || '',
          storeName: r.storeName || '',
          storeCode: r.storeCode || '',
          week: r.week,
          year: r.year || null,
          brands: {},
          total: 0,
        });
      }
      const g = groups.get(key);
      const bn = r.brandName || 'Sin marca';
      g.brands[bn] = (g.brands[bn] || 0) + (r.qtySales || 0);
      g.total += r.qtySales || 0;
      if (!EXPORT_BRANDS.some(b => b.toLowerCase() === bn.toLowerCase())) extraBrands.add(bn);
    });

    const findBrand = (brands, name) => {
      const entry = Object.entries(brands).find(([b]) => b.toLowerCase() === name.toLowerCase());
      return entry ? entry[1] : 0;
    };

    const extras = [...extraBrands].sort();
    const headers = ['Ciudad', 'Tienda', 'Store Code', 'Semana', ...EXPORT_BRANDS, ...extras, 'Total'];

    const rows = [...groups.values()]
      .sort((a, b) =>
        a.city.localeCompare(b.city) ||
        a.storeName.localeCompare(b.storeName) ||
        (b.year || 0) - (a.year || 0) ||
        b.week - a.week
      )
      .map(g => [
        g.city,
        g.storeName,
        g.storeCode,
        g.year ? `W${g.week} - ${g.year}` : `W${g.week}`,
        ...EXPORT_BRANDS.map(bn => findBrand(g.brands, bn)),
        ...extras.map(bn => findBrand(g.brands, bn)),
        g.total,
      ]);

    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    ws['!cols'] = headers.map((_, i) => ({ wch: i < 3 ? 24 : i === 3 ? 12 : 10 }));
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
    XLSX.utils.book_append_sheet(wb, ws, 'CAPA por Tienda');
    const now = new Date();
    const pd = n => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}-${pd(now.getMonth() + 1)}-${pd(now.getDate())}_${pd(now.getHours())}-${pd(now.getMinutes())}-${pd(now.getSeconds())}`;
    XLSX.writeFile(wb, `capa_por_tienda_${stamp}.xlsx`);
  };

  const exportRawData = () => {
    const headers = ['Usuario', 'MI ID', 'Tienda', 'Store Code', 'Ciudad', 'Marca', 'Modelo', 'Level de Modelo', 'Cantidad de Ventas', 'Semana', 'Año', 'Fecha'];
    const rows = records.map(r => {
      const d = new Date(r.date);
      const pd = n => String(n).padStart(2, '0');
      const fecha = isNaN(d) ? String(r.date).slice(0, 10) : `${d.getFullYear()}-${pd(d.getMonth() + 1)}-${pd(d.getDate())}`;
      return [
        r.userName || '',
        r.miId || '',
        r.storeName || '',
        r.storeCode || '',
        r.city || '',
        r.brandName || '',
        r.brandModelName || '',
        r.level || '',
        r.qtySales,
        r.week,
        r.year || '',
        fecha,
      ];
    });
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    ws['!cols'] = headers.map((_, i) => ({ wch: i === 5 ? 28 : i < 2 ? 26 : 14 }));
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
    XLSX.utils.book_append_sheet(wb, ws, 'Datos de CAPA');
    const now = new Date();
    const pd = n => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}-${pd(now.getMonth() + 1)}-${pd(now.getDate())}_${pd(now.getHours())}-${pd(now.getMinutes())}-${pd(now.getSeconds())}`;
    XLSX.writeFile(wb, `datos_capa_${stamp}.xlsx`);
  };

  const openEditForm = (row) => {
    setEditingRecord(row);
    setEditForm({ qty_sales: row.qtySales, week: row.week });
    setFormError('');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      await capaDatabaseService.updateCapaRecord(editingRecord.capaDatabaseId, {
        qty_sales: parseInt(editForm.qty_sales),
        week: parseInt(editForm.week),
      });
      setEditingRecord(null);
      load();
    } catch (err) {
      setFormError('Error al actualizar el registro: ' + (err.response?.data?.error || err.message));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await capaDatabaseService.deleteCapaRecord(deletingRecord.capaDatabaseId);
      setDeletingRecord(null);
      load();
    } catch (err) {
      alert('Error al eliminar el registro: ' + (err.response?.data?.error || err.message));
    } finally {
      setDeleting(false);
    }
  };

  const normalizeHeader = (h) => String(h || '').trim().toLowerCase();

  const parseImportFile = async (file) => {
    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
      if (!aoa.length) { alert('El archivo está vacío'); return; }
      const headers = aoa[0].map(normalizeHeader);
      const col = (...names) => names.map(n => headers.indexOf(n)).find(i => i >= 0);
      const cStore = col('store code', 'store_code', 'codigo de tienda');
      const cBrand = col('marca', 'brand');
      const cModel = col('modelo', 'model');
      const cQty = col('cantidad de ventas', 'cantidad', 'qty');
      const cWeek = col('semana', 'week');
      const cDate = col('fecha', 'date');
      if ([cStore, cBrand, cModel, cQty, cWeek, cDate].some(c => c === undefined || c < 0)) {
        alert('El archivo no tiene las columnas requeridas. Se necesitan: Store Code, Marca, Modelo, Cantidad de Ventas, Semana, Fecha');
        return;
      }
      const rows = [];
      const rowErrors = [];
      const pad = (n) => String(n).padStart(2, '0');
      const toDateStr = (v) => {
        if (!v) return null;
        // XLSX con raw:false entrega texto; aceptar dd/mm/yyyy o yyyy-mm-dd
        const str = String(v).trim().slice(0, 10);
        let m = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (m) return str;
        m = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
        if (m) return `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
        return null;
      };
      aoa.slice(1).forEach((r, idx) => {
        if (r.every(c => String(c).trim() === '')) return;
        const rowNum = idx + 2;
        const weekM = String(r[cWeek]).match(/(\d{1,2})/);
        const row = {
          store_code: String(r[cStore]).trim(),
          brand_name: String(r[cBrand]).trim(),
          model_name: String(r[cModel]).trim(),
          qty_sales: parseInt(r[cQty], 10),
          week: weekM ? parseInt(weekM[1], 10) : NaN,
          date: toDateStr(r[cDate]),
        };
        const problems = [];
        if (!row.store_code) problems.push('sin store code');
        if (!row.model_name) problems.push('sin modelo');
        if (!Number.isInteger(row.qty_sales) || row.qty_sales < 0) problems.push('cantidad inválida');
        if (!Number.isInteger(row.week) || row.week < 1 || row.week > 53) problems.push('semana inválida');
        if (!row.date) problems.push('fecha inválida');
        if (problems.length) rowErrors.push({ row: rowNum, reason: problems.join(', ') });
        else rows.push(row);
      });
      if (!rows.length) { alert('No se encontraron filas válidas para importar'); return; }
      setImportResult(null);
      setImportData({ rows, rowErrors, fileName: file.name });
    } catch (err) {
      alert('Error al leer el archivo: ' + err.message);
    }
  };

  const handleImportConfirm = async () => {
    setImporting(true);
    try {
      const res = await capaDatabaseService.importRows(importData.rows);
      setImportResult(res.data);
      setImportData(null);
      load();
    } catch (err) {
      alert('Error al importar: ' + (err.response?.data?.error || err.message));
    } finally {
      setImporting(false);
    }
  };

  const FILTER_COLS = [
    { key: 'usuario', label: 'Usuario', value: r => r.userName },
    { key: 'tienda', label: 'Tienda', value: r => `${r.storeName || ''} ${r.storeCode || ''}` },
    { key: 'marca', label: 'Marca', value: r => r.brandName },
    { key: 'modelo', label: 'Modelo', value: r => r.brandModelName },
    { key: 'level', label: 'Level de Modelo', value: r => r.level },
    { key: 'cantidad', label: 'Cantidad de Ventas', value: r => r.qtySales },
    { key: 'semana', label: 'Semana', value: r => r.week },
    { key: 'fecha', label: 'Fecha', value: r => formatDate(r.date) },
  ];

  const filteredRecords = records.filter(r =>
    FILTER_COLS.every(col => {
      const f = (filters[col.key] || '').toLowerCase();
      if (!f) return true;
      return String(col.value(r) ?? '').toLowerCase().includes(f);
    })
  );

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / ROWS_PER_PAGE));
  const page = Math.min(currentPage, totalPages);
  const startIdx = (page - 1) * ROWS_PER_PAGE;
  const pageRows = filteredRecords.slice(startIdx, startIdx + ROWS_PER_PAGE);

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
      <div style={{ marginBottom: '1.5rem', marginTop: '10px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Detalle de CAPA</h2>
          <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>{filteredRecords.length} de {records.length} registro(s)</p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          {!readOnly && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) parseImportFile(f);
                  e.target.value = '';
                }}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                title="Importar registros de semanas anteriores desde un archivo .xlsx"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                  padding: '0.55rem 1.1rem', borderRadius: '10px', cursor: 'pointer',
                  fontSize: '0.85rem', fontWeight: 600, backgroundColor: '#2d3f6e', color: 'white', border: '1px solid #2d3f6e'
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                Importar datos
              </button>
            </>
          )}
          {[
            { label: 'Exportar datos', action: exportRawData, title: 'Exportar todos los registros de capa_database' },
            { label: 'Exportar CAPA por Tienda', action: exportByStore, title: 'Exportar totales por tienda y marca' },
          ].map(btn => (
            <button
              key={btn.label}
              onClick={btn.action}
              disabled={records.length === 0}
              title={btn.title}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.55rem 1.1rem', borderRadius: '10px', cursor: records.length === 0 ? 'not-allowed' : 'pointer',
                fontSize: '0.85rem', fontWeight: 600, backgroundColor: '#eef2fb', color: '#2d3f6e', border: '1px solid #c7d3f0'
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              {btn.label}
            </button>
          ))}
        </div>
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
                {FILTER_COLS.map(col => renderFilterableHeader(col))}
                {!readOnly && <th style={{ ...thStyle, textAlign: 'center' }}>Acción</th>}
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 && (
                <tr>
                  <td colSpan={readOnly ? 9 : 10} style={{ padding: '2rem', textAlign: 'center', color: '#888' }}>
                    No se encontraron resultados para los filtros aplicados
                  </td>
                </tr>
              )}
              {pageRows.map((row, idx) => (
                <tr key={row.capaDatabaseId} style={{ borderBottom: '1px solid #f0f0f0' }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8f9fb'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                  <td style={{ ...tdStyle, color: '#1a2340', fontWeight: 600 }}>{startIdx + idx + 1}</td>
                  <td style={tdStyle}>{row.userName || '—'}</td>
                  <td style={tdStyle}>{row.storeName ? `${row.storeName} (${row.storeCode})` : '—'}</td>
                  <td style={tdStyle}>{row.brandName || '—'}</td>
                  <td style={tdStyle}>{row.brandModelName || `Modelo #${row.brandModelId}`}</td>
                  <td style={tdStyle}>{row.level || '—'}</td>
                  <td style={tdStyle}>{row.qtySales}</td>
                  <td style={tdStyle}>{row.week}</td>
                  <td style={tdStyle}>{formatDate(row.date)}</td>
                  {!readOnly && (
                  <td style={{ ...tdStyle, textAlign: 'center', whiteSpace: 'nowrap' }}>
                    <button
                      onClick={() => openEditForm(row)}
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
                      onClick={() => setDeletingRecord(row)}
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
              ({filteredRecords.length === 0 ? 0 : startIdx + 1}-{Math.min(startIdx + ROWS_PER_PAGE, filteredRecords.length)} de {filteredRecords.length})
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

      {/* Modal de edición */}
      {editingRecord && (
        <div
          onClick={() => !saving && setEditingRecord(null)}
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
              maxWidth: '420px', width: '100%',
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
            }}
          >
            <h3 style={{ margin: '0 0 0.35rem', color: '#1a2340' }}>Editar Registro</h3>
            <p style={{ margin: '0 0 1rem', color: '#888', fontSize: '0.85rem' }}>
              {editingRecord.brandModelName} · {editingRecord.storeName || editingRecord.storeCode}
            </p>
            {formError && (
              <div style={{ padding: '0.85rem 1rem', marginBottom: '1rem', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '10px', fontSize: '0.875rem' }}>{formError}</div>
            )}
            <form onSubmit={handleSaveEdit}>
              <div style={{ marginBottom: '1rem' }}>
                <label htmlFor="qty_sales" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '0.9rem' }}>Cantidad de Ventas: *</label>
                <input
                  type="number"
                  id="qty_sales"
                  min="0"
                  value={editForm.qty_sales}
                  onChange={(e) => setEditForm(prev => ({ ...prev, qty_sales: e.target.value }))}
                  required
                  style={INPUT_STYLE}
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label htmlFor="week" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '0.9rem' }}>Semana: *</label>
                <input
                  type="number"
                  id="week"
                  min="1"
                  max="53"
                  value={editForm.week}
                  onChange={(e) => setEditForm(prev => ({ ...prev, week: e.target.value }))}
                  required
                  style={INPUT_STYLE}
                />
              </div>
              <p style={{ margin: '0 0 1rem', color: '#999', fontSize: '0.78rem' }}>
                La fecha del registro se actualizará automáticamente al guardar.
              </p>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setEditingRecord(null)}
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
                  {saving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de confirmación de eliminación */}
      {deletingRecord && (
        <div
          onClick={() => !deleting && setDeletingRecord(null)}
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
            <h3 style={{ margin: '0 0 0.5rem', color: '#1a2340' }}>¿Eliminar registro?</h3>
            <p style={{ margin: '0 0 1.5rem', color: '#666', fontSize: '0.9rem' }}>
              Se eliminará el registro de <strong>{deletingRecord.brandModelName}</strong> (semana {deletingRecord.week}). Esta acción no se puede deshacer.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={() => setDeletingRecord(null)}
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
      {/* Modal de confirmacion de importacion */}
      {importData && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '1.75rem', maxWidth: '460px', width: '100%', boxShadow: '0 10px 40px rgba(0,0,0,0.2)', maxHeight: '85vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 0.5rem', color: '#1a2340' }}>Importar datos de CAPA</h3>
            <p style={{ margin: '0 0 1rem', color: '#666', fontSize: '0.88rem' }}>
              Archivo: <strong>{importData.fileName}</strong>
            </p>
            <div style={{ backgroundColor: '#f0f7f0', border: '1px solid #c9e6c9', borderRadius: '10px', padding: '0.75rem 1rem', marginBottom: '1rem', fontSize: '0.88rem', color: '#2c6e31' }}>
              <strong>{importData.rows.length}</strong> filas válidas listas para importar
            </div>
            {importData.rowErrors.length > 0 && (
              <div style={{ backgroundColor: '#fdf3e7', border: '1px solid #f0d9b5', borderRadius: '10px', padding: '0.75rem 1rem', marginBottom: '1rem', fontSize: '0.82rem', color: '#8a5a1e', maxHeight: '140px', overflowY: 'auto' }}>
                <strong>{importData.rowErrors.length} filas omitidas</strong> por datos incompletos:
                <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.2rem' }}>
                  {importData.rowErrors.slice(0, 20).map(e => (
                    <li key={e.row}>Fila {e.row}: {e.reason}</li>
                  ))}
                  {importData.rowErrors.length > 20 && <li>...y {importData.rowErrors.length - 20} más</li>}
                </ul>
              </div>
            )}
            <p style={{ margin: '0 0 1.25rem', color: '#888', fontSize: '0.8rem' }}>
              Los registros que ya existan (misma tienda, semana, año y modelo) se actualizarán; los demás se crearán como nuevos.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={() => setImportData(null)}
                disabled={importing}
                style={{ flex: 1, padding: '0.75rem', backgroundColor: 'white', color: '#555', border: '1px solid #ddd', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                Cancelar
              </button>
              <button
                onClick={handleImportConfirm}
                disabled={importing}
                style={{ flex: 1, padding: '0.75rem', backgroundColor: '#2d3f6e', color: 'white', border: 'none', borderRadius: '10px', cursor: importing ? 'not-allowed' : 'pointer', fontWeight: 'bold' }}
              >
                {importing ? 'Importando...' : 'Importar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de resultado de importacion */}
      {importResult && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '1.75rem', maxWidth: '460px', width: '100%', boxShadow: '0 10px 40px rgba(0,0,0,0.2)', maxHeight: '85vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 1rem', color: '#1a2340' }}>Resultado de la importación</h3>
            <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem' }}>
              <div style={{ flex: 1, backgroundColor: '#f0f7f0', borderRadius: '10px', padding: '0.75rem', textAlign: 'center' }}>
                <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#2c6e31' }}>{importResult.inserted}</div>
                <div style={{ fontSize: '0.78rem', color: '#666' }}>nuevos</div>
              </div>
              <div style={{ flex: 1, backgroundColor: '#eef2fb', borderRadius: '10px', padding: '0.75rem', textAlign: 'center' }}>
                <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#2d3f6e' }}>{importResult.updated}</div>
                <div style={{ fontSize: '0.78rem', color: '#666' }}>actualizados</div>
              </div>
              <div style={{ flex: 1, backgroundColor: importResult.errors.length ? '#fdecea' : '#f5f5f5', borderRadius: '10px', padding: '0.75rem', textAlign: 'center' }}>
                <div style={{ fontSize: '1.4rem', fontWeight: 700, color: importResult.errors.length ? '#c0392b' : '#999' }}>{importResult.errors.length}</div>
                <div style={{ fontSize: '0.78rem', color: '#666' }}>con error</div>
              </div>
            </div>
            {importResult.errors.length > 0 && (
              <div style={{ backgroundColor: '#fdecea', border: '1px solid #f5c6c0', borderRadius: '10px', padding: '0.75rem 1rem', marginBottom: '1rem', fontSize: '0.82rem', color: '#8a2921', maxHeight: '180px', overflowY: 'auto' }}>
                <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                  {importResult.errors.slice(0, 30).map((e, i) => (
                    <li key={i}>Fila {e.row}: {e.reason}</li>
                  ))}
                  {importResult.errors.length > 30 && <li>...y {importResult.errors.length - 30} más</li>}
                </ul>
              </div>
            )}
            <button
              onClick={() => setImportResult(null)}
              style={{ width: '100%', padding: '0.75rem', backgroundColor: '#2d3f6e', color: 'white', border: 'none', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default CapaDetail;
