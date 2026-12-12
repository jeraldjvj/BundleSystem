import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { brandService, API_BASE } from '../services/api';

const thStyle = { padding: '0.9rem 1.25rem', textAlign: 'left', fontWeight: 'bold', color: '#495057', fontSize: '0.85rem' };
const tdStyle = { padding: '0.85rem 1.25rem', color: '#333', fontSize: '0.9rem' };
const inputStyle = {
  width: '100%', padding: '0.7rem 0.9rem', border: '1px solid #e0e0e0', borderRadius: '10px',
  fontSize: '0.95rem', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none', boxSizing: 'border-box'
};
const labelStyle = { display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '0.9rem' };

const logoSrc = (logo) => {
  if (!logo) return null;
  return logo.startsWith('http') ? logo : `${API_BASE}/${logo}`;
};

function BrandList() {
  const { user: authUser } = useAuth();
  const readOnly = authUser?.levelUser === 'Inspector';
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingBrand, setEditingBrand] = useState(null);
  const [deletingBrand, setDeletingBrand] = useState(null);
  const [formData, setFormData] = useState({ brand_name: '', logo: '' });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState('');
  const fileInputRef = useRef(null);

  const loadBrands = async () => {
    try {
      setLoading(true);
      const response = await brandService.getBrands();
      setBrands(response.data);
    } catch (err) {
      setError('Error al cargar marcas: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadBrands(); }, []);

  const openCreateForm = () => {
    setEditingBrand(null);
    setFormData({ brand_name: '', logo: '' });
    setLogoFile(null);
    setLogoPreview(null);
    setFormError('');
    setShowForm(true);
  };

  const openEditForm = (brand) => {
    setEditingBrand(brand);
    setFormData({ brand_name: brand.brandName, logo: brand.logo || '' });
    setLogoFile(null);
    setLogoPreview(logoSrc(brand.logo));
    setFormError('');
    setShowForm(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['png', 'svg'].includes(ext)) {
      setFormError('Solo se permiten archivos PNG o SVG');
      e.target.value = '';
      return;
    }
    setFormError('');
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      let logoPath = formData.logo;
      if (logoFile) {
        const uploadRes = await brandService.uploadLogo(logoFile);
        logoPath = uploadRes.data.logo;
      }
      const payload = { brand_name: formData.brand_name, logo: logoPath };
      if (editingBrand) {
        await brandService.updateBrand(editingBrand.brandId, payload);
      } else {
        await brandService.createBrand(payload);
      }
      setShowForm(false);
      loadBrands();
    } catch (err) {
      setFormError(`Error al ${editingBrand ? 'actualizar' : 'crear'} la marca: ` + (err.response?.data?.error || err.message));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await brandService.deleteBrand(deletingBrand.brandId);
      setDeletingBrand(null);
      loadBrands();
    } catch (err) {
      alert('Error al eliminar la marca: ' + (err.response?.data?.error || err.message));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '2rem', color: '#555' }}>Cargando...</div>;
  if (error) return <div style={{ padding: '1rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px' }}>{error}</div>;

  return (
    <div style={{ padding: '1rem', width: '100%', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', marginTop: '10px', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Marcas</h2>
          <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>{brands.length} marca(s) registradas</p>
        </div>
        {!readOnly && (<button onClick={openCreateForm} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.15rem', background: 'linear-gradient(135deg, #5470c6, #2d3f6e)', color: 'white', border: 'none', borderRadius: '10px', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600, boxShadow: '0 4px 14px rgba(84,112,198,0.3)' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Crear Marca
        </button>)}
      </div>

      {brands.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: '#888', backgroundColor: 'white', borderRadius: '16px' }}>
          No hay marcas registradas
        </div>
      ) : (
        <div style={{ overflowX: 'auto', backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'auto', minWidth: '500px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #eee' }}>
                <th style={thStyle}>ID</th>
                <th style={thStyle}>Logo</th>
                <th style={thStyle}>Nombre</th>
                {!readOnly && <th style={{ ...thStyle, textAlign: 'center' }}>Acción</th>}
              </tr>
            </thead>
            <tbody>
              {brands.map((brand) => (
                <tr key={brand.brandId} style={{ borderBottom: '1px solid #f0f0f0' }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8f9fb'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                  <td style={{ ...tdStyle, color: '#1a2340', fontWeight: 600 }}>{brand.brandId}</td>
                  <td style={tdStyle}>
                    {brand.logo ? (
                      <img src={logoSrc(brand.logo)} alt={brand.brandName} style={{ height: '32px', maxWidth: '90px', objectFit: 'contain', borderRadius: '4px' }} />
                    ) : '—'}
                  </td>
                  <td style={tdStyle}>{brand.brandName}</td>
                  {!readOnly && (
                    <td style={{ ...tdStyle, textAlign: 'center', whiteSpace: 'nowrap' }}>
                      <button
                        onClick={() => openEditForm(brand)}
                        title="Editar"
                        style={{ padding: '0.4rem', borderRadius: '8px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginRight: '0.4rem', border: '1px solid #007bff', backgroundColor: 'transparent', color: '#007bff' }}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                      <button
                        onClick={() => setDeletingBrand(brand)}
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

      {/* Modal de creación/edición */}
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
            <h3 style={{ margin: '0 0 1rem', color: '#1a2340' }}>{editingBrand ? 'Editar Marca' : 'Crear Marca'}</h3>
            {formError && (
              <div style={{ padding: '0.85rem 1rem', marginBottom: '1rem', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '10px', fontSize: '0.875rem' }}>{formError}</div>
            )}
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '1rem' }}>
                <label htmlFor="brand_name" style={labelStyle}>Nombre de la Marca: *</label>
                <input
                  type="text"
                  id="brand_name"
                  value={formData.brand_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, brand_name: e.target.value }))}
                  required
                  maxLength={45}
                  style={inputStyle}
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={labelStyle}>Logo (PNG o SVG):</label>
                <input
                  type="file"
                  accept=".png,.svg,image/png,image/svg+xml"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                      padding: '0.6rem 1rem', backgroundColor: 'white', color: '#2d3f6e',
                      border: '1px solid #c9d4ec', borderRadius: '10px', cursor: 'pointer', fontWeight: 600, fontSize: '0.875rem'
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                    Subir Logo
                  </button>
                  <span style={{ fontSize: '0.8rem', color: '#888', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '200px' }}>
                    {logoFile ? logoFile.name : (formData.logo ? 'Logo actual guardado' : 'Ningún archivo')}
                  </span>
                </div>
                {logoPreview && (
                  <div style={{ marginTop: '0.75rem', padding: '0.6rem', backgroundColor: '#f8f9fa', borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <img src={logoPreview} alt="Vista previa" style={{ height: '40px', maxWidth: '120px', objectFit: 'contain' }} />
                    {logoFile && (
                      <button
                        type="button"
                        onClick={() => { setLogoFile(null); setLogoPreview(logoSrc(formData.logo)); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                        style={{ border: 'none', background: 'none', color: '#c0392b', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                )}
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
                  {saving ? 'Guardando...' : editingBrand ? 'Guardar' : 'Crear'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de confirmación de eliminación */}
      {deletingBrand && (
        <div
          onClick={() => !deleting && setDeletingBrand(null)}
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
            <h3 style={{ margin: '0 0 0.5rem', color: '#1a2340' }}>¿Eliminar marca?</h3>
            <p style={{ margin: '0 0 1.5rem', color: '#666', fontSize: '0.9rem' }}>
              Se eliminará <strong>{deletingBrand.brandName}</strong>. Esta acción no se puede deshacer.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={() => setDeletingBrand(null)}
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

export default BrandList;
