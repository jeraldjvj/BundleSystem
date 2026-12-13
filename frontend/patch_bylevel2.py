import io

p = 'src/components/CapaReport.jsx'
c = io.open(p, encoding='utf-8').read()

# 1. Revertir columnas a marcas siempre
c = c.replace("{colsFor('__general__').map(key => {", '{columns.map(key => {')
c = c.replace('{colsFor(city).map(key => {', '{columns.map(key => {')

# 2. Helper matrixOf y renderLevelRows (despues de brandQty)
old = """  const brandQty = (st, key) => {
    const entry = Object.entries(st.brands || {}).find(([b]) => b.toLowerCase() === key);
    if (entry) return entry[1];
    const lvl = Object.entries(st.levels || {}).find(([l]) => l.toLowerCase() === key);
    return lvl ? lvl[1] : 0;
  };"""
new = """  const brandQty = (st, key) => {
    const entry = Object.entries(st.brands || {}).find(([b]) => b.toLowerCase() === key);
    if (entry) return entry[1];
    const lvl = Object.entries(st.levels || {}).find(([l]) => l.toLowerCase() === key);
    return lvl ? lvl[1] : 0;
  };

  // Matriz nivel -> marca -> cantidad, agregada de una lista de tiendas
  const matrixOf = (list) => {
    const m = {};
    (list || []).forEach(r => {
      Object.entries(r.brandLevels || {}).forEach(([brand, lvls]) => {
        Object.entries(lvls).forEach(([lvl, qty]) => {
          const lk = lvl.toLowerCase();
          const bk = brand.toLowerCase();
          if (!m[lk]) m[lk] = {};
          m[lk][bk] = (m[lk][bk] || 0) + qty;
        });
      });
    });
    return m;
  };

  // Filas por nivel: una fila por categoria de Level + fila Total, columnas = marcas
  const renderLevelRows = (list, tkey) => {
    const m = matrixOf(list);
    const isShare = modeOf(tkey) === 'share';
    let grand = 0;
    const brandTotals = {};
    const levelTotals = {};
    Object.entries(m).forEach(([lk, brands]) => {
      Object.entries(brands).forEach(([bk, qty]) => {
        grand += qty;
        brandTotals[bk] = (brandTotals[bk] || 0) + qty;
        levelTotals[lk] = (levelTotals[lk] || 0) + qty;
      });
    });
    const cellVal = (qty) => {
      if (!qty) return { text: '—', empty: true };
      if (isShare) return { text: `${((qty / grand) * 100).toFixed(1)}%`, empty: false };
      return { text: qty, empty: false };
    };
    const cellTd = (qty, keyPrefix) => {
      const v = cellVal(qty);
      return (
        <td key={keyPrefix} style={{ padding: '0.6rem 0.5rem', textAlign: 'center', fontSize: '0.85rem', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #f0f0f0', color: v.empty ? '#ccc' : (isShare ? '#2d3f6e' : '#1a2340'), fontWeight: v.empty ? 400 : 600, minWidth: '52px' }}>
          {v.text}
        </td>
      );
    };
    const totalBadge = (value, dark) => (
      <span style={{
        display: 'inline-block', minWidth: '2.2rem', padding: '0.25rem 0.55rem', borderRadius: '999px',
        backgroundColor: value > 0 ? (dark ? '#2d3f6e' : '#2d3f6e') : '#e9e9e9', color: value > 0 ? 'white' : '#999',
        fontSize: '0.85rem', fontWeight: 700
      }}>
        {isShare ? (value > 0 ? `${((value / grand) * 100).toFixed(1)}%` : '—') : value}
      </span>
    );
    return (
      <>
        {LEVEL_COLS.map(lk => (
          <tr key={lk}>
            <td style={{ padding: '0.6rem 1rem', borderTop: '1px solid #f0f0f0' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1a2340' }}>{levelLabel(lk)}</div>
            </td>
            {columns.map(bk => cellTd((m[lk] || {})[bk] || 0, `${lk}-${bk}`))}
            <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #f0f0f0' }}>
              {totalBadge(levelTotals[lk] || 0)}
            </td>
          </tr>
        ))}
        <tr style={{ backgroundColor: '#f4f6fb' }}>
          <td style={{ padding: '0.6rem 1rem', borderTop: '1px solid #e8ecf5' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1a2340' }}>Total</div>
          </td>
          {columns.map(bk => {
            const v = brandTotals[bk] || 0;
            return (
              <td key={`total-${bk}`} style={{ padding: '0.6rem 0.5rem', textAlign: 'center', fontSize: '0.85rem', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5', fontWeight: 700, color: v > 0 ? '#1a2340' : '#ccc', minWidth: '52px' }}>
                {v > 0 ? (isShare ? `${((v / grand) * 100).toFixed(1)}%` : v) : '—'}
              </td>
            );
          })}
          <td style={{ padding: '0.6rem 0.5rem', textAlign: 'center', borderLeft: '1px solid #f0f0f0', borderTop: '1px solid #e8ecf5' }}>
            {isShare ? (
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: grand > 0 ? '#1a2340' : '#bbb' }}>{grand > 0 ? '100%' : '—'}</span>
            ) : (
              <span style={{
                display: 'inline-block', minWidth: '2.2rem', padding: '0.25rem 0.55rem', borderRadius: '999px',
                backgroundColor: grand > 0 ? '#2d3f6e' : '#e9e9e9', color: grand > 0 ? 'white' : '#999',
                fontSize: '0.85rem', fontWeight: 700
              }}>
                {grand}
              </span>
            )}
          </td>
        </tr>
      </>
    );
  };"""
assert old in c, 'helpers'
c = c.replace(old, new, 1)

io.open(p, 'w', encoding='utf-8', newline='\n').write(c)
print('part1 ok')
