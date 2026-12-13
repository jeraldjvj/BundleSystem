import io

p = 'src/components/CapaDetail.jsx'
c = io.open(p, encoding='utf-8').read()

# 1. Estado de filtros
old = "  const [currentPage, setCurrentPage] = useState(1);"
new = "  const [currentPage, setCurrentPage] = useState(1);\n  const [filters, setFilters] = useState({});\n  const [activeFilter, setActiveFilter] = useState(null);"
assert old in c, 'state'
c = c.replace(old, new, 1)

# 2. Filtrado antes de la paginacion (revisar como esta la paginacion)
old = "  const pageRows = records.slice(startIdx, startIdx + ROWS_PER_PAGE);"
assert old in c, 'pagination'
new = """  const FILTER_COLS = [
    { key: 'usuario', label: 'Usuario', value: r => r.userName },
    { key: 'tienda', label: 'Tienda', value: r => `${r.storeName || ''} ${r.storeCode || ''}` },
    { key: 'marca', label: 'Marca', value: r => r.brandName },
    { key: 'modelo', label: 'Modelo', value: r => r.brandModelName },
    { key: 'cantidad', label: 'Cantidad de Ventas', value: r => r.qtySales },
    { key: 'semana', label: 'Semana', value: r => r.week },
    { key: 'fecha', label: 'Fecha', value: r => formatDate(r.date) },
  ];

  const filteredRecords = records.filter(r =>
    FILTER_COLS.every(col => {
      const f = (filters[col.key] || '').toLowerCase();
      if (!f) return true;
      return String(col.value(r) ?? '').toLowerCase().includes(f);
    })
  );

  const pageRows = filteredRecords.slice(startIdx, startIdx + ROWS_PER_PAGE);"""
c = c.replace(old, new, 1)

io.open(p, 'w', encoding='utf-8', newline='\n').write(c)
print('part1 ok')
