import io

p = 'src/components/CapaReport.jsx'
c = io.open(p, encoding='utf-8').read()

# 1. Resumen: ocultar filas normales y WoW cuando by level esta activo; mostrar filas de nivel
old = """                <tbody>
                  <tr>
                    <td style={{ padding: '0.6rem 1rem', borderTop: '1px solid #f0f0f0' }}>
                      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1a2340' }}>Semana W{weekInfo.week}</div>
                    </td>"""
new = """                <tbody>
                  {isLevelView('__general__') && renderLevelRows(rows, '__general__')}
                  {!isLevelView('__general__') && (
                  <tr>
                    <td style={{ padding: '0.6rem 1rem', borderTop: '1px solid #f0f0f0' }}>
                      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1a2340' }}>Semana W{weekInfo.week}</div>
                    </td>"""
assert old in c, 'resumen tbody'
c = c.replace(old, new, 1)

# Cerrar el fragmento de la fila W49 del resumen: su </tr> esta justo antes del primer {wowOpen &&
old = """                    </td>
                  </tr>
                  {wowOpen && (
                    <tr>
                      <td style={{ padding: '0.6rem 1rem', borderTop: '1px solid #f0f0f0' }}>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#666' }}>Semana W{weekInfo.week - 1 >= 1 ? weekInfo.week - 1 : 53}</div>
                      </td>"""
new = """                    </td>
                  </tr>
                  )}
                  {wowOpen && !isLevelView('__general__') && (
                    <tr>
                      <td style={{ padding: '0.6rem 1rem', borderTop: '1px solid #f0f0f0' }}>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#666' }}>Semana W{weekInfo.week - 1 >= 1 ? weekInfo.week - 1 : 53}</div>
                      </td>"""
assert old in c, 'close w49'
c = c.replace(old, new, 1)

# Segunda fila wow del resumen (diff)
old = """                  {wowOpen && (
                    <tr style={{ backgroundColor: '#f4f6fb' }}>
                      <td style={{ padding: '0.6rem 1rem', borderTop: '1px solid #e8ecf5' }}>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1a2340' }}>WoW</div>
                      </td>"""
new = """                  {wowOpen && !isLevelView('__general__') && (
                    <tr style={{ backgroundColor: '#f4f6fb' }}>
                      <td style={{ padding: '0.6rem 1rem', borderTop: '1px solid #e8ecf5' }}>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1a2340' }}>WoW</div>
                      </td>"""
assert old in c, 'wow diff'
c = c.replace(old, new, 1)

# 2. Encabezado primera columna del resumen
old = """                    <th style={{ padding: '0.6rem 1rem', textAlign: 'left', fontSize: '0.75rem', color: '#666', fontWeight: 700, minWidth: '180px' }}>
                      Semana
                    </th>"""
new = """                    <th style={{ padding: '0.6rem 1rem', textAlign: 'left', fontSize: '0.75rem', color: '#666', fontWeight: 700, minWidth: '180px' }}>
                      {isLevelView('__general__') ? 'Level' : 'Semana'}
                    </th>"""
assert old in c, 'th resumen'
c = c.replace(old, new, 1)

# 3. Encabezado primera columna de ciudad
old = "                      {wowCities[city] ? 'Semana' : 'Tienda'}"
new = "                      {isLevelView(city) ? 'Level' : wowCities[city] ? 'Semana' : 'Tienda'}"
assert old in c, 'th city'
c = c.replace(old, new, 1)

# 4. Ciudad: ocultar filas de tiendas en vista nivel y mostrar filas de nivel
old = "                  {!wowCities[city] && stores.map((st, idx) => ("
new = "                  {isLevelView(city) && renderLevelRows(stores, city)}\n                  {!wowCities[city] && !isLevelView(city) && stores.map((st, idx) => ("
assert old in c, 'city rows'
c = c.replace(old, new, 1)

# 5. Ciudad: ocultar filas WoW en vista nivel
old = "                  {wowCities[city] && (() => {"
new = "                  {wowCities[city] && !isLevelView(city) && (() => {"
assert old in c, 'city wow'
c = c.replace(old, new, 1)

io.open(p, 'w', encoding='utf-8', newline='\n').write(c)
print('ok')
