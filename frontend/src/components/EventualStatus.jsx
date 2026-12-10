import { useState, useEffect } from 'react';
import { reportService, API_BASE } from '../services/api';

function Avatar({ member }) {
  const photoUrl = member.profilePicture
    ? (member.profilePicture.startsWith('http') ? member.profilePicture : `${API_BASE}/uploads/${member.profilePicture}`)
    : null;
  const initials = ((member.firstName?.charAt(0) || '') + (member.lastName?.charAt(0) || '')).toUpperCase() || 'U';
  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={member.firstName}
        style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #dee2e6', display: 'inline-block' }}
      />
    );
  }
  return (
    <div style={{
      width: '42px', height: '42px', borderRadius: '50%', margin: '0 auto',
      background: 'linear-gradient(135deg, #5470c6, #2d3f6e)', color: 'white',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontWeight: 'bold', fontSize: '0.95rem', border: '2px solid #dee2e6'
    }}>
      {initials}
    </div>
  );
}

const CITY_ORDER = ['Santa Cruz', 'La Paz', 'Cochabamba', 'Chuquisaca', 'Oruro', 'Tarija'];

function citySortKey(city) {
  const idx = CITY_ORDER.findIndex(c => c.toLowerCase() === String(city).toLowerCase());
  return idx === -1 ? CITY_ORDER.length : idx;
}

function EventualStatus() {
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCities, setSelectedCities] = useState(null);
  const [showCityFilter, setShowCityFilter] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const response = await reportService.getEventualStatus();
        const sorted = [...response.data].sort((a, b) => citySortKey(a.city) - citySortKey(b.city) || a.city.localeCompare(b.city));
        setCities(sorted);
      } catch (err) {
        setError('Error al cargar el estatus de eventuales: ' + err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const toggleCity = (city) => {
    const all = cities.map(c => c.city);
    const current = selectedCities === null ? all : selectedCities;
    const next = current.includes(city) ? current.filter(c => c !== city) : [...current, city];
    setSelectedCities(next.length === all.length ? null : next);
  };
  const visibleCities = selectedCities === null ? cities : cities.filter(c => selectedCities.includes(c.city));

  // Fecha local del navegador (Bolivia) para una venta
  const saleDay = (creationTime) => {
    const d = new Date(creationTime);
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };

  // Fechas únicas en las que se subieron ventas, de más reciente a más antigua
  const saleDates = [...new Set(
    cities.flatMap(c => c.members).flatMap(m => m.sales || []).map(sa => saleDay(sa.creationTime))
  )].sort().reverse();

  const formatDateLabel = (isoDate) => {
    const [y, m, d] = isoDate.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    const label = date.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return label.charAt(0).toUpperCase() + label.slice(1);
  };

  // Solo MAURICIO LTDA. y WANYU dan garantía; cualquier otro distribuidor
  // o las ventas sin distribuidor cuentan como "Sin Garantía"
  const WARRANTY_DISTRIBUTORS = ['MAURICIO LTDA.', 'WANYU'];
  const hasWarranty = (distributorName) =>
    WARRANTY_DISTRIBUTORS.includes(String(distributorName || '').trim().toUpperCase());

  // Conteos de un Eventual filtrados por la fecha seleccionada
  const countsFor = (member) => {
    const list = (member.sales || []).filter(sa => !selectedDate || saleDay(sa.creationTime) === selectedDate);
    const warranty = list.filter(sa => hasWarranty(sa.distributorName)).length;
    const noWarranty = list.filter(sa => !hasWarranty(sa.distributorName)).length;
    const repeated = list.filter(sa => sa.status === 'Repetido').length;
    return { warranty, noWarranty, repeated, total: list.length };
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '2rem' }}>Cargando...</div>;
  if (error) return <div style={{ padding: '0.85rem 1.25rem', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '4px' }}>{error}</div>;

  const thStyle = { padding: '0.9rem 1.25rem', textAlign: 'left', fontWeight: 'bold', color: '#495057', fontSize: '0.85rem' };
  const thCenter = { ...thStyle, textAlign: 'center' };

  return (
    <div className="inv-status-page" style={{ padding: '1rem', width: '100%', boxSizing: 'border-box' }}>
      <style>{`
        @media (max-width: 768px) {
          .inv-status-page {
            padding-left: 0 !important;
            padding-right: 0 !important;
            margin-left: -1rem;
            width: calc(100% + 2rem) !important;
          }
          .inv-status-header {
            padding-left: 1rem;
            padding-right: 1rem;
          }
          .inv-filter-wrap {
            width: 100%;
            display: flex;
            justify-content: flex-end;
          }
          .inv-city-card {
            border-radius: 0 !important;
            margin-left: 0 !important;
            margin-right: 0 !important;
            box-shadow: none !important;
            border-top: 1px solid #e9ecef;
            border-bottom: 1px solid #e9ecef;
          }
          .inv-city-card table col:nth-child(1) { width: 12% !important; }
          .inv-city-card table col:nth-child(2) { width: 30% !important; }
          .inv-city-card table col:nth-child(3) { width: 15% !important; }
          .inv-city-card table col:nth-child(4) { width: 15% !important; }
          .inv-city-card table col:nth-child(5) { width: 15% !important; }
          .inv-city-card table col:nth-child(6) { width: 13% !important; }
          .inv-city-card td, .inv-city-card th {
            padding-left: 0.4rem !important;
            padding-right: 0.4rem !important;
            font-size: 0.82rem;
          }
        }
      `}</style>
      <div className="inv-status-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', marginTop: '10px', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Estatus de Eventual</h2>
          <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>Ventas registradas por usuario Eventual, agrupadas por ciudad</p>
        </div>
        <div className="inv-filter-wrap" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'flex-end' }}>
          <div style={{ position: 'relative' }}>
          <button
            onClick={() => setShowCityFilter(v => !v)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.55rem 1rem', backgroundColor: selectedCities === null ? '#eef2fb' : '#5470c6', color: selectedCities === null ? '#2d3f6e' : 'white', border: '1px solid #c7d3f0', borderRadius: '10px', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600 }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
            Ciudades {selectedCities !== null && `(${selectedCities.length})`}
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: showCityFilter ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          {showCityFilter && (
            <div style={{ position: 'absolute', right: 0, top: '110%', zIndex: 30, background: 'white', border: '1px solid #e0e0e0', borderRadius: '10px', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', padding: '0.6rem', minWidth: '200px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.45rem 0.6rem', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600, color: '#1a2340', borderBottom: '1px solid #f0f0f0', marginBottom: '0.25rem' }}>
                <input
                  type="checkbox"
                  checked={selectedCities === null}
                  onChange={() => setSelectedCities(null)}
                  style={{ accentColor: '#5470c6' }}
                />
                Todas las ciudades
              </label>
              {cities.map(c => {
                const checked = selectedCities === null || selectedCities.includes(c.city);
                return (
                  <label key={c.city} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.45rem 0.6rem', cursor: 'pointer', fontSize: '0.875rem', color: '#333', borderRadius: '6px' }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8f9fb'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCity(c.city)}
                      style={{ accentColor: '#5470c6' }}
                    />
                    {c.city}
                  </label>
                );
              })}
            </div>
          )}
          </div>
          <select
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            style={{ padding: '0.55rem 1rem', border: '1px solid #c7d3f0', borderRadius: '10px', fontSize: '0.875rem', fontWeight: 600, backgroundColor: selectedDate ? '#5470c6' : '#eef2fb', color: selectedDate ? 'white' : '#2d3f6e', cursor: 'pointer', outline: 'none', maxWidth: '100%' }}
            title="Filtrar por fecha de venta"
          >
            <option value="">Todas las fechas</option>
            {saleDates.map(day => (
              <option key={day} value={day}>{formatDateLabel(day)}</option>
            ))}
          </select>
        </div>
      </div>

      {visibleCities.length === 0 && (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#666', background: 'white', borderRadius: '12px' }}>
          No hay datos de eventuales disponibles
        </div>
      )}

      {visibleCities.map(({ city, members }) => {
        const cityTotals = members.reduce((acc, m) => {
          const c = countsFor(m);
          return {
            warranty: acc.warranty + c.warranty,
            noWarranty: acc.noWarranty + c.noWarranty,
            repeated: acc.repeated + c.repeated,
            total: acc.total + c.total,
          };
        }, { warranty: 0, noWarranty: 0, repeated: 0, total: 0 });

        return (
          <div key={city} className="inv-city-card" style={{ marginBottom: '2rem', background: 'white', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.25rem', background: 'linear-gradient(135deg, #5470c6, #2d3f6e)', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{city}</h3>
              <span style={{ fontSize: '0.85rem', opacity: 0.9 }}>
                Total ciudad: {cityTotals.warranty} con garantía · {cityTotals.noWarranty} sin garantía · {cityTotals.repeated} repetidas · {cityTotals.total} total
              </span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                <colgroup>
                  <col style={{ width: '90px' }} />
                  <col style={{ width: '32%' }} />
                  <col style={{ width: '16%' }} />
                  <col style={{ width: '16%' }} />
                  <col style={{ width: '16%' }} />
                  <col />
                </colgroup>
                <thead>
                  <tr style={{ backgroundColor: '#f8f9fb', borderBottom: '2px solid #e9ecef' }}>
                    <th style={thCenter}>Foto</th>
                    <th style={thStyle}>Nombre</th>
                    <th style={thCenter}>Ventas con Garantía</th>
                    <th style={thCenter}>Ventas Sin Garantía</th>
                    <th style={thCenter}>Ventas Repetidas</th>
                    <th style={thCenter}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map(m => {
                    const displayName = `${m.firstName} ${m.lastName}`.trim();
                    const counts = countsFor(m);
                    return (
                      <tr key={m.userId} style={{ borderBottom: '1px solid #f0f0f0' }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f8f9fb'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}>
                        <td style={{ padding: '0.6rem 1.25rem', textAlign: 'center' }}>
                          <Avatar member={m} />
                        </td>
                        <td style={{ padding: '0.6rem 1.25rem', color: '#333' }}>
                          {displayName}
                        </td>
                        <td style={{ padding: '0.6rem 1.25rem', textAlign: 'center', color: '#155724' }}>{counts.warranty}</td>
                        <td style={{ padding: '0.6rem 1.25rem', textAlign: 'center', color: '#666' }}>{counts.noWarranty}</td>
                        <td style={{ padding: '0.6rem 1.25rem', textAlign: 'center', color: '#721c24' }}>{counts.repeated}</td>
                        <td style={{ padding: '0.6rem 1.25rem', textAlign: 'center', color: '#1a2340', fontWeight: 600 }}>{counts.total}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default EventualStatus;
