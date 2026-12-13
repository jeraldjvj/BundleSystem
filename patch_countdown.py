path = 'frontend/src/components/CapaWeeklyUpload.jsx'
s = open(path, encoding='utf-8').read()

# 1. Helpers de ventana de tiempo (domingo, lunes, martes)
s = s.replace('''const fmtDay = (d) => `${d.getDate()} ${MESES[d.getMonth()]}`;''',
'''// Ventana de llenado: solo domingo, lunes y martes.
// Devuelve si esta activa y la fecha limite (cierre o proxima apertura)
function getCapaWindow(now) {
  const day = now.getDay();
  const active = day === 0 || day === 1 || day === 2;
  const target = new Date(now);
  if (active) {
    target.setDate(now.getDate() + ((3 - day + 7) % 7)); // miercoles 00:00 = cierre
  } else {
    target.setDate(now.getDate() + ((7 - day) % 7)); // proximo domingo 00:00 = apertura
  }
  target.setHours(0, 0, 0, 0);
  return { active, target };
}

const fmtCountdown = (target) => {
  const ms = Math.max(0, target - new Date());
  const totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const sec = totalSec % 60;
  const p = (n) => String(n).padStart(2, '0');
  return `${d > 0 ? `${d}d ` : ''}${p(h)}:${p(m)}:${p(sec)}`;
};

const ClockSvg = ({ color = '#b8860b', size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
  </svg>
);

const fmtDay = (d) => `${d.getDate()} ${MESES[d.getMonth()]}`;''')

# 2. Estado del temporizador (junto a los demas hooks, antes del return de loading)
s = s.replace('''  const [badgeTop, setBadgeTop] = useState(30);
  const brandsStartRef = useRef(null);''',
'''  const [badgeTop, setBadgeTop] = useState(30);
  const [windowInfo, setWindowInfo] = useState(() => getCapaWindow(new Date()));
  const brandsStartRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => setWindowInfo(getCapaWindow(new Date())), 1000);
    return () => clearInterval(timer);
  }, []);''')

# 3. Return temprano cuando la ventana esta cerrada (despues del return de loading)
s = s.replace('''  if (loading) return <div style={{ textAlign: 'center', padding: '2rem', color: '#555' }}>Cargando...</div>;
''',
'''  if (loading) return <div style={{ textAlign: 'center', padding: '2rem', color: '#555' }}>Cargando...</div>;

  if (!windowInfo.active) {
    return (
      <div style={{ padding: '1rem', width: '100%', boxSizing: 'border-box', maxWidth: '900px' }}>
        <div style={{ marginBottom: '1.5rem', marginTop: '10px' }}>
          <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Subir CAPA Semanal</h2>
        </div>
        <div style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', padding: '2.5rem 1.5rem', textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}><ClockSvg color="#c0392b" size={42} /></div>
          <h3 style={{ margin: '0 0 0.5rem', color: '#1a2340' }}>Formulario no disponible</h3>
          <p style={{ margin: '0 0 1rem', color: '#666', fontSize: '0.9rem' }}>
            El llenado de CAPA se habilita unicamente los dias <strong>domingo, lunes y martes</strong>.
          </p>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.5rem 1rem', borderRadius: '999px', backgroundColor: '#fdecea', border: '1px solid #f0c5c0' }}>
            <ClockSvg color="#c0392b" />
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#c0392b', fontVariantNumeric: 'tabular-nums' }}>Abre en: {fmtCountdown(windowInfo.target)}</span>
          </div>
        </div>
      </div>
    );
  }
''')

# 4. Encabezado con temporizador a la derecha cuando esta activo
s = s.replace('''      <div style={{ marginBottom: '1.5rem', marginTop: '10px' }}>
        <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Subir CAPA Semanal</h2>
        <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>
          Semana a llenar: <strong>W{weekInfo.week}</strong> ({fmtDay(weekInfo.monday)} - {fmtDay(weekInfo.sunday)})
        </p>
      </div>''',
'''      <div style={{ marginBottom: '1.5rem', marginTop: '10px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Subir CAPA Semanal</h2>
          <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>
            Semana a llenar: <strong>W{weekInfo.week}</strong> ({fmtDay(weekInfo.monday)} - {fmtDay(weekInfo.sunday)})
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', padding: '0.5rem 0.95rem', borderRadius: '999px', backgroundColor: '#fff4e0', border: '1px solid #f0d9a8', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <ClockSvg />
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#8a6512', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>Tiempo restante: {fmtCountdown(windowInfo.target)}</span>
        </div>
      </div>''')

open(path, 'w', encoding='utf-8').write(s)
checks = ['getCapaWindow', 'fmtCountdown', 'Tiempo restante', 'Formulario no disponible', 'Abre en:']
for c in checks:
    print(c, '->', c in s)
