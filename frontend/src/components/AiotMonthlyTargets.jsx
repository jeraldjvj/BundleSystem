import AiotTable from './AiotTable';
import { aiotService } from '../services/api';

const MONTHS = ['', 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const columns = [
  { key: 'userName', label: 'Nombre de Usuario', value: r => r.userName || '' },
  { key: 'miId', label: 'MI ID', value: r => r.miId || '' },
  { key: 'month', label: 'Mes', value: r => MONTHS[r.month] || r.month || '' },
  { key: 'target', label: 'Meta', value: r => r.target ?? '' },
  { key: 'area', label: 'Área', value: r => r.area || '' },
];

function AiotMonthlyTargets() {
  return (
    <AiotTable
      title="Metas Mensuales"
      subtitle="Metas asignadas por mes"
      columns={columns}
      fetchData={aiotService.getMonthlyTargets}
      rowKey="monthlyTargetId"
      emptyMessage="No hay metas mensuales registradas."
    />
  );
}

export default AiotMonthlyTargets;
