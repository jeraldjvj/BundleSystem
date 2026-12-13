import io

p = 'src/components/CapaDetail.jsx'
c = io.open(p, encoding='utf-8').read()

# 1. Paginacion sobre filteredRecords
old = "  const totalPages = Math.max(1, Math.ceil(records.length / ROWS_PER_PAGE));"
new = "  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / ROWS_PER_PAGE));"
assert old in c, 'totalPages'
c = c.replace(old, new, 1)

old = "              ({startIdx + 1}-{Math.min(startIdx + ROWS_PER_PAGE, records.length)} de {records.length})"
new = "              ({filteredRecords.length === 0 ? 0 : startIdx + 1}-{Math.min(startIdx + ROWS_PER_PAGE, filteredRecords.length)} de {filteredRecords.length})"
assert old in c, 'range'
c = c.replace(old, new, 1)

# 2. Resetear pagina al cambiar filtros
old = "  useEffect(() => { load(); }, []);"
new = "  useEffect(() => { load(); }, []);\n  useEffect(() => { setCurrentPage(1); }, [filters]);"
assert old in c, 'reset'
c = c.replace(old, new, 1)

# 3. Contador con filtros
old = "          <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>{records.length} registro(s)</p>"
new = "          <p style={{ margin: '0.2rem 0 0', color: '#888', fontSize: '0.85rem' }}>{filteredRecords.length} de {records.length} registro(s)</p>"
assert old in c, 'count'
c = c.replace(old, new, 1)

# 4. Encabezados filtrables: insertar helpers antes del return del componente
old = "  if (loading) return <div style={{ textAlign: 'center', padding: '2rem', color: '#555' }}>Cargando...</div>;"
new = """  const filterInputStyle = { width: '100%', marginTop: '0.5rem', padding: '0.35rem 0.6rem', border: '1px solid #e0e0e0', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 'normal', boxSizing: 'border-box', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none' };

  const renderFilterableHeader = (col) => (
    <th key={col.key} style={{ ...thStyle, verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span>{col.label}</span>
        <button
          type="button"
          onClick={() => setActiveFilter(activeFilter === col.key ? null : col.key)}
          style={{ padding: '0.25rem', backgroundColor: 'transparent', border: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', color: filters[col.key] ? '#5470c6' : '#6c757d' }}
          title={`Buscar en ${col.label}`}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
        </button>
      </div>
      {activeFilter === col.key && (
        <input
          type="text"
          autoFocus
          placeholder={`Buscar ${col.label}...`}
          value={filters[col.key] || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, [col.key]: e.target.value }))}
          style={filterInputStyle}
        />
      )}
    </th>
  );

  if (loading) return <div style={{ textAlign: 'center', padding: '2rem', color: '#555' }}>Cargando...</div>;"""
assert old in c, 'helpers'
c = c.replace(old, new, 1)

# 5. Reemplazar encabezados estaticos por filtrables
old = """                <th style={thStyle}>Nº</th>
                <th style={thStyle}>Usuario</th>
                <th style={thStyle}>Tienda</th>
                <th style={thStyle}>Marca</th>
                <th style={thStyle}>Modelo</th>
                <th style={thStyle}>Cantidad de Ventas</th>
                <th style={thStyle}>Semana</th>
                <th style={thStyle}>Fecha</th>
                <th style={{ ...thStyle, textAlign: 'center' }}>Acción</th>"""
new = """                <th style={thStyle}>Nº</th>
                {FILTER_COLS.map(col => renderFilterableHeader(col))}
                <th style={{ ...thStyle, textAlign: 'center' }}>Acción</th>"""
assert old in c, 'headers'
c = c.replace(old, new, 1)

# 6. Mensaje cuando no hay resultados de filtros
old = "              {pageRows.map((row, idx) => ("
new = """              {pageRows.length === 0 && (
                <tr>
                  <td colSpan={9} style={{ padding: '2rem', textAlign: 'center', color: '#888' }}>
                    No se encontraron resultados para los filtros aplicados
                  </td>
                </tr>
              )}
              {pageRows.map((row, idx) => ("""
assert old in c, 'empty'
c = c.replace(old, new, 1)

io.open(p, 'w', encoding='utf-8', newline='\n').write(c)
print('ok')
