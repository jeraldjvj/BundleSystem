import { useState, useRef } from 'react';
import { saleService } from '../services/api';

const inputStyle = {
  width: '100%',
  padding: '0.7rem 0.9rem',
  border: '1px solid #e0e0e0',
  borderRadius: '10px',
  fontSize: '0.95rem',
  backgroundColor: '#f8f9fa',
  outline: 'none',
  boxSizing: 'border-box',
  color: '#333'
};

const labelStyle = { display: 'block', marginBottom: '0.4rem', fontWeight: 600, color: '#444', fontSize: '0.875rem' };

// Algoritmo de Luhn (módulo 10): valida el dígito de control del IMEI
const isLuhn = (digits) => {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
};

const apiError = (err) => err.response?.data?.error || err.response?.data?.message || err.message;

function SalesUpload({ selectedStore, storesLoading }) {
  const [imei, setImei] = useState('');
  const [imeiMsg, setImeiMsg] = useState(null);
  const [device, setDevice] = useState(null);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const checkId = useRef(0);

  const handleImeiChange = async (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 15);
    const id = ++checkId.current;
    setImei(value);
    setDevice(null);
    setImeiMsg(null);
    setMessage('');
    setError('');
    setChecking(false);
    if (value.length < 15) return;

    if (!isLuhn(value)) {
      setImeiMsg({ ok: false, text: 'IMEI inválido: verifica que todos los dígitos sean correctos' });
      return;
    }
    setChecking(true);
    try {
      const res = await saleService.checkImei(value);
      if (id !== checkId.current) return;
      setDevice(res.data);
      setImeiMsg({ ok: true, text: 'IMEI válido' });
    } catch (err) {
      if (id !== checkId.current) return;
      setImeiMsg({ ok: false, text: apiError(err) });
    } finally {
      if (id === checkId.current) setChecking(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!device || !selectedStore) return;
    setMessage('');
    setError('');
    setSaving(true);
    try {
      await saleService.createSale({ imei_1: imei, store_code: String(selectedStore.storeCode) });
      checkId.current++;
      setMessage(`Venta registrada: ${device.modelName} (IMEI ${imei}) en ${selectedStore.storeName}`);
      setImei('');
      setDevice(null);
      setImeiMsg(null);
    } catch (err) {
      setError('Error al registrar la venta: ' + apiError(err));
    } finally {
      setSaving(false);
    }
  };

  const canSave = device && selectedStore && !saving && !checking;

  return (
    <div style={{
      maxWidth: '620px', margin: '2rem auto', backgroundColor: 'white', borderRadius: '16px',
      boxShadow: '0 8px 30px rgba(0,0,0,0.08)', overflow: 'hidden', width: '100%', boxSizing: 'border-box'
    }}>
      <div style={{ background: 'linear-gradient(135deg, #1a2340, #2d3f6e)', padding: '1.5rem 2rem', color: 'white' }}>
        <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Subir Ventas</h2>
        <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', opacity: 0.75 }}>Registra la venta de un smartphone con su IMEI</p>
      </div>

      <div style={{ padding: '2rem' }}>
        {message && (
          <div style={{ padding: '0.85rem 1rem', marginBottom: '1.25rem', backgroundColor: '#d4edda', color: '#155724', borderRadius: '10px', fontSize: '0.875rem' }}>
            {message}
          </div>
        )}
        {error && (
          <div style={{ padding: '0.85rem 1rem', marginBottom: '1.25rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px', fontSize: '0.875rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '1rem' }}>
            <label style={labelStyle}>Tienda:</label>
            {selectedStore ? (
              <div style={{ ...inputStyle, backgroundColor: '#ececec' }}>
                <strong style={{ color: '#1a2340' }}>{selectedStore.storeName}</strong>
                <span style={{ color: '#777', fontSize: '0.8rem' }}> · {selectedStore.storeCode} · {selectedStore.city}</span>
              </div>
            ) : (
              <div style={{ padding: '0.75rem', backgroundColor: '#fff3cd', color: '#856404', borderRadius: '10px', fontSize: '0.875rem' }}>
                {storesLoading ? 'Cargando tiendas…' : 'No tienes tiendas asignadas. Pide a un Office Manager que te asigne tiendas.'}
              </div>
            )}
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <label htmlFor="imei_1" style={labelStyle}>IMEI 1:</label>
            <input
              type="text"
              id="imei_1"
              inputMode="numeric"
              autoComplete="off"
              value={imei}
              onChange={handleImeiChange}
              placeholder="15 dígitos"
              maxLength={15}
              required
              disabled={!selectedStore || saving}
              style={{ ...inputStyle, letterSpacing: '1px', borderColor: imeiMsg ? (imeiMsg.ok ? '#28a745' : '#dc3545') : '#e0e0e0' }}
            />
            <p style={{ margin: '0.4rem 0 0', fontSize: '0.78rem', color: checking ? '#666' : imeiMsg ? (imeiMsg.ok ? '#155724' : '#c0392b') : '#999' }}>
              {checking ? 'Verificando IMEI…' : imeiMsg ? imeiMsg.text : `${imei.length}/15 dígitos`}
            </p>
          </div>

          {device && (
            <div style={{ marginBottom: '1rem', padding: '0.9rem 1rem', backgroundColor: '#eef2fb', border: '1px solid #c7d3f0', borderRadius: '10px', fontSize: '0.875rem', color: '#1a2340' }}>
              <div><strong>Modelo:</strong> {device.modelName}</div>
              <div style={{ color: '#555', fontSize: '0.8rem', margin: '0.2rem 0' }}>{device.skuName}</div>
              <div><strong>Distribuidor:</strong> {device.distributorName}</div>
            </div>
          )}

          <button type="submit" disabled={!canSave} style={{
            width: '100%', marginTop: '0.75rem', padding: '0.8rem', border: 'none', borderRadius: '10px',
            cursor: canSave ? 'pointer' : 'not-allowed',
            background: canSave ? 'linear-gradient(135deg, #5470c6, #2d3f6e)' : '#6c757d', color: 'white',
            fontSize: '1rem', fontWeight: 'bold', boxShadow: '0 4px 14px rgba(84,112,198,0.3)'
          }}>
            {saving ? 'Guardando...' : 'Registrar Venta'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default SalesUpload;
