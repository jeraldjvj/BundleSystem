import io

p = 'src/components/CapaReport.jsx'
c = io.open(p, encoding='utf-8').read()

def replace_nth(content, old, new, n):
    idx = -1
    for _ in range(n):
        idx = content.find(old, idx + 1)
        assert idx != -1, f'occurrence {n} not found'
    return content[:idx] + new + content[idx + len(old):]

# 1. Estado y helpers by level (despues de toggleMode)
old = "  const toggleMode = (city, mode) => setModes(prev => ({ ...prev, [city]: mode }));"
new = """  const toggleMode = (city, mode) => setModes(prev => ({ ...prev, [city]: mode }));
  const [levelViews, setLevelViews] = useState({});
  const isLevelView = (tkey) => !!levelViews[tkey];
  const toggleLevelView = (tkey) => setLevelViews(prev => ({ ...prev, [tkey]: !prev[tkey] }));
  const LEVEL_COLS = LEVEL_ORDER.map(l => l.toLowerCase());
  const levelLabel = (key) => LEVEL_ORDER.find(l => l.toLowerCase() === key) || key;
  const colsFor = (tkey) => (isLevelView(tkey) ? LEVEL_COLS : columns);"""
assert old in c, 'state'
c = c.replace(old, new, 1)

# 2. sumByBrand incluye levels en sums (grand se cuenta una sola vez desde brands)
old = """  const sumByBrand = (list) => {
    const sums = {};
    let grand = 0;
    (list || []).forEach(r => {
      Object.entries(r.brands || {}).forEach(([b, qty]) => {
        const key = b.toLowerCase();
        sums[key] = (sums[key] || 0) + qty;
        grand += qty;
      });
    });
    return { sums, grand };
  };"""
new = """  const sumByBrand = (list) => {
    const sums = {};
    let grand = 0;
    (list || []).forEach(r => {
      Object.entries(r.brands || {}).forEach(([b, qty]) => {
        const key = b.toLowerCase();
        sums[key] = (sums[key] || 0) + qty;
        grand += qty;
      });
      Object.entries(r.levels || {}).forEach(([l, qty]) => {
        const key = l.toLowerCase();
        sums[key] = (sums[key] || 0) + qty;
      });
    });
    return { sums, grand };
  };"""
assert old in c, 'sumByBrand'
c = c.replace(old, new, 1)

# 3. brandQty cae a levels si no esta en brands (para filas de tiendas en vista by level)
old = """  const brandQty = (st, key) => {
    const entry = Object.entries(st.brands || {}).find(([b]) => b.toLowerCase() === key);
    return entry ? entry[1] : 0;
  };"""
new = """  const brandQty = (st, key) => {
    const entry = Object.entries(st.brands || {}).find(([b]) => b.toLowerCase() === key);
    if (entry) return entry[1];
    const lvl = Object.entries(st.levels || {}).find(([l]) => l.toLowerCase() === key);
    return lvl ? lvl[1] : 0;
  };"""
assert old in c, 'brandQty'
c = c.replace(old, new, 1)

# 4. agg() de las filas WoW de ciudad tambien suma levels
old = """                    const agg = (list) => {
                      const sums = {};
                      let grand = 0;
                      list.forEach(r => {
                        Object.entries(r.brands || {}).forEach(([b, qty]) => {
                          const key = b.toLowerCase();
                          sums[key] = (sums[key] || 0) + qty;
                          grand += qty;
                        });
                      });
                      return { sums, grand };
                    };"""
new = """                    const agg = (list) => {
                      const sums = {};
                      let grand = 0;
                      list.forEach(r => {
                        Object.entries(r.brands || {}).forEach(([b, qty]) => {
                          const key = b.toLowerCase();
                          sums[key] = (sums[key] || 0) + qty;
                          grand += qty;
                        });
                        Object.entries(r.levels || {}).forEach(([l, qty]) => {
                          const key = l.toLowerCase();
                          sums[key] = (sums[key] || 0) + qty;
                        });
                      });
                      return { sums, grand };
                    };"""
assert old in c, 'city agg'
c = c.replace(old, new, 1)

# 5. Boton "by level" a la izquierda de WoW - resumen general
old = """                <button
                  onClick={toggleWow}
                  style={{
                    padding: '0.25rem 0.8rem', border: '1px solid rgba(255,255,255,0.35)', borderRadius: '999px', cursor: 'pointer',
                    fontSize: '0.75rem', fontWeight: 700,
                    backgroundColor: wowOpen ? '#e8a020' : 'transparent',
                    color: 'white'
                  }}
                >
                  WoW
                </button>"""
new = """                <button
                  onClick={() => toggleLevelView('__general__')}
                  style={{
                    padding: '0.25rem 0.8rem', border: '1px solid rgba(255,255,255,0.35)', borderRadius: '999px', cursor: 'pointer',
                    fontSize: '0.75rem', fontWeight: 700,
                    backgroundColor: isLevelView('__general__') ? '#e8a020' : 'transparent',
                    color: 'white'
                  }}
                >
                  by level
                </button>
                <button
                  onClick={toggleWow}
                  style={{
                    padding: '0.25rem 0.8rem', border: '1px solid rgba(255,255,255,0.35)', borderRadius: '999px', cursor: 'pointer',
                    fontSize: '0.75rem', fontWeight: 700,
                    backgroundColor: wowOpen ? '#e8a020' : 'transparent',
                    color: 'white'
                  }}
                >
                  WoW
                </button>"""
assert old in c, 'btn resumen'
c = c.replace(old, new, 1)

# 6. Boton "by level" en ciudades
old = """                <button
                  onClick={() => toggleWowCity(city)}
                  style={{
                    padding: '0.25rem 0.8rem', border: '1px solid rgba(255,255,255,0.35)', borderRadius: '999px', cursor: 'pointer',
                    fontSize: '0.75rem', fontWeight: 700,
                    backgroundColor: wowCities[city] ? '#e8a020' : 'transparent',
                    color: 'white'
                  }}
                >
                  WoW
                </button>"""
new = """                <button
                  onClick={() => toggleLevelView(city)}
                  style={{
                    padding: '0.25rem 0.8rem', border: '1px solid rgba(255,255,255,0.35)', borderRadius: '999px', cursor: 'pointer',
                    fontSize: '0.75rem', fontWeight: 700,
                    backgroundColor: isLevelView(city) ? '#e8a020' : 'transparent',
                    color: 'white'
                  }}
                >
                  by level
                </button>
                <button
                  onClick={() => toggleWowCity(city)}
                  style={{
                    padding: '0.25rem 0.8rem', border: '1px solid rgba(255,255,255,0.35)', borderRadius: '999px', cursor: 'pointer',
                    fontSize: '0.75rem', fontWeight: 700,
                    backgroundColor: wowCities[city] ? '#e8a020' : 'transparent',
                    color: 'white'
                  }}
                >
                  WoW
                </button>"""
assert old in c, 'btn city'
c = c.replace(old, new, 1)

# 7. Encabezados de columnas: contenido segun nivel o marca (afecta ambas apariciones)
old = """                      return (
                        <th key={key} style={{ padding: '0.5rem 0.4rem', textAlign: 'center', borderLeft: '1px solid #e8ecf5', minWidth: '52px' }}>
                          {logo ? (
                            <img src={logo} alt={displayName(key)} title={displayName(key)}
                              style={{ height: '26px', maxWidth: '64px', objectFit: 'contain', display: 'block', margin: '0 auto' }} />
                          ) : (
                            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#444' }}>{displayName(key)}</span>
                          )}
                        </th>
                      );"""
new = """                      return (
                        <th key={key} style={{ padding: '0.5rem 0.4rem', textAlign: 'center', borderLeft: '1px solid #e8ecf5', minWidth: '52px' }}>
                          {LEVEL_COLS.includes(key) && !brandMeta[key] ? (
                            <span style={{ fontSize: '0.62rem', fontWeight: 700, color: '#444', display: 'block', lineHeight: 1.1 }}>{levelLabel(key)}</span>
                          ) : logo ? (
                            <img src={logo} alt={displayName(key)} title={displayName(key)}
                              style={{ height: '26px', maxWidth: '64px', objectFit: 'contain', display: 'block', margin: '0 auto' }} />
                          ) : (
                            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#444' }}>{displayName(key)}</span>
                          )}
                        </th>
                      );"""
count = c.count(old)
assert count == 2, f'thead count {count}'
c = c.replace(old, new)

# 8. Cambiar las columnas iteradas segun la vista: resumen usa colsFor('__general__'), ciudad colsFor(city)
# Ocurrencias actuales de "{columns.map(key => {": 1,2,3,4 resumen; 5,6,7,8 ciudad
for n in range(8, 4, -1):
    c = replace_nth(c, '{columns.map(key => {', '{colsFor(city).map(key => {', 5)
for n in range(4, 0, -1):
    c = replace_nth(c, '{columns.map(key => {', "{colsFor('__general__').map(key => {", 1)

io.open(p, 'w', encoding='utf-8', newline='\n').write(c)
print('ok')
