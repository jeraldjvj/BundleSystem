import { useState, useEffect, useMemo, useRef } from 'react';
import { capaStoreService, capaDatabaseService, brandService, brandModelService, API_BASE } from '../services/api';

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

// Calcula la semana ISO anterior (lunes a domingo)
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

// Ventana de llenado: lunes y martes (cierra miercoles 00:00).
// Ventana de gracia: miercoles hasta el mediodia, solo para quienes no completaron sus tiendas.
function getCapaWindow(now) {
  const day = now.getDay();
  const target = new Date(now);
  if (day === 1 || day === 2) {
    target.setDate(now.getDate() + ((3 - day + 7) % 7)); // miercoles 00:00 = cierre normal
    target.setHours(0, 0, 0, 0);
    return { kind: 'normal', target };
  }
  if (day === 3 && now.getHours() < 12) {
    target.setHours(12, 0, 0, 0); // mediodia del miercoles = cierre de gracia
    return { kind: 'grace', target };
  }
  target.setDate(now.getDate() + ((1 - day + 7) % 7)); // proximo lunes 00:00 = apertura
  target.setHours(0, 0, 0, 0);
  return { kind: 'closed', target };
}

const fmtCountdown = (target) => {
  const ms = Math.max(0, target - new Date());
  const totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const sec = totalSec % 60;
  const p = (n) => String(n).padStart(2, '0');
  return `${d > 0 ? `${d}d ` : ''}${p(h)}:${p(m)}:${p(sec)}`;
};

const ClockSvg = ({ color = '#b8860b', size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
  </svg>
);

const fmtDay = (d) => `${d.getDate()} ${MESES[d.getMonth()]}`;
const fmtDateISO = (d) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const LEVEL_ORDER = ['Entry-level', 'Mid-range', 'Upper mid-range', 'High-end', 'Ultra-high-end', 'General'];
const BRAND_ORDER = ['Xiaomi', 'Honor', 'Samsung', 'Infinix', 'Tecno', 'ZTE', 'Motorola'];

// Lleva cualquier variante de escritura del level a su forma canonica
const canonLevel = (lv) => {
  const clean = (lv || '').trim().toLowerCase();
  if (!clean) return 'General';
  const found = LEVEL_ORDER.find(l => l.toLowerCase() === clean);
  return found || lv;
};

const logoSrc = (logo) => {
  if (!logo) return null;
  return logo.startsWith('http') ? logo : `${API_BASE}/${logo}`;
};

const CheckIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

function CapaWeeklyUpload() {
  const weekInfo = useMemo(getPreviousWeekInfo, []);
  const [stores, setStores] = useState([]);
  const [brands, setBrands] = useState([]);
  const [brandModels, setBrandModels] = useState([]);
  const [savedStoreIds, setSavedStoreIds] = useState(new Set());
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const [quantities, setQuantities] = useState({});
  const [savedQuantities, setSavedQuantities] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [collapsedBrands, setCollapsedBrands] = useState(new Set());
  const [showStoreBadge, setShowStoreBadge] = useState(false);
  const [badgeRight, setBadgeRight] = useState(150);
  const [badgeTop, setBadgeTop] = useState(30);
  const [windowInfo, setWindowInfo] = useState(() => getCapaWindow(new Date()));
  const brandsStartRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => setWindowInfo(getCapaWindow(new Date())), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [storesRes, brandsRes, modelsRes, summaryRes] = await Promise.all([
          capaStoreService.getMyCapaStores(),
          brandService.getBrands(),
          brandModelService.getBrandModels(),
          capaDatabaseService.getWeeklySummary(weekInfo.week),
        ]);
        setStores(storesRes.data);
        setBrands(brandsRes.data);
        setBrandModels(modelsRes.data.filter(m => (m.status || '').trim().toLowerCase() === 'activo'));
        setSavedStoreIds(new Set(summaryRes.data.map(Number)));
      } catch (err) {
        setError('Error al cargar los datos: ' + (err.response?.data?.error || err.message));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [weekInfo.week]);

  useEffect(() => {
    const measureProfile = () => {
      const el = document.getElementById('profile-btn');
      if (el) {
        const rect = el.getBoundingClientRect();
        setBadgeRight(Math.max(90, window.innerWidth - rect.left + 8));
        setBadgeTop(rect.top + rect.height / 2);
      }
    };
    const onScroll = () => {
      if (!brandsStartRef.current) return;
      const rect = brandsStartRef.current.getBoundingClientRect();
      setShowStoreBadge(rect.top <= 90);
    };
    measureProfile();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measureProfile);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measureProfile);
    };
  }, []);

  const selectStore = async (storeId) => {
    setSelectedStoreId(storeId);
    setSuccess('');
    setError('');
    setLoadingEntries(true);
    try {
      const res = await capaDatabaseService.getWeeklyEntries(storeId, weekInfo.week);
      const qtys = {};
      res.data.forEach(e => { qtys[Number(e.brandModelId)] = e.qtySales; });
      setQuantities(qtys);
      setSavedQuantities(qtys);
    } catch (err) {
      setError('Error al cargar los registros de la tienda: ' + (err.response?.data?.error || err.message));
      setQuantities({});
      setSavedQuantities({});
    } finally {
      setLoadingEntries(false);
    }
  };

  const setQty = (modelId, value) => {
    const n = Math.max(0, parseInt(value, 10) || 0);
    setQuantities(prev => ({ ...prev, [modelId]: n }));
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      // Se envían los modelos con cantidad > 0 y también los que tenían
      // registro previo (para poder actualizarlos a 0 si se borraron)
      const entries = brandModels
        .map(m => Number(m.brandModelId))
        .filter(id => (quantities[id] || 0) > 0 || (savedQuantities[id] || 0) > 0)
        .map(id => ({ brand_model_id: id, qty_sales: quantities[id] || 0 }));
      await capaDatabaseService.saveWeekly({
        capa_stores_id: Number(selectedStoreId),
        week: weekInfo.week,
        date: fmtDateISO(weekInfo.monday),
        entries,
      });
      setSavedQuantities({ ...quantities });
      if (entries.some(e => e.qty_sales > 0)) {
        setSavedStoreIds(prev => new Set([...prev, Number(selectedStoreId)]));
      }
      setSuccess('Registros guardados correctamente');
    } catch (err) {
      setError('Error al guardar: ' + (err.response?.data?.error || err.message));
    } finally {
      setSaving(false);
    }
  };

  const selectedStoreObj = stores.find(st => String(st.capaStoresId) === String(selectedStoreId));
  const grandTotal = Object.values(quantities).reduce((sum, q) => sum + (parseInt(q, 10) || 0), 0);
  const hasUnsavedChanges = (() => {
    const ids = new Set([...Object.keys(quantities), ...Object.keys(savedQuantities)]);
    return [...ids].some(id => (parseInt(quantities[id], 10) || 0) !== (parseInt(savedQuantities[id], 10) || 0));
  })();

  const toggleBrand = (brandId) => {
    setCollapsedBrands(prev => {
      const next = new Set(prev);
      if (next.has(brandId)) next.delete(brandId);
      else next.add(brandId);
      return next;
    });
  };

  // Agrupar modelos activos por marca
  const brandSections = useMemo(() => {
    const byBrand = new Map();
    brandModels.forEach(m => {
      if (!byBrand.has(m.brandId)) byBrand.set(m.brandId, []);
      byBrand.get(m.brandId).push(m);
    });
    const brandIndex = (name) => {
      const i = BRAND_ORDER.findIndex(bn => bn.toLowerCase() === (name || '').toLowerCase());
      return i === -1 ? BRAND_ORDER.length : i;
    };
    return brands
      .filter(b => byBrand.has(b.brandId))
      .sort((a, z) => brandIndex(a.brandName) - brandIndex(z.brandName) || (a.brandName || '').localeCompare(z.brandName || ''))
      .map(b => ({
        brand: b,
        models: byBrand.get(b.brandId).sort((a, z) => (a.brandModelName || '').localeCompare(z.brandModelName || '')),
      }));
  }, [brands, brandModels]);

  if (loading) return <div style={{ textAlign: 'center', padding: '2rem', color: '#555' }}>Cargando...</div>;

  // Tiendas sin registros guardados esta semana
  const incompleteStores = stores.filter(st => !savedStoreIds.has(Number(st.capaStoresId)));
  const isIncomplete = incompleteStores.length > 0;
  // La ventana de gracia solo aplica a quienes aun no completan todas sus tiendas
  const inGrace = windowInfo.kind === 'grace' && isIncomplete;
  const formActive = windowInfo.kind === 'normal' || inGrace;

  if (!formActive) {
    return (
      <div style={{ padding: '1rem', width: '100%', boxSizing: 'border-box', maxWidth: '900px' }}>
        <div style={{ marginBottom: '1.5rem', marginTop: '10px' }}>
          <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Subir CAPA Semanal</h2>
        </div>
        <div style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', padding: '2.5rem 1.5rem', textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}><ClockSvg color="#c0392b" size={42} /></div>
          <h3 style={{ margin: '0 0 0.5rem', color: '#1a2340' }}>Formulario no disponible</h3>
          <p style={{ margin: '0 0 1rem', color: '#666', fontSize: '0.9rem' }}>
            El llenado de CAPA se habilita unicamente los dias <strong>lunes y martes</strong>.
          </p>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.5rem 1rem', borderRadius: '999px', backgroundColor: '#fdecea', border: '1px solid #f0c5c0' }}>
            <ClockSvg color="#c0392b" />
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#c0392b', fontVariantNumeric: 'tabular-nums' }}>Abre en: {fmtCountdown(windowInfo.target)}</span>
          </div>
        </div>
      </div>
    );
  }

  const stickyStyles = `
    @media (max-width: 640px) {
      .capa-store-card {
        position: sticky;
        top: 0;
        z-index: 150;
        margin-left: -0.5rem;
        margin-right: -0.5rem;

      }
      .capa-save-bar {
        position: fixed !important;
        bottom: 0 !important;
        left: 0 !important;
        right: 0 !important;
        z-index: 900;
        background: white;
        padding: 0.7rem 1rem;
        box-shadow: 0 -4px 16px rgba(0,0,0,0.15);

        border-top: 1px solid #eee;
        margin-bottom: 0 !important;
        transform: translateZ(0);
        -webkit-transform: translateZ(0);
        backface-visibility: hidden;
        will-change: transform;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
      }
    }
  `;

  return (
    <div style={{ padding: '1rem', width: '100%', boxSizing: 'border-box', maxWidth: '900px', paddingBottom: '5.5rem' }}>
      <style>{stickyStyles}</style>
      {showStoreBadge && selectedStoreObj && (
        <div style={{
          position: 'fixed', top: `${badgeTop}px`, right: `${badgeRight}px`, transform: 'translateY(-50%)',
          zIndex: 900, display: 'flex', alignItems: 'center', gap: '0.4rem',
          maxWidth: '46vw', padding: '0.4rem 0.85rem', borderRadius: '999px',
          backgroundColor: 'white', boxShadow: '0 2px 12px rgba(0,0,0,0.18)',
          border: '1px solid #e6e6e6'
        }}>
          {savedStoreIds.has(Number(selectedStoreObj.capaStoresId)) && <CheckIcon />}
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1a2340', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {selectedStoreObj.storeName || selectedStoreObj.storeCode}
          </span>
        </div>
      )}
      <div style={{ marginBottom: '1.5rem', marginTop: '10px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Subir CAPA Semanal</h2>
          <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>
            Semana a llenar: <strong>W{weekInfo.week}</strong> ({fmtDay(weekInfo.monday)} - {fmtDay(weekInfo.sunday)})
          </p>
        </div>
        <div style={{
          display: 'flex', alignItems: 'center', gap: '0.45rem', padding: '0.5rem 0.95rem', borderRadius: '999px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
          backgroundColor: inGrace ? '#fdecea' : '#fff4e0', border: inGrace ? '1px solid #f0c5c0' : '1px solid #f0d9a8'
        }}>
          <ClockSvg color={inGrace ? '#c0392b' : '#b8860b'} />
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: inGrace ? '#c0392b' : '#8a6512', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>Tiempo restante: {fmtCountdown(windowInfo.target)}</span>
        </div>
      </div>

      {inGrace && (
        <div style={{ padding: '0.85rem 1rem', marginBottom: '1rem', backgroundColor: '#fdecea', border: '1px solid #f0c5c0', color: '#c0392b', borderRadius: '10px', fontSize: '0.875rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
          Se excedió el tiempo limite de entrega, está sujeto a posible llamada de atención
        </div>
      )}
      {error && <div style={{ padding: '0.85rem 1rem', marginBottom: '1rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px', fontSize: '0.875rem' }}>{error}</div>}
      {success && <div style={{ padding: '0.85rem 1rem', marginBottom: '1rem', backgroundColor: '#d4edda', color: '#155724', borderRadius: '10px', fontSize: '0.875rem' }}>{success}</div>}

      {/* Selección de tienda */}
      <div className="capa-store-card" style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', padding: '1.25rem', marginBottom: '1.25rem' }}>
        <h3 style={{ margin: '0 0 0.75rem', color: '#1a2340', fontSize: '1rem' }}>Selecciona la tienda</h3>
        {stores.length === 0 ? (
          <p style={{ color: '#888', fontSize: '0.9rem', margin: 0 }}>No tienes tiendas CAPA asignadas.</p>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            {stores.map(st => {
              const selected = String(selectedStoreId) === String(st.capaStoresId);
              const hasRecords = savedStoreIds.has(Number(st.capaStoresId));
              return (
                <button
                  key={st.capaStoresId}
                  type="button"
                  onClick={() => selectStore(st.capaStoresId)}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                    padding: '0.6rem 0.9rem', borderRadius: '10px', cursor: 'pointer',
                    border: selected ? '2px solid #5470c6' : hasRecords ? '1px solid #86c5ad' : '1px solid #e0e0e0',
                    backgroundColor: hasRecords ? '#c9f2e3' : selected ? '#eef2fb' : '#f8f9fa',
                    color: '#333', fontSize: '0.875rem', fontWeight: selected ? 700 : 500
                  }}
                >
                  {hasRecords && <CheckIcon />}
                  {st.storeName || st.storeCode}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Formulario por marcas */}
      {selectedStoreId && (
        loadingEntries ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#555' }}>Cargando registros...</div>
        ) : (
          <>
            <div ref={brandsStartRef} style={{ height: 0 }} />
            {brandSections.map(({ brand, models }) => (
              <div key={brand.brandId} style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', padding: '1.25rem', marginBottom: '1.25rem' }}>
                <div
                  onClick={() => toggleBrand(brand.brandId)}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: collapsedBrands.has(brand.brandId) ? 0 : '1rem', borderBottom: collapsedBrands.has(brand.brandId) ? 'none' : '2px solid #f0f0f0', paddingBottom: collapsedBrands.has(brand.brandId) ? 0 : '0.75rem', cursor: 'pointer', userSelect: 'none' }}
                  title={collapsedBrands.has(brand.brandId) ? 'Expandir' : 'Contraer'}
                >
                  {brand.logo && (
                    <img
                      src={logoSrc(brand.logo)}
                      alt={brand.brandName}
                      style={{ height: '24px', maxWidth: '70px', objectFit: 'contain' }}
                    />
                  )}
                  {!brand.logo && <h3 style={{ margin: 0, color: '#1a2340', fontSize: '1.05rem' }}>{brand.brandName}</h3>}
                  <span style={{
                    marginLeft: 'auto', padding: '0.25rem 0.8rem', borderRadius: '999px',
                    backgroundColor: '#2d3f6e', color: 'white', fontSize: '0.9rem', fontWeight: 700
                  }}>
                    {models.reduce((sum, m) => sum + (quantities[Number(m.brandModelId)] || 0), 0)}
                  </span>
                  <svg
                    width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                    style={{ transform: collapsedBrands.has(brand.brandId) ? 'rotate(0deg)' : 'rotate(180deg)', transition: 'transform 0.2s', flexShrink: 0 }}
                  >
                    <polyline points="6 9 12 15 18 9"/>
                  </svg>
                </div>
                {!collapsedBrands.has(brand.brandId) && (() => {
                  const byLevel = new Map();
                  models.forEach(m => {
                    const lv = canonLevel(m.level);
                    if (!byLevel.has(lv)) byLevel.set(lv, []);
                    byLevel.get(lv).push(m);
                  });
                  const orderedLevels = [
                    ...LEVEL_ORDER.filter(lv => byLevel.has(lv)),
                    ...[...byLevel.keys()].filter(lv => !LEVEL_ORDER.includes(lv)),
                  ];
                  return orderedLevels.map(lv => (
                    <div key={lv} style={{ marginBottom: '0.9rem' }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#5470c6', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
                        {lv}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '0.75rem' }}>
                  {byLevel.get(lv).map(m => {
                    const id = Number(m.brandModelId);
                    const qty = quantities[id] || 0;
                    return (
                      <div key={id} style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem',
                        padding: '0.6rem 0.8rem', borderRadius: '10px', border: '1px solid #eee',
                        backgroundColor: qty > 0 ? '#f0f6ff' : '#fafafa'
                      }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#333', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.brandModelName}</div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flexShrink: 0 }}>
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            value={qty === 0 ? '' : String(qty)}
                            placeholder="0"
                            onChange={(e) => {
                              const clean = e.target.value.replace(/\D/g, '');
                              setQty(id, clean);
                            }}
                            style={{
                              width: '56px', padding: '0.45rem 0.3rem', textAlign: 'center',
                              border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '0.95rem',
                              backgroundColor: 'white', color: '#333', outline: 'none', boxSizing: 'border-box'
                            }}
                          />
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <button
                              type="button"
                              onClick={() => setQty(id, qty + 1)}
                              title="Aumentar"
                              style={{
                                width: '24px', height: '20px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                border: '1px solid #d5d5d5', borderRadius: '5px', backgroundColor: 'white', cursor: 'pointer', color: '#555', padding: 0
                              }}
                            >
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="18 15 12 9 6 15"/></svg>
                            </button>
                            <button
                              type="button"
                              onClick={() => setQty(id, qty - 1)}
                              title="Disminuir"
                              disabled={qty === 0}
                              style={{
                                width: '24px', height: '20px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                                border: '1px solid #d5d5d5', borderRadius: '5px', backgroundColor: 'white', cursor: qty === 0 ? 'not-allowed' : 'pointer', color: '#555', padding: 0,
                                opacity: qty === 0 ? 0.4 : 1
                              }}
                            >
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                      </div>
                    </div>
                  ));
                })()}
              </div>
            ))}

            <div className="capa-save-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.85rem', color: '#666', fontWeight: 600 }}>Total:</span>
                <span style={{
                  minWidth: '2.2rem', textAlign: 'center', padding: '0.3rem 0.8rem', borderRadius: '999px',
                  backgroundColor: hasUnsavedChanges ? '#e8a020' : grandTotal > 0 ? '#2d3f6e' : '#e0e0e0', color: hasUnsavedChanges || grandTotal > 0 ? 'white' : '#888',
                  fontSize: '1rem', fontWeight: 700
                }}>
                  {grandTotal}
                </span>
              </div>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                  padding: '0.75rem 2rem', background: 'linear-gradient(135deg, #5470c6, #2d3f6e)',
                  color: 'white', border: 'none', borderRadius: '10px', cursor: saving ? 'not-allowed' : 'pointer',
                  fontSize: '0.95rem', fontWeight: 700, boxShadow: '0 4px 14px rgba(84,112,198,0.3)'
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </>
        )
      )}
    </div>
  );
}

export default CapaWeeklyUpload;
