import { useState, useEffect } from 'react';
import { saleService } from '../services/api';

const dateDisplay = (t) => new Date(t).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
const timeDisplay = (t) => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false });

function SalesSupervision() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await saleService.getTeamPendingSales();
        setSales(res.data);
      } catch (err) {
        setError('Error al cargar las ventas: ' + (err.response?.data?.error || err.message));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const q = filter.toLowerCase();
  const filteredSales = filter
    ? sales.filter(s =>
        (s.storeName || '').toLowerCase().includes(q) ||
        String(s.storeCode).toLowerCase().includes(q) ||
        (s.ffName || '').toLowerCase().includes(q))
    : sales;

  return (
    <div style={{ padding: '1rem', width: '100%', boxSizing: 'border-box' }}>
      <div style={{ marginBottom: '1.25rem' }}>
        <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Supervisar Carga de Ventas</h2>
        <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>
          Ventas válidas pendientes de subir a la App Xiaomi Retail por los usuarios de tu equipo
        </p>
      </div>

      {error && (
        <div style={{ padding: '0.85rem 1rem', marginBottom: '1rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px', fontSize: '0.875rem' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888' }}>Cargando ventas…</div>
      ) : sales.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888', backgroundColor: 'white', borderRadius: '16px' }}>
          No hay ventas válidas pendientes en las tiendas de la ruta de tu equipo.
        </div>
      ) : (
        <>
          <div style={{ marginBottom: '1rem' }}>
            <input
              type="text"
              placeholder="Filtrar por tienda o encargado..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              style={{ width: '100%', padding: '0.7rem 0.9rem', border: '1px solid #e0e0e0', borderRadius: '10px', fontSize: '0.9rem', backgroundColor: 'white', color: '#333', colorScheme: 'light', outline: 'none', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.85rem 1rem', borderBottom: '2px solid #eee', backgroundColor: '#f8f9fa' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 'bold', color: '#495057', flex: 1 }}>
                {filteredSales.length} venta(s) pendientes de subir
              </span>
            </div>

            {filteredSales.map((sale) => (
              <div
                key={sale.salesId}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.75rem',
                  padding: '0.85rem 1rem', borderBottom: '1px solid #f0f0f0'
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
                  <div style={{ fontSize: '0.78rem', color: '#999', marginTop: '0.15rem' }}>
                    Fecha de venta: {dateDisplay(sale.creationTime)} {timeDisplay(sale.creationTime)}
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0, maxWidth: '40%' }}>
                  <div style={{ fontSize: '0.7rem', color: '#999', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                    Encargado de FF
                  </div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#2d3f6e' }}>
                    {sale.ffName || '-'}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#888' }}>
                    MI ID: {sale.ffMiId || '-'}
                  </div>
                </div>
              </div>
            ))}
            {filteredSales.length === 0 && (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#888', fontSize: '0.9rem' }}>
                No se encontraron ventas con ese filtro
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default SalesSupervision;
