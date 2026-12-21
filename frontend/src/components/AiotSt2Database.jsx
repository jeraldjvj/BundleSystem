import { useState, useEffect } from 'react';
import AiotTable from './AiotTable';
import { aiotService, API_BASE } from '../services/api';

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

const dateDisplay = (t) => new Date(t).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
const timeDisplay = (t) => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false });

function AiotSt2Database() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [previewImg, setPreviewImg] = useState(null);
  const [stores, setStores] = useState([]);
  const [models, setModels] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ storesAiotId: '', aiotModelId: '', qty: '' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [deletingRecord, setDeletingRecord] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    aiotService.getStores().then(res => setStores(res.data || [])).catch(() => {});
    aiotService.getModels().then(res => setModels(res.data || [])).catch(() => {});
  }, []);

  const openEdit = (record) => {
    setEditing(record);
    setForm({
      storesAiotId: record.storesAiotId || '',
      aiotModelId: record.aiotModelId || '',
      qty: record.qty ?? ''
    });
    setFormError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.storesAiotId) return setFormError('Selecciona una tienda');
    if (!form.aiotModelId) return setFormError('Selecciona un modelo');
    const qty = parseInt(form.qty, 10);
    if (!qty || qty < 1) return setFormError('La cantidad debe ser mayor a 0');
    setSaving(true);
    setFormError('');
    try {
      await aiotService.updateSt2(editing.st2DatabaseId, {
        stores_aiot_id: form.storesAiotId,
        aiot_model_id: form.aiotModelId,
        qty
      });
      setEditing(null);
      setRefreshKey(k => k + 1);
    } catch (err) {
      setFormError(err.response?.data?.error || 'No se pudo guardar el registro');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await aiotService.deleteSt2(deletingRecord.st2DatabaseId);
      setDeletingRecord(null);
      setRefreshKey(k => k + 1);
    } catch (err) {
      setDeleteError(err.response?.data?.error || 'No se pudo eliminar el registro');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'userName', label: 'Nombre de Usuario', value: r => r.userName || '' },
    { key: 'miId', label: 'MI ID', value: r => r.miId || '' },
    { key: 'storeName', label: 'Tienda AIOT', value: r => r.storeName || '', tdStyle: { fontWeight: 500 } },
    { key: 'storeCity', label: 'Ciudad', value: r => r.storeCity || '' },
    { key: 'nameModel', label: 'Modelo', value: r => r.nameModel || '', tdStyle: { color: '#1a2340', fontWeight: 600 } },
    { key: 'productId', label: 'Product ID', value: r => r.productId || '' },
    { key: 'qty', label: 'Cantidad', value: r => r.qty ?? '' },
    {
      key: 'createTime', label: 'Fecha',
      value: r => r.createTime ? `${dateDisplay(r.createTime)} ${timeDisplay(r.createTime)}` : '',
      render: r => r.createTime ? <>{dateDisplay(r.createTime)} <span style={{ color: '#999' }}>{timeDisplay(r.createTime)}</span></> : '-'
    },
    {
      key: 'photoEvidence', label: 'Evidencia',
      value: r => r.photoEvidence || '',
      tdStyle: { textAlign: 'center' },
      render: r => r.photoEvidence
        ? <img
            src={`${API_BASE}/${r.photoEvidence}`}
            alt="Evidencia"
            onClick={() => setPreviewImg(`${API_BASE}/${r.photoEvidence}`)}
            style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #ddd', cursor: 'pointer' }}
            title="Clic para ampliar"
          />
        : '-'
    },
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
          <button onClick={() => { setDeletingRecord(r); setDeleteError(''); }} title="Eliminar" style={{ ...actionBtn, color: '#dc3545', borderColor: '#dc3545', marginRight: 0 }}>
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
        title="Base de Datos ST2"
        subtitle="Registros de exhibición ST2"
        columns={columns}
        fetchData={aiotService.getSt2Database}
        rowKey="st2DatabaseId"
        emptyMessage="No hay registros ST2."
        refreshKey={refreshKey}
      />

      {editing && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '1rem' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '1.5rem', width: '100%', maxWidth: '430px', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <h3 style={{ margin: '0 0 1rem', color: '#1a2340' }}>Editar Registro ST2</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Tienda AIOT:</label>
                <select
                  value={form.storesAiotId}
                  onChange={(e) => setForm(prev => ({ ...prev, storesAiotId: e.target.value }))}
                  style={inputStyle}
                >
                  <option value="">Selecciona una tienda</option>
                  {stores.map(st => (
                    <option key={st.storesAiotId} value={st.storesAiotId}>{st.storeName} — {st.city}</option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Modelo AIOT:</label>
                <select
                  value={form.aiotModelId}
                  onChange={(e) => setForm(prev => ({ ...prev, aiotModelId: e.target.value }))}
                  style={inputStyle}
                >
                  <option value="">Selecciona un modelo</option>
                  {models.map(m => (
                    <option key={m.aiotModelId} value={m.aiotModelId}>{m.nameModel}</option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Cantidad:</label>
                <input
                  type="text" inputMode="numeric" value={form.qty}
                  onChange={(e) => setForm(prev => ({ ...prev, qty: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                  style={inputStyle}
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
                  {saving ? 'Guardando...' : 'Guardar Cambios'}
                </button>
                <button type="button" onClick={() => setEditing(null)} style={{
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

      {deletingRecord && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '1rem' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '1.5rem', width: '100%', maxWidth: '400px', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <h3 style={{ margin: '0 0 0.75rem', color: '#1a2340' }}>Eliminar Registro</h3>
            <p style={{ margin: '0 0 1rem', color: '#555', fontSize: '0.9rem' }}>
              Vas a eliminar el registro de <strong>{deletingRecord.nameModel}</strong> en <strong>{deletingRecord.storeName}</strong> (cantidad: {deletingRecord.qty}). Esta acción no se puede deshacer.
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
              <button onClick={() => setDeletingRecord(null)} style={{
                flex: 1, padding: '0.75rem', border: '1px solid #dee2e6', borderRadius: '10px',
                backgroundColor: 'white', color: '#666', fontWeight: 'bold', cursor: 'pointer'
              }}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
      {previewImg && (
        <div
          onClick={() => setPreviewImg(null)}
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.8)', zIndex: 2000,
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ position: 'relative', maxWidth: '90%', maxHeight: '90%' }}>
            <img
              src={previewImg}
              alt="Evidencia ST2"
              style={{ maxWidth: '100%', maxHeight: '85vh', borderRadius: '8px', display: 'block' }}
            />
            <button
              onClick={() => setPreviewImg(null)}
              style={{
                position: 'absolute', top: '-14px', right: '-14px',
                width: '36px', height: '36px', borderRadius: '50%', border: 'none',
                backgroundColor: '#dc3545', color: 'white', fontSize: '1.1rem', fontWeight: 'bold',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(0,0,0,0.4)'
              }}
              title="Cerrar"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default AiotSt2Database;
