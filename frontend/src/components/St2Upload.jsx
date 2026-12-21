import { useState, useEffect, useRef } from 'react';
import { aiotService } from '../services/api';

const inputStyle = {
  width: '100%', padding: '0.7rem 0.9rem', border: '1px solid #e0e0e0', borderRadius: '10px',
  fontSize: '0.95rem', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none', boxSizing: 'border-box'
};
const labelStyle = { display: 'block', marginBottom: '0.4rem', fontWeight: 'bold', fontSize: '0.85rem', color: '#333' };

function St2Upload() {
  const [stores, setStores] = useState([]);
  const [models, setModels] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [storeSearch, setStoreSearch] = useState('');
  const [showStoreDropdown, setShowStoreDropdown] = useState(false);
  const [selectedStore, setSelectedStore] = useState(null);
  const storeRef = useRef(null);

  const [modelSearch, setModelSearch] = useState('');
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [selectedModel, setSelectedModel] = useState(null);
  const modelRef = useRef(null);

  const [qty, setQty] = useState('1');
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const fileRef = useRef(null);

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
      if (modelRef.current && !modelRef.current.contains(e.target)) setShowModelDropdown(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const filteredStores = stores.filter(s =>
    (s.storeName || '').toLowerCase().includes(storeSearch.toLowerCase()) ||
    (s.city || '').toLowerCase().includes(storeSearch.toLowerCase())
  ).slice(0, 10);

  const filteredModels = models.filter(m =>
    (m.nameModel || '').toLowerCase().includes(modelSearch.toLowerCase()) ||
    String(m.productId || '').toLowerCase().includes(modelSearch.toLowerCase()) ||
    (m.boxCode || '').toLowerCase().includes(modelSearch.toLowerCase())
  ).slice(0, 10);

  const handlePhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const resetForm = () => {
    setSelectedStore(null);
    setStoreSearch('');
    setSelectedModel(null);
    setModelSearch('');
    setQty('1');
    setPhoto(null);
    setPhotoPreview('');
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!selectedStore) return setError('Selecciona una tienda de tu ruta');
    if (!selectedModel) return setError('Selecciona un modelo AIOT');
    if (!qty || Number(qty) <= 0) return setError('Ingresa una cantidad válida');
    if (!photo) return setError('Sube la evidencia fotográfica');

    setSaving(true);
    try {
      const data = new FormData();
      data.append('stores_aiot_id', selectedStore.storesAiotId);
      data.append('aiot_model_id', selectedModel.aiotModelId);
      data.append('qty', Number(qty));
      data.append('photo', photo);
      await aiotService.createSt2Record(data);
      setSuccess(`Registro guardado: ${selectedStore.storeName} — ${selectedModel.nameModel} (x${qty})`);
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

          {/* Modelo */}
          <div style={{ marginBottom: '1.1rem', position: 'relative' }} ref={modelRef}>
            <label style={labelStyle}>Modelo AIOT:</label>
            <input
              type="text"
              value={selectedModel ? selectedModel.nameModel : modelSearch}
              onChange={(e) => { setSelectedModel(null); setModelSearch(e.target.value); setShowModelDropdown(true); }}
              onFocus={() => setShowModelDropdown(true)}
              placeholder="Filtrar y buscar modelo..."
              style={inputStyle}
            />
            {showModelDropdown && !selectedModel && (
              <div style={{ border: '1px solid #e0e0e0', borderRadius: '10px', marginTop: '0.4rem', maxHeight: '230px', overflowY: 'auto', backgroundColor: 'white', boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }}>
                {filteredModels.map(m => (
                  <div
                    key={m.aiotModelId}
                    onClick={() => { setSelectedModel(m); setShowModelDropdown(false); }}
                    style={{ padding: '0.65rem 0.85rem', cursor: 'pointer', borderBottom: '1px solid #f0f0f0' }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f0f4ff'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    <div style={{ fontWeight: 600, color: '#1a2340', fontSize: '0.9rem' }}>{m.nameModel}</div>
                    <div style={{ fontSize: '0.78rem', color: '#888' }}>Product ID: {m.productId} — {m.boxCode}</div>
                  </div>
                ))}
                {filteredModels.length === 0 && (
                  <div style={{ padding: '0.85rem', color: '#888', fontSize: '0.85rem' }}>No se encontraron modelos</div>
                )}
              </div>
            )}
          </div>

          {/* Cantidad */}
          <div style={{ marginBottom: '1.1rem' }}>
            <label style={labelStyle}>Cantidad:</label>
            <input
              type="number" min="1" value={qty}
              onChange={(e) => setQty(e.target.value)}
              style={inputStyle}
            />
          </div>

          {/* Evidencia fotografica */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={labelStyle}>Evidencia fotográfica:</label>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handlePhoto}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              style={{
                width: '100%', padding: photoPreview ? '0.5rem' : '1.5rem', border: '2px dashed #c7d3f0', borderRadius: '12px',
                backgroundColor: '#f8faff', cursor: 'pointer', color: '#5470c6', fontSize: '0.9rem', fontWeight: 600,
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem'
              }}
            >
              {photoPreview ? (
                <img src={photoPreview} alt="Evidencia" style={{ maxWidth: '100%', maxHeight: '240px', borderRadius: '10px', objectFit: 'contain' }} />
              ) : (
                <>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                    <circle cx="12" cy="13" r="4"/>
                  </svg>
                  Toca para tomar foto o elegir de la galería
                </>
              )}
            </button>
            {photoPreview && (
              <button
                type="button"
                onClick={() => { setPhoto(null); setPhotoPreview(''); if (fileRef.current) fileRef.current.value = ''; }}
                style={{ marginTop: '0.5rem', background: 'none', border: 'none', color: '#dc3545', fontSize: '0.82rem', cursor: 'pointer', padding: 0 }}
              >
                Quitar foto
              </button>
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
