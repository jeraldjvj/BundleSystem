import { useState, useEffect, useRef, useCallback } from 'react';
import * as echarts from 'echarts';
import { reportService, projectService, API_BASE } from '../services/api';
import { useAuth } from '../context/AuthContext';

const PALETTE = ['#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de', '#3ba272', '#fc8452', '#9a60b4'];

const useChart = (option, deps = []) => {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current || !option) return;
    const chart = echarts.init(ref.current);
    chart.setOption(option);
    const onResize = () => chart.resize();
    window.addEventListener('resize', onResize);
    const observer = new ResizeObserver(onResize);
    observer.observe(ref.current);
    return () => {
      window.removeEventListener('resize', onResize);
      observer.disconnect();
      chart.dispose();
    };
  }, [option, ...deps]);
  return ref;
};

const cardStyle = {
  backgroundColor: 'white',
  borderRadius: '16px',
  boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
  padding: '1.25rem',
  minWidth: 0,
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column'
};

const chartBox = (h = 320) => ({ flex: 1, minHeight: `${h}px`, width: '100%' });

const kpiCard = (color) => ({
  ...cardStyle,
  borderLeft: `4px solid ${color}`,
  flex: '1 1 150px',
  minWidth: '140px'
});

function ReportsDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [previewImg, setPreviewImg] = useState(null);
  const [detailDelivery, setDetailDelivery] = useState(null);
  const [mapReady, setMapReady] = useState(false);
  const [deliveryFilters, setDeliveryFilters] = useState({});
  const [deliveryActiveFilter, setDeliveryActiveFilter] = useState(null);
  const [deliveryPage, setDeliveryPage] = useState(1);
  const deliveryPageSize = 10;

  useEffect(() => { setDeliveryPage(1); }, [deliveryFilters]);
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState('status:active');
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark-mode'));
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 640);
  const [colCount, setColCount] = useState(1);
  const gridObserverRef = useRef(null);

  // Callback ref: el grid no existe durante la carga (return temprano),
  // así que hay que enganchar el ResizeObserver cuando el nodo aparezca
  const setGridRef = useCallback((node) => {
    if (gridObserverRef.current) {
      gridObserverRef.current.disconnect();
      gridObserverRef.current = null;
    }
    if (node) {
      const update = () => {
        setColCount(Math.max(1, Math.floor((node.clientWidth + 16) / (380 + 16))));
      };
      update();
      gridObserverRef.current = new ResizeObserver(update);
      gridObserverRef.current.observe(node);
    }
  }, []);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Re-renderiza las gráficas al cambiar el tema claro/oscuro
  useEffect(() => {
    // El Navbar aplica la clase en su useEffect — sincronizar aquí por si
    // este efecto corrió antes de que la clase quedara puesta
    setIsDark(document.documentElement.classList.contains('dark-mode'));
    const obs = new MutationObserver(() =>
      setIsDark(document.documentElement.classList.contains('dark-mode'))
    );
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  const chartText = isDark ? '#c9d4ea' : '#333';
  const chartLine = isDark ? '#2a3550' : '#e0e0e0';

  // Registra el mapa de Bolivia en ECharts una sola vez
  useEffect(() => {
    fetch('/bolivia-departamentos.geojson')
      .then(r => r.json())
      .then(geo => {
        echarts.registerMap('bolivia', geo);
        setMapReady(true);
      })
      .catch(() => setError('No se pudo cargar el mapa de Bolivia'));
  }, []);

  const level = user?.levelUser?.toLowerCase();
  const scopeLabel = level === 'field force'
    ? 'Mostrando solo tus datos'
    : level === 'city manager'
      ? 'Mostrando tus datos y los de tu equipo'
      : 'Mostrando todos los datos';

  useEffect(() => {
    const load = async () => {
      try {
        const res = await reportService.getSummary(
          selectedProject.startsWith('status:')
            ? { projectStatus: selectedProject.slice(7) }
            : selectedProject
              ? { projectId: selectedProject }
              : {}
        );
        setData(res.data);
      } catch (err) {
        setError('Error al cargar el reporte: ' + (err.response?.data?.error || err.message));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, selectedProject]);

  useEffect(() => {
    projectService.getProjects()
      .then(res => setProjects(res.data))
      .catch(() => setProjects([]));
  }, []);

  const pieOption = (title, rows, center, nameKey = 'status') => ({
    color: PALETTE,
    title: { text: title, left: 'center', textStyle: { fontSize: 15, color: chartText } },
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: { bottom: 0, textStyle: { color: chartText } },
    series: [{
      type: 'pie',
      radius: ['40%', '65%'],
      center,
      avoidLabelOverlap: true,
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      label: { show: false },
      emphasis: { label: { show: true, fontWeight: 'bold' } },
      data: rows.map(r => ({ name: r[nameKey] || 'sin datos', value: r.count, ...(r.color ? { itemStyle: { color: r.color } } : {}) }))
    }]
  });

  const barOption = (title, rows, nameKey, color, labelFormatter) => ({
    title: { text: title, left: 'center', top: 0, textStyle: { fontSize: 15, color: chartText } },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: '3%', right: '4%', bottom: '3%', top: 60, containLabel: true },
    xAxis: {
      type: 'category',
      data: rows.map(r => r[nameKey] || '—'),
      axisLabel: { rotate: rows.length > 4 ? 30 : 0, fontSize: 11, color: chartText, ...(labelFormatter ? { formatter: labelFormatter } : {}) }
    },
    yAxis: {
      type: 'value', minInterval: 1,
      axisLabel: { color: chartText },
      splitLine: { lineStyle: { color: chartLine } }
    },
    series: [{
      type: 'bar',
      data: rows.map(r => r.count),
      barMaxWidth: 48,
      itemStyle: { color: color || '#5470c6', borderRadius: [4, 4, 0, 0] },
      label: { show: true, position: 'top', color: chartText }
    }]
  });

  const lineOption = (title, rows) => ({
    title: { text: title, left: 'center', top: 0, textStyle: { fontSize: 15, color: chartText } },
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '4%', bottom: '3%', top: 60, containLabel: true },
    xAxis: {
      type: 'category',
      data: rows.map(r => r.day?.substring(0, 10)),
      boundaryGap: false,
      axisLabel: { color: chartText }
    },
    yAxis: {
      type: 'value', minInterval: 1,
      axisLabel: { color: chartText },
      splitLine: { lineStyle: { color: chartLine } }
    },
    series: [{
      type: 'line',
      data: rows.map(r => r.count),
      smooth: true,
      symbol: 'circle',
      symbolSize: 7,
      lineStyle: { width: 3, color: '#ee6666' },
      itemStyle: { color: '#ee6666' },
      areaStyle: { color: 'rgba(238,102,102,0.15)' }
    }]
  });

  const canSeeProfiles = level !== 'field force';
  // Bandeos entregados por ciudad: agrupa nombres de ciudad con distinta
  // capitalización en una sola entrada (LA PAZ / La Paz → La Paz)
  const cityAgg = {};
  if (data) {
    for (const r of data.deliveriesByCity) {
      const raw = String(r.name || '').trim();
      const key = raw ? raw.toUpperCase() : 'SIN CIUDAD';
      cityAgg[key] = (cityAgg[key] || 0) + r.count;
    }
  }
  const titleCaseCity = (str) => str.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
  const CITY_COLORS = {
    'santa cruz': '#4da87f',
    'la paz': '#ff7070',
    'cochabamba': '#7fc3de',
  };
  const deliveriesByCityPie = Object.entries(cityAgg)
    .map(([k, count]) => {
      const name = titleCaseCity(k);
      return { name, count, color: CITY_COLORS[name.toLowerCase()] };
    })
    .sort((a, b) => b.count - a.count);
  const bundlesPieRef = useChart(canSeeProfiles && data && pieOption('Bandeos Entregados por Ciudad', deliveriesByCityPie, ['50%', '55%'], 'name'));
  const storeBarRef = useChart(data && barOption('Entregas por Tienda', data.deliveriesByStore, 'store_name', '#91cc75'));
  // Solo primer nombre + primer apellido en las etiquetas del eje X
  const shortNameFormatter = (value) => {
    const parts = String(value).trim().split(/\s+/);
    return parts.length >= 2 ? `${parts[0]} ${parts[1]}` : value;
  };
  const userBarRef = useChart(canSeeProfiles && data && barOption('Entregas por Usuario', data.deliveriesByUser, 'name', '#73c0de', shortNameFormatter));
  const dayLineRef = useChart(data && lineOption('Entregas por Día', data.deliveriesByDay));
  // Ciudad del store → departamento de Bolivia + coordenadas para el scatter
  const DEPT_MAP = {
    'SANTA CRUZ': { dep: 'Santa Cruz', coord: [-63.18, -17.78] },
    'LA PAZ': { dep: 'La Paz', coord: [-68.15, -16.50] },
    'EL ALTO': { dep: 'La Paz', coord: [-68.20, -16.50] },
    'COCHABAMBA': { dep: 'Cochabamba', coord: [-66.16, -17.38] },
    'ORURO': { dep: 'Oruro', coord: [-67.15, -17.98] },
    'POTOSI': { dep: 'Potosí', coord: [-65.75, -19.59] },
    'TARIJA': { dep: 'Tarija', coord: [-64.73, -21.53] },
    'CHUQUISACA': { dep: 'Chuquisaca', coord: [-65.26, -19.02] },
    'SUCRE': { dep: 'Chuquisaca', coord: [-65.26, -19.02] },
    'BENI': { dep: 'Beni', coord: [-64.90, -14.83] },
    'TRINIDAD': { dep: 'Beni', coord: [-64.90, -14.83] },
    'PANDO': { dep: 'Pando', coord: [-68.73, -11.03] },
    'COBIJA': { dep: 'Pando', coord: [-68.73, -11.03] },
  };

  const deptAgg = {};
  const scatterData = [];
  if (data) {
    for (const r of data.deliveriesByCity) {
      const m = DEPT_MAP[String(r.name || '').toUpperCase().trim()];
      if (!m) continue;
      deptAgg[m.dep] = (deptAgg[m.dep] || 0) + r.count;
      const existing = scatterData.find(s => s.name === m.dep);
      if (existing) existing.value[2] += r.count;
      else scatterData.push({ name: m.dep, value: [...m.coord, r.count] });
    }
  }
  const ALL_DEPTS = ['Chuquisaca', 'La Paz', 'Cochabamba', 'Oruro', 'Potosí', 'Tarija', 'Santa Cruz', 'Beni', 'Pando'];
  const deptData = ALL_DEPTS.map(name => ({ name, value: deptAgg[name] || 0 }));
  const maxDept = Math.max(1, ...deptData.map(d => d.value));

  const mapOption = mapReady && data && {
    title: { text: 'Entregas por Departamento', left: 'center', top: 0, textStyle: { fontSize: 15, color: chartText } },
    tooltip: { trigger: 'item', formatter: (p) => `${p.name}: ${p.value ?? 0} entrega(s)` },
    visualMap: {
      min: 0,
      max: maxDept,
      left: 10,
      bottom: 10,
      calculable: true,
      text: ['Más', 'Menos'],
      inRange: { color: ['#e8f1fb', '#5470c6'] }
    },
    series: [
      {
        type: 'map',
        map: 'bolivia',
        nameProperty: 'nombre_dep',
        roam: false,
        top: 35,
        label: { show: true, color: chartText, fontSize: 9 },
        itemStyle: { areaColor: '#f4f4f4', borderColor: '#999' },
        emphasis: { itemStyle: { areaColor: '#c8d9f0' }, label: { color: isDark ? '#fff' : '#222' } },
        data: deptData
      },
      {
        type: 'effectScatter',
        coordinateSystem: 'geo',
        geoIndex: 0,
        data: scatterData,
        symbolSize: (val) => Math.max(8, Math.min(26, val[2] * 8)),
        rippleEffect: { scale: 2.2 },
        itemStyle: { color: '#ee6666' },
        label: { show: true, position: 'right', formatter: '{b}', fontSize: 10, color: chartText }
      }
    ]
  };
  const cityMapRef = useChart(canSeeProfiles && mapOption, [mapReady]);

  if (loading) return <div style={{ textAlign: 'center', padding: '2rem' }}>Cargando reporte…</div>;
  if (error) return <div style={{ padding: '1rem', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '4px' }}>{error}</div>;

  const t = data.totals;

  const deliveryColumns = [
    { key: 'cliente', label: 'Cliente', value: d => d.client_full_name },
    { key: 'ci', label: 'CI', value: d => d.client_ci },
    { key: 'tienda', label: 'Tienda', value: d => d.store_name },
    { key: 'usuario', label: 'Usuario', value: d => d.delivered_by },
    { key: 'sn', label: 'SN del Bandeo', value: d => d.serial_number },
    { key: 'imei', label: 'IMEI', value: d => d.imei_1 },
    { key: 'ciudad', label: 'Ciudad', value: d => d.city },
    {
      key: 'fecha', label: 'Fecha de Entrega',
      value: d => new Date(d.create_time).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }),
      // El input type="date" produce YYYY-MM-DD, así que el filtro compara en ese formato
      // usando la fecha local (la misma que se muestra en la tabla)
      filterValue: d => {
        const date = new Date(d.create_time);
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
      }
    },
  ];
  const filteredDeliveries = data.deliveriesList.filter(d =>
    deliveryColumns.every(c => {
      const f = (deliveryFilters[c.key] || '').toLowerCase();
      if (!f) return true;
      const val = c.filterValue ? c.filterValue(d) : c.value(d);
      return String(val ?? '').toLowerCase().includes(f);
    })
  );

  const totalDeliveryPages = Math.max(1, Math.ceil(filteredDeliveries.length / deliveryPageSize));
  const paginatedDeliveries = filteredDeliveries.slice(
    (deliveryPage - 1) * deliveryPageSize,
    deliveryPage * deliveryPageSize
  );
  const kpis = [
    { label: 'Total Bandeos', value: t.bundles, color: '#5470c6' },
    { label: 'Bandeos Disponibles', value: t.bundlesAvailable, color: '#91cc75' },
    { label: 'Bandeos Entregados', value: t.deliveries, color: '#ee6666' },
    { label: '% Cumplimiento', value: `${(t.bundles ? (t.deliveries / t.bundles) * 100 : 0).toFixed(1)}%`, color: '#3ba272' },
    { label: 'Tiendas con Entregas', value: t.storesDelivered, color: '#fac858' },
    { label: 'Usuarios', value: t.users, color: '#73c0de' },
  ].filter(k => {
    if (level === 'field force' && k.label === 'Usuarios') return false;
    return true;
  });

  return (
    <div style={{ padding: '1rem', width: '100%', boxSizing: 'border-box' }}>
      <div style={{ background: 'linear-gradient(135deg, #1a2340, #2d3f6e)', borderRadius: '16px', padding: '1.5rem 2rem', color: 'white', marginBottom: '1.5rem', marginTop: '10px' }}>
        <h2 style={{ margin: 0, fontSize: '1.4rem' }}>Resumen de Reporte</h2>
        <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', opacity: 0.75 }}>{scopeLabel}</p>
      </div>

      {/* KPIs */}
      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        {kpis.map(k => (
          <div key={k.label} style={kpiCard(k.color)}>
            <div style={{ fontSize: '0.8rem', color: '#666', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{k.label}</div>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: k.color }}>{k.value}</div>
          </div>
        ))}
        {/* Filtro por proyecto (no visible para Field Force; ellos siempre filtran Solo Active) */}
        {canSeeProfiles && (
        <div style={kpiCard('#9a60b4')}>
          <div style={{ fontSize: '0.8rem', color: '#666', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.5rem' }}>Proyecto</div>
          <select
            value={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
            style={{ width: '100%', padding: '0.5rem 0.6rem', border: '1px solid #e0e0e0', borderRadius: '8px', fontSize: '0.9rem', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none', cursor: 'pointer' }}
          >
            <option value="">Todos los proyectos</option>
            <option value="status:active">Solo Active</option>
            <option value="status:completed">Solo Completed</option>
            {[...projects].sort((a, b) => (b.status === 'active') - (a.status === 'active')).map(p => (
              <option
                key={p.projectId}
                value={p.projectId}
                style={{ textDecoration: p.status === 'completed' ? 'line-through' : 'none', color: p.status === 'completed' ? '#999' : '#333' }}
              >
                {p.projectName}
              </option>
            ))}
          </select>
          {selectedProject && (() => {
            const status = selectedProject.startsWith('status:')
              ? selectedProject.slice(7)
              : projects.find(p => String(p.projectId) === String(selectedProject))?.status;
            return status ? (
              <span style={{
                display: 'inline-block', marginTop: '0.5rem', padding: '0.2rem 0.65rem',
                borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600,
                backgroundColor: status === 'active' ? '#d4edda' : '#f8d7da',
                color: status === 'active' ? '#155724' : '#721c24'
              }}>
                {status === 'active' ? 'Active' : 'Completed'}
              </span>
            ) : null;
          })()}
        </div>
        )}
      </div>

      {/* Gráficos */}
      {(() => {
        const chartCards = [];
        if (canSeeProfiles) {
          chartCards.push({ key: 'bundlesPie', ref: bundlesPieRef });
          chartCards.push({ key: 'cityMap', ref: cityMapRef, height: 420 });
        }
        chartCards.push({ key: 'storeBar', ref: storeBarRef, span: 2 });
        if (canSeeProfiles) chartCards.push({ key: 'userBar', ref: userBarRef, span: 2 });
        chartCards.push({ key: 'dayLine', ref: dayLineRef, span: 2 });

        // Las gráficas de la última fila se expanden para llenar los espacios vacíos
        const total = chartCards.length;
        const lastRowCount = total % colCount || colCount;
        const spanFor = (index) => {
          if (lastRowCount === colCount) return 1;
          if (index < total - lastRowCount) return 1;
          const base = Math.floor(colCount / lastRowCount);
          const extra = colCount % lastRowCount;
          const posInLastRow = index - (total - lastRowCount);
          return base + (posInLastRow < extra ? 1 : 0);
        };

        return (
          <div ref={setGridRef} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: '1rem' }}>
            {chartCards.map((card, i) => (
              <div key={card.key} style={{ ...cardStyle, gridColumn: `span ${Math.min(card.span || spanFor(i), colCount)}` }}>
                <div ref={card.ref} style={chartBox(card.height)} />
              </div>
            ))}
          </div>
        );
      })()}

      {/* Lista de entregas: en celular ocupa todo el ancho, sin márgenes laterales */}
      <div style={{ ...cardStyle, marginTop: '1rem', ...(isMobile ? { marginLeft: '-1rem', marginRight: '-1rem', borderRadius: 0, padding: '1rem 0.5rem' } : {}) }}>
        <h3 style={{ margin: '0 0 1rem', color: '#1a2340', fontSize: '1rem' }}>Entregas Registradas ({filteredDeliveries.length} de {data.deliveriesList.length})</h3>
        {data.deliveriesList.length === 0 ? (
          <p style={{ color: '#666' }}>No hay entregas registradas.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
                  <th style={{ padding: '0.75rem', textAlign: 'center', color: '#495057', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>#</th>
                  {deliveryColumns.filter(col => col.key !== 'fecha' && (canSeeProfiles || (col.key !== 'usuario' && col.key !== 'ciudad'))).map(col => (
                    <th key={col.key} style={{ padding: '0.75rem', textAlign: 'left', color: '#495057', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>{col.label}</span>
                        <button
                          onClick={() => setDeliveryActiveFilter(deliveryActiveFilter === col.key ? null : col.key)}
                          style={{ padding: '0.25rem', backgroundColor: 'transparent', border: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', color: deliveryFilters[col.key] ? '#5470c6' : '#6c757d' }}
                          title={`Buscar en ${col.label}`}
                        >
                          {col.key === 'fecha' ? (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                              <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                            </svg>
                          ) : (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="11" cy="11" r="8"></circle>
                              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                            </svg>
                          )}
                        </button>
                      </div>
                      {deliveryActiveFilter === col.key && (
                        <input
                          type={col.key === 'fecha' ? 'date' : 'text'}
                          autoFocus
                          placeholder={`Buscar ${col.label}...`}
                          value={deliveryFilters[col.key] || ''}
                          onChange={(e) => setDeliveryFilters(prev => ({ ...prev, [col.key]: e.target.value }))}
                          style={{ width: '100%', marginTop: '0.5rem', padding: '0.35rem 0.6rem', border: '1px solid #e0e0e0', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 'normal', boxSizing: 'border-box', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none' }}
                        />
                      )}
                    </th>
                  ))}
                  <th style={{ padding: '0.75rem', textAlign: 'center', color: '#495057', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>Foto</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: '#495057', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span>Fecha de Entrega</span>
                      <button
                        onClick={() => setDeliveryActiveFilter(deliveryActiveFilter === 'fecha' ? null : 'fecha')}
                        style={{ padding: '0.25rem', backgroundColor: 'transparent', border: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', color: deliveryFilters['fecha'] ? '#5470c6' : '#6c757d' }}
                        title="Filtrar por fecha"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                          <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                        </svg>
                      </button>
                    </div>
                    {deliveryActiveFilter === 'fecha' && (
                      <input
                        type="date"
                        autoFocus
                        value={deliveryFilters['fecha'] || ''}
                        onChange={(e) => setDeliveryFilters(prev => ({ ...prev, fecha: e.target.value }))}
                        style={{ width: '100%', marginTop: '0.5rem', padding: '0.35rem 0.6rem', border: '1px solid #e0e0e0', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 'normal', boxSizing: 'border-box', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none' }}
                      />
                    )}
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedDeliveries.map((d, i) => (
                  <tr key={d.bundle_delivered_id} style={{ borderBottom: '1px solid #dee2e6' }}>
                    <td style={{ padding: '0.5rem', textAlign: 'center', color: '#666' }}>{(deliveryPage - 1) * deliveryPageSize + i + 1}</td>
                    <td
                      style={{ padding: '0.5rem', color: '#333', fontWeight: 500, cursor: 'pointer', transition: 'color 0.15s' }}
                      onClick={() => setDetailDelivery(d)}
                      onMouseEnter={(e) => { e.currentTarget.style.color = '#000'; e.currentTarget.style.fontWeight = 'bold'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.color = '#333'; e.currentTarget.style.fontWeight = '500'; }}
                      title="Ver detalle de la entrega"
                    >
                      {d.client_full_name}
                    </td>
                    <td style={{ padding: '0.5rem', color: '#666' }}>{d.client_ci || '-'}</td>
                    <td style={{ padding: '0.5rem', color: '#666' }}>{d.store_name}</td>
                    {canSeeProfiles && <td style={{ padding: '0.5rem', color: '#666' }}>{d.delivered_by || '-'}</td>}
                    <td style={{ padding: '0.5rem', color: '#666' }}>{d.serial_number || '-'}</td>
                    <td style={{ padding: '0.5rem', color: '#666' }}>{d.imei_1 || '-'}</td>
                    {canSeeProfiles && <td style={{ padding: '0.5rem', color: '#666' }}>{d.city || '-'}</td>}
                    <td style={{ padding: '0.5rem', textAlign: 'center' }}>
                      {d.client_picture ? (
                        <img
                          src={`${API_BASE}/${d.client_picture}`}
                          alt="Cliente"
                          onClick={() => setPreviewImg(`${API_BASE}/${d.client_picture}`)}
                          style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #ddd', cursor: 'pointer' }}
                          title="Clic para ampliar"
                        />
                      ) : '—'}
                    </td>
                    <td style={{ padding: '0.5rem', color: '#333' }}>
                      {new Date(d.create_time).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                    </td>
                  </tr>
                ))}
                {filteredDeliveries.length === 0 && (
                  <tr>
                    <td colSpan="10" style={{ padding: '1.5rem', textAlign: 'center', color: '#999', fontSize: '0.9rem' }}>
                      No se encontraron resultados para los filtros aplicados
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        {filteredDeliveries.length > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <button
              onClick={() => setDeliveryPage(p => Math.max(1, p - 1))}
              disabled={deliveryPage === 1}
              style={{
                padding: '0.45rem 0.8rem', border: '1px solid #ddd', borderRadius: '8px',
                backgroundColor: deliveryPage === 1 ? '#f5f5f5' : 'white',
                color: deliveryPage === 1 ? '#aaa' : '#2d3f6e',
                cursor: deliveryPage === 1 ? 'not-allowed' : 'pointer',
                display: 'inline-flex', alignItems: 'center', fontWeight: 'bold'
              }}
              title="Página anterior"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <span style={{ fontSize: '0.85rem', color: '#555' }}>
              Página <strong>{deliveryPage}</strong> de <strong>{totalDeliveryPages}</strong>
              <span style={{ color: '#999', marginLeft: '0.5rem' }}>
                ({(deliveryPage - 1) * deliveryPageSize + 1}-{Math.min(deliveryPage * deliveryPageSize, filteredDeliveries.length)} de {filteredDeliveries.length})
              </span>
            </span>
            <button
              onClick={() => setDeliveryPage(p => Math.min(totalDeliveryPages, p + 1))}
              disabled={deliveryPage === totalDeliveryPages}
              style={{
                padding: '0.45rem 0.8rem', border: '1px solid #ddd', borderRadius: '8px',
                backgroundColor: deliveryPage === totalDeliveryPages ? '#f5f5f5' : 'white',
                color: deliveryPage === totalDeliveryPages ? '#aaa' : '#2d3f6e',
                cursor: deliveryPage === totalDeliveryPages ? 'not-allowed' : 'pointer',
                display: 'inline-flex', alignItems: 'center', fontWeight: 'bold'
              }}
              title="Página siguiente"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>
        )}
      </div>

      {/* Detalle completo de la entrega */}
      {detailDelivery && (
        <div
          onClick={() => setDetailDelivery(null)}
          style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            zIndex: 2000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'white',
              borderRadius: '8px',
              padding: '1.5rem',
              maxWidth: '480px',
              width: '90%',
              maxHeight: '90vh',
              overflowY: 'auto',
              position: 'relative'
            }}
          >
            <button
              onClick={() => setDetailDelivery(null)}
              style={{
                position: 'absolute', top: '10px', right: '10px',
                width: '32px', height: '32px', borderRadius: '50%',
                border: 'none', backgroundColor: '#dc3545', color: 'white',
                fontSize: '1rem', fontWeight: 'bold', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
              title="Cerrar"
            >
              ✕
            </button>
            <h3 style={{ marginTop: 0, color: '#333' }}>Detalle de Entrega</h3>
            {detailDelivery.client_picture && (
              <img
                src={`${API_BASE}/${detailDelivery.client_picture}`}
                alt="Cliente"
                onClick={() => setPreviewImg(`${API_BASE}/${detailDelivery.client_picture}`)}
                style={{ width: '120px', height: '120px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #ddd', marginBottom: '1rem', cursor: 'pointer' }}
                title="Clic para ampliar"
              />
            )}
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
              <tbody>
                {[
                  ['Cliente', detailDelivery.client_full_name],
                  ['Número de Carnet (CI)', detailDelivery.client_ci],
                  ['Teléfono', detailDelivery.client_phone],
                  ['Serial del Bandeo', detailDelivery.serial_number],
                  ['Modelo de Bandeo', detailDelivery.bundle_name],
                  ['IMEI', detailDelivery.imei_1],
                  ['Modelo Smartphone', detailDelivery.model_name],
                  ['Store', `${detailDelivery.store_name} (${detailDelivery.store_code})`],
                  ['Entregado por', detailDelivery.delivered_by || `Usuario #${detailDelivery.user_id}`],
                  ['Fecha de Entrega', new Date(detailDelivery.create_time).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })],
                ].map(([label, value]) => (
                  <tr key={label} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '0.5rem', fontWeight: 'bold', color: '#495057', width: '45%' }}>{label}</td>
                    <td style={{ padding: '0.5rem', color: '#333' }}>{value || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Visor de foto ampliada */}
      {previewImg && (
        <div
          onClick={() => setPreviewImg(null)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
            zIndex: 2000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ position: 'relative', maxWidth: '90%', maxHeight: '90%' }}>
            <img
              src={previewImg}
              alt="Foto del cliente"
              style={{ maxWidth: '100%', maxHeight: '85vh', borderRadius: '8px', display: 'block' }}
            />
            <button
              onClick={() => setPreviewImg(null)}
              style={{
                position: 'absolute',
                top: '-14px',
                right: '-14px',
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                border: 'none',
                backgroundColor: '#dc3545',
                color: 'white',
                fontSize: '1.1rem',
                fontWeight: 'bold',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(0,0,0,0.4)'
              }}
              title="Cerrar"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ReportsDashboard;
