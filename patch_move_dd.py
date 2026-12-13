path = 'frontend/src/components/Navbar.jsx'
s = open(path, encoding='utf-8').read()

lines = s.split('\n')
dd_line = None
for i, l in enumerate(lines):
    if "view: 'deliveryDetail'" in l:
        dd_line = lines.pop(i)
        break
assert dd_line, 'deliveryDetail no encontrado'
for i, l in enumerate(lines):
    if "view: 'bundles'" in l:
        lines.insert(i + 1, dd_line)
        break
s = '\n'.join(lines)

s = s.replace(
  "view: 'deliveryDetail', label: 'Detalle de Entrega', section: 'Información por detalle',",
  "view: 'deliveryDetail', label: 'Detalle de Entrega', section: 'BANDEOS',")

open(path, 'w', encoding='utf-8').write(s)
print('ok')
