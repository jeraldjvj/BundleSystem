import { useState } from 'react';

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
        <div style={styles.logo}>Xiaomi Bolivia</div>
        <div style={styles.subtitle}>Verificación de garantía del dispositivo</div>

        <input
          style={styles.input}
          type="text"
                    placeholder="Ingrese el IMEI 1 (15 dígitos)"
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
    </div>
  );
}

export default App;
