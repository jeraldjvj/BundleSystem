import { useState } from 'react';
import AiotTable from './AiotTable';
import { aiotService } from '../services/api';

const inputStyle = {
  width: '100%', padding: '0.7rem 0.9rem', border: '1px solid #e0e0e0', borderRadius: '10px',
  fontSize: '0.95rem', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none', boxSizing: 'border-box'
};
const labelStyle = { display: 'block', marginBottom: '0.4rem', fontWeight: 'bold', fontSize: '0.85rem', color: '#333' };
const actionBtn = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  width: '32px', height: '32px', borderRadius: '8px', border: '1px solid',
  cursor: 'pointer', marginRight: '0.4rem', backgroundColor: 'transparent'
};

function AiotModels() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ nameModel: '', productId: '', boxCode: '' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [deletingModel, setDeletingModel] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const openCreate = () => {
    setEditing(null);
    setForm({ nameModel: '', productId: '', boxCode: '' });
    setFormError('');
    setShowForm(true);
  };

  const openEdit = (model) => {
    setEditing(model);
    setForm({ nameModel: model.nameModel || '', productId: model.productId || '', boxCode: model.boxCode || '' });
    setFormError('');
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nameModel.trim()) return setFormError('Ingresa el nombre del modelo');
    if (!form.productId.trim()) return setFormError('Ingresa el Product ID');
    if (!form.boxCode.trim()) return setFormError('Ingresa el código de caja');
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        name_model: form.nameModel.trim(),
        product_id: form.productId.trim(),
        box_code: form.boxCode.trim(),
      };
      if (editing) {
        await aiotService.updateModel(editing.aiotModelId, payload);
      } else {
        await aiotService.createModel(payload);
      }
      setShowForm(false);
      setRefreshKey(k => k + 1);
    } catch (err) {
      setFormError(err.response?.data?.error || 'No se pudo guardar el modelo');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await aiotService.deleteModel(deletingModel.aiotModelId);
      setDeletingModel(null);
      setRefreshKey(k => k + 1);
    } catch (err) {
      setDeleteError(err.response?.data?.error || 'No se pudo eliminar el modelo. Es posible que tenga registros ST2 asociados.');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'nameModel', label: 'Modelo', value: r => r.nameModel || '', tdStyle: { color: '#1a2340', fontWeight: 600 } },
    { key: 'productId', label: 'Product ID', value: r => r.productId || '' },
    { key: 'boxCode', label: 'Código de Caja', value: r => r.boxCode || '' },
    {
      key: 'acciones', label: 'Acciones', value: () => '',
      tdStyle: { textAlign: 'center', whiteSpace: 'nowrap' },
      render: (r) => (
        <>
          <button onClick={() => openEdit(r)} title="Editar" style={{ ...actionBtn, color: '#007bff', borderColor: '#007bff' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z"/>
            </svg>
          </button>
          <button onClick={() => { setDeletingModel(r); setDeleteError(''); }} title="Eliminar" style={{ ...actionBtn, color: '#dc3545', borderColor: '#dc3545', marginRight: 0 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
          </button>
        </>
      )
    },
  ];

  return (
    <>
      <AiotTable
        title="Modelos AIOT"
        subtitle="Catálogo de modelos"
        columns={columns}
        fetchData={aiotService.getModels}
        rowKey="aiotModelId"
        emptyMessage="No hay modelos AIOT registrados. Usa el botón Agregar Modelo para crear el primero."
        refreshKey={refreshKey}
        headerAction={
          <button onClick={openCreate} style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.55rem 1.1rem', borderRadius: '10px', cursor: 'pointer',
            fontSize: '0.875rem', fontWeight: 600, background: 'linear-gradient(135deg, #5470c6, #2d3f6e)',
            color: 'white', border: 'none', boxShadow: '0 4px 14px rgba(84,112,198,0.3)'
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Agregar Modelo
          </button>
        }
      />

      {showForm && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '1rem' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '1.5rem', width: '100%', maxWidth: '430px', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <h3 style={{ margin: '0 0 1rem', color: '#1a2340' }}>{editing ? 'Editar Modelo AIOT' : 'Agregar Modelo AIOT'}</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Nombre del Modelo:</label>
                <input
                  type="text" maxLength={80} value={form.nameModel}
                  onChange={(e) => setForm(prev => ({ ...prev, nameModel: e.target.value }))}
                  placeholder="Ej: Xiaomi Smart Band 9" style={inputStyle}
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Product ID:</label>
                <input
                  type="text" maxLength={45} value={form.productId}
                  onChange={(e) => setForm(prev => ({ ...prev, productId: e.target.value }))}
                  placeholder="Ej: 52962" style={inputStyle}
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Código de Caja:</label>
                <input
                  type="text" maxLength={45} value={form.boxCode}
                  onChange={(e) => setForm(prev => ({ ...prev, boxCode: e.target.value }))}
                  placeholder="Ej: BHR8337GL" style={inputStyle}
                />
              </div>
              {formError && (
                <div style={{ padding: '0.7rem 0.85rem', marginBottom: '1rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '8px', fontSize: '0.85rem' }}>
                  {formError}
                </div>
              )}
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button type="submit" disabled={saving} style={{
                  flex: 1, padding: '0.75rem', border: 'none', borderRadius: '10px',
                  background: saving ? '#adb5bd' : 'linear-gradient(135deg, #5470c6, #2d3f6e)',
                  color: 'white', fontWeight: 'bold', cursor: saving ? 'not-allowed' : 'pointer'
                }}>
                  {saving ? 'Guardando...' : editing ? 'Guardar Cambios' : 'Guardar'}
                </button>
                <button type="button" onClick={() => setShowForm(false)} style={{
                  flex: 1, padding: '0.75rem', border: '1px solid #dee2e6', borderRadius: '10px',
                  backgroundColor: 'white', color: '#666', fontWeight: 'bold', cursor: 'pointer'
                }}>
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deletingModel && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '1rem' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '1.5rem', width: '100%', maxWidth: '400px', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <h3 style={{ margin: '0 0 0.75rem', color: '#1a2340' }}>Eliminar Modelo</h3>
            <p style={{ margin: '0 0 1rem', color: '#555', fontSize: '0.9rem' }}>
              Vas a eliminar el modelo <strong>{deletingModel.nameModel}</strong>. Esta acción no se puede deshacer.
            </p>
            {deleteError && (
              <div style={{ padding: '0.7rem 0.85rem', marginBottom: '1rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '8px', fontSize: '0.85rem' }}>
                {deleteError}
              </div>
            )}
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button onClick={handleDelete} disabled={deleting} style={{
                flex: 1, padding: '0.75rem', border: 'none', borderRadius: '10px',
                backgroundColor: deleting ? '#adb5bd' : '#dc3545',
                color: 'white', fontWeight: 'bold', cursor: deleting ? 'not-allowed' : 'pointer'
              }}>
                {deleting ? 'Eliminando...' : 'Eliminar'}
              </button>
              <button onClick={() => setDeletingModel(null)} style={{
                flex: 1, padding: '0.75rem', border: '1px solid #dee2e6', borderRadius: '10px',
                backgroundColor: 'white', color: '#666', fontWeight: 'bold', cursor: 'pointer'
              }}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default AiotModels;
