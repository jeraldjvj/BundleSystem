import io

p = 'src/components/CapaDetail.jsx'
c = io.open(p, encoding='utf-8').read()

# 1. Funcion para exportar todos los datos crudos (antes de openEditForm, junto a la otra)
old = "  const openEditForm = (row) => {"
new = '''  const exportRawData = () => {
    const headers = ['Usuario', 'Tienda', 'Store Code', 'Ciudad', 'Marca', 'Modelo', 'Cantidad de Ventas', 'Semana', 'Año', 'Fecha'];
    const rows = records.map(r => {
      const d = new Date(r.date);
      const pd = n => String(n).padStart(2, '0');
      const fecha = isNaN(d) ? String(r.date).slice(0, 10) : `${d.getFullYear()}-${pd(d.getMonth() + 1)}-${pd(d.getDate())}`;
      return [
        r.userName || '',
        r.storeName || '',
        r.storeCode || '',
        r.city || '',
        r.brandName || '',
        r.brandModelName || '',
        r.qtySales,
        r.week,
        r.year || '',
        fecha,
      ];
    });
    const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    ws['!cols'] = headers.map((_, i) => ({ wch: i === 5 ? 28 : i < 2 ? 26 : 14 }));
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
    XLSX.utils.book_append_sheet(wb, ws, 'Datos de CAPA');
    const now = new Date();
    const pd = n => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}-${pd(now.getMonth() + 1)}-${pd(now.getDate())}_${pd(now.getHours())}-${pd(now.getMinutes())}-${pd(now.getSeconds())}`;
    XLSX.writeFile(wb, `datos_capa_${stamp}.xlsx`);
  };

  const openEditForm = (row) => {'''
assert old in c, 'raw function'
c = c.replace(old, new, 1)

# 2. Estilo de botones igual al de Detalle de Ventas + nuevo boton
old = """        <button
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
        </button>"""
new = """        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          {[
            { label: 'Exportar datos de CAPA', action: exportRawData, title: 'Exportar todos los registros de capa_database' },
            { label: 'Exportar CAPA por Tienda', action: exportByStore, title: 'Exportar totales por tienda y marca' },
          ].map(btn => (
            <button
              key={btn.label}
              onClick={btn.action}
              disabled={records.length === 0}
              title={btn.title}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.55rem 1.1rem', borderRadius: '10px', cursor: records.length === 0 ? 'not-allowed' : 'pointer',
                fontSize: '0.85rem', fontWeight: 600, backgroundColor: '#eef2fb', color: '#2d3f6e', border: '1px solid #c7d3f0'
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              {btn.label}
            </button>
          ))}
        </div>"""
assert old in c, 'buttons'
c = c.replace(old, new, 1)

io.open(p, 'w', encoding='utf-8', newline='\n').write(c)
print('ok')
