import { useState, useEffect, useMemo } from 'react';
import { capaDatabaseService, brandService, brandModelService, API_BASE } from '../services/api';
import { useAuth } from '../context/AuthContext';

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const BRAND_ORDER = ['Xiaomi', 'Honor', 'Samsung', 'Infinix', 'Tecno', 'ZTE', 'Motorola'];
const LEVEL_ORDER = ['Entry-level', 'Mid-range', 'Upper mid-range', 'High-end', 'Ultra-high-end', 'General'];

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
  const thursday = new Date(monday);
  thursday.setDate(monday.getDate() + 3);
  return { week, monday, sunday, isoYear: thursday.getFullYear() };
}

function weekInfoFromDate(date) {
  const d = new Date(date);
  const dow = d.getDay() || 7;
  const monday = new Date(d);
  monday.setDate(d.getDate() - (dow - 1));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const thursday = new Date(monday);
  thursday.setDate(monday.getDate() + 3);
  const isoYear = thursday.getFullYear();
  const du = new Date(Date.UTC(thursday.getFullYear(), thursday.getMonth(), thursday.getDate()));
  const dayNum = du.getUTCDay() || 7;
  du.setUTCDate(du.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(du.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((du - yearStart) / 86400000) + 1) / 7);
  return { week, isoYear, monday, sunday };
}

const fmtDay = (d) => `${d.getDate()} ${MESES[d.getMonth()]}`;

const logoUrl = (logo) => {
  if (!logo) return null;
  return logo.startsWith('http') ? logo : `${API_BASE}/${logo}`;
};

const normalizeLevel = (level) => {
  const norm = (level || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const found = LEVEL_ORDER.find(l => l.toLowerCase() === norm);
  return found || 'General';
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

function StoreDetailModal({ store, week, onClose }) {
  const [entries, setEntries] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [models, setModels] = useState([]);
  const [brandsData, setBrandsData] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [entriesRes, modelsRes, brandsRes] = await Promise.all([
          capaDatabaseService.getWeeklyEntries(store.capaStoresId, week),
          brandModelService.getBrandModels(),
          brandService.getBrands(),
        ]);
        setEntries(entriesRes.data);
        setModels(modelsRes.data);
        setBrandsData(brandsRes.data);
      } catch (err) {
        setError('Error al cargar el detalle: ' + (err.response?.data?.error || err.message));
      }
    };
    load();
  }, [store.capaStoresId, week]);

  const qtyByModel = useMemo(() => {
    const map = {};
    (entries || []).forEach(e => { map[Number(e.brandModelId)] = e.qtySales; });
    return map;
  }, [entries]);

  const logoByBrand = useMemo(() => {
    const map = {};
    brandsData.forEach(b => { map[(b.brandName || '').toLowerCase()] = logoUrl(b.logo); });
    return map;
  }, [brandsData]);

  // Modelos activos agrupados por marca -> level, mismo formato que la página de subida
  const grouped = useMemo(() => {
    const active = models.filter(m => (m.status || '').trim().toLowerCase() === 'activo');
    const byBrand = new Map();
    active.forEach(m => {
      const bn = m.brandName || 'Sin marca';
      if (!byBrand.has(bn)) byBrand.set(bn, []);
      byBrand.get(bn).push(m);
    });
    const orderIndex = (name) => {
      const i = BRAND_ORDER.findIndex(b => b.toLowerCase() === name.toLowerCase());
      return i === -1 ? BRAND_ORDER.length : i;
    };
    return [...byBrand.entries()]
      .sort((a, b) => orderIndex(a[0]) - orderIndex(b[0]) || a[0].localeCompare(b[0]))
      .map(([brandName, brandModels]) => {
        const byLevel = new Map();
        brandModels.forEach(m => {
          const lv = normalizeLevel(m.level);
          if (!byLevel.has(lv)) byLevel.set(lv, []);
          byLevel.get(lv).push(m);
        });
        const levels = LEVEL_ORDER.filter(lv => byLevel.has(lv)).map(lv => ({
          level: lv,
          models: byLevel.get(lv).sort((a, b) => a.brandModelName.localeCompare(b.brandModelName)),
        }));
        const brandTotal = brandModels.reduce((sum, m) => sum + (qtyByModel[Number(m.brandModelId)] || 0), 0);
        return { brandName, levels, brandTotal };
      });
  }, [models, qtyByModel]);

  const grandTotal = useMemo(() => grouped.reduce((sum, g) => sum + g.brandTotal, 0), [grouped]);

  const shareRows = useMemo(() => {
    const orderIndex = (name) => {
      const i = BRAND_ORDER.findIndex(b => b.toLowerCase() === name.toLowerCase());
      return i === -1 ? BRAND_ORDER.length : i;
    };
    return grouped
      .map(g => ({
        brandName: g.brandName,
        qty: g.brandTotal,
        pct: grandTotal > 0 ? (g.brandTotal / grandTotal) * 100 : 0,
      }))
      .sort((a, b) => orderIndex(a.brandName) - orderIndex(b.brandName) || a.brandName.localeCompare(b.brandName));
  }, [grouped, grandTotal]);

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.55)', zIndex: 1200,
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#f4f6fa', borderRadius: '16px', width: '100%', maxWidth: '980px',
          maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden',
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
        }}
      >
        {/* Encabezado del modal */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem',
          padding: '1rem 1.25rem', backgroundColor: '#2d3f6e', color: 'white', flexShrink: 0
        }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{store.storeName || store.storeCode}</div>
            <div style={{ fontSize: '0.8rem', opacity: 0.85 }}>
              {store.userName || '—'} · Semana W{week}
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white', cursor: 'pointer',
              width: '34px', height: '34px', borderRadius: '50%', fontSize: '1.1rem', lineHeight: 1, flexShrink: 0
            }}
          >
            ✕
          </button>
        </div>

        {/* Cuerpo: detalle + share */}
        <div style={{ display: 'flex', overflow: 'hidden', flex: 1, minHeight: 0, position: 'relative' }}>
          {/* Detalle como lo subió el promotor */}
          <div style={{ flex: '1 1 420px', overflowY: 'auto', padding: '1rem', minWidth: 0, minHeight: 0 }}>
            {error && <div style={{ padding: '0.75rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px', fontSize: '0.85rem' }}>{error}</div>}
            {!entries && !error && <div style={{ textAlign: 'center', padding: '2rem', color: '#888' }}>Cargando...</div>}
            {entries && grouped.map(({ brandName, levels, brandTotal }) => {
              const logo = logoByBrand[brandName.toLowerCase()];
              return (
                <div key={brandName} style={{
                  backgroundColor: 'white', borderRadius: '12px', marginBottom: '0.75rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.05)', overflow: 'hidden'
                }}>
                  {/* Cabecera de marca: logo + total */}
                  <div style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '0.6rem 0.9rem', borderBottom: '1px solid #f0f0f0'
                  }}>
                    {logo ? (
                      <img className="capa-brand-logo" src={logo} alt={brandName} style={{ height: '26px', maxWidth: '90px', objectFit: 'contain' }} />
                    ) : (
                      <span style={{ fontWeight: 700, color: '#1a2340', fontSize: '0.9rem' }}>{brandName}</span>
                    )}
                    <span style={{
                      minWidth: '2rem', textAlign: 'center', padding: '0.2rem 0.55rem', borderRadius: '999px',
                      backgroundColor: brandTotal > 0 ? '#2d3f6e' : '#e9e9e9', color: brandTotal > 0 ? 'white' : '#999',
                      fontSize: '0.82rem', fontWeight: 700
                    }}>
                      {brandTotal}
                    </span>
                  </div>
                  {/* Niveles y modelos */}
                  {levels.map(({ level, models: lvlModels }) => (
                    <div key={level}>
                      <div style={{
                        padding: '0.35rem 0.9rem', fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.05em',
                        color: '#8a93ad', backgroundColor: '#f8f9fc', textTransform: 'uppercase'
                      }}>
                        {level}
                      </div>
                      {lvlModels.map(m => {
                        const qty = qtyByModel[Number(m.brandModelId)] || 0;
                        return (
                          <div key={m.brandModelId} style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            padding: '0.45rem 0.9rem', borderBottom: '1px solid #f6f7fa',
                            backgroundColor: qty > 0 ? '#f2f7ff' : 'transparent'
                          }}>
                            <span style={{ fontSize: '0.83rem', color: '#1a2340', fontWeight: qty > 0 ? 600 : 400 }}>
                              {m.brandModelName}
                            </span>
                            <span style={{
                              minWidth: '2.4rem', textAlign: 'center', padding: '0.2rem 0.5rem', borderRadius: '8px',
                              border: qty > 0 ? '1px solid #bcd3f7' : '1px solid #e5e5e5',
                              backgroundColor: qty > 0 ? '#e8f0fe' : '#fafafa',
                              color: qty > 0 ? '#2d3f6e' : '#aaa', fontSize: '0.83rem', fontWeight: qty > 0 ? 700 : 400
                            }}>
                              {qty}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          {/* Tabla de Share a la derecha (con wrapper animado para celular) */}
          <div className={`capa-share-wrap${shareOpen ? ' open' : ''}`}>
            {/* Pestana vertical pegada al borde izquierdo del panel (celular) */}
            <button
              className="capa-share-tab"
              onClick={() => setShareOpen(o => !o)}
              style={{
                writingMode: 'vertical-rl', textOrientation: 'mixed',
                padding: '0.9rem 0.4rem', border: 'none', cursor: 'pointer',
                backgroundColor: shareOpen ? '#e8a020' : '#2d3f6e', color: 'white',
                fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.08em',
                borderRadius: '8px 0 0 8px', boxShadow: '-2px 2px 8px rgba(0,0,0,0.25)'
              }}
            >
              SHARE POR MARCA
            </button>
          <div className="capa-share-panel" style={{
            flex: '0 0 240px', borderLeft: '1px solid #e4e8f0', backgroundColor: 'white',
            overflowY: 'auto', padding: '1rem', minHeight: 0
          }}>
            <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.85rem', color: '#1a2340', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Share por marca
            </h4>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', fontSize: '0.7rem', color: '#888', padding: '0.3rem 0.25rem', borderBottom: '2px solid #eef0f5' }}>Marca</th>
                  <th style={{ textAlign: 'center', fontSize: '0.7rem', color: '#888', padding: '0.3rem 0.25rem', borderBottom: '2px solid #eef0f5' }}>Cant.</th>
                  <th style={{ textAlign: 'right', fontSize: '0.7rem', color: '#888', padding: '0.3rem 0.25rem', borderBottom: '2px solid #eef0f5' }}>%</th>
                </tr>
              </thead>
              <tbody>
                {entries && shareRows.map(row => {
                  const logo = logoByBrand[row.brandName.toLowerCase()];
                  return (
                    <tr key={row.brandName}>
                      <td style={{ padding: '0.45rem 0.25rem', borderBottom: '1px solid #f4f5f9' }}>
                        {logo ? (
                          <img className="capa-brand-logo" src={logo} alt={row.brandName} title={row.brandName} style={{ height: '18px', maxWidth: '56px', objectFit: 'contain', display: 'block' }} />
                        ) : (
                          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#444' }}>{row.brandName}</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'center', fontSize: '0.8rem', color: row.qty > 0 ? '#1a2340' : '#bbb', fontWeight: row.qty > 0 ? 600 : 400, padding: '0.45rem 0.25rem', borderBottom: '1px solid #f4f5f9' }}>
                        {row.qty}
                      </td>
                      <td style={{ textAlign: 'right', padding: '0.45rem 0.25rem', borderBottom: '1px solid #f4f5f9' }}>
                        <span style={{
                          fontSize: '0.78rem', fontWeight: 700,
                          color: row.pct > 0 ? '#2d3f6e' : '#bbb'
                        }}>
                          {row.pct > 0 ? `${row.pct.toFixed(1)}%` : '—'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {entries && (
                  <tr>
                    <td style={{ padding: '0.5rem 0.25rem', fontSize: '0.75rem', fontWeight: 700, color: '#1a2340' }}>TOTAL</td>
                    <td style={{ textAlign: 'center', padding: '0.5rem 0.25rem' }}>
                      <span style={{
                        padding: '0.15rem 0.55rem', borderRadius: '999px', backgroundColor: grandTotal > 0 ? '#2d3f6e' : '#e9e9e9',
                        color: grandTotal > 0 ? 'white' : '#999', fontSize: '0.8rem', fontWeight: 700
                      }}>
                        {grandTotal}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', padding: '0.5rem 0.25rem', fontSize: '0.78rem', fontWeight: 700, color: '#1a2340' }}>
                      {grandTotal > 0 ? '100%' : '—'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            {entries && grandTotal === 0 && (
              <p style={{ fontSize: '0.75rem', color: '#aaa', marginTop: '0.75rem' }}>La tienda no registró ventas esta semana.</p>
            )}
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CapaReport() {
  const { user } = useAuth();
  const [weekInfo, setWeekInfo] = useState(() => getPreviousWeekInfo());
  const weekOptions = useMemo(() => {
    const base = getPreviousWeekInfo();
    const arr = [];
    for (let i = 0; i < 52; i++) {
      const d = new Date(base.monday);
      d.setDate(d.getDate() - 7 * i);
      arr.push(weekInfoFromDate(d));
    }
    return arr;
  }, []);
  const selectWeek = (key) => {
    const opt = weekOptions.find(o => `W${o.week}-${o.isoYear}` === key);
    if (!opt) return;
    setWeekInfo(opt);
    setWowOpen(false);
    setWowCities({});
    setPrevRows(null);
  };
  const [rows, setRows] = useState([]);
  const [brandsData, setBrandsData] = useState([]);
  const [availableWeeks, setAvailableWeeks] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedStore, setSelectedStore] = useState(null);
  const [modes, setModes] = useState({});
  const modeOf = (city) => modes[city] || 'qty';
  const toggleMode = (city, mode) => setModes(prev => ({ ...prev, [city]: mode }));
  const [levelViews, setLevelViews] = useState({});
  const isLevelView = (tkey) => !!levelViews[tkey];
  const toggleLevelView = (tkey) => {
    setLevelViews(prev => ({ ...prev, [tkey]: !prev[tkey] }));
    if (tkey === '__general__') setWowOpen(false);
    else setWowCities(prev => ({ ...prev, [tkey]: false }));
  };
  const LEVEL_COLS = LEVEL_ORDER.map(l => l.toLowerCase());
  const levelLabel = (key) => LEVEL_ORDER.find(l => l.toLowerCase() === key) || key;
  const colsFor = (tkey) => (isLevelView(tkey) ? LEVEL_COLS : columns);
  const [wowOpen, setWowOpen] = useState(false);
  const [prevRows, setPrevRows] = useState(null);

  const ensurePrevRows = async () => {
    if (prevRows !== null) return;
    try {
      const prevWeek = weekInfo.week - 1 >= 1 ? weekInfo.week - 1 : 53;
      const res = await capaDatabaseService.getCapaReport(prevWeek);
      setPrevRows(res.data);
    } catch (err) {
      setPrevRows([]);
    }
  };

  const toggleWow = async () => {
    const next = !wowOpen;
    setWowOpen(next);
    if (next) {
      setLevelViews(prev => ({ ...prev, __general__: false }));
      await ensurePrevRows();
    }
  };

  const [wowCities, setWowCities] = useState({});
  const toggleWowCity = async (city) => {
    const next = !wowCities[city];
    setWowCities(prev => ({ ...prev, [city]: next }));
    if (next) {
      setLevelViews(prev => ({ ...prev, [city]: false }));
      await ensurePrevRows();
    }
  };

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [res, brandsRes, weeksRes] = await Promise.all([
          capaDatabaseService.getCapaReport(weekInfo.week),
          brandService.getBrands(),
          capaDatabaseService.getAvailableWeeks().catch(() => ({ data: null })),
        ]);
        setRows(res.data);
        setBrandsData(brandsRes.data);
        if (weeksRes && weeksRes.data) setAvailableWeeks(weeksRes.data);
      } catch (err) {
        setError('Error al cargar el reporte: ' + (err.response?.data?.error || err.message));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [weekInfo]);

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
    if (entry) return entry[1];
    const lvl = Object.entries(st.levels || {}).find(([l]) => l.toLowerCase() === key);
    return lvl ? lvl[1] : 0;
  };

  // Matriz nivel -> marca -> cantidad, agregada de una lista de tiendas
  const matrixOf = (list) => {
    const m = {};
    (list || []).forEach(r => {
      Object.entries(r.brandLevels || {}).forEach(([brand, lvls]) => {
        Object.entries(lvls).forEach(([lvl, qty]) => {
          const lk = lvl.toLowerCase();
          const bk = brand.toLowerCase();
          if (!m[lk]) m[lk] = {};
          m[lk][bk] = (m[lk][bk] || 0) + qty;
        });
      });
    });
    return m;
  };

  // Filas por nivel: una fila por categoria de Level + fila Total, columnas = marcas
  const renderLevelRows = (list, tkey) => {
    const m = matrixOf(list);
    const isShare = modeOf(tkey) === 'share';
    let grand = 0;
    const brandTotals = {};
    const levelTotals = {};
    Object.entries(m).forEach(([lk, brands]) => {
      Object.entries(brands).forEach(([bk, qty]) => {
        grand += qty;
        brandTotals[bk] = (brandTotals[bk] || 0) + qty;
        levelTotals[lk] = (levelTotals[lk] || 0) + qty;
      });
    });
    const cellVal = (qty) => {
      if (!qty) return { text: '—', empty: true };
      if (isShare) return { text: `${((qty / grand) * 100).toFixed(1)}%`, empty: false };
      return { text: qty, empty: false };
    };
    const cellTd = (qty, keyPrefix) => {
      const v = cellVal(qty);
      return (
        <td key={keyPrefix} style={{ padding: '0.6rem 0.5rem', textAlign: 'center', fontSize: '0.85rem', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #f0f0f0', color: v.empty ? '#ccc' : (isShare ? '#2d3f6e' : '#1a2340'), fontWeight: v.empty ? 400 : 600, minWidth: '52px' }}>
          {v.text}
        </td>
      );
    };
    const totalBadge = (value, dark) => (
      <span style={{
        display: 'inline-block', minWidth: '2.2rem', padding: '0.25rem 0.55rem', borderRadius: '999px',
        backgroundColor: value > 0 ? (dark ? '#2d3f6e' : '#2d3f6e') : '#e9e9e9', color: value > 0 ? 'white' : '#999',
        fontSize: '0.85rem', fontWeight: 700
      }}>
        {isShare ? (value > 0 ? `${((value / grand) * 100).toFixed(1)}%` : '—') : value}
      </span>
    );
    return (
      <>
        {LEVEL_COLS.map(lk => (
          <tr key={lk}>
            <td style={{ padding: '0.6rem 1rem', borderTop: '1px solid #f0f0f0' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1a2340' }}>{levelLabel(lk)}</div>
            </td>
            {columns.map(bk => cellTd((m[lk] || {})[bk] || 0, `${lk}-${bk}`))}
            <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #f0f0f0' }}>
              {totalBadge(levelTotals[lk] || 0)}
            </td>
          </tr>
        ))}
        <tr style={{ backgroundColor: '#f4f6fb' }}>
          <td style={{ padding: '0.6rem 1rem', borderTop: '1px solid #e8ecf5' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1a2340' }}>Total</div>
          </td>
          {columns.map(bk => {
            const v = brandTotals[bk] || 0;
            return (
              <td key={`total-${bk}`} style={{ padding: '0.6rem 0.5rem', textAlign: 'center', fontSize: '0.85rem', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5', fontWeight: 700, color: v > 0 ? '#1a2340' : '#ccc', minWidth: '52px' }}>
                {v > 0 ? (isShare ? `${((v / grand) * 100).toFixed(1)}%` : v) : '—'}
              </td>
            );
          })}
          <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5' }}>
            {isShare ? (
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: grand > 0 ? '#1a2340' : '#bbb' }}>{grand > 0 ? '100%' : '—'}</span>
            ) : (
              <span style={{
                display: 'inline-block', minWidth: '2.2rem', padding: '0.25rem 0.55rem', borderRadius: '999px',
                backgroundColor: grand > 0 ? '#2d3f6e' : '#e9e9e9', color: grand > 0 ? 'white' : '#999',
                fontSize: '0.85rem', fontWeight: 700
              }}>
                {grand}
              </span>
            )}
          </td>
        </tr>
      </>
    );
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

  const sumByBrand = (list) => {
    const sums = {};
    let grand = 0;
    (list || []).forEach(r => {
      Object.entries(r.brands || {}).forEach(([b, qty]) => {
        const key = b.toLowerCase();
        sums[key] = (sums[key] || 0) + qty;
        grand += qty;
      });
      Object.entries(r.levels || {}).forEach(([l, qty]) => {
        const key = l.toLowerCase();
        sums[key] = (sums[key] || 0) + qty;
      });
    });
    return { sums, grand };
  };

  const generalByBrand = useMemo(() => sumByBrand(rows), [rows]);
  const prevByBrand = useMemo(() => sumByBrand(prevRows || []), [prevRows]);

  if (loading) return <div style={{ textAlign: 'center', padding: '2rem', color: '#555' }}>Cargando...</div>;
  if (error) return <div style={{ padding: '1rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px' }}>{error}</div>;

  const cellStyle = {
    padding: '0.6rem 0.5rem', textAlign: 'center', fontSize: '0.85rem', color: '#1a2340',
    borderLeft: '1px solid #f0f0f0', minWidth: '52px'
  };

  return (
    <div className="capa-report-page" style={{ padding: '1rem', width: '100%', boxSizing: 'border-box', maxWidth: '1100px' }}>
      <style>{`
        @media (max-width: 640px) {
          .capa-report-page {
            padding-left: 0 !important;
            padding-right: 0 !important;
          }
          .capa-report-page > div:not(.capa-report-card):not(.capa-report-nopad) {
            padding-left: 1rem;
            padding-right: 1rem;
          }
          .capa-report-card {
            border-radius: 0 !important;
            margin-left: -1rem !important;
            margin-right: -1rem !important;
          }
          .capa-card-head {
            column-gap: 0.5rem !important;
          }
          .capa-card-head h3 {
            max-width: 42%;
          }
          .capa-head-buttons {
            order: 5;
            width: 100%;
            justify-content: flex-end;
          }
        }
        @media (max-width: 640px) {
          .capa-week-select {
            margin-left: auto;
            display: block;
          }
        }
        .capa-share-tab { display: none; }
        .capa-share-wrap { display: contents; }
        @media (max-width: 640px) {
          .capa-share-wrap {
            display: block;
            position: absolute;
            top: 0;
            bottom: 0;
            right: 0;
            width: 85%;
            z-index: 20;
            transform: translateX(100%);
            transition: transform 0.3s ease;
          }
          .capa-share-wrap.open {
            transform: translateX(0);
          }
          .capa-share-wrap .capa-share-panel {
            position: absolute;
            inset: 0;
            box-shadow: -6px 0 20px rgba(0,0,0,0.18);
          }
          .capa-share-tab {
            display: block;
            position: absolute;
            top: 0.9rem;
            right: 100%;
          }
        }
      `}</style>
      <div style={{ marginBottom: '1.5rem', marginTop: '10px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Reporte de CAPA</h2>
          <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>
            Semana <strong>W{weekInfo.week}</strong> ({fmtDay(weekInfo.monday)} - {fmtDay(weekInfo.sunday)})
            {' · '}Cumplimiento general: <strong>{totals.pct}%</strong> ({totals.completed} de {totals.total} tiendas)
          </p>
        </div>
        <select
          className="capa-week-select"
          value={`W${weekInfo.week}-${weekInfo.isoYear}`}
          onChange={(e) => selectWeek(e.target.value)}
          style={{
            padding: '0.45rem 0.9rem', borderRadius: '999px', border: '1px solid #d5dbea',
            backgroundColor: 'white', color: '#2d3f6e', fontWeight: 700, fontSize: '0.85rem',
            cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', outline: 'none'
          }}
        >
          {weekOptions
            .filter(o => !availableWeeks
              || availableWeeks.some(aw => Number(aw.week) === o.week && Number(aw.year) === o.isoYear)
              || (o.week === weekInfo.week && o.isoYear === weekInfo.isoYear))
            .map(o => (
            <option key={`W${o.week}-${o.isoYear}`} value={`W${o.week}-${o.isoYear}`}>
              {`W${o.week} - ${o.isoYear}`}
            </option>
          ))}
        </select>
      </div>

      {rows.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888', backgroundColor: 'white', borderRadius: '16px' }}>
          No hay tiendas CAPA activas
        </div>
      ) : (
        <>
          {/* Tabla resumen general */}
          {user?.levelUser !== 'City Manager' && (
          <div className="capa-report-card" style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', marginBottom: '1.25rem', overflow: 'hidden' }}>
            <div className="capa-card-head" style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem',
              padding: '0.9rem 1.25rem', backgroundColor: '#2d3f6e', color: 'white', flexWrap: 'wrap'
            }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Resumen General</h3>
              <div className="capa-head-progress" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginLeft: 'auto' }}>
                <span style={{ opacity: 0.85, fontSize: '0.85rem' }}>{totals.completed}/{totals.total} completadas</span>
                <span style={{
                  padding: '0.2rem 0.7rem', borderRadius: '999px', fontWeight: 700, fontSize: '0.8rem',
                  backgroundColor: totals.pct === 100 ? '#16a34a' : totals.pct >= 50 ? '#e8a020' : '#dc3545', color: 'white'
                }}>
                  {totals.pct}%
                </span>
              </div>
              <div className="capa-head-buttons" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <button
                  onClick={() => toggleLevelView('__general__')}
                  style={{
                    padding: '0.25rem 0.8rem', border: '1px solid rgba(255,255,255,0.35)', borderRadius: '999px', cursor: 'pointer',
                    fontSize: '0.75rem', fontWeight: 700,
                    backgroundColor: isLevelView('__general__') ? '#e8a020' : 'transparent',
                    color: 'white'
                  }}
                >
                  by level
                </button>
                <button
                  onClick={toggleWow}
                  style={{
                    padding: '0.25rem 0.8rem', border: '1px solid rgba(255,255,255,0.35)', borderRadius: '999px', cursor: 'pointer',
                    fontSize: '0.75rem', fontWeight: 700,
                    backgroundColor: wowOpen ? '#e8a020' : 'transparent',
                    color: 'white'
                  }}
                >
                  WoW
                </button>
                <div style={{ display: 'flex', borderRadius: '999px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.35)' }}>
                  {[{ key: 'qty', label: 'QTY' }, { key: 'share', label: 'Share %' }].map(opt => (
                    <button
                      key={opt.key}
                      onClick={() => toggleMode('__general__', opt.key)}
                      style={{
                        padding: '0.25rem 0.8rem', border: 'none', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700,
                        backgroundColor: modeOf('__general__') === opt.key ? 'white' : 'transparent',
                        color: modeOf('__general__') === opt.key ? '#2d3f6e' : 'rgba(255,255,255,0.85)'
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: `${280 + columns.length * 60}px` }}>
                <thead>
                  <tr style={{ backgroundColor: '#f4f6fb' }}>
                    <th style={{ padding: '0.6rem 1rem', textAlign: 'left', fontSize: '0.75rem', color: '#666', fontWeight: 700, minWidth: '180px' }}>
                      {isLevelView('__general__') ? 'Level' : 'Semana'}
                    </th>
                    {columns.map(key => {
                      const meta = brandMeta[key];
                      const logo = meta && logoUrl(meta.logo);
                      return (
                        <th key={key} style={{ padding: '0.5rem 0.4rem', textAlign: 'center', borderLeft: '1px solid #e8ecf5', minWidth: '52px' }}>
                          {LEVEL_COLS.includes(key) && !brandMeta[key] ? (
                            <span style={{ fontSize: '0.62rem', fontWeight: 700, color: '#444', display: 'block', lineHeight: 1.1 }}>{levelLabel(key)}</span>
                          ) : logo ? (
                            <img className="capa-brand-logo" src={logo} alt={displayName(key)} title={displayName(key)}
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
                  {isLevelView('__general__') && renderLevelRows(rows, '__general__')}
                  {!isLevelView('__general__') && (
                  <tr>
                    <td style={{ padding: '0.6rem 1rem', borderTop: '1px solid #f0f0f0' }}>
                      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1a2340' }}>Semana W{weekInfo.week}</div>
                    </td>
                    {columns.map(key => {
                      const qty = generalByBrand.sums[key] || 0;
                      const isShare = modeOf('__general__') === 'share';
                      const pctShare = generalByBrand.grand > 0 ? (qty / generalByBrand.grand) * 100 : 0;
                      const hasValue = isShare ? pctShare > 0 : qty > 0;
                      return (
                        <td key={key} style={{ padding: '0.6rem 0.5rem', textAlign: 'center', fontSize: '0.85rem', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #f0f0f0', color: hasValue ? (isShare ? '#2d3f6e' : '#1a2340') : '#ccc', fontWeight: hasValue ? 600 : 400, minWidth: '52px' }}>
                          {hasValue ? (isShare ? `${pctShare.toFixed(1)}%` : qty) : '—'}
                        </td>
                      );
                    })}
                    <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #f0f0f0' }}>
                      {modeOf('__general__') === 'share' ? (
                        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: generalByBrand.grand > 0 ? '#1a2340' : '#bbb' }}>
                          {generalByBrand.grand > 0 ? '100%' : '—'}
                        </span>
                      ) : (
                        <span style={{
                          display: 'inline-block', minWidth: '2.2rem', padding: '0.25rem 0.55rem', borderRadius: '999px',
                          backgroundColor: generalByBrand.grand > 0 ? '#2d3f6e' : '#e9e9e9', color: generalByBrand.grand > 0 ? 'white' : '#999',
                          fontSize: '0.85rem', fontWeight: 700
                        }}>
                          {generalByBrand.grand}
                        </span>
                      )}
                    </td>
                  </tr>
                  )}
                  {wowOpen && !isLevelView('__general__') && (
                    <tr>
                      <td style={{ padding: '0.6rem 1rem', borderTop: '1px solid #f0f0f0' }}>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#666' }}>Semana W{weekInfo.week - 1 >= 1 ? weekInfo.week - 1 : 53}</div>
                      </td>
                      {columns.map(key => {
                        const qty = prevByBrand.sums[key] || 0;
                        const isShare = modeOf('__general__') === 'share';
                        const pctShare = prevByBrand.grand > 0 ? (qty / prevByBrand.grand) * 100 : 0;
                        const hasValue = isShare ? pctShare > 0 : qty > 0;
                        return (
                          <td key={key} style={{ padding: '0.6rem 0.5rem', textAlign: 'center', fontSize: '0.85rem', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #f0f0f0', color: hasValue ? '#666' : '#ccc', fontWeight: hasValue ? 600 : 400, minWidth: '52px' }}>
                            {hasValue ? (isShare ? pctShare.toFixed(1) + '%' : qty) : '—'}
                          </td>
                        );
                      })}
                      <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #f0f0f0' }}>
                        {modeOf('__general__') === 'share' ? (
                          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: prevByBrand.grand > 0 ? '#666' : '#bbb' }}>
                            {prevByBrand.grand > 0 ? '100%' : '—'}
                          </span>
                        ) : (
                          <span style={{
                            display: 'inline-block', minWidth: '2.2rem', padding: '0.25rem 0.55rem', borderRadius: '999px',
                            backgroundColor: prevByBrand.grand > 0 ? '#8a93ad' : '#e9e9e9', color: prevByBrand.grand > 0 ? 'white' : '#999',
                            fontSize: '0.85rem', fontWeight: 700
                          }}>
                            {prevByBrand.grand}
                          </span>
                        )}
                      </td>
                    </tr>
                  )}
                  {wowOpen && !isLevelView('__general__') && (
                    <tr style={{ backgroundColor: '#f4f6fb' }}>
                      <td style={{ padding: '0.6rem 1rem', borderTop: '1px solid #e8ecf5' }}>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1a2340' }}>WoW</div>
                      </td>
                      {columns.map(key => {
                        const cur = generalByBrand.sums[key] || 0;
                        const prev = prevByBrand.sums[key] || 0;
                        const isShare = modeOf('__general__') === 'share';
                        const curPct = generalByBrand.grand > 0 ? (cur / generalByBrand.grand) * 100 : 0;
                        const prevPct = prevByBrand.grand > 0 ? (prev / prevByBrand.grand) * 100 : 0;
                        const diff = isShare ? curPct - prevPct : cur - prev;
                        if (diff === 0) {
                          return (
                            <td key={key} style={{ padding: '0.6rem 0.5rem', textAlign: 'center', fontSize: '0.82rem', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5', color: '#bbb', minWidth: '52px' }}>
                              —
                            </td>
                          );
                        }
                        const positive = diff > 0;
                        return (
                          <td key={key} style={{ padding: '0.6rem 0.5rem', textAlign: 'center', fontSize: '0.82rem', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5', fontWeight: 700, color: positive ? '#16a34a' : '#dc3545', minWidth: '52px' }}>
                            {positive ? '+ ' : '- '}{isShare ? Math.abs(diff).toFixed(1) + '%' : Math.abs(diff)}
                          </td>
                        );
                      })}
                      <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5' }}>
                        {(() => {
                          const isShare = modeOf('__general__') === 'share';
                          if (isShare) {
                            return <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#bbb' }}>—</span>;
                          }
                          const diff = generalByBrand.grand - prevByBrand.grand;
                          if (diff === 0) {
                            return <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#bbb' }}>—</span>;
                          }
                          const positive = diff > 0;
                          return (
                            <span style={{
                              display: 'inline-block', minWidth: '2.2rem', padding: '0.25rem 0.55rem', borderRadius: '999px',
                              backgroundColor: positive ? '#16a34a' : '#dc3545', color: 'white', fontSize: '0.82rem', fontWeight: 700
                            }}>
                              {positive ? '+' : ''}{diff}
                            </span>
                          );
                        })()}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          )}

        {cities.map(({ city, stores, completed, total, pct }) => (
          <div key={city} className="capa-report-card" style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', marginBottom: '1.25rem', overflow: 'hidden' }}>
            {/* Encabezado de ciudad */}
            <div className="capa-card-head" style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem',
              padding: '0.9rem 1.25rem', backgroundColor: '#2d3f6e', color: 'white', flexWrap: 'wrap'
            }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>{city}</h3>
              <div className="capa-head-progress" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginLeft: 'auto', fontSize: '0.85rem' }}>
                <span style={{ opacity: 0.85 }}>{completed}/{total} completadas</span>
                <span style={{
                  padding: '0.2rem 0.7rem', borderRadius: '999px', fontWeight: 700, fontSize: '0.8rem',
                  backgroundColor: pct === 100 ? '#16a34a' : pct >= 50 ? '#e8a020' : '#dc3545', color: 'white'
                }}>
                  {pct}%
                </span>
              </div>
              <div className="capa-head-buttons" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <button
                  onClick={() => toggleLevelView(city)}
                  style={{
                    padding: '0.25rem 0.8rem', border: '1px solid rgba(255,255,255,0.35)', borderRadius: '999px', cursor: 'pointer',
                    fontSize: '0.75rem', fontWeight: 700,
                    backgroundColor: isLevelView(city) ? '#e8a020' : 'transparent',
                    color: 'white'
                  }}
                >
                  by level
                </button>
                <button
                  onClick={() => toggleWowCity(city)}
                  style={{
                    padding: '0.25rem 0.8rem', border: '1px solid rgba(255,255,255,0.35)', borderRadius: '999px', cursor: 'pointer',
                    fontSize: '0.75rem', fontWeight: 700,
                    backgroundColor: wowCities[city] ? '#e8a020' : 'transparent',
                    color: 'white'
                  }}
                >
                  WoW
                </button>
                <div style={{ display: 'flex', borderRadius: '999px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.35)' }}>
                  {[{ key: 'qty', label: 'QTY' }, { key: 'share', label: 'Share %' }].map(opt => (
                    <button
                      key={opt.key}
                      onClick={() => toggleMode(city, opt.key)}
                      style={{
                        padding: '0.25rem 0.8rem', border: 'none', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700,
                        backgroundColor: modeOf(city) === opt.key ? 'white' : 'transparent',
                        color: modeOf(city) === opt.key ? '#2d3f6e' : 'rgba(255,255,255,0.85)'
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Tabla de tiendas */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: `${280 + columns.length * 60}px` }}>
                <thead>
                  <tr style={{ backgroundColor: '#f4f6fb' }}>
                    <th style={{ padding: '0.6rem 1rem', textAlign: 'left', fontSize: '0.75rem', color: '#666', fontWeight: 700, minWidth: '180px' }}>
                      {isLevelView(city) ? 'Level' : wowCities[city] ? 'Semana' : 'Tienda'}
                    </th>
                    {columns.map(key => {
                      const meta = brandMeta[key];
                      const logo = meta && logoUrl(meta.logo);
                      return (
                        <th key={key} style={{ padding: '0.5rem 0.4rem', textAlign: 'center', borderLeft: '1px solid #e8ecf5', minWidth: '52px' }}>
                          {LEVEL_COLS.includes(key) && !brandMeta[key] ? (
                            <span style={{ fontSize: '0.62rem', fontWeight: 700, color: '#444', display: 'block', lineHeight: 1.1 }}>{levelLabel(key)}</span>
                          ) : logo ? (
                            <img className="capa-brand-logo" src={logo} alt={displayName(key)} title={displayName(key)}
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
                  {isLevelView(city) && renderLevelRows(stores, city)}
                  {!wowCities[city] && !isLevelView(city) && stores.map((st, idx) => (
                    <tr key={st.capaStoresId} style={{
                      backgroundColor: st.hasData ? '#f6fffa' : 'transparent',
                      borderTop: idx === 0 ? '1px solid #e8ecf5' : 'none'
                    }}>
                      <td style={{ padding: '0.6rem 1rem', borderTop: '1px solid #f0f0f0' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                          <div
                            onClick={() => setSelectedStore(st)}
                            title="Ver detalle"
                            style={{ cursor: 'pointer' }}
                          >
                            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1a2340' }}>
                              {st.storeName || st.storeCode}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#888' }}>{st.userName || '—'}</div>
                          </div>
                          {st.hasData && <CheckCircle />}
                        </div>
                      </td>
                      {columns.map(key => {
                        const qty = brandQty(st, key);
                        const isShare = modeOf(city) === 'share';
                        const pctShare = st.total > 0 ? (qty / st.total) * 100 : 0;
                        const hasValue = isShare ? pctShare > 0 : qty > 0;
                        return (
                          <td key={key} style={{ ...cellStyle, borderTop: '1px solid #f0f0f0', color: hasValue ? (isShare ? '#2d3f6e' : '#1a2340') : '#ccc', fontWeight: hasValue ? 600 : 400 }}>
                            {hasValue ? (isShare ? `${pctShare.toFixed(1)}%` : qty) : '—'}
                          </td>
                        );
                      })}
                      <td style={{ ...cellStyle, borderTop: '1px solid #f0f0f0' }}>
                        {modeOf(city) === 'share' ? (
                          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: st.total > 0 ? '#1a2340' : '#bbb' }}>
                            {st.total > 0 ? '100%' : '—'}
                          </span>
                        ) : (
                          <span style={{
                            display: 'inline-block', minWidth: '2.2rem', padding: '0.25rem 0.55rem', borderRadius: '999px',
                            backgroundColor: st.total > 0 ? '#2d3f6e' : '#e9e9e9', color: st.total > 0 ? 'white' : '#999',
                            fontSize: '0.85rem', fontWeight: 700
                          }}>
                            {st.total}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {wowCities[city] && !isLevelView(city) && (() => {
                    const isShare = modeOf(city) === 'share';
                    const prevWeekNum = weekInfo.week - 1 >= 1 ? weekInfo.week - 1 : 53;
                    const agg = (list) => {
                      const sums = {};
                      let grand = 0;
                      list.forEach(r => {
                        Object.entries(r.brands || {}).forEach(([b, qty]) => {
                          const key = b.toLowerCase();
                          sums[key] = (sums[key] || 0) + qty;
                          grand += qty;
                        });
                        Object.entries(r.levels || {}).forEach(([l, qty]) => {
                          const key = l.toLowerCase();
                          sums[key] = (sums[key] || 0) + qty;
                        });
                      });
                      return { sums, grand };
                    };
                    const curCity = agg(stores);
                    const prevCityRows = (prevRows || []).filter(r => r.city === city);
                    const prevCity = agg(prevCityRows);
                    const dataRow = (label, data, isPrev) => (
                      <tr key={label}>
                        <td style={{ padding: '0.55rem 1rem', borderTop: '1px solid #e8ecf5' }}>
                          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: isPrev ? '#666' : '#1a2340' }}>{label}</div>
                        </td>
                        {columns.map(key => {
                          const qty = data.sums[key] || 0;
                          const pctShare = data.grand > 0 ? (qty / data.grand) * 100 : 0;
                          const hasValue = isShare ? pctShare > 0 : qty > 0;
                          return (
                            <td key={key} style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontSize: '0.82rem', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5', color: hasValue ? (isPrev ? '#666' : '#1a2340') : '#ccc', fontWeight: hasValue ? 600 : 400, minWidth: '52px' }}>
                              {hasValue ? (isShare ? pctShare.toFixed(1) + '%' : qty) : '—'}
                            </td>
                          );
                        })}
                        <td style={{ padding: '0.55rem 0.5rem', textAlign: 'center', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5' }}>
                          {isShare ? (
                            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: data.grand > 0 ? '#1a2340' : '#bbb' }}>
                              {data.grand > 0 ? '100%' : '—'}
                            </span>
                          ) : (
                            <span style={{
                              display: 'inline-block', minWidth: '2.2rem', padding: '0.25rem 0.55rem', borderRadius: '999px',
                              backgroundColor: data.grand > 0 ? (isPrev ? '#8a93ad' : '#2d3f6e') : '#e9e9e9', color: data.grand > 0 ? 'white' : '#999',
                              fontSize: '0.82rem', fontWeight: 700
                            }}>
                              {data.grand}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                    return (
                      <>
                        {dataRow(`Semana W${weekInfo.week}`, curCity, false)}
                        {dataRow(`Semana W${prevWeekNum}`, prevCity, true)}
                        <tr style={{ backgroundColor: '#f4f6fb' }}>
                          <td style={{ padding: '0.55rem 1rem', borderTop: '1px solid #e8ecf5' }}>
                            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1a2340' }}>WoW</div>
                          </td>
                          {columns.map(key => {
                            const cur = curCity.sums[key] || 0;
                            const prev = prevCity.sums[key] || 0;
                            const curPct = curCity.grand > 0 ? (cur / curCity.grand) * 100 : 0;
                            const prevPct = prevCity.grand > 0 ? (prev / prevCity.grand) * 100 : 0;
                            const diff = isShare ? curPct - prevPct : cur - prev;
                            if (diff === 0) {
                              return (
                                <td key={key} style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontSize: '0.8rem', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5', color: '#bbb', minWidth: '52px' }}>
                                  —
                                </td>
                              );
                            }
                            const positive = diff > 0;
                            return (
                              <td key={key} style={{ padding: '0.55rem 0.5rem', textAlign: 'center', fontSize: '0.8rem', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5', fontWeight: 700, color: positive ? '#16a34a' : '#dc3545', minWidth: '52px' }}>
                                {positive ? '+ ' : '- '}{isShare ? Math.abs(diff).toFixed(1) + '%' : Math.abs(diff)}
                              </td>
                            );
                          })}
                          <td style={{ padding: '0.55rem 0.5rem', textAlign: 'center', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5' }}>
                            {(() => {
                              if (isShare) {
                                return <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#bbb' }}>—</span>;
                              }
                              const diff = curCity.grand - prevCity.grand;
                              if (diff === 0) {
                                return <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#bbb' }}>—</span>;
                              }
                              const positive = diff > 0;
                              return (
                                <span style={{
                                  display: 'inline-block', minWidth: '2.2rem', padding: '0.25rem 0.55rem', borderRadius: '999px',
                                  backgroundColor: positive ? '#16a34a' : '#dc3545', color: 'white', fontSize: '0.8rem', fontWeight: 700
                                }}>
                                  {positive ? '+' : ''}{diff}
                                </span>
                              );
                            })()}
                          </td>
                        </tr>
                      </>
                    );
                  })()}
                </tbody>
              </table>
            </div>

          </div>
        ))}
        </>
      )}

      {selectedStore && (
        <StoreDetailModal
          store={selectedStore}
          week={weekInfo.week}
          onClose={() => setSelectedStore(null)}
        />
      )}
    </div>
  );
}

export default CapaReport;
