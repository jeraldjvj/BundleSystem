import { useState, useEffect, useRef } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import TorchButton from './TorchButton';
import { saleService } from '../services/api';

const barcodeIcon = (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round">
    <line x1="4" y1="5" x2="4" y2="19" strokeWidth="3"/>
    <line x1="8.5" y1="5" x2="8.5" y2="19" strokeWidth="1.5"/>
    <line x1="12" y1="5" x2="12" y2="19" strokeWidth="2.5"/>
    <line x1="16" y1="5" x2="16" y2="19" strokeWidth="1.5"/>
    <line x1="19.5" y1="5" x2="19.5" y2="19" strokeWidth="3"/>
  </svg>
);

const scanButtonStyle = {
  padding: '0.5rem 0.75rem',
  backgroundColor: '#343a40',
  color: 'white',
  border: 'none',
  borderRadius: '10px',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0
};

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
  const [message, setMessage] = useState(null);
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);
  const [videoTrack, setVideoTrack] = useState(null);
  const checkId = useRef(0);
  const scannerRef = useRef(null);

  const applyImei = async (rawValue) => {
    const value = rawValue.toUpperCase().replace(/[^0-9A-Z/]/g, '').slice(0, 15);
    const id = ++checkId.current;
    setImei(value);
    setDevice(null);
    setImeiMsg(null);
    setMessage('');
    setError('');
    setChecking(false);
    if (value.length < 15) return;

    if (/^\d{15}$/.test(value) && !isLuhn(value)) {
      setImeiMsg({ ok: false, text: 'IMEI inválido: verifica que todos los dígitos sean correctos' });
      return;
    }
    if (!/^\d{15}$/.test(value) && !/^\d{5}\//.test(value)) {
      setImeiMsg({ ok: false, text: 'SN inválido: los primeros 5 caracteres deben ser números y el 6to debe ser "/"' });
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

  // Escáner de código de barras (CODE_128) por cámara
  useEffect(() => {
    if (!scanning) return;

    const scanner = new Html5Qrcode('sales-barcode-scanner', {
      useBarCodeDetectorIfSupported: true,
      formatsToSupport: [
        Html5QrcodeSupportedFormats.CODE_128,
        Html5QrcodeSupportedFormats.CODE_39,
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.ITF,
        Html5QrcodeSupportedFormats.QR_CODE
      ]
    });
    scannerRef.current = scanner;
    let cancelled = false;

    const startPromise = scanner.start(
      { facingMode: 'environment' },
      {
        fps: 10,
        qrbox: (w, h) => ({ width: Math.floor(w * 0.9), height: Math.floor(h * 0.4) }),
        aspectRatio: 1.7778,
        videoConstraints: {
          facingMode: 'environment',
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      },
      (decodedText) => {
        applyImei(decodedText);
        setScanning(false);
      },
      () => {}
    );

    startPromise.then(() => {
      // Captura el video track para el botón de flash
      setTimeout(() => {
        if (cancelled) return;
        const video = document.querySelector('#sales-barcode-scanner video');
        const track = video?.srcObject?.getVideoTracks?.()[0];
        setVideoTrack(track || null);
      }, 800);
    }).catch(() => {});

    startPromise.catch(err => {
      if (!cancelled) {
        setError('No se pudo acceder a la cámara: ' + err);
        setScanning(false);
      }
    });

    return () => {
      cancelled = true;
      setVideoTrack(null);
      startPromise
        .catch(() => {})
        .then(() => scanner.stop().then(() => scanner.clear()))
        .catch(() => {});
    };
  }, [scanning]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!device || !selectedStore) return;
    setMessage('');
    setError('');
    setSaving(true);
    try {
      const res = await saleService.createSale({ imei_1: imei, store_code: String(selectedStore.storeCode) });
      checkId.current++;
      const repetida = res.data?.status === 'Repetido';
      setMessage({
        repetida,
        text: `Venta registrada: ${device.modelName} (IMEI ${imei}) en ${selectedStore.storeName}${repetida ? ' — Repetida con otro usuario' : ''}`
      });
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
          <div style={{
            padding: '0.85rem 1rem', marginBottom: '1.25rem', borderRadius: '10px', fontSize: '0.875rem',
            backgroundColor: message.repetida ? '#f8d7da' : '#d4edda',
            color: message.repetida ? '#721c24' : '#155724'
          }}>
            {message.text}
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
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                id="imei_1"
                autoComplete="off"
                value={imei}
                onChange={(e) => applyImei(e.target.value)}
                placeholder="15 caracteres"
                maxLength={15}
                required
                disabled={!selectedStore || saving}
                style={{ ...inputStyle, flex: 1, letterSpacing: '1px', borderColor: imeiMsg ? (imeiMsg.ok ? '#28a745' : '#dc3545') : '#e0e0e0' }}
              />
              <button
                type="button"
                onClick={() => setScanning(true)}
                disabled={!selectedStore || saving}
                style={scanButtonStyle}
                title="Escanear código de barras"
              >
                {barcodeIcon}
              </button>
            </div>
            <p className={imeiMsg?.ok ? 'imei-status-ok' : undefined} style={{ margin: '0.4rem 0 0', fontSize: '0.78rem', color: checking ? '#666' : imeiMsg ? (imeiMsg.ok ? '#155724' : '#c0392b') : '#999' }}>
              {checking ? 'Verificando IMEI…' : imeiMsg ? imeiMsg.text : `${imei.length}/15 caracteres`}
            </p>
          </div>

          {device && (
            <div style={{ marginBottom: '1rem', padding: '0.9rem 1rem', backgroundColor: '#eef2fb', border: '1px solid #c7d3f0', borderRadius: '10px', fontSize: '0.875rem', color: '#1a2340' }}>
              <div><strong>Modelo:</strong> {device.modelName}</div>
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

      {scanning && (
        <div
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.7)', zIndex: 2000,
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}
          onClick={() => setScanning(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ backgroundColor: 'white', borderRadius: '8px', padding: '1.5rem', maxWidth: '420px', width: '90%' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0 }}>Escanear IMEI</h3>
              <button
                type="button"
                onClick={() => setScanning(false)}
                style={{ background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer', color: '#666' }}
              >
                ✕
              </button>
            </div>
            <div style={{ position: 'relative', width: '100%' }}>
              <div id="sales-barcode-scanner" style={{ width: '100%', overflow: 'hidden', borderRadius: '10px' }}></div>
              <TorchButton track={videoTrack} />
            </div>
            <p style={{ fontSize: '0.875rem', color: '#666', marginTop: '0.75rem', textAlign: 'center' }}>
              Apunta la cámara al código de barras
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default SalesUpload;
