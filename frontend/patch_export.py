import io

p = 'src/components/CapaDetail.jsx'
c = io.open(p, encoding='utf-8').read()

# 1. Import de xlsx
old = "import { capaDatabaseService } from '../services/api';"
new = "import * as XLSX from 'xlsx-js-style';\nimport { capaDatabaseService } from '../services/api';"
assert old in c, 'import'
c = c.replace(old, new, 1)

# 2. Funcion de exportacion dentro del componente
old = "  const openEditForm = (row) => {"
new = '''  const EXPORT_BRANDS = ['Xiaomi', 'Honor', 'Samsung', 'Infinix', 'Tecno', 'ZTE', 'Motorola'];

  const exportByStore = () => {
    // Agrupar por tienda + semana + ano, sumando por marca
    const groups = new Map();
    const extraBrands = new Set();
    records.forEach(r => {
      const key = `${r.storeCode}|${r.week}|${r.year || ''}`;
      if (!groups.has(key)) {
        groups.set(key, {
          city: r.city || '',
          storeName: r.storeName || '',
          storeCode: r.storeCode || '',
          week: r.week,
          year: r.year || null,
          brands: {},
          total: 0,
        });
      }
      const g = groups.get(key);
      const bn = r.brandName || 'Sin marca';
      g.brands[bn] = (g.brands[bn] || 0) + (r.qtySales || 0);
      g.total += r.qtySales || 0;
      if (!EXPORT_BRANDS.some(b => b.toLowerCase() === bn.toLowerCase())) extraBrands.add(bn);
    });

    const findBrand = (brands, name) => {
      const entry = Object.entries(brands).find(([b]) => b.toLowerCase() === name.toLowerCase());
      return entry ? entry[1] : 0;
    };

    const extras = [...extraBrands].sort();
    const headers = ['Ciudad', 'Tienda', 'Store Code', 'Semana', ...EXPORT_BRANDS, ...extras, 'Total'];

    const rows = [...groups.values()]
      .sort((a, b) =>
        a.city.localeCompare(b.city) ||
        a.storeName.localeCompare(b.storeName) ||
        (b.year || 0) - (a.year || 0) ||
        b.week - a.week
      )
      .map(g => [
        g.city,
        g.storeName,
        g.storeCode,
        g.year ? `W${g.week} - ${g.year}` : `W${g.week}`,
        ...EXPORT_BRANDS.map(bn => findBrand(g.brands, bn)),
        ...extras.map(bn => findBrand(g.brands, bn)),
        g.total,
      ]);

    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    ws['!cols'] = headers.map((_, i) => ({ wch: i < 3 ? 24 : i === 3 ? 12 : 10 }));
    const headerStyle = {
      fill: { fgColor: { rgb: '2D3F6E' } },
      font: { color: { rgb: 'FFFFFF' }, bold: true, sz: 11 },
      alignment: { horizontal: 'center', vertical: 'center' }
    };
    headers.forEach((_, i) => {
      const cell = ws[XLSX.utils.encode_cell({ r: 0, c: i })];
      if (cell) cell.s = headerStyle;
    });
    ws['!rows'] = [{ hpt: 22 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'CAPA por Tienda');
    const now = new Date();
    const pd = n => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}-${pd(now.getMonth() + 1)}-${pd(now.getDate())}_${pd(now.getHours())}-${pd(now.getMinutes())}-${pd(now.getSeconds())}`;
    XLSX.writeFile(wb, `capa_por_tienda_${stamp}.xlsx`);
  };

  const openEditForm = (row) => {'''
assert old in c, 'function'
c = c.replace(old, new, 1)

# 3. Boton en la cabecera
old = """      <div style={{ marginBottom: '1.5rem', marginTop: '10px' }}>
        <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Detalle de CAPA</h2>
        <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>{records.length} registro(s)</p>
      </div>"""
new = """      <div style={{ marginBottom: '1.5rem', marginTop: '10px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Detalle de CAPA</h2>
          <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>{records.length} registro(s)</p>
        </div>
        <button
          onClick={exportByStore}
          disabled={records.length === 0}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.55rem 1.1rem', borderRadius: '10px', border: 'none', cursor: records.length === 0 ? 'not-allowed' : 'pointer',
            backgroundColor: records.length === 0 ? '#9aa5c0' : '#2d3f6e', color: 'white', fontWeight: 700, fontSize: '0.85rem',
            boxShadow: '0 2px 8px rgba(0,0,0,0.12)'
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          Exportar CAPA por Tienda
        </button>
      </div>"""
assert old in c, 'button'
c = c.replace(old, new, 1)

io.open(p, 'w', encoding='utf-8', newline='\n').write(c)
print('ok')
