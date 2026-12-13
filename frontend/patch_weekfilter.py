import io

path = 'src/components/CapaReport.jsx'
content = io.open(path, encoding='utf-8').read()

# 1. Agregar isoYear a getPreviousWeekInfo
old = """  const monday = new Date(target);
  const dow = monday.getDay() || 7;
  monday.setDate(monday.getDate() - (dow - 1));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return { week, monday, sunday };
}"""
new = """  const monday = new Date(target);
  const dow = monday.getDay() || 7;
  monday.setDate(monday.getDate() - (dow - 1));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const thursday = new Date(monday);
  thursday.setDate(monday.getDate() + 3);
  return { week, monday, sunday, isoYear: thursday.getFullYear() };
}

function weekInfoFromDate(date) {
  const d = new Date(date);
  const dow = d.getDay() || 7;
  const monday = new Date(d);
  monday.setDate(d.getDate() - (dow - 1));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const thursday = new Date(monday);
  thursday.setDate(monday.getDate() + 3);
  const isoYear = thursday.getFullYear();
  const du = new Date(Date.UTC(thursday.getFullYear(), thursday.getMonth(), thursday.getDate()));
  const dayNum = du.getUTCDay() || 7;
  du.setUTCDate(du.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(du.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((du - yearStart) / 86400000) + 1) / 7);
  return { week, isoYear, monday, sunday };
}"""
assert old in content, 'anchor1'
content = content.replace(old, new, 1)

# 2. weekInfo como estado + opciones de semana
old = """function CapaReport() {
  const weekInfo = useMemo(getPreviousWeekInfo, []);
  const [rows, setRows] = useState([]);"""
new = """function CapaReport() {
  const [weekInfo, setWeekInfo] = useState(() => getPreviousWeekInfo());
  const weekOptions = useMemo(() => {
    const base = getPreviousWeekInfo();
    const arr = [];
    for (let i = 0; i < 52; i++) {
      const d = new Date(base.monday);
      d.setDate(d.getDate() - 7 * i);
      arr.push(weekInfoFromDate(d));
    }
    return arr;
  }, []);
  const selectWeek = (key) => {
    const opt = weekOptions.find(o => `W${o.week}-${o.isoYear}` === key);
    if (!opt) return;
    setWeekInfo(opt);
    setWowOpen(false);
    setWowCities({});
    setPrevRows(null);
  };
  const [rows, setRows] = useState([]);"""
assert old in content, 'anchor2'
content = content.replace(old, new, 1)

# 3. useEffect que recarga al cambiar de semana
old = """    load();
  }, [weekInfo.week]);"""
new = """    load();
  }, [weekInfo]);"""
assert old in content, 'anchor3'
content = content.replace(old, new, 1)

# 4. Selector en la cabecera de la pagina
old = """      <div style={{ marginBottom: '1.5rem', marginTop: '10px' }}>
        <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Reporte de CAPA</h2>
        <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>
          Semana <strong>W{weekInfo.week}</strong> ({fmtDay(weekInfo.monday)} - {fmtDay(weekInfo.sunday)})
          {' · '}Cumplimiento general: <strong>{totals.pct}%</strong> ({totals.completed} de {totals.total} tiendas)
        </p>
      </div>"""
new = """      <div style={{ marginBottom: '1.5rem', marginTop: '10px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Reporte de CAPA</h2>
          <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>
            Semana <strong>W{weekInfo.week}</strong> ({fmtDay(weekInfo.monday)} - {fmtDay(weekInfo.sunday)})
            {' · '}Cumplimiento general: <strong>{totals.pct}%</strong> ({totals.completed} de {totals.total} tiendas)
          </p>
        </div>
        <select
          value={`W${weekInfo.week}-${weekInfo.isoYear}`}
          onChange={(e) => selectWeek(e.target.value)}
          style={{
            padding: '0.45rem 0.9rem', borderRadius: '999px', border: '1px solid #d5dbea',
            backgroundColor: 'white', color: '#2d3f6e', fontWeight: 700, fontSize: '0.85rem',
            cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', outline: 'none'
          }}
        >
          {weekOptions.map(o => (
            <option key={`W${o.week}-${o.isoYear}`} value={`W${o.week}-${o.isoYear}`}>
              {`W${o.week} - ${o.isoYear}`}
            </option>
          ))}
        </select>
      </div>"""
assert old in content, 'anchor4'
content = content.replace(old, new, 1)

io.open(path, 'w', encoding='utf-8', newline='\n').write(content)
print('ok')
