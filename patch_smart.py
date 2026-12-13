path = 'frontend/src/components/Navbar.jsx'
s = open(path, encoding='utf-8').read()

# 1. section SMARTPHONES en los 3 items
s = s.replace("{ view: 'smartphoneModels', label: 'Modelos de Smartphone',", "{ view: 'smartphoneModels', label: 'Modelos de Smartphone', section: 'SMARTPHONES',")
s = s.replace("{ view: 'smartphones', label: 'Smartphones',", "{ view: 'smartphones', label: 'Smartphones', section: 'SMARTPHONES',")
s = s.replace("{ view: 'distributors', label: 'Distribuidores',", "{ view: 'distributors', label: 'Distribuidores', section: 'SMARTPHONES',")

# 2. mover distributors justo despues de smartphones para que el grupo sea consecutivo
lines = s.split('\n')
dist_line = None
for i, l in enumerate(lines):
    if "view: 'distributors'" in l:
        dist_line = lines.pop(i)
        break
assert dist_line, 'distributors no encontrado'
for i, l in enumerate(lines):
    if "view: 'smartphones'" in l:
        lines.insert(i + 1, dist_line)
        break
s = '\n'.join(lines)

# 3. ambas secciones colapsables
s = s.replace(
  "const collapsible = item.section === 'CAPA';",
  "const collapsible = item.section === 'CAPA' || item.section === 'SMARTPHONES';")

# 4. iniciar plegadas por defecto
s = s.replace(
  'const [collapsedSections, setCollapsedSections] = useState(new Set());',
  "const [collapsedSections, setCollapsedSections] = useState(new Set(['CAPA', 'SMARTPHONES']));")

open(path, 'w', encoding='utf-8').write(s)
print('items SMARTPHONES:', s.count("section: 'SMARTPHONES'"))
print('default plegado:', "new Set(['CAPA', 'SMARTPHONES'])" in s)
