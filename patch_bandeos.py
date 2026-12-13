path = 'frontend/src/components/Navbar.jsx'
s = open(path, encoding='utf-8').read()

s = s.replace("{ view: 'projects', label: 'Proyectos',", "{ view: 'projects', label: 'Proyectos', section: 'BANDEOS',")
s = s.replace("{ view: 'bundleModels', label: 'Modelos de Bandeo',", "{ view: 'bundleModels', label: 'Modelos de Bandeo', section: 'BANDEOS',")
s = s.replace("{ view: 'bundles', label: 'Bandeos',", "{ view: 'bundles', label: 'Bandeos', section: 'BANDEOS',")

# mover bundles justo despues de bundleModels para que el grupo sea consecutivo
lines = s.split('\n')
b_line = None
for i, l in enumerate(lines):
    if "view: 'bundles'" in l:
        b_line = lines.pop(i)
        break
assert b_line, 'bundles no encontrado'
for i, l in enumerate(lines):
    if "view: 'bundleModels'" in l:
        lines.insert(i + 1, b_line)
        break
s = '\n'.join(lines)

s = s.replace(
  "const collapsible = item.section === 'CAPA' || item.section === 'SMARTPHONES';",
  "const collapsible = ['CAPA', 'SMARTPHONES', 'BANDEOS'].includes(item.section);")
s = s.replace(
  "useState(new Set(['CAPA', 'SMARTPHONES']))",
  "useState(new Set(['CAPA', 'SMARTPHONES', 'BANDEOS']))")

open(path, 'w', encoding='utf-8').write(s)
print('items BANDEOS:', s.count("section: 'BANDEOS'"))
print('plegado default:', "'BANDEOS'" in s and "new Set(['CAPA', 'SMARTPHONES', 'BANDEOS'])" in s)
