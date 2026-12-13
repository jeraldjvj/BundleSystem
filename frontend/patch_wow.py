import io

path = 'src/components/CapaReport.jsx'
content = io.open(path, encoding='utf-8').read()

# 1. Estado para WoW
old = """  const modeOf = (city) => modes[city] || 'qty';
  const toggleMode = (city, mode) => setModes(prev => ({ ...prev, [city]: mode }));"""
new = """  const modeOf = (city) => modes[city] || 'qty';
  const toggleMode = (city, mode) => setModes(prev => ({ ...prev, [city]: mode }));
  const [wowOpen, setWowOpen] = useState(false);
  const [prevRows, setPrevRows] = useState(null);

  const toggleWow = async () => {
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
assert old in content, 'anchor1'
content = content.replace(old, new, 1)

# 2. Helper de sumas y memo de semana anterior
old = """  const generalByBrand = useMemo(() => {
    const sums = {};
    let grand = 0;
    rows.forEach(r => {
      Object.entries(r.brands || {}).forEach(([b, qty]) => {
        const key = b.toLowerCase();
        sums[key] = (sums[key] || 0) + qty;
        grand += qty;
      });
    });
    return { sums, grand };
  }, [rows]);"""
new = """  const sumByBrand = (list) => {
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
  };

  const generalByBrand = useMemo(() => sumByBrand(rows), [rows]);
  const prevByBrand = useMemo(() => sumByBrand(prevRows || []), [prevRows]);"""
assert old in content, 'anchor2'
content = content.replace(old, new, 1)

# 3. Boton WoW en el encabezado del resumen
old = """              <div style={{ display: 'flex', borderRadius: '999px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.35)' }}>
                {[{ key: 'qty', label: 'QTY' }, { key: 'share', label: 'Share %' }].map(opt => (
                  <button
                    key={opt.key}
                    onClick={() => toggleMode('__general__', opt.key)}
                    style={{
                      padding: '0.25rem 0.8rem', border: 'none', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700,
                      backgroundColor: modeOf('__general__') === opt.key ? 'white' : 'transparent',
                      color: modeOf('__general__') === opt.key ? '#2d3f6e' : 'rgba(255,255,255,0.85)'
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ overflowX: 'auto' }}>"""
new = """              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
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
                </button>
                <div style={{ display: 'flex', borderRadius: '999px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.35)' }}>
                  {[{ key: 'qty', label: 'QTY' }, { key: 'share', label: 'Share %' }].map(opt => (
                    <button
                      key={opt.key}
                      onClick={() => toggleMode('__general__', opt.key)}
                      style={{
                        padding: '0.25rem 0.8rem', border: 'none', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700,
                        backgroundColor: modeOf('__general__') === opt.key ? 'white' : 'transparent',
                        color: modeOf('__general__') === opt.key ? '#2d3f6e' : 'rgba(255,255,255,0.85)'
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div style={{ overflowX: 'auto' }}>"""
assert old in content, 'anchor3'
content = content.replace(old, new, 1)

# 4. Filas W48 y WoW en el tbody del resumen
old = """                      )}
                    </td>
                  </tr>
                </tbody>"""
new = """                      )}
                    </td>
                  </tr>
                  {wowOpen && (
                    <tr>
                      <td style={{ padding: '0.6rem 1rem', borderTop: '1px solid #f0f0f0' }}>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#666' }}>Semana W{weekInfo.week - 1 >= 1 ? weekInfo.week - 1 : 53}</div>
                      </td>
                      {columns.map(key => {
                        const qty = prevByBrand.sums[key] || 0;
                        const isShare = modeOf('__general__') === 'share';
                        const pctShare = prevByBrand.grand > 0 ? (qty / prevByBrand.grand) * 100 : 0;
                        const hasValue = isShare ? pctShare > 0 : qty > 0;
                        return (
                          <td key={key} style={{ padding: '0.6rem 0.5rem', textAlign: 'center', fontSize: '0.85rem', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #f0f0f0', color: hasValue ? '#666' : '#ccc', fontWeight: hasValue ? 600 : 400, minWidth: '52px' }}>
                            {hasValue ? (isShare ? pctShare.toFixed(1) + '%' : qty) : '—'}
                          </td>
                        );
                      })}
                      <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #f0f0f0' }}>
                        {modeOf('__general__') === 'share' ? (
                          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: prevByBrand.grand > 0 ? '#666' : '#bbb' }}>
                            {prevByBrand.grand > 0 ? '100%' : '—'}
                          </span>
                        ) : (
                          <span style={{
                            display: 'inline-block', minWidth: '2.2rem', padding: '0.25rem 0.55rem', borderRadius: '999px',
                            backgroundColor: prevByBrand.grand > 0 ? '#8a93ad' : '#e9e9e9', color: prevByBrand.grand > 0 ? 'white' : '#999',
                            fontSize: '0.85rem', fontWeight: 700
                          }}>
                            {prevByBrand.grand}
                          </span>
                        )}
                      </td>
                    </tr>
                  )}
                  {wowOpen && (
                    <tr style={{ backgroundColor: '#f4f6fb' }}>
                      <td style={{ padding: '0.6rem 1rem', borderTop: '1px solid #e8ecf5' }}>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1a2340' }}>WoW</div>
                      </td>
                      {columns.map(key => {
                        const cur = generalByBrand.sums[key] || 0;
                        const prev = prevByBrand.sums[key] || 0;
                        const isShare = modeOf('__general__') === 'share';
                        const curPct = generalByBrand.grand > 0 ? (cur / generalByBrand.grand) * 100 : 0;
                        const prevPct = prevByBrand.grand > 0 ? (prev / prevByBrand.grand) * 100 : 0;
                        const diff = isShare ? curPct - prevPct : cur - prev;
                        if (diff === 0) {
                          return (
                            <td key={key} style={{ padding: '0.6rem 0.5rem', textAlign: 'center', fontSize: '0.82rem', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5', color: '#bbb', minWidth: '52px' }}>
                              —
                            </td>
                          );
                        }
                        const positive = diff > 0;
                        return (
                          <td key={key} style={{ padding: '0.6rem 0.5rem', textAlign: 'center', fontSize: '0.82rem', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5', fontWeight: 700, color: positive ? '#16a34a' : '#dc3545', minWidth: '52px' }}>
                            {positive ? '+ ' : '- '}{isShare ? Math.abs(diff).toFixed(1) + 'pp' : Math.abs(diff)}
                          </td>
                        );
                      })}
                      <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5' }}>
                        {(() => {
                          const isShare = modeOf('__general__') === 'share';
                          if (isShare) {
                            return <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#bbb' }}>—</span>;
                          }
                          const diff = generalByBrand.grand - prevByBrand.grand;
                          if (diff === 0) {
                            return <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#bbb' }}>—</span>;
                          }
                          const positive = diff > 0;
                          return (
                            <span style={{
                              display: 'inline-block', minWidth: '2.2rem', padding: '0.25rem 0.55rem', borderRadius: '999px',
                              backgroundColor: positive ? '#16a34a' : '#dc3545', color: 'white', fontSize: '0.82rem', fontWeight: 700
                            }}>
                              {positive ? '+' : ''}{diff}
                            </span>
                          );
                        })()}
                      </td>
                    </tr>
                  )}
                </tbody>"""
assert old in content, 'anchor4'
content = content.replace(old, new, 1)

io.open(path, 'w', encoding='utf-8', newline='\n').write(content)
print('ok')
