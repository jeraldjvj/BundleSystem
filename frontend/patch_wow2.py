import io

path = 'src/components/CapaReport.jsx'
content = io.open(path, encoding='utf-8').read()

# 1. Cambiar pp por % en la fila WoW del resumen
old = "{positive ? '+ ' : '- '}{isShare ? Math.abs(diff).toFixed(1) + 'pp' : Math.abs(diff)}"
new = "{positive ? '+ ' : '- '}{isShare ? Math.abs(diff).toFixed(1) + '%' : Math.abs(diff)}"
assert old in content, 'pp anchor'
content = content.replace(old, new, 1)

# 2. Refactor: ensurePrevRows reutilizable + estado de WoW por ciudad
old = """  const toggleWow = async () => {
    const next = !wowOpen;
    setWowOpen(next);
    if (next && prevRows === null) {
      try {
        const prevWeek = weekInfo.week - 1 >= 1 ? weekInfo.week - 1 : 53;
        const res = await capaDatabaseService.getCapaReport(prevWeek);
        setPrevRows(res.data);
      } catch (err) {
        setPrevRows([]);
      }
    }
  };"""
new = """  const ensurePrevRows = async () => {
    if (prevRows !== null) return;
    try {
      const prevWeek = weekInfo.week - 1 >= 1 ? weekInfo.week - 1 : 53;
      const res = await capaDatabaseService.getCapaReport(prevWeek);
      setPrevRows(res.data);
    } catch (err) {
      setPrevRows([]);
    }
  };

  const toggleWow = async () => {
    const next = !wowOpen;
    setWowOpen(next);
    if (next) await ensurePrevRows();
  };

  const [wowCities, setWowCities] = useState({});
  const toggleWowCity = async (city) => {
    const next = !wowCities[city];
    setWowCities(prev => ({ ...prev, [city]: next }));
    if (next) await ensurePrevRows();
  };"""
assert old in content, 'toggleWow anchor'
content = content.replace(old, new, 1)

# 3. Boton WoW en el encabezado de cada ciudad
old = """                <div style={{ display: 'flex', borderRadius: '999px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.35)' }}>
                  {[{ key: 'qty', label: 'QTY' }, { key: 'share', label: 'Share %' }].map(opt => (
                    <button
                      key={opt.key}
                      onClick={() => toggleMode(city, opt.key)}"""
new = """                <button
                  onClick={() => toggleWowCity(city)}
                  style={{
                    padding: '0.25rem 0.8rem', border: '1px solid rgba(255,255,255,0.35)', borderRadius: '999px', cursor: 'pointer',
                    fontSize: '0.75rem', fontWeight: 700,
                    backgroundColor: wowCities[city] ? '#e8a020' : 'transparent',
                    color: 'white'
                  }}
                >
                  WoW
                </button>
                <div style={{ display: 'flex', borderRadius: '999px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.35)' }}>
                  {[{ key: 'qty', label: 'QTY' }, { key: 'share', label: 'Share %' }].map(opt => (
                    <button
                      key={opt.key}
                      onClick={() => toggleMode(city, opt.key}"""
assert old in content, 'city header anchor'
# fix typo in replacement before applying
new = new.replace("toggleMode(city, opt.key}", "toggleMode(city, opt.key)")
content = content.replace(old, new, 1)

open(path, 'w', encoding='utf-8', newline='\n').write(content)
print('part1 ok')
