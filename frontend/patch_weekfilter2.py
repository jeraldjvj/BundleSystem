import io

p = 'src/components/CapaReport.jsx'
c = io.open(p, encoding='utf-8').read()

# 1. Estado availableWeeks
old = "  const [rows, setRows] = useState([]);\n  const [brandsData, setBrandsData] = useState([]);"
new = "  const [rows, setRows] = useState([]);\n  const [brandsData, setBrandsData] = useState([]);\n  const [availableWeeks, setAvailableWeeks] = useState(null);"
assert old in c, 'state anchor'
c = c.replace(old, new, 1)

# 2. useEffect del reporte (el que llama getCapaReport) - agregar fetch de semanas
old = """        const [res, brandsRes] = await Promise.all([
          capaDatabaseService.getCapaReport(weekInfo.week),
          brandService.getBrands(),
        ]);
        setRows(res.data);
        setBrandsData(brandsRes.data);"""
new = """        const [res, brandsRes, weeksRes] = await Promise.all([
          capaDatabaseService.getCapaReport(weekInfo.week),
          brandService.getBrands(),
          capaDatabaseService.getAvailableWeeks().catch(() => ({ data: null })),
        ]);
        setRows(res.data);
        setBrandsData(brandsRes.data);
        if (weeksRes && weeksRes.data) setAvailableWeeks(weeksRes.data);"""
assert old in c, 'effect anchor'
c = c.replace(old, new, 1)

# 3. Filtrar opciones del selector a semanas con datos
old = """          {weekOptions.map(o => (
            <option key={`W${o.week}-${o.isoYear}`} value={`W${o.week}-${o.isoYear}`}>
              {`W${o.week} - ${o.isoYear}`}
            </option>
          ))}"""
new = """          {weekOptions
            .filter(o => !availableWeeks
              || availableWeeks.some(aw => Number(aw.week) === o.week && Number(aw.year) === o.isoYear)
              || (o.week === weekInfo.week && o.isoYear === weekInfo.isoYear))
            .map(o => (
            <option key={`W${o.week}-${o.isoYear}`} value={`W${o.week}-${o.isoYear}`}>
              {`W${o.week} - ${o.isoYear}`}
            </option>
          ))}"""
assert old in c, 'options anchor'
c = c.replace(old, new, 1)

io.open(p, 'w', encoding='utf-8', newline='\n').write(c)
print('ok')
