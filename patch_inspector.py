import re

# 1. App.jsx: permitir Inspector en las 4 vistas
path = 'frontend/src/App.jsx'
s = open(path, encoding='utf-8').read()
for view in ['brands', 'brandModels', 'capaDetail', 'capaStores']:
    s = s.replace(
      f"{{currentView === '{view}' && user.levelUser === 'Office Manager' ? (",
      f"{{currentView === '{view}' && ['Office Manager', 'Inspector'].includes(user.levelUser) ? (")
    s = s.replace(
      f") : currentView === '{view}' && user.levelUser !== 'Office Manager' ? (",
      f") : currentView === '{view}' && !['Office Manager', 'Inspector'].includes(user.levelUser) ? (")
open(path, 'w', encoding='utf-8').write(s)
print('app gates:', s.count("['Office Manager', 'Inspector'].includes(user.levelUser)"))

# 2. Navbar: mostrar los 4 items a Inspector
path = 'frontend/src/components/Navbar.jsx'
s = open(path, encoding='utf-8').read()
for view, label in [('brands', 'Marcas'), ('brandModels', 'Modelos por Marca'), ('capaStores', 'Tiendas de CAPA'), ('capaDetail', 'Detalle de CAPA')]:
    old = f"view: '{view}', label: '{label}', section: 'CAPA', show: user?.levelUser === 'Office Manager',"
    new = f"view: '{view}', label: '{label}', section: 'CAPA', show: ['Office Manager', 'Inspector'].includes(user?.levelUser),"
    assert old in s, f'no encontrado: {view}'
    s = s.replace(old, new)
open(path, 'w', encoding='utf-8').write(s)
print('navbar ok')

# 3. CapaDetail: solo lectura para Inspector
path = 'frontend/src/components/CapaDetail.jsx'
s = open(path, encoding='utf-8').read()
s = s.replace(
  "import { capaDatabaseService } from '../services/api';",
  "import { capaDatabaseService } from '../services/api';\nimport { useAuth } from '../context/AuthContext';")
open(path, 'w', encoding='utf-8').write(s)
print('capaDetail import ok')
