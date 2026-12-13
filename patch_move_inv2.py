path = 'frontend/src/components/Navbar.jsx'
s = open(path, encoding='utf-8').read()

lines = s.split('\n')
inv_line = None
for i, l in enumerate(lines):
    if "view: 'inventoryStatus'" in l:
        inv_line = lines.pop(i)
        break
assert inv_line, 'inventoryStatus no encontrado'
for i, l in enumerate(lines):
    if "view: 'reports'" in l:
        lines.insert(i + 1, inv_line)
        break
s = '\n'.join(lines)

s = s.replace(
  "view: 'inventoryStatus', label: 'Estatus de Inventario de Bandeos', section: 'Información por detalle',",
  "view: 'inventoryStatus', label: 'Estatus de Inventario de Bandeos', section: 'Reportes',")

open(path, 'w', encoding='utf-8').write(s)
print('seccion vacia eliminada:', 'Información por detalle' not in s)
print('items Reportes:', s.count("section: 'Reportes'"))
