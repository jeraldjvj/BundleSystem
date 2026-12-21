import AiotTable from './AiotTable';
import { aiotService } from '../services/api';

const columns = [
  { key: 'nameModel', label: 'Modelo', value: r => r.nameModel || '', tdStyle: { color: '#1a2340', fontWeight: 600 } },
  { key: 'productId', label: 'Product ID', value: r => r.productId || '' },
  { key: 'boxCode', label: 'Código de Caja', value: r => r.boxCode || '' },
];

function AiotModels() {
  return (
    <AiotTable
      title="Modelos AIOT"
      subtitle="Catálogo de modelos"
      columns={columns}
      fetchData={aiotService.getModels}
      rowKey="aiotModelId"
      emptyMessage="No hay modelos AIOT registrados."
    />
  );
}

export default AiotModels;
