# App.jsx: acceso City Manager al reporte + subir CAPA para todos
path = 'frontend/src/App.jsx'
s = open(path, encoding='utf-8').read()

s = s.replace(
  "{currentView === 'capaReport' && user.levelUser === 'Office Manager' ? (\n          <div style={{ width: '100%', maxWidth: '100%' }}>\n            <CapaReport />\n          </div>\n        ) : currentView === 'capaReport' && user.levelUser !== 'Office Manager' ? (\n          <div style={{ padding: '2rem', textAlign: 'center' }}>\n            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>\n            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Office Manager pueden acceder.</p>\n          </div>\n        ) : null}",
  "{currentView === 'capaReport' && ['Office Manager', 'City Manager'].includes(user.levelUser) ? (\n          <div style={{ width: '100%', maxWidth: '100%' }}>\n            <CapaReport />\n          </div>\n        ) : currentView === 'capaReport' && !['Office Manager', 'City Manager'].includes(user.levelUser) ? (\n          <div style={{ padding: '2rem', textAlign: 'center' }}>\n            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>\n            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Office Manager o City Manager pueden acceder.</p>\n          </div>\n        ) : null}")

# Subir CAPA: cualquier usuario autenticado (la pagina muestra aviso si no tiene tiendas)
s = s.replace(
  "{currentView === 'capaWeeklyUpload' && isDamarisUser ? (\n          <div style={{ width: '100%', maxWidth: '100%' }}>\n            <CapaWeeklyUpload />\n          </div>\n        ) : currentView === 'capaWeeklyUpload' && !isDamarisUser ? (\n          <div style={{ padding: '2rem', textAlign: 'center' }}>\n            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>\n            <p style={{ color: '#666' }}>No tienes permisos para ver esta página.</p>\n          </div>\n        ) : null}",
  "{currentView === 'capaWeeklyUpload' && (\n          <div style={{ width: '100%', maxWidth: '100%' }}>\n            <CapaWeeklyUpload />\n          </div>\n        )}")

open(path, 'w', encoding='utf-8').write(s)
print('app capaReport cm:', "['Office Manager', 'City Manager'].includes(user.levelUser)" in s)
print('weekly libre:', "currentView === 'capaWeeklyUpload' && (" in s)
print('isDamarisUser restante:', s.count('isDamarisUser'))

# Navbar: mover Reporte de CAPA luego de Reportes
path = 'frontend/src/components/Navbar.jsx'
s = open(path, encoding='utf-8').read()
line = None
lines = s.split('\n')
for i, l in enumerate(lines):
    if "view: 'capaReport'" in l:
        line = lines.pop(i)
        break
assert line, 'linea capaReport no encontrada'
for i, l in enumerate(lines):
    if "view: 'reports'" in l:
        lines.insert(i + 1, line)
        break
open(path, 'w', encoding='utf-8').write('\n'.join(lines))
print('navbar reordenado')
