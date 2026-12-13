path = 'frontend/src/components/Navbar.jsx'
s = open(path, encoding='utf-8').read()

# mover saleDetail despues de eventualStatus
lines = s.split('\n')
sd_line = None
for i, l in enumerate(lines):
    if "view: 'saleDetail'" in l:
        sd_line = lines.pop(i)
        break
assert sd_line, 'saleDetail no encontrado'
for i, l in enumerate(lines):
    if "view: 'eventualStatus'" in l:
        lines.insert(i + 1, sd_line)
        break
s = '\n'.join(lines)

# cambiar su seccion a Reportes
s = s.replace(
  "view: 'saleDetail', label: 'Detalle de Ventas', section: 'Información por detalle',",
  "view: 'saleDetail', label: 'Detalle de Ventas', section: 'Reportes',")

open(path, 'w', encoding='utf-8').write(s)
print('ok')
