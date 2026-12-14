path = 'frontend/src/components/Navbar.jsx'
s = open(path, encoding='utf-8').read()

lines = s.split('\n')
rb_line = None
for i, l in enumerate(lines):
    if "view: 'receiveBundles'" in l:
        rb_line = lines.pop(i)
        break
assert rb_line, 'receiveBundles no encontrado'
for i, l in enumerate(lines):
    if "view: 'deliveryDetail'" in l:
        lines.insert(i + 1, rb_line)
        break
s = '\n'.join(lines)

s = s.replace(
  "view: 'receiveBundles', label: 'Recibir Bandeos',",
  "view: 'receiveBundles', label: 'Recibir Bandeos', section: 'BANDEOS',")

open(path, 'w', encoding='utf-8').write(s)
print('items BANDEOS:', s.count("section: 'BANDEOS'"))
