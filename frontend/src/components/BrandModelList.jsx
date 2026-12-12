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
  const [editingModel, setEditingModel] = useState(null);
  const [deletingModel, setDeletingModel] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [filters, setFilters] = useState({});
  const [activeFilter, setActiveFilter] = useState(null);
  const [formData, setFormData] = useState({ brand_model_name: '', brand_id: '', level: '', status: 'Activo' });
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
    setEditingModel(null);
    setFormData({ brand_model_name: '', brand_id: '', level: '', status: 'Activo' });
    setFormError('');
    setShowForm(true);
  };

  const openEditForm = (model) => {
    setEditingModel(model);
    setFormData({ brand_model_name: model.brandModelName, brand_id: String(model.brandId), level: model.level || '', status: model.status || 'Activo' });
    setFormError('');
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        brand_model_name: formData.brand_model_name,
        brand_id: parseInt(formData.brand_id),
        level: formData.level,
        status: formData.status,
      };
      if (editingModel) {
        await brandModelService.updateBrandModel(editingModel.brandModelId, payload);
      } else {
        await brandModelService.createBrandModel(payload);
      }
      setShowForm(false);
      loadData();
    } catch (err) {
      setFormError(`Error al ${editingModel ? 'actualizar' : 'crear'} el modelo: ` + (err.response?.data?.error || err.message));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await brandModelService.deleteBrandModel(deletingModel.brandModelId);
      setDeletingModel(null);
      loadData();
    } catch (err) {
      alert('Error al eliminar el modelo: ' + (err.response?.data?.error || err.message));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'id', label: 'ID', value: m => m.brandModelId },
    { key: 'modelo', label: 'Modelo', value: m => m.brandModelName },
    { key: 'marca', label: 'Marca', value: m => m.brandName },
    { key: 'level', label: 'Level', value: m => m.level },
    { key: 'status', label: 'Status', value: m => m.status },
  ];

  const filteredModels = brandModels.filter(m =>
    columns.every(c => {
      const f = (filters[c.key] || '').toLowerCase();
      if (!f) return true;
      return String(c.value(m) ?? '').toLowerCase().includes(f);
    })
  );

  const filterInputStyle = { width: '100%', marginTop: '0.5rem', padding: '0.35rem 0.6rem', border: '1px solid #e0e0e0', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 'normal', boxSizing: 'border-box', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none' };

  const renderFilterableHeader = (col) => (
    <th key={col.key} style={{ ...thStyle, verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span>{col.label}</span>
        <button
          type="button"
          onClick={() => setActiveFilter(activeFilter === col.key ? null : col.key)}
          style={{ padding: '0.25rem', backgroundColor: 'transparent', border: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', color: filters[col.key] ? '#5470c6' : '#6c757d' }}
          title={`Buscar en ${col.label}`}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
        </button>
      </div>
      {activeFilter === col.key && (
        <input
          type="text"
          autoFocus
          placeholder={`Buscar ${col.label}...`}
          value={filters[col.key] || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, [col.key]: e.target.value }))}
          style={filterInputStyle}
        />
      )}
    </th>
  );

  if (loading) return <div style={{ textAlign: 'center', padding: '2rem', color: '#555' }}>Cargando...</div>;
  if (error) return <div style={{ padding: '1rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px' }}>{error}</div>;

  return (
    <div style={{ padding: '1rem', width: '100%', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', marginTop: '10px', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Modelos por Marca</h2>
          <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>{filteredModels.length} de {brandModels.length} modelo(s) registrados</p>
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
                {columns.map(col => renderFilterableHeader(col))}
                {!readOnly && <th style={{ ...thStyle, textAlign: 'center' }}>Acción</th>}
              </tr>
            </thead>
            <tbody>
              {filteredModels.length === 0 && (
                <tr>
                  <td colSpan={columns.length + (readOnly ? 0 : 1)} style={{ padding: '1.5rem', textAlign: 'center', color: '#999', fontSize: '0.9rem' }}>
                    No se encontraron resultados para los filtros aplicados
                  </td>
                </tr>
              )}
              {filteredModels.map((model) => (
                <tr key={model.brandModelId} style={{ borderBottom: '1px solid #f0f0f0' }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8f9fb'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                  <td style={{ ...tdStyle, color: '#1a2340', fontWeight: 600 }}>{model.brandModelId}</td>
                  <td style={tdStyle}>{model.brandModelName}</td>
                  <td style={tdStyle}>{model.brandName || '—'}</td>
                  <td style={tdStyle}>{model.level || '—'}</td>
                  <td style={tdStyle}>
                    <span style={{
                      padding: '0.2rem 0.65rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700,
                      backgroundColor: model.status === 'Activo' ? '#d4edda' : '#f8d7da',
                      color: model.status === 'Activo' ? '#155724' : '#721c24'
                    }}>
                      {model.status || '—'}
                    </span>
                  </td>
                  {!readOnly && (
                    <td style={{ ...tdStyle, textAlign: 'center', whiteSpace: 'nowrap' }}>
                      <button
                        onClick={() => openEditForm(model)}
                        title="Editar"
                        style={{ padding: '0.4rem', borderRadius: '8px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginRight: '0.4rem', border: '1px solid #007bff', backgroundColor: 'transparent', color: '#007bff' }}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                      <button
                        onClick={() => setDeletingModel(model)}
                        title="Eliminar"
                        style={{ padding: '0.4rem', borderRadius: '8px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #dc3545', backgroundColor: 'transparent', color: '#dc3545' }}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                      </button>
                    </td>
                  )}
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
            <h3 style={{ margin: '0 0 1rem', color: '#1a2340' }}>{editingModel ? 'Editar Modelo' : 'Crear Modelo por Marca'}</h3>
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
              <div style={{ marginBottom: '1.5rem' }}>
                <label htmlFor="status" style={labelStyle}>Status: *</label>
                <select
                  id="status"
                  value={formData.status}
                  onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}
                  required
                  style={{ ...inputStyle, cursor: 'pointer' }}
                >
                  <option value="Activo">Activo</option>
                  <option value="Inactivo">Inactivo</option>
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
                  {saving ? 'Guardando...' : editingModel ? 'Guardar' : 'Crear'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de confirmación de eliminación */}
      {deletingModel && (
        <div
          onClick={() => !deleting && setDeletingModel(null)}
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
              maxWidth: '400px', width: '100%', textAlign: 'center',
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
            }}
          >
            <div style={{
              width: '56px', height: '56px', margin: '0 auto 1rem', borderRadius: '50%',
              backgroundColor: '#fdecea', display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#c0392b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </div>
            <h3 style={{ margin: '0 0 0.5rem', color: '#1a2340' }}>¿Eliminar modelo?</h3>
            <p style={{ margin: '0 0 1.5rem', color: '#666', fontSize: '0.9rem' }}>
              Se eliminará <strong>{deletingModel.brandModelName}</strong>. Esta acción no se puede deshacer.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={() => setDeletingModel(null)}
                disabled={deleting}
                style={{ flex: 1, padding: '0.75rem', backgroundColor: 'white', color: '#555', border: '1px solid #ddd', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                style={{ flex: 1, padding: '0.75rem', backgroundColor: '#c0392b', color: 'white', border: 'none', borderRadius: '10px', cursor: deleting ? 'not-allowed' : 'pointer', fontWeight: 'bold' }}
              >
                {deleting ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BrandModelList;
