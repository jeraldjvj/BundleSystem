path = 'frontend/src/components/Navbar.jsx'
s = open(path, encoding='utf-8').read()

# mover inventoryStatus justo despues de deliveryDetail
lines = s.split('\n')
inv_line = None
for i, l in enumerate(lines):
    if "view: 'inventoryStatus'" in l:
        inv_line = lines.pop(i)
        break
assert inv_line, 'inventoryStatus no encontrado'
for i, l in enumerate(lines):
    if "view: 'deliveryDetail'" in l:
        lines.insert(i + 1, inv_line)
        break
s = '\n'.join(lines)

# asignar la seccion
s = s.replace(
  "view: 'inventoryStatus', label: 'Estatus de Inventario de Bandeos',",
  "view: 'inventoryStatus', label: 'Estatus de Inventario de Bandeos', section: 'Información por detalle',")
# deliveryDetail tambien lleva la seccion para que el grupo sea consistente
s = s.replace(
  "view: 'deliveryDetail', label: 'Detalle de Entrega',",
  "view: 'deliveryDetail', label: 'Detalle de Entrega', section: 'Información por detalle',")

open(path, 'w', encoding='utf-8').write(s)
print('ok')
