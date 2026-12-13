path = 'frontend/src/components/Navbar.jsx'
s = open(path, encoding='utf-8').read()

# mover eventualStatus justo despues de capaReport
lines = s.split('\n')
ev_line = None
for i, l in enumerate(lines):
    if "view: 'eventualStatus'" in l:
        ev_line = lines.pop(i)
        break
assert ev_line, 'eventualStatus no encontrado'
for i, l in enumerate(lines):
    if "view: 'capaReport'" in l:
        lines.insert(i + 1, ev_line)
        break
s = '\n'.join(lines)

# marcar los items del grupo con la misma seccion
s = s.replace("view: 'capaReport', label: 'Reporte de CAPA',", "view: 'capaReport', label: 'Reporte de CAPA', section: 'Reportes',")
s = s.replace("view: 'eventualStatus', label: 'Estatus de Eventuales',", "view: 'eventualStatus', label: 'Estatus de Eventuales', section: 'Reportes',")

open(path, 'w', encoding='utf-8').write(s)
print('ok')
