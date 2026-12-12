import { useState, useEffect, useRef } from 'react';
import { smartphoneService, smartphoneModelService, distributorService } from '../services/api';

function SmartphoneForm({ smartphone, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    smartphone_model_id: '',
    imei_1: '',
    distributor_id: '',
  });
  const [models, setModels] = useState([]);
  const [distributors, setDistributors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modelSearch, setModelSearch] = useState('');
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const modelDropdownRef = useRef(null);

  useEffect(() => {
    loadRelatedData();
  }, []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (modelDropdownRef.current && !modelDropdownRef.current.contains(e.target)) {
        setShowModelDropdown(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    if (smartphone) {
      setFormData({
        smartphone_model_id: smartphone.smartphoneModelId || '',
        imei_1: smartphone.imei1 || '',
        distributor_id: smartphone.distributorId || '',
      });
    }
  }, [smartphone]);

  const loadRelatedData = async () => {
    try {
      const [modelsRes, distributorsRes] = await Promise.all([
        smartphoneModelService.getSmartphoneModels(),
        distributorService.getDistributors(),
      ]);
      setModels(modelsRes.data);
      setDistributors(distributorsRes.data);
    } catch (err) {
      setError('Error al cargar datos: ' + err.message);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const modelLabel = (m) => `${m.modelName || ''}${m.skuName ? ` — ${m.skuName}` : ''}`;
  const sortedModels = [...models].sort((a, b) =>
    (a.modelName || '').localeCompare(b.modelName || '') || (a.skuName || '').localeCompare(b.skuName || '')
  );
  const filteredModels = sortedModels.filter(m =>
    modelLabel(m).toLowerCase().includes(modelSearch.toLowerCase()) ||
    String(m.productId || '').toLowerCase().includes(modelSearch.toLowerCase())
  );
  const selectedModel = models.find(m => String(m.smartphoneModelId) === String(formData.smartphone_model_id));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const smartphoneData = {
        smartphone_model_id: parseInt(formData.smartphone_model_id),
        tag_model: formData.imei_1.slice(0, 8),
        imei_1: formData.imei_1,
        distributor_id: parseInt(formData.distributor_id),
      };
      // Al crear, el estado se guarda automáticamente como 'available'
      if (!smartphone) smartphoneData.status = 'available';

      if (smartphone) {
        await smartphoneService.updateSmartphone(smartphone.smartphonesId, smartphoneData);
        setSuccess('Smartphone actualizado exitosamente!');
      } else {
        await smartphoneService.createSmartphone(smartphoneData);
        setSuccess('Smartphone creado exitosamente!');
      }
      setTimeout(() => onSave(), 1000);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Error al guardar el smartphone');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '600px', margin: '2rem auto', padding: '2rem', borderRadius: '16px', boxShadow: '0 8px 30px rgba(0,0,0,0.08)', backgroundColor: 'white', width: '100%', boxSizing: 'border-box' }}>
      <h2 style={{ color: '#1a2340' }}>{smartphone ? 'Editar Smartphone' : 'Agregar Smartphone'}</h2>

      {success && (
        <div style={{ padding: '1rem', marginBottom: '1rem', backgroundColor: '#d4edda', color: '#155724', borderRadius: '10px' }}>
          {success}
        </div>
      )}

      {error && (
        <div style={{ padding: '1rem', marginBottom: '1rem', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '10px' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '1.5rem' }}>
          <label htmlFor="smartphone_model_id" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            Modelo de Smartphone: *
          </label>
          <div style={{ position: 'relative' }} ref={modelDropdownRef}>
            <button
              type="button"
              onClick={() => setShowModelDropdown(v => !v)}
              style={{
                width: '100%', padding: '0.7rem 0.9rem', border: '1px solid #e0e0e0', borderRadius: '10px',
                fontSize: '0.95rem', backgroundColor: '#f8f9fa', colorScheme: 'light', outline: 'none', boxSizing: 'border-box',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', textAlign: 'left',
                color: selectedModel ? '#333' : '#888'
              }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {selectedModel ? modelLabel(selectedModel) : 'Selecciona un modelo'}
              </span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </button>
            {showModelDropdown && (
              <div style={{
                position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50,
                backgroundColor: 'white', border: '1px solid #e0e0e0', borderRadius: '10px',
                boxShadow: '0 8px 24px rgba(0,0,0,0.15)', marginTop: '0.25rem', overflow: 'hidden'
              }}>
                <div style={{ padding: '0.5rem', borderBottom: '1px solid #f0f0f0' }}>
                  <input
                    type="text"
                    autoFocus
                    placeholder="Buscar modelo o Product ID..."
                    value={modelSearch}
                    onChange={(e) => setModelSearch(e.target.value)}
                    style={{
                      width: '100%', padding: '0.45rem 0.7rem', border: '1px solid #e0e0e0', borderRadius: '8px',
                      fontSize: '0.85rem', backgroundColor: '#f8f9fa', color: '#333', outline: 'none', boxSizing: 'border-box'
                    }}
                  />
                </div>
                <div style={{ maxHeight: '260px', overflowY: 'auto' }}>
                  {filteredModels.length === 0 && (
                    <div style={{ padding: '0.75rem 1rem', color: '#888', fontSize: '0.85rem' }}>Sin resultados</div>
                  )}
                  {filteredModels.map(m => (
                    <button
                      key={m.smartphoneModelId}
                      type="button"
                      onClick={() => {
                        setFormData(prev => ({ ...prev, smartphone_model_id: m.smartphoneModelId }));
                        setShowModelDropdown(false);
                        setModelSearch('');
                      }}
                      style={{
                        width: '100%', padding: '0.55rem 1rem', border: 'none', borderBottom: '1px solid #f5f5f5',
                        backgroundColor: String(formData.smartphone_model_id) === String(m.smartphoneModelId) ? '#e3ecfd' : 'transparent',
                        cursor: 'pointer', textAlign: 'left', fontSize: '0.875rem', color: '#333'
                      }}
                    >
                      {modelLabel(m)}
                      <span style={{ display: 'block', fontSize: '0.75rem', color: '#888' }}>Product ID: {m.productId}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {!formData.smartphone_model_id && <input type="text" required style={{ position: 'absolute', opacity: 0, height: 0, pointerEvents: 'none' }} tabIndex={-1} value="" onChange={() => {}} />}
          </div>
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <label htmlFor="imei_1" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            IMEI 1: *
          </label>
          <input
            type="text"
            id="imei_1"
            name="imei_1"
            value={formData.imei_1}
            onChange={handleChange}
            required
            maxLength={45}
            style={{ width: '100%', padding: '0.7rem 0.9rem', border: '1px solid #e0e0e0', borderRadius: '10px', fontSize: '0.95rem', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none', boxSizing: 'border-box' }}
          />
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <label htmlFor="distributor_id" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            Distribuidor: *
          </label>
          <select
            id="distributor_id"
            name="distributor_id"
            value={formData.distributor_id}
            onChange={handleChange}
            required
            style={{ width: '100%', padding: '0.7rem 0.9rem', border: '1px solid #e0e0e0', borderRadius: '10px', fontSize: '0.95rem', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none', boxSizing: 'border-box' }}
          >
            <option value="">Selecciona un distribuidor</option>
            {distributors.map(d => (
              <option key={d.distributorId} value={d.distributorId}>{d.distributorName}</option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', gap: '1rem' }}>
          <button
            type="submit"
            disabled={loading}
            style={{
              flex: 1,
              padding: '0.75rem',
              background: loading ? '#adb5bd' : 'linear-gradient(135deg, #5470c6, #2d3f6e)',
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontSize: '1rem',
              fontWeight: 'bold'
            }}
          >
            {loading ? 'Guardando...' : (smartphone ? 'Actualizar Smartphone' : 'Agregar Smartphone')}
          </button>
          <button
            type="button"
            onClick={onCancel}
            style={{
              flex: 1,
              padding: '0.75rem',
              backgroundColor: '#adb5bd',
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              cursor: 'pointer',
              fontSize: '1rem',
              fontWeight: 'bold'
            }}
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}

export default SmartphoneForm;
