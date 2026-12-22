import { useState, useEffect, useRef } from 'react';
import * as echarts from 'echarts';
import { aiotService } from '../services/api';

const PALETTE = ['#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de', '#3ba272', '#fc8452', '#9a60b4'];
const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const useChart = (option, deps = []) => {
  const ref = useRef(null);
  const chartRef = useRef(null);
  const cleanupRef = useRef(null);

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
    const isFirst = !chartRef.current.__hasData;
    const apply = () => {
      if (!chartRef.current) return;
      chartRef.current.setOption(option, { notMerge: true });
      chartRef.current.__hasData = true;
    };
    if (isFirst) setTimeout(apply, 60);
    else apply();
  }, [option, ...deps]);

  useEffect(() => () => cleanupRef.current && cleanupRef.current(), []);
  return ref;
};

const cardStyle = {
  backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
  padding: '1.25rem', minWidth: 0, boxSizing: 'border-box'
};

const chartCard = {
  backgroundColor: 'white', borderRadius: '14px', boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
  padding: '1rem', minWidth: 0, boxSizing: 'border-box', display: 'flex', flexDirection: 'column'
};

// Une los datos de varios usuarios en un solo conjunto agregado
const aggregateUsers = (users) => {
  const byModelMap = {};
  const byDateMap = {};
  let target = 0;
  let totalQty = 0;
  for (const u of users) {
    target += u.target;
    totalQty += u.totalQty;
    for (const m of u.byModel) byModelMap[m.nameModel] = (byModelMap[m.nameModel] || 0) + m.qty;
    for (const d of u.byDate) byDateMap[d.date] = (byDateMap[d.date] || 0) + d.qty;
  }
  return {
    target,
    totalQty,
    byModel: Object.entries(byModelMap).map(([nameModel, qty]) => ({ nameModel, qty })).sort((a, b) => b.qty - a.qty),
    byDate: Object.entries(byDateMap).map(([date, qty]) => ({ date, qty })).sort((a, b) => a.date.localeCompare(b.date)),
  };
};

const donutOption = (target, totalQty) => {
  const pct = target > 0 ? Math.round((totalQty / target) * 1000) / 10 : 0;
  const achieved = Math.min(totalQty, target);
  const remaining = Math.max(target - totalQty, 0);
  const extra = Math.max(totalQty - target, 0);
  const data = [];
  if (achieved > 0) data.push({ value: achieved, name: 'Alcanzado', itemStyle: { color: '#5470c6' } });
  if (extra > 0) data.push({ value: extra, name: 'Sobre la meta', itemStyle: { color: '#91cc75' } });
  if (remaining > 0) data.push({ value: remaining, name: 'Pendiente', itemStyle: { color: '#e5e7f0' } });
  if (data.length === 0) data.push({ value: 1, name: 'Sin datos', itemStyle: { color: '#e5e7f0' } });
  return {
    animationDuration: 900,
    tooltip: { trigger: 'item', formatter: '{b}: {c}' },
    title: {
      text: `${pct}%`,
      subtext: target > 0 ? `${totalQty} / ${target}` : 'Sin meta registrada',
      left: 'center', top: '38%',
      textStyle: { fontSize: 26, fontWeight: 700, color: '#1a2340' },
      subtextStyle: { fontSize: 12, color: '#888' }
    },
    series: [{
      type: 'pie',
      radius: ['58%', '82%'],
      avoidLabelOverlap: true,
      label: { show: false },
      emphasis: { label: { show: false } },
      data
    }]
  };
};

const modelBarOption = (byModel) => ({
  animationDuration: 900,
  grid: { left: 8, right: 24, top: 24, bottom: 8, containLabel: true },
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  xAxis: { type: 'value', axisLabel: { color: '#888' }, splitLine: { lineStyle: { color: '#f0f0f0' } } },
  yAxis: {
    type: 'category',
    inverse: true,
    data: byModel.map(m => m.nameModel),
    axisLabel: { color: '#555', fontSize: 11, width: 110, overflow: 'truncate' }
  },
  series: [{
    type: 'bar',
    data: byModel.map((m, i) => ({ value: m.qty, itemStyle: { color: PALETTE[i % PALETTE.length], borderRadius: [0, 5, 5, 0] } })),
    barMaxWidth: 22,
    label: { show: true, position: 'right', color: '#555', fontSize: 11 }
  }]
});

const dateBarOption = (byDate) => ({
  animationDuration: 900,
  grid: { left: 8, right: 16, top: 26, bottom: 8, containLabel: true },
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  xAxis: {
    type: 'category',
    data: byDate.map(d => {
      const parts = d.date.split('-');
      return `${parts[2]}/${parts[1]}`;
    }),
    axisLabel: { color: '#888', fontSize: 10, rotate: byDate.length > 10 ? 45 : 0 }
  },
  yAxis: { type: 'value', axisLabel: { color: '#888' }, splitLine: { lineStyle: { color: '#f0f0f0' } } },
  series: [{
    type: 'bar',
    data: byDate.map(d => ({ value: d.qty, itemStyle: { color: '#5470c6', borderRadius: [5, 5, 0, 0] } })),
    barMaxWidth: 28,
    label: { show: true, position: 'top', color: '#555', fontSize: 10 }
  }]
});

const emptyChart = (msg) => ({
  animationDuration: 0,
  title: { text: msg, left: 'center', top: 'center', textStyle: { fontSize: 13, color: '#aaa', fontWeight: 400 } },
  xAxis: { show: false }, yAxis: { show: false }, series: []
});

function UserCharts({ data, month }) {
  const pct = data.target > 0 ? Math.round((data.totalQty / data.target) * 1000) / 10 : 0;
  const donutRef = useChart(donutOption(data.target, data.totalQty), [data.target, data.totalQty]);
  const modelRef = useChart(
    data.byModel.length ? modelBarOption(data.byModel) : emptyChart('Sin cargas este mes'),
    [JSON.stringify(data.byModel)]
  );
  const dateRef = useChart(
    data.byDate.length ? dateBarOption(data.byDate) : emptyChart('Sin cargas este mes'),
    [JSON.stringify(data.byDate)]
  );

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1rem' }}>
      <div style={chartCard}>
        <div style={{ fontWeight: 700, color: '#1a2340', fontSize: '0.92rem', marginBottom: '0.25rem' }}>
          Alcance de Meta — {MONTHS[month - 1]}
        </div>
        <div style={{ fontSize: '0.78rem', color: pct >= 100 ? '#3ba272' : '#888', marginBottom: '0.4rem', fontWeight: pct >= 100 ? 600 : 400 }}>
          {pct >= 100 ? 'Meta cumplida' : data.target > 0 ? `Faltan ${Math.max(data.target - data.totalQty, 0)} unidades` : 'Registra su meta en Metas Mensuales'}
        </div>
        <div ref={donutRef} style={{ flex: 1, minHeight: '230px', width: '100%' }} />
      </div>
      <div style={chartCard}>
        <div style={{ fontWeight: 700, color: '#1a2340', fontSize: '0.92rem', marginBottom: '0.4rem' }}>Cargas por Modelo</div>
        <div ref={modelRef} style={{ flex: 1, minHeight: '230px', width: '100%' }} />
      </div>
      <div style={chartCard}>
        <div style={{ fontWeight: 700, color: '#1a2340', fontSize: '0.92rem', marginBottom: '0.4rem' }}>Cantidad Subida por Fecha</div>
        <div ref={dateRef} style={{ flex: 1, minHeight: '230px', width: '100%' }} />
      </div>
    </div>
  );
}

function AiotMetaReport() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    aiotService.getMetaReport()
      .then(res => setReport(res.data))
      .catch(err => setError(err.response?.data?.error || 'No se pudo cargar el reporte'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center', color: '#888' }}>Cargando reporte...</div>
    );
  }

  if (error) {
    return (
      <div style={{ ...cardStyle, margin: '1.5rem auto', maxWidth: '500px', textAlign: 'center', color: '#c0392b' }}>{error}</div>
    );
  }

  const { scope, month, users } = report;

  if (users.length === 0) {
    return (
      <div style={{ padding: '1.5rem' }}>
        <h2 style={{ margin: '0 0 0.25rem', color: '#1a2340' }}>Reporte Meta AIOT</h2>
        <div style={{ ...cardStyle, marginTop: '1rem', textAlign: 'center', color: '#888', padding: '2.5rem' }}>
          {scope === 'team'
            ? 'No hay usuarios Cross - AIOT activos en tu equipo.'
            : 'No hay usuarios Cross - AIOT activos registrados.'}
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '1.5rem' }}>
      <div style={{ marginBottom: '1.25rem' }}>
        <h2 style={{ margin: 0, color: '#1a2340' }}>Reporte Meta AIOT</h2>
        <div style={{ fontSize: '0.85rem', color: '#888', marginTop: '0.2rem' }}>
          {MONTHS[month - 1]} — {scope === 'all' ? 'Suma total de todos los usuarios Cross - AIOT' : scope === 'team' ? 'Usuarios Cross - AIOT de tu equipo' : 'Tus registros del mes'}
        </div>
      </div>

      {scope === 'all' ? (
        <>
          <div style={{ ...cardStyle, marginBottom: '1.25rem' }}>
            <div style={{ fontWeight: 700, color: '#1a2340', fontSize: '1.05rem', marginBottom: '0.9rem' }}>
              Consolidado General — {users.length} usuario{users.length !== 1 ? 's' : ''}
            </div>
            <UserCharts data={aggregateUsers(users)} month={month} />
          </div>

          <div style={cardStyle}>
            <div style={{ fontWeight: 700, color: '#1a2340', fontSize: '1.05rem', marginBottom: '0.75rem' }}>Detalle por Usuario</div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e8eaf2' }}>
                    <th style={{ textAlign: 'left', padding: '0.6rem 0.75rem', color: '#8a93ad', fontSize: '0.78rem', textTransform: 'uppercase' }}>Usuario</th>
                    <th style={{ textAlign: 'left', padding: '0.6rem 0.75rem', color: '#8a93ad', fontSize: '0.78rem', textTransform: 'uppercase' }}>MI ID</th>
                    <th style={{ textAlign: 'left', padding: '0.6rem 0.75rem', color: '#8a93ad', fontSize: '0.78rem', textTransform: 'uppercase' }}>Ciudad</th>
                    <th style={{ textAlign: 'center', padding: '0.6rem 0.75rem', color: '#8a93ad', fontSize: '0.78rem', textTransform: 'uppercase' }}>Meta</th>
                    <th style={{ textAlign: 'center', padding: '0.6rem 0.75rem', color: '#8a93ad', fontSize: '0.78rem', textTransform: 'uppercase' }}>Alcance</th>
                    <th style={{ textAlign: 'center', padding: '0.6rem 0.75rem', color: '#8a93ad', fontSize: '0.78rem', textTransform: 'uppercase' }}>%</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => {
                    const pct = u.target > 0 ? Math.round((u.totalQty / u.target) * 1000) / 10 : null;
                    return (
                      <tr key={u.userId} style={{ borderBottom: '1px solid #f0f1f6' }}>
                        <td style={{ padding: '0.6rem 0.75rem', fontWeight: 600, color: '#1a2340' }}>{u.userName}</td>
                        <td style={{ padding: '0.6rem 0.75rem', color: '#666' }}>{u.miId}</td>
                        <td style={{ padding: '0.6rem 0.75rem', color: '#666' }}>{u.city || '-'}</td>
                        <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center', color: '#333' }}>{u.target}</td>
                        <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center', color: '#333' }}>{u.totalQty}</td>
                        <td style={{ padding: '0.6rem 0.75rem', textAlign: 'center' }}>
                          {pct === null ? <span style={{ color: '#aaa' }}>—</span> : (
                            <span style={{
                              padding: '0.2rem 0.6rem', borderRadius: '999px', fontWeight: 600, fontSize: '0.8rem',
                              backgroundColor: pct >= 100 ? '#e6f7ee' : '#eef2fb',
                              color: pct >= 100 ? '#3ba272' : '#5470c6'
                            }}>
                              {pct}%
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        users.map(u => (
          <div key={u.userId} style={{ ...cardStyle, marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.6rem', marginBottom: '0.9rem', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 700, color: '#1a2340', fontSize: '1.05rem' }}>{u.userName}</span>
              <span style={{ fontSize: '0.82rem', color: '#888' }}>MI ID: {u.miId}</span>
            </div>
            <UserCharts data={u} month={month} />
          </div>
        ))
      )}
    </div>
  );
}

export default AiotMetaReport;
