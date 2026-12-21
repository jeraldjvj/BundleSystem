import { useState, useEffect, useRef } from 'react';
import AiotTable from './AiotTable';
import { aiotService, userService } from '../services/api';

const MONTHS = ['', 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const columns = [
  { key: 'userName', label: 'Nombre de Usuario', value: r => r.userName || '' },
  { key: 'miId', label: 'MI ID', value: r => r.miId || '' },
  { key: 'month', label: 'Mes', value: r => MONTHS[r.month] || r.month || '' },
  { key: 'target', label: 'Meta', value: r => r.target ?? '' },
  { key: 'area', label: 'Área', value: r => r.area || '' },
];

const inputStyle = {
  width: '100%', padding: '0.7rem 0.9rem', border: '1px solid #e0e0e0', borderRadius: '10px',
  fontSize: '0.95rem', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none', boxSizing: 'border-box'
};
const labelStyle = { display: 'block', marginBottom: '0.4rem', fontWeight: 'bold', fontSize: '0.85rem', color: '#333' };

const fullName = (u) => `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email || `Usuario #${u.userId}`;

function AiotMonthlyTargets() {
  const [refreshKey, setRefreshKey] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [users, setUsers] = useState([]);
  const [areas, setAreas] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [form, setForm] = useState({ userId: '', month: '', target: '', area: '' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    userService.getUsers().then(res => setUsers(res.data)).catch(() => {});
    aiotService.getAreas().then(res => setAreas(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setShowUserDropdown(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const openForm = () => {
    setForm({ userId: '', month: '', target: '', area: '' });
    setUserSearch('');
    setFormError('');
    setShowForm(true);
  };

  const filteredUsers = users.filter(u =>
    fullName(u).toLowerCase().includes(userSearch.toLowerCase()) ||
    String(u.miId || '').toLowerCase().includes(userSearch.toLowerCase())
  ).slice(0, 8);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.userId) return setFormError('Selecciona un usuario de la lista');
    if (!form.month) return setFormError('Selecciona el mes');
    if (form.target === '' || Number(form.target) < 0) return setFormError('Ingresa una meta válida');
    if (!form.area) return setFormError('Selecciona el área');
    setSaving(true);
    setFormError('');
    try {
      await aiotService.createMonthlyTarget({
        user_id: Number(form.userId),
        month: Number(form.month),
        target: Number(form.target),
        area: form.area,
      });
      setShowForm(false);
      setRefreshKey(k => k + 1);
    } catch (err) {
      setFormError(err.response?.data?.error || 'No se pudo guardar la meta');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <AiotTable
        title="Metas Mensuales"
        subtitle="Metas asignadas por mes"
        columns={columns}
        fetchData={aiotService.getMonthlyTargets}
        rowKey="monthlyTargetId"
        emptyMessage="No hay metas mensuales registradas. Usa el botón Agregar Meta para crear la primera."
        refreshKey={refreshKey}
        headerAction={
          <button onClick={openForm} style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.55rem 1.1rem', borderRadius: '10px', cursor: 'pointer',
            fontSize: '0.875rem', fontWeight: 600, background: 'linear-gradient(135deg, #5470c6, #2d3f6e)',
            color: 'white', border: 'none', boxShadow: '0 4px 14px rgba(84,112,198,0.3)'
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Agregar Meta
          </button>
        }
      />

      {showForm && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: '1rem' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '1.5rem', width: '100%', maxWidth: '430px', boxShadow: '0 20px 60px rgba(0,0,0,0.2)', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 1rem', color: '#1a2340' }}>Agregar Meta Mensual</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '1rem', position: 'relative' }} ref={dropdownRef}>
                <label style={labelStyle}>Usuario:</label>
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => { setUserSearch(e.target.value); setShowUserDropdown(true); setForm(prev => ({ ...prev, userId: '' })); }}
                  onFocus={() => setShowUserDropdown(true)}
                  placeholder="Buscar por nombre o MI ID..."
                  style={inputStyle}
                />
                {showUserDropdown && (
                  <div style={{ border: '1px solid #e0e0e0', borderRadius: '10px', marginTop: '0.4rem', maxHeight: '220px', overflowY: 'auto', backgroundColor: 'white', boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }}>
                    {filteredUsers.map(u => (
                      <div
                        key={u.userId}
                        onClick={() => {
                          setForm(prev => ({ ...prev, userId: u.userId }));
                          setUserSearch(fullName(u));
                          setShowUserDropdown(false);
                        }}
                        style={{ padding: '0.6rem 0.85rem', cursor: 'pointer', borderBottom: '1px solid #f0f0f0' }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f0f4ff'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <div style={{ fontWeight: 600, color: '#1a2340', fontSize: '0.9rem' }}>{fullName(u)}</div>
                        <div style={{ fontSize: '0.78rem', color: '#888' }}>MI ID: {u.miId} — {u.levelUser}</div>
                      </div>
                    ))}
                    {filteredUsers.length === 0 && (
                      <div style={{ padding: '0.85rem', color: '#888', fontSize: '0.85rem' }}>Sin resultados</div>
                    )}
                  </div>
                )}
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Mes:</label>
                <select value={form.month} onChange={(e) => setForm(prev => ({ ...prev, month: e.target.value }))} style={inputStyle}>
                  <option value="">Selecciona el mes</option>
                  {MONTHS.slice(1).map((name, i) => (
                    <option key={i + 1} value={i + 1}>{name}</option>
                  ))}
                </select>
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Meta:</label>
                <input
                  type="number" min="0" value={form.target}
                  onChange={(e) => setForm(prev => ({ ...prev, target: e.target.value }))}
                  placeholder="Cantidad de la meta" style={inputStyle}
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Área:</label>
                <select value={form.area} onChange={(e) => setForm(prev => ({ ...prev, area: e.target.value }))} style={inputStyle}>
                  <option value="">Selecciona el área</option>
                  {areas.map(a => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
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
                  {saving ? 'Guardando...' : 'Guardar'}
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
    </>
  );
}

export default AiotMonthlyTargets;
