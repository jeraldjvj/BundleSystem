import { useState, useEffect, useRef } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

// Algoritmo de Luhn para validar el dígito verificador de un IMEI
function luhnValid(imei) {
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let d = parseInt(imei[14 - i], 10);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '40px 16px',
  },
  card: {
    background: '#fff',
    borderRadius: '16px',
    boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
    padding: '40px',
    maxWidth: '480px',
    width: '100%',
    textAlign: 'center',
  },
  logo: {
    fontSize: '28px',
    fontWeight: 700,
    color: '#ff6900',
    marginBottom: '8px',
  },
  subtitle: {
    color: '#666',
    fontSize: '15px',
    marginBottom: '32px',
  },
  input: {
    width: '100%',
    padding: '14px 16px',
    fontSize: '16px',
    border: '2px solid #e0e0e0',
    borderRadius: '10px',
    outline: 'none',
    textAlign: 'center',
    letterSpacing: '1px',
    transition: 'border-color 0.2s',
  },
  button: {
    width: '100%',
    marginTop: '16px',
    padding: '14px',
    fontSize: '16px',
    fontWeight: 600,
    color: '#fff',
    background: '#ff6900',
    border: 'none',
    borderRadius: '10px',
    cursor: 'pointer',
    transition: 'background 0.2s',
  },
  warrantyBadge: {
    display: 'inline-block',
    marginTop: '24px',
    padding: '8px 20px',
    background: '#e8f5e9',
    color: '#2e7d32',
    border: '2px solid #4caf50',
    borderRadius: '24px',
    fontWeight: 700,
    fontSize: '15px',
  },
  table: {
    width: '100%',
    marginTop: '20px',
    borderCollapse: 'collapse',
    textAlign: 'left',
  },
  error: {
    marginTop: '20px',
    padding: '14px',
    background: '#ffebee',
    color: '#c62828',
    borderRadius: '10px',
    fontSize: '14px',
    fontWeight: 500,
  },
};

// Servicios técnicos por distribuidor y ciudad
const SERVICE_CENTERS = {
  'MAURICIO LTDA.': [
    {
      city: 'La Paz',
      address: 'Calle Heriberto Gutierrez # 2366 entre Rosendo Gutierrez y Belisario Salinas',
      phone: '+591 57060589',
      mapUrl: 'https://maps.app.goo.gl/keHZMi74tszMRxMr8',
    },
    {
      city: 'Santa Cruz',
      address: 'Av. Banzer entre Calle Los Penocos y Calle Los Ambaibos',
      phone: '+591 71548548',
      mapUrl: 'https://maps.app.goo.gl/gKs3hKkTEL1wNYUx7',
    },
    {
      city: 'Cochabamba',
      address: 'Av. Confederaciones entre Calle Fortin Alihuata y Calle Fortin Vanguardia',
      phone: '+591 79989999',
      mapUrl: 'https://maps.app.goo.gl/CrVbaBHPjJDcmKcz9',
    },
  ],
  /*'WANYU': [
    {
      city: 'La Paz',
      address: 'Av. Buenos Aires y Calle Tumusla, Edificio 14 de Septiembre',
      phone: '+591 60605742',
      mapUrl: 'https://maps.app.goo.gl/FBwWNipnPq3ckZXu8?g_st=aw',
    },
    {
      city: 'El Alto',
      address: 'Av. Franco Valle y Calle 1, Galería Cristian Oficina 9, Subsuelo (Ceja El Alto)',
      phone: '+591 78877112',
      mapUrl: 'https://maps.app.goo.gl/wTmJiUQycEaWBDHH8',
    },
    {
      city: 'Santa Cruz',
      address: 'Calle Cañada Strongest # 351, atrás de IMCRUZ, Segundo anillo',
      phone: '+591 78018050',
      mapUrl: 'https://maps.app.goo.gl/1RK8EGEJoGZHWD5o9',
    },
    {
      city: 'Cochabamba',
      address: 'Av. Ayacucho entre Calle Jordan y Calle Santiváñez, Acera Oeste # 378, Galería Ágata Oficina 4',
      phone: '+591 77977586 – +591 61786714',
      mapUrl: 'https://maps.app.goo.gl/j15LNGXbzhmXEBa56?g_st=aw',
    },
  ],*/
};

// Separa los teléfonos (algunos contactos tienen 2 números) y genera
// enlaces directos a WhatsApp con el formato wa.me
function WhatsAppPhone({ phone }) {
  const numbers = phone.split('–').map((n) => n.trim()).filter(Boolean);
  return (
    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px 10px', marginTop: '4px' }}>
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="#25D366" style={{ flexShrink: 0 }}>
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
      </svg>
      {numbers.map((num, i) => (
        <span key={num}>
          {i > 0 && <span style={{ color: '#999' }}>– </span>}
          <a
            href={'https://wa.me/' + num.replace(/\D/g, '')}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: '#333', fontSize: '13px', fontWeight: 600, textDecoration: 'none' }}
          >
            {num}
          </a>
        </span>
      ))}
    </div>
  );
}

function Row({ label, value }) {
  if (!value) return null;
  return (
    <tr>
      <td style={{ padding: '10px 8px', color: '#888', fontSize: '13px', fontWeight: 600, width: '40%', borderBottom: '1px solid #f0f0f0' }}>
        {label}
      </td>
      <td style={{ padding: '10px 8px', color: '#222', fontSize: '14px', fontWeight: 500, borderBottom: '1px solid #f0f0f0' }}>
        {value}
      </td>
    </tr>
  );
}

function App() {
  const [imei, setImei] = useState('');
  const [loading, setLoading] = useState(false);
  const [device, setDevice] = useState(null);
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);
  const [openCenter, setOpenCenter] = useState(null);
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const videoTrackRef = useRef(null);

  // Escáner de código de barras por cámara (igual que en el formulario de entregas)
  useEffect(() => {
    if (!scanning) return;

    const scanner = new Html5Qrcode('warranty-barcode-scanner', {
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
        setImei(decodedText.toUpperCase().replace(/[^0-9A-Z/]/g, '').slice(0, 15));
        setError('');
        setDevice(null);
        setScanning(false);
      },
      () => {}
    );

    // Captura el video track para controlar el flash del celular
    startPromise.then(() => {
      const timer = setTimeout(() => {
        const video = document.querySelector('#warranty-barcode-scanner video');
        const track = video?.srcObject?.getVideoTracks?.()[0];
        if (track) {
          videoTrackRef.current = track;
          try {
            const caps = track.getCapabilities?.();
            setTorchSupported(Boolean(caps && caps.torch));
          } catch {
            setTorchSupported(false);
          }
        }
      }, 800);
      return () => clearTimeout(timer);
    }).catch(() => {});

    startPromise.catch(() => {
      if (!cancelled) {
        setError('No se pudo acceder a la cámara');
        setScanning(false);
      }
    });

    return () => {
      cancelled = true;
      videoTrackRef.current = null;
      setTorchOn(false);
      setTorchSupported(false);
      startPromise
        .catch(() => {})
        .then(() => scanner.stop().then(() => scanner.clear()))
        .catch(() => {});
    };
  }, [scanning]);

  const toggleTorch = async () => {
    const track = videoTrackRef.current;
    if (!track) return;
    try {
      await track.applyConstraints({ advanced: [{ torch: !torchOn }] });
      setTorchOn(!torchOn);
    } catch {
      // El dispositivo no soporta control de flash
    }
  };

  const validate = async () => {
    const clean = imei.trim();
    if (!/^[0-9A-Z/]{15}$/.test(clean)) {
      setError('El IMEI o SN debe tener exactamente 15 caracteres (dígitos, letras o /)');
      setDevice(null);
      return;
    }

    if (/^\d{15}$/.test(clean) && !luhnValid(clean)) {
      setError('El IMEI ingresado no es válido. Verifique los dígitos e intente nuevamente');
      setDevice(null);
      return;
    }

    setLoading(true);
    setError('');
    setDevice(null);

    try {
      const res = await fetch(`${API_URL}/api/v1/public/warranty/${encodeURIComponent(clean)}`);
      const data = await res.json();

      if (!res.ok) {
        setError(res.status === 404
          ? 'El IMEI ingresado no se encuentra registrado en el sistema'
          : data.error || 'Error al consultar el IMEI');
      } else {
        setDevice(data.device);
      }
    } catch {
      setError('No se pudo conectar con el servidor. Intente más tarde.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') validate();
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <img
          src="/xiaomi-logo.png"
          alt="Xiaomi"
          style={{ width: '72px', height: '72px', borderRadius: '16px', marginBottom: '10px' }}
        />
        <div style={{ ...styles.logo, marginBottom: '4px' }}>Xiaomi Bolivia</div>
        <div style={styles.subtitle}>Verificación de garantía del dispositivo</div>

        <div style={{ position: 'relative', width: '100%' }}>
          <input
          style={{ ...styles.input, paddingRight: '48px' }}
          type="text"
                    placeholder="Ingrese el IMEI o SN (15 caracteres)"
          value={imei}
          maxLength={15}
          onChange={(e) => {
            setImei(e.target.value.toUpperCase().replace(/[^0-9A-Z/]/g, ''));
            setError('');
            setDevice(null);
          }}
          onKeyDown={handleKeyDown}
          onFocus={(e) => (e.target.style.borderColor = '#ff6900')}
          onBlur={(e) => (e.target.style.borderColor = '#e0e0e0')}
        />
          <button
            type="button"
            title="Escanear código de barras"
            onClick={() => { setScanning(true); setError(''); setDevice(null); }}
            style={{
              position: 'absolute',
              right: '6px',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '6px',
              display: 'flex',
              alignItems: 'center',
              color: '#555',
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 7V5a2 2 0 0 1 2-2h2" />
              <path d="M17 3h2a2 2 0 0 1 2 2v2" />
              <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
              <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
              <line x1="7" y1="8" x2="7" y2="16" />
              <line x1="10" y1="8" x2="10" y2="16" />
              <line x1="13" y1="8" x2="13" y2="16" />
              <line x1="16" y1="8" x2="16" y2="16" />
            </svg>
          </button>
        </div>

        {imei.length > 0 && imei.length < 15 && (
          <div style={{ marginTop: '8px', fontSize: '13px', color: '#ff6900', fontWeight: 500, textAlign: 'left', paddingLeft: '4px' }}>
            Faltan {15 - imei.length} caracteres
          </div>
        )}

        <button
          style={{ ...styles.button, opacity: loading ? 0.7 : 1 }}
          onClick={validate}
          disabled={loading}
        >
          {loading ? 'Validando...' : 'Validar'}
        </button>

        {error && <div style={styles.error}>{error}</div>}

        {device && (
          <div>
            <div style={styles.warrantyBadge}>
              ✓ Con Garantía en Bolivia
            </div>
            <table style={styles.table}>
              <tbody>
                <Row label="Distribuidor" value={device.distributor_name} />
                <Row label="IMEI / SN" value={device.imei_1} />
                <Row label="Modelo" value={device.model_name} />
                <Row label="RAM" value={device.ram} />
                <Row label="Almacenamiento" value={device.rom} />
                <Row label="Color" value={device.color_eng} />
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div style={{
        marginTop: '16px',
        maxWidth: '480px',
        width: '100%',
        textAlign: 'center',
        color: '#888',
        fontSize: '13px',
        lineHeight: '1.6',
      }}>
        <strong style={{ color: '#666' }}>Nota:</strong> Si es un Smartphone coloca el IMEI 1.
        <br />
        Si es una Tablet coloca el número de serie (SN).
      </div>

      <div style={{ marginTop: '28px', maxWidth: '480px', width: '100%' }}>
        <h2 style={{ textAlign: 'center', color: '#333', fontSize: '20px', marginBottom: '14px' }}>Ubicaciones</h2>
        {Object.entries(SERVICE_CENTERS).map(([name, centers]) => (
          <div
            key={name}
            style={{
              background: '#fff',
              borderRadius: '12px',
              boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
              marginBottom: '10px',
              overflow: 'hidden',
            }}
          >
            <button
              type="button"
              onClick={() => setOpenCenter(openCenter === name ? null : name)}
              style={{
                width: '100%',
                padding: '14px 18px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '15px',
                fontWeight: 600,
                color: '#333',
                textAlign: 'left',
              }}
            >
              <span>Servicios Técnicos - {name}</span>
              <span style={{
                color: '#ff6900',
                fontSize: '18px',
                transform: openCenter === name ? 'rotate(180deg)' : 'none',
                transition: 'transform 0.2s',
              }}>
                ▾
              </span>
            </button>
            {openCenter === name && (
              <div style={{ padding: '0 18px 16px' }}>
                {centers.length === 0 && (
                  <p style={{ color: '#999', fontSize: '13px' }}>Información próximamente disponible.</p>
                )}
                {centers.map((c) => (
                  <div
                    key={c.city}
                    style={{
                      borderTop: '1px solid #f0f0f0',
                      padding: '12px 0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, color: '#ff6900', fontSize: '14px', marginBottom: '4px' }}>
                        {c.city}
                      </div>
                      <div style={{ color: '#555', fontSize: '13px', lineHeight: '1.5' }}>
                        {c.address}
                      </div>
                      <WhatsAppPhone phone={c.phone} />
                    </div>
                    {c.mapUrl && (
                      <a
                        href={c.mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Ver en Google Maps"
                        style={{
                          flexShrink: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '40px',
                          height: '40px',
                          borderRadius: '10px',
                          background: '#fff3e0',
                          color: '#ff6900',
                        }}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                          <circle cx="12" cy="10" r="3" />
                        </svg>
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {scanning && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
          onClick={() => setScanning(false)}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '14px',
              padding: '20px',
              maxWidth: '520px',
              width: '100%',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <strong style={{ fontSize: '16px' }}>Escanear IMEI o SN</strong>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setScanning(false)}
                  style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#888' }}
                >
                  ✕
                </button>
              </div>
            </div>
            <p style={{ color: '#666', fontSize: '13px', marginBottom: '10px' }}>
              Apunta la cámara al código de barras
            </p>
            <div style={{ position: 'relative', width: '100%' }}>
              <div id="warranty-barcode-scanner" style={{ width: '100%', overflow: 'hidden', borderRadius: '10px' }}></div>
              {torchSupported && (
                <button
                  type="button"
                  title={torchOn ? 'Apagar flash' : 'Encender flash'}
                  onClick={toggleTorch}
                  style={{
                    position: 'absolute',
                    top: '10px',
                    right: '10px',
                    zIndex: 10,
                    background: torchOn ? 'rgba(255,105,0,0.9)' : 'rgba(0,0,0,0.5)',
                    border: torchOn ? '2px solid #fff' : '2px solid rgba(255,255,255,0.6)',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    padding: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    color: '#fff',
                  }}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill={torchOn ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 6c0 2-2 2-2 4v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10c0-2-2-2-2-4V2h12z" />
                    <line x1="6" y1="6" x2="18" y2="6" />
                    <line x1="12" y1="12" x2="12" y2="12" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
