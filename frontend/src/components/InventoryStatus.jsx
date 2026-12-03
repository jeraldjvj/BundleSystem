import { useState, useEffect } from 'react';
import { reportService, API_BASE } from '../services/api';

function firstAndLast(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] || '';
  return `${parts[0]} ${parts[1]}`;
}

function Avatar({ member }) {
  const photoUrl = member.profilePicture
    ? (member.profilePicture.startsWith('http') ? member.profilePicture : `${API_BASE}/uploads/${member.profilePicture}`)
    : null;
  const initials = ((member.firstName?.charAt(0) || '') + (member.lastName?.charAt(0) || '')).toUpperCase() || 'U';
  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={member.firstName}
        style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #dee2e6', display: 'inline-block' }}
      />
    );
  }
  return (
    <div style={{
      width: '42px', height: '42px', borderRadius: '50%', margin: '0 auto',
      background: 'linear-gradient(135deg, #5470c6, #2d3f6e)', color: 'white',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontWeight: 'bold', fontSize: '0.95rem', border: '2px solid #dee2e6'
    }}>
      {initials}
    </div>
  );
}

function InventoryStatus() {
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const response = await reportService.getInventoryStatus();
        setCities(response.data);
      } catch (err) {
        setError('Error al cargar el estatus de inventario: ' + err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <div style={{ textAlign: 'center', padding: '2rem' }}>Cargando...</div>;
  if (error) return <div style={{ padding: '0.85rem 1.25rem', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '4px' }}>{error}</div>;

  const thStyle = { padding: '0.9rem 1.25rem', textAlign: 'left', fontWeight: 'bold', color: '#495057', fontSize: '0.85rem' };
  const thCenter = { ...thStyle, textAlign: 'center' };

  return (
    <div style={{ padding: '1rem', width: '100%', boxSizing: 'border-box' }}>
      <div style={{ marginBottom: '1.5rem', marginTop: '10px' }}>
        <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Estatus de Inventario</h2>
        <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>Bandeos asignados y entregados por usuario, agrupados por ciudad</p>
      </div>

      {cities.length === 0 && (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#666', background: 'white', borderRadius: '12px' }}>
          No hay datos de inventario disponibles
        </div>
      )}

      {cities.map(({ city, members }) => {
        const cityTotals = members.reduce((acc, m) => ({
          assigned: acc.assigned + m.assigned,
          delivered: acc.delivered + m.delivered,
          total: acc.total + m.total,
        }), { assigned: 0, delivered: 0, total: 0 });

        return (
          <div key={city} style={{ marginBottom: '2rem', background: 'white', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.25rem', background: 'linear-gradient(135deg, #5470c6, #2d3f6e)', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{city}</h3>
              <span style={{ fontSize: '0.85rem', opacity: 0.9 }}>
                Total ciudad: {cityTotals.assigned} asignados · {cityTotals.delivered} entregados · {cityTotals.total} total
              </span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8f9fb', borderBottom: '2px solid #e9ecef' }}>
                    <th style={thCenter}>Foto</th>
                    <th style={thStyle}>Nombre</th>
                    <th style={thCenter}>Bandeos Asignados</th>
                    <th style={thCenter}>Bandeos Entregados</th>
                    <th style={thCenter}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map(m => {
                    const isManager = m.levelUser === 'City Manager';
                    const displayName = firstAndLast(`${m.firstName} ${m.lastName}`);
                    return (
                      <tr key={m.userId} style={{ borderBottom: '1px solid #f0f0f0', backgroundColor: isManager ? '#f0f4ff' : 'transparent' }}
                        onMouseEnter={(e) => { if (!isManager) e.currentTarget.style.backgroundColor = '#f8f9fb'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = isManager ? '#f0f4ff' : 'transparent'; }}>
                        <td style={{ padding: '0.6rem 1.25rem', textAlign: 'center' }}>
                          <Avatar member={m} />
                        </td>
                        <td style={{ padding: '0.6rem 1.25rem', color: '#333', fontWeight: isManager ? 600 : 400 }}>
                          {displayName}
                          {isManager && <span style={{ color: '#5470c6', fontWeight: 500 }}> (Warehouse)</span>}
                        </td>
                        <td style={{ padding: '0.6rem 1.25rem', textAlign: 'center', color: '#333' }}>{m.assigned}</td>
                        <td style={{ padding: '0.6rem 1.25rem', textAlign: 'center', color: '#333' }}>{m.delivered}</td>
                        <td style={{ padding: '0.6rem 1.25rem', textAlign: 'center', color: '#1a2340', fontWeight: 600 }}>{m.total}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default InventoryStatus;
