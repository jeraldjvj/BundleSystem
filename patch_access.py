import re

# ============ BACKEND ============
# 1. routes: report y weeks accesibles para City Manager
path = 'backend/src/routes/capaDatabase.routes.js'
s = open(path, encoding='utf-8').read()
s = s.replace(
  "router.get('/report', requireRole('Office Manager'),",
  "router.get('/report', requireRole('Office Manager', 'City Manager'),")
s = s.replace(
  "router.get('/weeks', requireRole('Office Manager'),",
  "router.get('/weeks', requireRole('Office Manager', 'City Manager'),")
open(path, 'w', encoding='utf-8').write(s)
print('routes ok')

# 2. repository: filtro por equipo del City Manager
path = 'backend/src/repositories/capaDatabase.repository.js'
s = open(path, encoding='utf-8').read()
s = s.replace(
  '  async findCapaReport(week) {\n    const [rows] = await pool.query(',
  '''  async findCapaReport(week, { userId, levelUser } = {}) {
    // City Manager solo ve las tiendas de los usuarios a su cargo (head_in_charge)
    const scoped = levelUser === 'City Manager';
    const scopeSql = scoped
      ? ` AND (cs.user_id = ? OR up.head_in_charge = (SELECT CONCAT(up2.first_name, ' ', up2.last_name) FROM user_profile up2 WHERE up2.user_id = ?))`
      : '';
    const params = scoped ? [week, userId, userId] : [week];
    const [rows] = await pool.query(''')
s = s.replace(
  "      WHERE cs.status = 'Activo'\n      GROUP BY",
  "      WHERE cs.status = 'Activo'${scopeSql}\n      GROUP BY")
s = s.replace('      [week],\n    );\n    const byStore = new Map();', '      params,\n    );\n    const byStore = new Map();')
open(path, 'w', encoding='utf-8').write(s)
print('repository ok')

# 3. controller: pasar req.user
path = 'backend/src/controllers/capaDatabase.controller.js'
s = open(path, encoding='utf-8').read()
s = s.replace(
  'res.json(await capaDatabaseRepository.findCapaReport(week));',
  'res.json(await capaDatabaseRepository.findCapaReport(week, req.user));')
open(path, 'w', encoding='utf-8').write(s)
print('controller ok')

# 4. convertir el SQL del reporte a template literal (usa ${scopeSql})
# el query ya es template literal con backticks, verificar
s = open('backend/src/repositories/capaDatabase.repository.js', encoding='utf-8').read()
assert 'WHERE cs.status = \'Activo\'${scopeSql}' in s, 'scopeSql no insertado'
print('scopeSql verificado')

# ============ FRONTEND ============
# 5. Navbar: quitar restriccion Damaris, mostrar a quien tenga tiendas CAPA
path = 'frontend/src/components/Navbar.jsx'
s = open(path, encoding='utf-8').read()
s = s.replace('''  const normalizedName = (`${user?.firstName || ''} ${user?.lastName || ''}`)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const isDamaris = normalizedName.includes('damaris') && normalizedName.includes('vasquez');

''', '')
s = s.replace('''  const [capaCompleted, setCapaCompleted] = useState(false);
  useEffect(() => {
    if (!isDamaris) return;
    const now = new Date();''', '''  const [capaCompleted, setCapaCompleted] = useState(false);
  const [hasCapaStores, setHasCapaStores] = useState(false);
  useEffect(() => {
    const now = new Date();''')
s = s.replace('''      const stores = storesRes.data;
      const saved = new Set(summaryRes.data.map(Number));
      setCapaCompleted(stores.length > 0 && stores.every(st => saved.has(Number(st.capaStoresId))));
    }).catch(() => {});
  }, [isDamaris]);''', '''      const stores = storesRes.data;
      const saved = new Set(summaryRes.data.map(Number));
      setHasCapaStores(stores.length > 0);
      setCapaCompleted(stores.length > 0 && stores.every(st => saved.has(Number(st.capaStoresId))));
    }).catch(() => {});
  }, []);''')
s = s.replace("label: 'Subir CAPA Semanal', show: isDamaris,", "label: 'Subir CAPA Semanal', show: hasCapaStores,")
s = s.replace(
  "label: 'Reporte de CAPA', show: user?.levelUser === 'Office Manager',",
  "label: 'Reporte de CAPA', show: ['Office Manager', 'City Manager'].includes(user?.levelUser),")
open(path, 'w', encoding='utf-8').write(s)
assert 'isDamaris' not in s, 'isDamaris aun presente'
print('navbar ok')
