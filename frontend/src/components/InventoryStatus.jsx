import { useState, useEffect } from 'react';
import { reportService, API_BASE } from '../services/api';
import { useAuth } from '../context/AuthContext';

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

function InventoryStatus() {
  const { user } = useAuth();
  const canSeeSummary = user?.levelUser === 'Office Manager' || user?.levelUser === 'Inspector' || user?.levelUser === 'admin';
  const [cities, setCities] = useState([]);
  const [models, setModels] = useState([]);
  const [viewModes, setViewModes] = useState({}); // { [city]: 'inventory' | 'delivered' | undefined }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCities, setSelectedCities] = useState(null);
  const [showCityFilter, setShowCityFilter] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const response = await reportService.getInventoryStatus();
        const payload = Array.isArray(response.data) ? { models: [], cities: response.data } : response.data;
        const sorted = [...payload.cities].sort((a, b) => citySortKey(a.city) - citySortKey(b.city) || a.city.localeCompare(b.city));
        setCities(sorted);
        setModels(payload.models || []);
      } catch (err) {
        setError('Error al cargar el estatus de inventario: ' + err.message);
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

  if (loading) return <div style={{ textAlign: 'center', padding: '2rem' }}>Cargando...</div>;
  if (error) return <div style={{ padding: '0.85rem 1.25rem', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '4px' }}>{error}</div>;

  const thStyle = { padding: '0.9rem 1.25rem', textAlign: 'left', fontWeight: 'bold', color: '#495057', fontSize: '0.85rem' };
  const thCenter = { ...thStyle, textAlign: 'center' };

  return (
    <div className="inv-status-page" style={{ padding: '1rem', width: '100%', boxSizing: 'border-box' }}>
      <style>{`
        .inv-mode-btns {
          position: absolute;
          right: 435px;
        }
        @media (max-width: 768px) {
          .inv-mode-btns {
            position: static;
          }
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
          .inv-city-card table col:nth-child(1) { width: 15% !important; }
          .inv-city-card table col:nth-child(2) { width: 35% !important; }
          .inv-city-card table col:nth-child(3) { width: 18% !important; }
          .inv-city-card table col:nth-child(4) { width: 18% !important; }
          .inv-city-card table col:nth-child(5) { width: 14% !important; }
          .inv-city-card td, .inv-city-card th {
            padding-left: 0.4rem !important;
            padding-right: 0.4rem !important;
            font-size: 0.82rem;
          }
        }
      `}</style>
      <div className="inv-status-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', marginTop: '10px', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Estatus de Inventario</h2>
          <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>Bandeos asignados y entregados por usuario, agrupados por ciudad</p>
        </div>
        <div className="inv-filter-wrap" style={{ position: 'relative' }}>
          <button
            onClick={() => setShowCityFilter(v => !v)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.55rem 1rem', backgroundColor: selectedCities === null ? '#eef2fb' : '#5470c6', color: selectedCities === null ? '#2d3f6e' : 'white', border: '1px solid #c7d3f0', borderRadius: '10px', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600 }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
            Ciudades {selectedCities !== null && `(${selectedCities.length})`}
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: showCityFilter ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          {showCityFilter && (
            <div style={{ position: 'absolute', right: 0, top: '110%', zIndex: 30, backgroundColor: 'white', border: '1px solid #e0e0e0', borderRadius: '10px', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', padding: '0.6rem', minWidth: '200px' }}>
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
      </div>

      {visibleCities.length === 0 && (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#666', backgroundColor: 'white', borderRadius: '12px' }}>
          No hay datos de inventario disponibles
        </div>
      )}

      {/* Resumen General: una fila por ciudad (solo Office Manager / Inspector) */}
      {canSeeSummary && visibleCities.length > 0 && (() => {
        const summaryKey = '__general__';
        const viewMode = viewModes[summaryKey] || null;
        const byModelKey = viewMode === 'delivered' ? 'deliveredByModel' : 'inventoryByModel';
        // agregar miembros por ciudad
        const cityRows = visibleCities.map(({ city, members }) => {
          const agg = { city, assigned: 0, delivered: 0, total: 0, inventoryByModel: {}, deliveredByModel: {} };
          members.forEach(m => {
            agg.assigned += m.assigned;
            agg.delivered += m.delivered;
            agg.total += m.total;
            ['inventoryByModel', 'deliveredByModel'].forEach(key => {
              Object.entries(m[key] || {}).forEach(([modelId, qty]) => {
                agg[key][modelId] = (agg[key][modelId] || 0) + qty;
              });
            });
          });
          return agg;
        });
        const rowTotal = (r) => models.reduce((sum, mod) => sum + (r[byModelKey]?.[mod.id] || 0), 0);
        const grand = cityRows.reduce((acc, r) => ({
          assigned: acc.assigned + r.assigned,
          delivered: acc.delivered + r.delivered,
          total: acc.total + r.total,
          mode: acc.mode + rowTotal(r),
        }), { assigned: 0, delivered: 0, total: 0, mode: 0 });

        return (
          <div className="inv-city-card" style={{ marginBottom: '2rem', backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
            <div style={{ position: 'relative', padding: '1rem 1.25rem', background: 'linear-gradient(135deg, #5470c6, #2d3f6e)', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>General</h3>
              <div className="inv-mode-btns" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.82rem', opacity: 0.85 }}>Filtro:</span>
                {[
                  { key: 'inventory', label: 'En Inventario' },
                  { key: 'delivered', label: 'Entregados' },
                ].map(btn => (
                  <button
                    key={btn.key}
                    onClick={() => setViewModes(prev => ({
                      ...prev,
                      [summaryKey]: prev[summaryKey] === btn.key ? null : btn.key,
                    }))}
                    style={{
                      padding: '0.25rem 0.8rem', border: '1px solid rgba(255,255,255,0.35)', borderRadius: '999px', cursor: 'pointer',
                      fontSize: '0.75rem', fontWeight: 700, whiteSpace: 'nowrap',
                      backgroundColor: viewMode === btn.key ? '#e8a020' : 'transparent',
                      color: 'white',
                      transition: 'all 0.2s'
                    }}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
              <span style={{ fontSize: '0.85rem', opacity: 0.9, display: 'inline-block', minWidth: '410px', textAlign: 'right', flexShrink: 0 }}>
                {viewMode === null
                  ? <>Total general: {grand.assigned} asignados · {grand.delivered} entregados · {grand.total} total</>
                  : <>Total general: <strong>{grand.mode}</strong> {viewMode === 'inventory' ? 'en inventario' : 'entregados'}</>}
              </span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'auto' }}>
                <colgroup>
                  <col style={{ width: viewMode === null ? '34%' : '22%' }} />
                  {viewMode === null
                    ? <><col style={{ width: '18%' }} /><col style={{ width: '18%' }} /></>
                    : models.map(mod => <col key={mod.id} />)}
                  <col style={{ width: '80px' }} />
                </colgroup>
                <thead>
                  <tr style={{ backgroundColor: '#f8f9fb', borderBottom: '2px solid #e9ecef' }}>
                    <th style={thStyle}>Ciudad</th>
                    {viewMode === null ? (
                      <>
                        <th style={thCenter}>Bandeos Asignados</th>
                        <th style={thCenter}>Bandeos Entregados</th>
                      </>
                    ) : models.map(mod => (
                      <th key={mod.id} style={{ ...thCenter, fontSize: '0.78rem' }}>{mod.name}</th>
                    ))}
                    <th style={thCenter}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {cityRows.map(r => (
                    <tr key={r.city} style={{ borderBottom: '1px solid #f0f0f0' }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f8f9fb'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}>
                      <td style={{ padding: '0.6rem 1.25rem', color: '#333', fontWeight: 600 }}>{r.city}</td>
                      {viewMode === null ? (
                        <>
                          <td style={{ padding: '0.6rem 1.25rem', textAlign: 'center', color: '#333' }}>{r.assigned}</td>
                          <td style={{ padding: '0.6rem 1.25rem', textAlign: 'center', color: '#333' }}>{r.delivered}</td>
                        </>
                      ) : models.map(mod => {
                        const qty = r[byModelKey]?.[mod.id] || 0;
                        return (
                          <td key={mod.id} style={{ padding: '0.6rem 0.75rem', textAlign: 'center', color: qty ? '#333' : '#ccc' }}>
                            {qty || '—'}
                          </td>
                        );
                      })}
                      <td style={{ padding: '0.6rem 1.25rem', textAlign: 'center', color: '#1a2340', fontWeight: 600 }}>
                        {viewMode === null ? r.total : rowTotal(r)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {visibleCities.map(({ city, members }) => {
        const viewMode = viewModes[city] || null;
        const byModelKey = viewMode === 'delivered' ? 'deliveredByModel' : 'inventoryByModel';
        const memberTotal = (m) => models.reduce((sum, mod) => sum + (m[byModelKey]?.[mod.id] || 0), 0);
        const cityModeTotal = members.reduce((sum, m) => sum + memberTotal(m), 0);
        const cityTotals = members.reduce((acc, m) => ({
          assigned: acc.assigned + m.assigned,
          delivered: acc.delivered + m.delivered,
          total: acc.total + m.total,
        }), { assigned: 0, delivered: 0, total: 0 });

        return (
          <div key={city} className="inv-city-card" style={{ marginBottom: '2rem', backgroundColor: 'white', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
            <div style={{ position: 'relative', padding: '1rem 1.25rem', background: 'linear-gradient(135deg, #5470c6, #2d3f6e)', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{city}</h3>
              <div className="inv-mode-btns" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.82rem', opacity: 0.85 }}>Filtro:</span>
                {[
                  { key: 'inventory', label: 'En Inventario' },
                  { key: 'delivered', label: 'Entregados' },
                ].map(btn => (
                  <button
                    key={btn.key}
                    onClick={() => setViewModes(prev => ({
                      ...prev,
                      [city]: prev[city] === btn.key ? null : btn.key,
                    }))}
                    style={{
                      padding: '0.25rem 0.8rem', border: '1px solid rgba(255,255,255,0.35)', borderRadius: '999px', cursor: 'pointer',
                      fontSize: '0.75rem', fontWeight: 700, whiteSpace: 'nowrap',
                      backgroundColor: viewMode === btn.key ? '#e8a020' : 'transparent',
                      color: 'white',
                      transition: 'all 0.2s'
                    }}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
              <span style={{ fontSize: '0.85rem', opacity: 0.9, display: 'inline-block', minWidth: '410px', textAlign: 'right', flexShrink: 0 }}>
                {viewMode === null
                  ? <>Total ciudad: {cityTotals.assigned} asignados · {cityTotals.delivered} entregados · {cityTotals.total} total</>
                  : <>Total ciudad: <strong>{cityModeTotal}</strong> {viewMode === 'inventory' ? 'en inventario' : 'entregados'}</>}
              </span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'auto' }}>
                <colgroup>
                  <col style={{ width: '70px' }} />
                  <col style={{ width: viewMode === null ? '40%' : '26%' }} />
                  {viewMode === null
                    ? <><col style={{ width: '18%' }} /><col style={{ width: '18%' }} /></>
                    : models.map(mod => <col key={mod.id} />)}
                  <col style={{ width: '80px' }} />
                </colgroup>
                <thead>
                  <tr style={{ backgroundColor: '#f8f9fb', borderBottom: '2px solid #e9ecef' }}>
                    <th style={thCenter}>Foto</th>
                    <th style={thStyle}>Nombre</th>
                    {viewMode === null ? (
                      <>
                        <th style={thCenter}>Bandeos Asignados</th>
                        <th style={thCenter}>Bandeos Entregados</th>
                      </>
                    ) : models.map(mod => (
                      <th key={mod.id} style={{ ...thCenter, fontSize: '0.78rem' }}>{mod.name}</th>
                    ))}
                    <th style={thCenter}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map(m => {
                    const isManager = m.levelUser === 'City Manager';
                    const displayName = `${m.firstName} ${m.lastName}`.trim();
                    return (
                      <tr key={m.userId} style={{ borderBottom: '1px solid #f0f0f0', backgroundColor: isManager ? '#f0f4ff' : 'transparent' }}
                        onMouseEnter={(e) => { if (!isManager) e.currentTarget.style.backgroundColor = '#f8f9fb'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = isManager ? '#f0f4ff' : 'transparent'; }}>
                        <td style={{ padding: '0.6rem 1.25rem', textAlign: 'center' }}>
                          <Avatar member={m} />
                        </td>
                        <td style={{ padding: '0.6rem 1.25rem', color: '#333', fontWeight: isManager ? 600 : 400 }}>
                          {displayName}
                          {isManager && <span style={{ color: '#5470c6', fontWeight: 500 }}> (Warehouse)</span>}
                          {m.userStatus && m.userStatus !== 'active' && (
                            <span style={{ marginLeft: '0.45rem', padding: '0.1rem 0.5rem', borderRadius: '999px', fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#f8d7da', color: '#721c24', verticalAlign: 'middle' }}>Retirado</span>
                          )}
                        </td>
                        {viewMode === null ? (
                          <>
                            <td style={{ padding: '0.6rem 1.25rem', textAlign: 'center', color: '#333' }}>{m.assigned}</td>
                            <td style={{ padding: '0.6rem 1.25rem', textAlign: 'center', color: '#333' }}>{m.delivered}</td>
                          </>
                        ) : models.map(mod => {
                          const qty = m[byModelKey]?.[mod.id] || 0;
                          return (
                            <td key={mod.id} style={{ padding: '0.6rem 0.75rem', textAlign: 'center', color: qty ? '#333' : '#ccc' }}>
                              {qty || '—'}
                            </td>
                          );
                        })}
                        <td style={{ padding: '0.6rem 1.25rem', textAlign: 'center', color: '#1a2340', fontWeight: 600 }}>
                          {viewMode === null ? m.total : memberTotal(m)}
                        </td>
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

export default InventoryStatus;
