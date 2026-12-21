import AiotTable from './AiotTable';
import { aiotService } from '../services/api';

const columns = [
  { key: 'storeName', label: 'Nombre de Tienda', value: r => r.storeName || '', tdStyle: { color: '#1a2340', fontWeight: 600 } },
  { key: 'city', label: 'Ciudad', value: r => r.city || '' },
  { key: 'capacity', label: 'Capacidad', value: r => r.capacity ?? '' },
  { key: 'category', label: 'Categoría', value: r => r.category || '' },
  { key: 'bestModel', label: 'Mejor Modelo', value: r => r.bestModel || '' },
  { key: 'userName', label: 'Nombre de Usuario', value: r => r.userName || '' },
  { key: 'miId', label: 'MI ID', value: r => r.miId || '' },
];

function AiotStores() {
  return (
    <AiotTable
      title="Tiendas AIOT"
      subtitle="Tiendas del canal AIOT"
      columns={columns}
      fetchData={aiotService.getStores}
      rowKey="storesAiotId"
      emptyMessage="No hay tiendas AIOT registradas."
    />
  );
}

export default AiotStores;
