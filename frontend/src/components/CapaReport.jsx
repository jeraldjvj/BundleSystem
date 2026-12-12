import { useState, useEffect, useMemo } from 'react';
import { capaDatabaseService, brandService, API_BASE } from '../services/api';

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const BRAND_ORDER = ['Xiaomi', 'Honor', 'Samsung', 'Infinix', 'Tecno', 'ZTE', 'Motorola'];

function getPreviousWeekInfo() {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
  const d = new Date(Date.UTC(target.getFullYear(), target.getMonth(), target.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  const monday = new Date(target);
  const dow = monday.getDay() || 7;
  monday.setDate(monday.getDate() - (dow - 1));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return { week, monday, sunday };
}

const fmtDay = (d) => `${d.getDate()} ${MESES[d.getMonth()]}`;

const logoUrl = (logo) => {
  if (!logo) return null;
  return logo.startsWith('http') ? logo : `${API_BASE}/${logo}`;
};

const CheckCircle = () => (
  <span style={{
    width: '22px', height: '22px', borderRadius: '50%', backgroundColor: '#16a34a',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
  }}>
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  </span>
);

function CapaReport() {
  const weekInfo = useMemo(getPreviousWeekInfo, []);
  const [rows, setRows] = useState([]);
  const [brandsData, setBrandsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [res, brandsRes] = await Promise.all([
          capaDatabaseService.getCapaReport(weekInfo.week),
          brandService.getBrands(),
        ]);
        setRows(res.data);
        setBrandsData(brandsRes.data);
      } catch (err) {
        setError('Error al cargar el reporte: ' + (err.response?.data?.error || err.message));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [weekInfo.week]);

  // Columnas de marcas: orden fijo + cualquier otra marca con datos al final
  const columns = useMemo(() => {
    const inData = new Set();
    rows.forEach(r => Object.keys(r.brands || {}).forEach(b => inData.add(b.toLowerCase())));
    const fixed = [...BRAND_ORDER];
    const extras = [...inData]
      .filter(b => !BRAND_ORDER.some(bn => bn.toLowerCase() === b))
      .sort();
    return [...fixed.map(b => b.toLowerCase()), ...extras];
  }, [rows]);

  const brandMeta = useMemo(() => {
    const map = {};
    brandsData.forEach(b => { map[(b.brandName || '').toLowerCase()] = b; });
    return map;
  }, [brandsData]);

  const displayName = (key) => {
    const meta = brandMeta[key];
    if (meta) return meta.brandName;
    const fixed = BRAND_ORDER.find(bn => bn.toLowerCase() === key);
    return fixed || key;
  };

  const brandQty = (st, key) => {
    const entry = Object.entries(st.brands || {}).find(([b]) => b.toLowerCase() === key);
    return entry ? entry[1] : 0;
  };

  const cities = useMemo(() => {
    const byCity = new Map();
    rows.forEach(row => {
      if (!byCity.has(row.city)) byCity.set(row.city, []);
      byCity.get(row.city).push(row);
    });
    return [...byCity.entries()]
      .map(([city, stores]) => {
        const completed = stores.filter(st => st.hasData).length;
        return {
          city,
          stores,
          completed,
          total: stores.length,
          pct: stores.length ? Math.round((completed / stores.length) * 100) : 0,
        };
      })
      .sort((a, b) => a.city.localeCompare(b.city));
  }, [rows]);

  const totals = useMemo(() => {
    const completed = rows.filter(r => r.hasData).length;
    return {
      completed,
      total: rows.length,
      pct: rows.length ? Math.round((completed / rows.length) * 100) : 0,
    };
  }, [rows]);

  if (loading) return <div style={{ textAlign: 'center', padding: '2rem', color: '#555' }}>Cargando...</div>;
  if (error) return <div style={{ padding: '1rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px' }}>{error}</div>;

  const cellStyle = {
    padding: '0.6rem 0.5rem', textAlign: 'center', fontSize: '0.85rem', color: '#1a2340',
    borderLeft: '1px solid #f0f0f0', minWidth: '52px'
  };

  return (
    <div style={{ padding: '1rem', width: '100%', boxSizing: 'border-box', maxWidth: '1100px' }}>
      <div style={{ marginBottom: '1.5rem', marginTop: '10px' }}>
        <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Reporte de CAPA</h2>
        <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>
          Semana <strong>W{weekInfo.week}</strong> ({fmtDay(weekInfo.monday)} - {fmtDay(weekInfo.sunday)})
          {' · '}Cumplimiento general: <strong>{totals.pct}%</strong> ({totals.completed} de {totals.total} tiendas)
        </p>
      </div>

      {rows.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888', backgroundColor: 'white', borderRadius: '16px' }}>
          No hay tiendas CAPA activas
        </div>
      ) : (
        cities.map(({ city, stores, completed, total, pct }) => (
          <div key={city} style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', marginBottom: '1.25rem', overflow: 'hidden' }}>
            {/* Encabezado de ciudad */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem',
              padding: '0.9rem 1.25rem', backgroundColor: '#2d3f6e', color: 'white', flexWrap: 'wrap'
            }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>{city}</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.85rem' }}>
                <span style={{ opacity: 0.85 }}>{completed}/{total} completadas</span>
                <span style={{
                  padding: '0.2rem 0.7rem', borderRadius: '999px', fontWeight: 700, fontSize: '0.8rem',
                  backgroundColor: pct === 100 ? '#16a34a' : pct >= 50 ? '#e8a020' : '#dc3545', color: 'white'
                }}>
                  {pct}%
                </span>
              </div>
            </div>

            {/* Tabla de tiendas */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: `${280 + columns.length * 60}px` }}>
                <thead>
                  <tr style={{ backgroundColor: '#f4f6fb' }}>
                    <th style={{ padding: '0.6rem 1rem', textAlign: 'left', fontSize: '0.75rem', color: '#666', fontWeight: 700, minWidth: '180px' }}>
                      Tienda
                    </th>
                    {columns.map(key => {
                      const meta = brandMeta[key];
                      const logo = meta && logoUrl(meta.logo);
                      return (
                        <th key={key} style={{ padding: '0.5rem 0.4rem', textAlign: 'center', borderLeft: '1px solid #e8ecf5', minWidth: '52px' }}>
                          {logo ? (
                            <img src={logo} alt={displayName(key)} title={displayName(key)}
                              style={{ height: '26px', maxWidth: '64px', objectFit: 'contain', display: 'block', margin: '0 auto' }} />
                          ) : (
                            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#444' }}>{displayName(key)}</span>
                          )}
                        </th>
                      );
                    })}
                    <th style={{ padding: '0.5rem 0.6rem', textAlign: 'center', borderLeft: '1px solid #e8ecf5', fontSize: '0.72rem', fontWeight: 700, color: '#2d3f6e', minWidth: '56px' }}>
                      TOTAL
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {stores.map((st, idx) => (
                    <tr key={st.capaStoresId} style={{
                      backgroundColor: st.hasData ? '#f6fffa' : 'transparent',
                      borderTop: idx === 0 ? '1px solid #e8ecf5' : 'none'
                    }}>
                      <td style={{ padding: '0.6rem 1rem', borderTop: '1px solid #f0f0f0' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                          <div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1a2340' }}>{st.storeName || st.storeCode}</div>
                            <div style={{ fontSize: '0.75rem', color: '#888' }}>{st.userName || '—'}</div>
                          </div>
                          {st.hasData && <CheckCircle />}
                        </div>
                      </td>
                      {columns.map(key => {
                        const qty = brandQty(st, key);
                        return (
                          <td key={key} style={{ ...cellStyle, borderTop: '1px solid #f0f0f0', color: qty > 0 ? '#1a2340' : '#ccc', fontWeight: qty > 0 ? 600 : 400 }}>
                            {qty > 0 ? qty : '—'}
                          </td>
                        );
                      })}
                      <td style={{ ...cellStyle, borderTop: '1px solid #f0f0f0' }}>
                        <span style={{
                          display: 'inline-block', minWidth: '2.2rem', padding: '0.25rem 0.55rem', borderRadius: '999px',
                          backgroundColor: st.total > 0 ? '#2d3f6e' : '#e9e9e9', color: st.total > 0 ? 'white' : '#999',
                          fontSize: '0.85rem', fontWeight: 700
                        }}>
                          {st.total}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export default CapaReport;
