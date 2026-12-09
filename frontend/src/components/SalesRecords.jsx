import { useState, useEffect } from 'react';
import { saleService } from '../services/api';

const cardStyle = {
  backgroundColor: 'white',
  borderRadius: '16px',
  boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
  padding: '1.25rem',
  boxSizing: 'border-box'
};

const selectStyle = {
  padding: '0.55rem 0.9rem',
  border: '1px solid #e0e0e0',
  borderRadius: '10px',
  fontSize: '0.9rem',
  backgroundColor: '#f8f9fa',
  color: '#333',
  outline: 'none',
  cursor: 'pointer'
};

// creationTime llega como fecha ISO; el navegador la convierte a la hora
// local de Bolivia, igual que en Detalle de Entrega
const datePart = (creationTime) => {
  const d = new Date(creationTime);
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const timePart = (creationTime) => {
  const d = new Date(creationTime);
  const p = n => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}`;
};

const formatDateLabel = (isoDate) => {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const label = date.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return label.charAt(0).toUpperCase() + label.slice(1);
};

function SalesRecords() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDate, setSelectedDate] = useState('');

  useEffect(() => {
    saleService.getMySales()
      .then(res => setSales(res.data))
      .catch(err => setError(err.response?.data?.error || err.message))
      .finally(() => setLoading(false));
  }, []);

  // Fechas únicas en las que el usuario sí hizo ventas, de más reciente a más antigua
  const dates = [...new Set(sales.map(s => datePart(s.creationTime)))];

  const visible = selectedDate ? sales.filter(s => datePart(s.creationTime) === selectedDate) : sales;

  // Agrupa las ventas visibles por fecha
  const groups = [];
  for (const sale of visible) {
    const day = datePart(sale.creationTime);
    const group = groups.find(g => g.day === day);
    if (group) group.items.push(sale);
    else groups.push({ day, items: [sale] });
  }

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '1rem' }}>
      <div style={{ background: 'linear-gradient(135deg, #1a2340, #2d3f6e)', borderRadius: '16px', padding: '1.5rem 2rem', color: 'white', marginBottom: '1.5rem', marginTop: '10px' }}>
        <h2 style={{ margin: 0, fontSize: '1.4rem' }}>Registros de Ventas</h2>
        <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', opacity: 0.75 }}>
          Historial de ventas que has registrado
        </p>
      </div>

      {error && <div style={{ padding: '0.85rem 1rem', marginBottom: '1.25rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px', fontSize: '0.875rem' }}>{error}</div>}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>Cargando ventas…</div>
      ) : sales.length === 0 ? (
        <div style={{ ...cardStyle, textAlign: 'center', color: '#666' }}>Aún no has registrado ventas</div>
      ) : (
        <>
          <div style={{ ...cardStyle, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <label htmlFor="date-filter" style={{ fontWeight: 600, color: '#444', fontSize: '0.875rem' }}>Filtrar por fecha:</label>
            <select
              id="date-filter"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={selectStyle}
            >
              <option value="">Todas las fechas ({sales.length} ventas)</option>
              {dates.map(day => (
                <option key={day} value={day}>
                  {formatDateLabel(day)} ({sales.filter(s => datePart(s.creationTime) === day).length})
                </option>
              ))}
            </select>
          </div>

          {groups.map(group => (
            <div key={group.day} style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.6rem', margin: '0 0 0.6rem 0.25rem' }}>
                <h3 style={{ margin: 0, color: '#1a2340', fontSize: '1rem' }}>{formatDateLabel(group.day)}</h3>
                <span style={{ fontSize: '0.8rem', color: '#888' }}>{group.items.length} venta(s)</span>
              </div>
              <div style={{ ...cardStyle, padding: 0, overflow: 'hidden' }}>
                {group.items.map((sale, i) => (
                  <div
                    key={sale.salesId}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '0.9rem', flexWrap: 'wrap',
                      padding: '0.75rem 1.1rem',
                      borderTop: i === 0 ? 'none' : '1px solid #f0f0f0'
                    }}
                  >
                    <span style={{ color: '#888', fontSize: '0.85rem', minWidth: '44px' }}>{timePart(sale.creationTime)}</span>
                    <span style={{ fontFamily: 'monospace', letterSpacing: '0.5px', fontSize: '0.9rem', color: '#333' }}>{sale.imei1}</span>
                    <span style={{ flex: 1, minWidth: '140px', fontWeight: 600, color: '#1a2340', fontSize: '0.9rem' }}>
                      {sale.modelName || 'Desconocido'}
                      {sale.ram && sale.rom ? ` (${sale.ram}/${sale.rom})` : ''}
                    </span>
                    <span style={{ color: '#666', fontSize: '0.82rem' }}>{sale.storeName || sale.storeCode}</span>
                    <span style={{
                      padding: '0.2rem 0.65rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700,
                      backgroundColor: sale.status === 'Repetido' ? '#f8d7da' : '#d4edda',
                      color: sale.status === 'Repetido' ? '#721c24' : '#155724'
                    }}>
                      {sale.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

export default SalesRecords;
