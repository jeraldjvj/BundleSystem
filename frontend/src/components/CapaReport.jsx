import { useState, useEffect, useMemo } from 'react';
import { capaDatabaseService } from '../services/api';

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const BRAND_ORDER = ['Xiaomi', 'Honor', 'Samsung', 'Infinix', 'Tecno'];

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

const brandIndex = (name) => {
  const i = BRAND_ORDER.findIndex(bn => bn.toLowerCase() === (name || '').toLowerCase());
  return i === -1 ? BRAND_ORDER.length : i;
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await capaDatabaseService.getCapaReport(weekInfo.week);
        setRows(res.data);
      } catch (err) {
        setError('Error al cargar el reporte: ' + (err.response?.data?.error || err.message));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [weekInfo.week]);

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

  return (
    <div style={{ padding: '1rem', width: '100%', boxSizing: 'border-box', maxWidth: '1000px' }}>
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

            {/* Tiendas de la ciudad */}
            <div>
              {stores.map((st, idx) => {
                const brandEntries = Object.entries(st.brands)
                  .sort((a, b) => brandIndex(a[0]) - brandIndex(b[0]) || a[0].localeCompare(b[0]));
                return (
                  <div key={st.capaStoresId} style={{
                    display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap',
                    padding: '0.85rem 1.25rem',
                    borderBottom: idx < stores.length - 1 ? '1px solid #f0f0f0' : 'none',
                    backgroundColor: st.hasData ? '#f6fffa' : 'transparent'
                  }}>
                    {st.hasData && <CheckCircle />}
                    <div style={{ minWidth: '180px', flex: '1 1 180px' }}>
                      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1a2340' }}>{st.storeName || st.storeCode}</div>
                      <div style={{ fontSize: '0.78rem', color: '#888' }}>{st.userName || '—'}</div>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', flex: '2 1 260px' }}>
                      {brandEntries.length === 0 ? (
                        <span style={{ fontSize: '0.8rem', color: '#bbb' }}>Sin datos</span>
                      ) : brandEntries.map(([brand, qty]) => (
                        <span key={brand} style={{
                          padding: '0.2rem 0.6rem', borderRadius: '8px', fontSize: '0.78rem', fontWeight: 600,
                          backgroundColor: '#eef2fb', color: '#2d3f6e', border: '1px solid #dbe4f5'
                        }}>
                          {brand}: <strong>{qty}</strong>
                        </span>
                      ))}
                    </div>
                    <span style={{
                      minWidth: '2.4rem', textAlign: 'center', padding: '0.3rem 0.7rem', borderRadius: '999px',
                      backgroundColor: st.total > 0 ? '#2d3f6e' : '#e0e0e0', color: st.total > 0 ? 'white' : '#888',
                      fontSize: '0.9rem', fontWeight: 700, marginLeft: 'auto'
                    }}>
                      {st.total}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export default CapaReport;
