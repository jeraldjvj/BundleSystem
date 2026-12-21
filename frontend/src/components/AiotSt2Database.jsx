import AiotTable from './AiotTable';
import { aiotService, API_BASE } from '../services/api';

const dateDisplay = (t) => new Date(t).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
const timeDisplay = (t) => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false });

const columns = [
  { key: 'userName', label: 'Nombre de Usuario', value: r => r.userName || '' },
  { key: 'miId', label: 'MI ID', value: r => r.miId || '' },
  { key: 'storeName', label: 'Tienda AIOT', value: r => r.storeName || '', tdStyle: { fontWeight: 500 } },
  { key: 'storeCity', label: 'Ciudad', value: r => r.storeCity || '' },
  { key: 'nameModel', label: 'Modelo', value: r => r.nameModel || '', tdStyle: { color: '#1a2340', fontWeight: 600 } },
  { key: 'productId', label: 'Product ID', value: r => r.productId || '' },
  { key: 'qty', label: 'Cantidad', value: r => r.qty ?? '' },
  {
    key: 'createTime', label: 'Fecha',
    value: r => r.createTime ? `${dateDisplay(r.createTime)} ${timeDisplay(r.createTime)}` : '',
    render: r => r.createTime ? <>{dateDisplay(r.createTime)} <span style={{ color: '#999' }}>{timeDisplay(r.createTime)}</span></> : '-'
  },
  {
    key: 'photoEvidence', label: 'Evidencia',
    value: r => r.photoEvidence || '',
    render: r => r.photoEvidence
      ? <a href={`${API_BASE}/${r.photoEvidence}`} target="_blank" rel="noreferrer" style={{ color: '#5470c6', fontWeight: 600 }}>Ver foto</a>
      : '-'
  },
];

function AiotSt2Database() {
  return (
    <AiotTable
      title="Base de Datos ST2"
      subtitle="Registros de exhibición ST2"
      columns={columns}
      fetchData={aiotService.getSt2Database}
      rowKey="st2DatabaseId"
      emptyMessage="No hay registros ST2."
    />
  );
}

export default AiotSt2Database;
