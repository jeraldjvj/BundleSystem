path = 'frontend/src/components/ReportsDashboard.jsx'
s = open(path, encoding='utf-8').read()

# 1. useChart persistente: no destruir el chart en cada cambio, asi las transiciones se animan
s = s.replace(
'''const useChart = (option, deps = [], events = null) => {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current || !option) return;
    const chart = echarts.init(ref.current);
    chart.setOption(option);
    if (events) {
      for (const [name, handler] of Object.entries(events)) chart.on(name, handler);
    }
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
};''',
'''const useChart = (option, deps = [], events = null) => {
  const ref = useRef(null);
  const chartRef = useRef(null);
  const cleanupRef = useRef(null);

  // crear la instancia una sola vez cuando el div exista y haya datos;
  // los cambios de opcion se aplican con setOption para animar la transicion
  useEffect(() => {
    if (!ref.current || !option) return;
    if (!chartRef.current) {
      const chart = echarts.init(ref.current);
      chartRef.current = chart;
      const onResize = () => chart.resize();
      window.addEventListener('resize', onResize);
      const observer = new ResizeObserver(onResize);
      observer.observe(ref.current);
      cleanupRef.current = () => {
        window.removeEventListener('resize', onResize);
        observer.disconnect();
        chart.dispose();
        chartRef.current = null;
      };
    }
    chartRef.current.setOption(option, { notMerge: true });
    if (events) {
      for (const [name, handler] of Object.entries(events)) {
        chartRef.current.off(name);
        chartRef.current.on(name, handler);
      }
    }
  }, [option, events, ...deps]);

  useEffect(() => () => cleanupRef.current && cleanupRef.current(), []);
  return ref;
};''')

# 2. configuracion de animacion compartida
s = s.replace(
"const PALETTE = ['#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de', '#3ba272', '#fc8452', '#9a60b4'];",
'''const PALETTE = ['#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de', '#3ba272', '#fc8452', '#9a60b4'];

// Animacion de entrada y transicion de las graficas
const CHART_ANIM = {
  animation: true,
  animationDuration: 900,
  animationEasing: 'cubicOut',
  animationDurationUpdate: 700,
  animationEasingUpdate: 'cubicOut',
};''')

# 3. aplicar a pieOption
s = s.replace(
'''  const pieOption = (title, rows, center, nameKey = 'status') => ({
    color: PALETTE,''',
'''  const pieOption = (title, rows, center, nameKey = 'status') => ({
    ...CHART_ANIM,
    color: PALETTE,''')

# 4. aplicar a barOption
s = s.replace(
'''  const barOption = (title, rows, nameKey, color, labelFormatter) => ({
    title:''',
'''  const barOption = (title, rows, nameKey, color, labelFormatter) => ({
    ...CHART_ANIM,
    title:''')

open(path, 'w', encoding='utf-8').write(s)
print('useChart persistente:', 'chartRef' in s)
print('anim config:', 'CHART_ANIM' in s)
print('pie anim:', s.count('...CHART_ANIM'))
