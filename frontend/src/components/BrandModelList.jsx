import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { brandModelService, brandService } from '../services/api';

const thStyle = { padding: '0.9rem 1.25rem', textAlign: 'left', fontWeight: 'bold', color: '#495057', fontSize: '0.85rem' };
const tdStyle = { padding: '0.85rem 1.25rem', color: '#333', fontSize: '0.9rem' };
const inputStyle = {
  width: '100%', padding: '0.7rem 0.9rem', border: '1px solid #e0e0e0', borderRadius: '10px',
  fontSize: '0.95rem', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none', boxSizing: 'border-box'
};
const labelStyle = { display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '0.9rem' };

function BrandModelList() {
  const { user: authUser } = useAuth();
  const readOnly = authUser?.levelUser === 'Inspector';
  const [brandModels, setBrandModels] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ brand_model_name: '', brand_id: '', level: '' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [modelsRes, brandsRes] = await Promise.all([
        brandModelService.getBrandModels(),
        brandService.getBrands(),
      ]);
      setBrandModels(modelsRes.data);
      setBrands(brandsRes.data);
    } catch (err) {
      setError('Error al cargar modelos por marca: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const openForm = () => {
    setFormData({ brand_model_name: '', brand_id: '', level: '' });
    setFormError('');
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      await brandModelService.createBrandModel({
        brand_model_name: formData.brand_model_name,
        brand_id: parseInt(formData.brand_id),
        level: formData.level,
      });
      setShowForm(false);
      loadData();
    } catch (err) {
      setFormError('Error al crear el modelo: ' + (err.response?.data?.error || err.message));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '2rem', color: '#555' }}>Cargando...</div>;
  if (error) return <div style={{ padding: '1rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px' }}>{error}</div>;

  return (
    <div style={{ padding: '1rem', width: '100%', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', marginTop: '10px', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Modelos por Marca</h2>
          <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>{brandModels.length} modelo(s) registrados</p>
        </div>
        {!readOnly && (<button onClick={openForm} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.15rem', background: 'linear-gradient(135deg, #5470c6, #2d3f6e)', color: 'white', border: 'none', borderRadius: '10px', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600, boxShadow: '0 4px 14px rgba(84,112,198,0.3)' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Crear Modelo
        </button>)}
      </div>

      {brandModels.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888', backgroundColor: 'white', borderRadius: '16px' }}>
          No hay modelos registrados
        </div>
      ) : (
        <div style={{ overflowX: 'auto', backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'auto', minWidth: '500px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #eee' }}>
                <th style={thStyle}>ID</th>
                <th style={thStyle}>Modelo</th>
                <th style={thStyle}>Marca</th>
                <th style={thStyle}>Level</th>
              </tr>
            </thead>
            <tbody>
              {brandModels.map((model) => (
                <tr key={model.brandModelId} style={{ borderBottom: '1px solid #f0f0f0' }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8f9fb'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                  <td style={{ ...tdStyle, color: '#1a2340', fontWeight: 600 }}>{model.brandModelId}</td>
                  <td style={tdStyle}>{model.brandModelName}</td>
                  <td style={tdStyle}>{model.brandName || '—'}</td>
                  <td style={tdStyle}>{model.level || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal de creación */}
      {showForm && (
        <div
          onClick={() => !saving && setShowForm(false)}
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 2000,
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'white', borderRadius: '16px', padding: '2rem',
              maxWidth: '450px', width: '100%',
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
            }}
          >
            <h3 style={{ margin: '0 0 1rem', color: '#1a2340' }}>Crear Modelo por Marca</h3>
            {formError && (
              <div style={{ padding: '0.85rem 1rem', marginBottom: '1rem', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '10px', fontSize: '0.875rem' }}>{formError}</div>
            )}
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '1rem' }}>
                <label htmlFor="brand_id" style={labelStyle}>Marca: *</label>
                <select
                  id="brand_id"
                  value={formData.brand_id}
                  onChange={(e) => setFormData(prev => ({ ...prev, brand_id: e.target.value }))}
                  required
                  style={{ ...inputStyle, cursor: 'pointer' }}
                >
                  <option value="">Selecciona una marca</option>
                  {brands.map(b => (
                    <option key={b.brandId} value={b.brandId}>{b.brandName}</option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label htmlFor="brand_model_name" style={labelStyle}>Nombre del Modelo: *</label>
                <input
                  type="text"
                  id="brand_model_name"
                  value={formData.brand_model_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, brand_model_name: e.target.value }))}
                  required
                  maxLength={45}
                  style={inputStyle}
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label htmlFor="level" style={labelStyle}>Level: *</label>
                <select
                  id="level"
                  value={formData.level}
                  onChange={(e) => setFormData(prev => ({ ...prev, level: e.target.value }))}
                  required
                  style={{ ...inputStyle, cursor: 'pointer' }}
                >
                  <option value="">Selecciona un level</option>
                  <option value="General">General</option>
                  <option value="Entry-level">Entry-level</option>
                  <option value="Mid-range">Mid-range</option>
                  <option value="Upper mid-range">Upper mid-range</option>
                  <option value="High-end">High-end</option>
                  <option value="Ultra-high-end">Ultra-high-end</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                  style={{ flex: 1, padding: '0.75rem', backgroundColor: 'white', color: '#555', border: '1px solid #ddd', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ flex: 1, padding: '0.75rem', background: 'linear-gradient(135deg, #5470c6, #2d3f6e)', color: 'white', border: 'none', borderRadius: '10px', cursor: saving ? 'not-allowed' : 'pointer', fontWeight: 'bold' }}
                >
                  {saving ? 'Creando...' : 'Crear'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default BrandModelList;
