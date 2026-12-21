import { useState, useEffect, useRef } from 'react';
import { aiotService } from '../services/api';
import { compressImage } from '../utils/imageCompression';

const inputStyle = {
  width: '100%', padding: '0.7rem 0.9rem', border: '1px solid #e0e0e0', borderRadius: '10px',
  fontSize: '0.95rem', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none', boxSizing: 'border-box'
};
const labelStyle = { display: 'block', marginBottom: '0.4rem', fontWeight: 'bold', fontSize: '0.85rem', color: '#333' };

let lineSeq = 1;
const newLine = () => ({ key: lineSeq++, modelSearch: '', selectedModel: null, qty: '1', showDropdown: false });

function St2Upload() {
  const [stores, setStores] = useState([]);
  const [models, setModels] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [storeSearch, setStoreSearch] = useState('');
  const [showStoreDropdown, setShowStoreDropdown] = useState(false);
  const [selectedStore, setSelectedStore] = useState(null);
  const storeRef = useRef(null);
  const linesRef = useRef(null);

  const [lines, setLines] = useState([newLine()]);

  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await aiotService.getSt2FormData();
        setStores(res.data.stores || []);
        setModels(res.data.models || []);
      } catch (err) {
        setLoadError('Error al cargar los datos: ' + (err.response?.data?.error || err.message));
      } finally {
        setLoadingData(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (storeRef.current && !storeRef.current.contains(e.target)) setShowStoreDropdown(false);
      if (linesRef.current && !linesRef.current.contains(e.target)) {
        setLines(prev => prev.map(l => l.showDropdown ? { ...l, showDropdown: false } : l));
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const updateLine = (key, patch) => {
    setLines(prev => prev.map(l => l.key === key ? { ...l, ...patch } : l));
  };

  const addLine = () => setLines(prev => [...prev, newLine()]);

  const removeLine = (key) => setLines(prev => prev.filter(l => l.key !== key));

  const filteredStores = stores.filter(s =>
    (s.storeName || '').toLowerCase().includes(storeSearch.toLowerCase()) ||
    (s.city || '').toLowerCase().includes(storeSearch.toLowerCase())
  ).slice(0, 10);

  const modelsForLine = (line) => models.filter(m =>
    (m.nameModel || '').toLowerCase().includes(line.modelSearch.toLowerCase()) ||
    String(m.productId || '').toLowerCase().includes(line.modelSearch.toLowerCase()) ||
    (m.boxCode || '').toLowerCase().includes(line.modelSearch.toLowerCase())
  ).slice(0, 10);

  const handlePhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImage(file);
    setPhoto(compressed);
    setPhotoPreview(URL.createObjectURL(compressed));
  };

  const resetForm = () => {
    setSelectedStore(null);
    setStoreSearch('');
    setLines([newLine()]);
    setPhoto(null);
    setPhotoPreview('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!selectedStore) return setError('Selecciona una tienda de tu ruta');
    if (lines.some(l => !l.selectedModel)) return setError('Selecciona el modelo en todas las filas o quita las que estén vacías');
    if (lines.some(l => !l.qty || Number(l.qty) <= 0)) return setError('Ingresa una cantidad válida en todas las filas');
    if (!photo) return setError('Sube la evidencia fotográfica');

    setSaving(true);
    try {
      const data = new FormData();
      data.append('stores_aiot_id', selectedStore.storesAiotId);
      data.append('lines', JSON.stringify(lines.map(l => ({ aiot_model_id: l.selectedModel.aiotModelId, qty: Number(l.qty) }))));
      data.append('photo', photo);
      const res = await aiotService.createSt2Record(data);
      setSuccess(`${res.data.count || lines.length} registro(s) guardados en ${selectedStore.storeName}`);
      resetForm();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar el registro');
    } finally {
      setSaving(false);
    }
  };

  if (loadingData) return <div style={{ textAlign: 'center', padding: '3rem', color: '#888' }}>Cargando datos…</div>;
  if (loadError) return <div style={{ padding: '1rem', margin: '1rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px' }}>{loadError}</div>;

  return (
    <div style={{ padding: '1rem', width: '100%', boxSizing: 'border-box', display: 'flex', justifyContent: 'center' }}>
      <div style={{ width: '100%', maxWidth: '520px', backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
        <div style={{ padding: '1.25rem 1.5rem', background: 'linear-gradient(135deg, #5470c6, #2d3f6e)', color: 'white' }}>
          <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Subir ST2 TV</h2>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', opacity: 0.85 }}>Registra la exhibición ST2 con evidencia fotográfica</p>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '1.5rem' }}>
          {error && (
            <div style={{ padding: '0.75rem 0.9rem', marginBottom: '1rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px', fontSize: '0.875rem' }}>
              {error}
            </div>
          )}
          {success && (
            <div style={{ padding: '0.75rem 0.9rem', marginBottom: '1rem', backgroundColor: '#d4edda', color: '#155724', borderRadius: '10px', fontSize: '0.875rem' }}>
              {success}
            </div>
          )}

          {stores.length === 0 && (
            <div style={{ padding: '0.85rem 1rem', marginBottom: '1rem', backgroundColor: '#fff3cd', color: '#856404', borderRadius: '10px', fontSize: '0.85rem' }}>
              No tienes tiendas AIOT asignadas a tu ruta. Contacta al Office Manager para que te asigne tiendas.
            </div>
          )}

          {/* Tienda */}
          <div style={{ marginBottom: '1.1rem', position: 'relative' }} ref={storeRef}>
            <label style={labelStyle}>Tienda AIOT:</label>
            <input
              type="text"
              value={selectedStore ? selectedStore.storeName : storeSearch}
              onChange={(e) => { setSelectedStore(null); setStoreSearch(e.target.value); setShowStoreDropdown(true); }}
              onFocus={() => setShowStoreDropdown(true)}
              placeholder="Filtrar y buscar tienda..."
              style={inputStyle}
            />
            {showStoreDropdown && !selectedStore && (
              <div style={{ border: '1px solid #e0e0e0', borderRadius: '10px', marginTop: '0.4rem', maxHeight: '230px', overflowY: 'auto', backgroundColor: 'white', boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }}>
                {filteredStores.map(st => (
                  <div
                    key={st.storesAiotId}
                    onClick={() => { setSelectedStore(st); setShowStoreDropdown(false); }}
                    style={{ padding: '0.65rem 0.85rem', cursor: 'pointer', borderBottom: '1px solid #f0f0f0' }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f0f4ff'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    <div style={{ fontWeight: 600, color: '#1a2340', fontSize: '0.9rem' }}>{st.storeName}</div>
                    <div style={{ fontSize: '0.78rem', color: '#888' }}>{st.city}</div>
                  </div>
                ))}
                {filteredStores.length === 0 && (
                  <div style={{ padding: '0.85rem', color: '#888', fontSize: '0.85rem' }}>No se encontraron tiendas</div>
                )}
              </div>
            )}
          </div>

          {/* Lineas de Modelo + Cantidad */}
          <div ref={linesRef}>
            {lines.map((line, idx) => (
              <div key={line.key} style={{ marginBottom: idx === lines.length - 1 ? '0.4rem' : '0.9rem' }}>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                  <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
                    {idx === 0 && <label style={labelStyle}>Modelo AIOT:</label>}
                    <input
                      type="text"
                      value={line.selectedModel ? line.selectedModel.nameModel : line.modelSearch}
                      onChange={(e) => updateLine(line.key, { selectedModel: null, modelSearch: e.target.value, showDropdown: true })}
                      onFocus={() => updateLine(line.key, { showDropdown: true })}
                      placeholder="Filtrar y buscar modelo..."
                      style={{ ...inputStyle, height: '44px', padding: '0.7rem 0.9rem' }}
                    />
                    {line.showDropdown && !line.selectedModel && (
                      <div style={{ position: 'absolute', left: 0, right: 0, zIndex: 500, border: '1px solid #e0e0e0', borderRadius: '10px', marginTop: '0.4rem', maxHeight: '230px', overflowY: 'auto', backgroundColor: 'white', boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }}>
                        {modelsForLine(line).map(m => (
                          <div
                            key={m.aiotModelId}
                            onClick={() => updateLine(line.key, { selectedModel: m, showDropdown: false })}
                            style={{ padding: '0.65rem 0.85rem', cursor: 'pointer', borderBottom: '1px solid #f0f0f0' }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f0f4ff'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                          >
                            <div style={{ fontWeight: 600, color: '#1a2340', fontSize: '0.9rem' }}>{m.nameModel}</div>
                            <div style={{ fontSize: '0.78rem', color: '#888' }}>Product ID: {m.productId} — {m.boxCode}</div>
                          </div>
                        ))}
                        {modelsForLine(line).length === 0 && (
                          <div style={{ padding: '0.85rem', color: '#888', fontSize: '0.85rem' }}>No se encontraron modelos</div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Cantidad con stepper de 1 en 1 */}
                  <div style={{ flexShrink: 0 }}>
                    {idx === 0 && <label style={labelStyle}>Cantidad:</label>}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={line.qty}
                        onChange={(e) => updateLine(line.key, { qty: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                        style={{
                          width: '52px', height: '44px', padding: '0.7rem 0.3rem', textAlign: 'center',
                          border: '1px solid #e0e0e0', borderRadius: '10px', fontSize: '0.95rem',
                          backgroundColor: '#f8f9fa', color: '#333', outline: 'none', boxSizing: 'border-box'
                        }}
                      />
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <button
                          type="button"
                          onClick={() => updateLine(line.key, { qty: String((parseInt(line.qty, 10) || 0) + 1) })}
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
                          onClick={() => updateLine(line.key, { qty: String(Math.max(1, (parseInt(line.qty, 10) || 1) - 1)) })}
                          title="Disminuir"
                          disabled={(parseInt(line.qty, 10) || 1) <= 1}
                          style={{
                            width: '24px', height: '20px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                            border: '1px solid #d5d5d5', borderRadius: '5px', backgroundColor: 'white',
                            cursor: (parseInt(line.qty, 10) || 1) <= 1 ? 'not-allowed' : 'pointer', color: '#555', padding: 0,
                            opacity: (parseInt(line.qty, 10) || 1) <= 1 ? 0.4 : 1
                          }}
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Quitar fila extra */}
                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLine(line.key)}
                      title="Quitar este modelo"
                      style={{
                        marginTop: idx === 0 ? '1.95rem' : '0.5rem', flexShrink: 0, width: '28px', height: '28px', borderRadius: '8px',
                        border: '1px solid #dc3545', backgroundColor: 'transparent', color: '#dc3545',
                        cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: 0
                      }}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Agregar modelo */}
          <div style={{ marginBottom: '1.1rem' }}>
            <button
              type="button"
              onClick={addLine}
              disabled={lines.length >= 20}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                padding: '0.5rem 0.95rem', borderRadius: '10px', cursor: 'pointer',
                fontSize: '0.82rem', fontWeight: 600, backgroundColor: '#eef2fb', color: '#2d3f6e',
                border: '1px solid #c7d3f0'
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
              Agregar Modelo
            </button>
          </div>

          {/* Evidencia fotografica */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={labelStyle}>Evidencia fotográfica *</label>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <label style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.6rem 1.15rem', backgroundColor: '#eef2fb', color: '#2d3f6e',
                border: '1px solid #c7d3f0', borderRadius: '10px', cursor: 'pointer',
                fontSize: '0.875rem', fontWeight: 600
              }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                  <circle cx="12" cy="13" r="4"/>
                </svg>
                {photo ? 'Tomar otra foto' : 'Tomar foto'}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhoto}
                  key={photoPreview}
                  style={{ display: 'none' }}
                />
              </label>
              <label style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.6rem 1.15rem', backgroundColor: 'white', color: '#5470c6',
                border: '1px solid #5470c6', borderRadius: '10px', cursor: 'pointer',
                fontSize: '0.875rem', fontWeight: 600
              }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                  <circle cx="8.5" cy="8.5" r="1.5"/>
                  <polyline points="21 15 16 10 5 21"/>
                </svg>
                Subir de galería
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhoto}
                  key={photoPreview}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
            {photoPreview && (
              <div style={{ position: 'relative', display: 'inline-block', marginTop: '0.75rem' }}>
                <img
                  src={photoPreview}
                  alt="Vista previa"
                  style={{ maxWidth: '220px', maxHeight: '220px', borderRadius: '8px', objectFit: 'cover', border: '1px solid #ddd', display: 'block' }}
                />
                <button
                  type="button"
                  title="Eliminar foto"
                  onClick={() => { URL.revokeObjectURL(photoPreview); setPhoto(null); setPhotoPreview(''); }}
                  style={{
                    position: 'absolute', top: '-10px', right: '-10px',
                    width: '26px', height: '26px', borderRadius: '50%',
                    backgroundColor: '#dc3545', color: 'white', border: '2px solid white',
                    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.3)', padding: 0
                  }}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saving || stores.length === 0}
            style={{
              width: '100%', padding: '0.9rem', border: 'none', borderRadius: '12px',
              background: (saving || stores.length === 0) ? '#adb5bd' : 'linear-gradient(135deg, #5470c6, #2d3f6e)',
              color: 'white', fontSize: '1rem', fontWeight: 'bold',
              cursor: (saving || stores.length === 0) ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 14px rgba(84,112,198,0.3)'
            }}
          >
            {saving ? 'Guardando...' : 'Guardar Registro'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default St2Upload;
