import { useState, useEffect } from 'react';
import { saleService } from '../services/api';

function SalesCollector() {
  const [sales, setSales] = useState([]);
  const [checked, setChecked] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [storeFilter, setStoreFilter] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      const res = await saleService.getRouteSales();
      setSales(res.data);
      setChecked({});
      setError('');
    } catch (err) {
      setError('Error al cargar las ventas: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filteredSales = storeFilter
    ? sales.filter(s => (s.storeName || '').toLowerCase().includes(storeFilter.toLowerCase()) || String(s.storeCode).toLowerCase().includes(storeFilter.toLowerCase()))
    : sales;

  const checkedIds = Object.keys(checked).filter(id => checked[id]);
  const checkedCount = checkedIds.length;

  const allFilteredChecked = filteredSales.length > 0 && filteredSales.every(s => checked[s.salesId]);

  const toggleAll = () => {
    if (allFilteredChecked) {
      const next = { ...checked };
      filteredSales.forEach(s => { delete next[s.salesId]; });
      setChecked(next);
    } else {
      const next = { ...checked };
      filteredSales.forEach(s => { next[s.salesId] = true; });
      setChecked(next);
    }
  };

  const toggleOne = (salesId) => {
    setChecked(prev => {
      const next = { ...prev };
      if (next[salesId]) delete next[salesId];
      else next[salesId] = true;
      return next;
    });
  };

  const handleSave = async () => {
    if (checkedCount === 0) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const res = await saleService.markUploadedXR({ sales_ids: checkedIds.map(Number) });
      setSuccess(`${res.data.updated} venta(s) marcadas como "Subido a XR" correctamente.`);
      await load();
    } catch (err) {
      setError('Error al guardar: ' + (err.response?.data?.error || err.message));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ padding: '1rem', width: '100%', boxSizing: 'border-box', paddingBottom: '5.5rem' }}>
      <div style={{ marginBottom: '1.25rem' }}>
        <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Colector de Ventas</h2>
        <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>
          Ventas válidas de las tiendas en tu ruta — tilda las que subiste a XR y guarda
        </p>
      </div>

      {error && (
        <div style={{ padding: '0.85rem 1rem', marginBottom: '1rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px', fontSize: '0.875rem' }}>
          {error}
        </div>
      )}
      {success && (
        <div style={{ padding: '0.85rem 1rem', marginBottom: '1rem', backgroundColor: '#d4edda', color: '#155724', borderRadius: '10px', fontSize: '0.875rem' }}>
          {success}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888' }}>Cargando ventas…</div>
      ) : sales.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888', backgroundColor: 'white', borderRadius: '16px' }}>
          No hay ventas válidas pendientes en las tiendas de tu ruta.
        </div>
      ) : (
        <>
          <div style={{ marginBottom: '1rem' }}>
            <input
              type="text"
              placeholder="Filtrar por tienda..."
              value={storeFilter}
              onChange={(e) => setStoreFilter(e.target.value)}
              style={{ width: '100%', padding: '0.7rem 0.9rem', border: '1px solid #e0e0e0', borderRadius: '10px', fontSize: '0.9rem', backgroundColor: 'white', color: '#333', colorScheme: 'light', outline: 'none', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
            {/* Encabezado */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.85rem 1rem', borderBottom: '2px solid #eee', backgroundColor: '#f8f9fa' }}>
              <input
                type="checkbox"
                checked={allFilteredChecked}
                onChange={toggleAll}
                style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#2d3f6e', flexShrink: 0 }}
                title="Seleccionar todas"
              />
              <span style={{ fontSize: '0.8rem', fontWeight: 'bold', color: '#495057', flex: 1 }}>
                {filteredSales.length} venta(s) — tilda para seleccionar
              </span>
            </div>

            {filteredSales.map((sale) => (
              <label
                key={sale.salesId}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.75rem',
                  padding: '0.85rem 1rem', borderBottom: '1px solid #f0f0f0',
                  cursor: 'pointer', backgroundColor: checked[sale.salesId] ? '#eef4ff' : 'transparent',
                  transition: 'background-color 0.15s'
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, color: '#1a2340', fontSize: '0.9rem' }}>
                    {sale.storeName || sale.storeCode}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#555', marginTop: '0.15rem' }}>
                    IMEI: <span style={{ fontFamily: 'monospace' }}>{sale.imei1}</span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#777', marginTop: '0.1rem' }}>
                    {sale.distributorName || 'No distributor'}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={!!checked[sale.salesId]}
                  onChange={() => toggleOne(sale.salesId)}
                  style={{ width: '22px', height: '22px', cursor: 'pointer', accentColor: '#2d3f6e', flexShrink: 0 }}
                />
              </label>
            ))}
            {filteredSales.length === 0 && (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#888', fontSize: '0.9rem' }}>
                No se encontraron ventas con ese filtro
              </div>
            )}
          </div>
        </>
      )}

      {/* Botón de guardar fijo al final de la pantalla */}
      <div style={{
        position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 900,
        padding: '0.85rem 1rem calc(0.85rem + env(safe-area-inset-bottom, 0px))',
        backgroundColor: 'rgba(255,255,255,0.97)', borderTop: '1px solid #e5e5e5',
        boxShadow: '0 -4px 16px rgba(0,0,0,0.08)'
      }}>
        <button
          onClick={handleSave}
          disabled={saving || checkedCount === 0}
          style={{
            width: '100%', padding: '0.9rem', border: 'none', borderRadius: '12px',
            cursor: (saving || checkedCount === 0) ? 'not-allowed' : 'pointer',
            background: (saving || checkedCount === 0) ? '#adb5bd' : 'linear-gradient(135deg, #5470c6, #2d3f6e)',
            color: 'white', fontSize: '1rem', fontWeight: 'bold',
            boxShadow: checkedCount > 0 ? '0 4px 14px rgba(84,112,198,0.3)' : 'none'
          }}
        >
          {saving ? 'Guardando...' : checkedCount > 0 ? `Guardar (${checkedCount} seleccionadas)` : 'Guardar'}
        </button>
      </div>
    </div>
  );
}

export default SalesCollector;
