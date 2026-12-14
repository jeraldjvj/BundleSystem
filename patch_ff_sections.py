path = 'frontend/src/components/Navbar.jsx'
s = open(path, encoding='utf-8').read()

# 1. Field Force: secciones desplegadas por defecto (su menu es casi todo eso)
s = s.replace(
  "const [collapsedSections, setCollapsedSections] = useState(new Set(['CAPA', 'SMARTPHONES', 'BANDEOS', 'PERFILES', 'EVENTUALES']));",
  "const [collapsedSections, setCollapsedSections] = useState(() => new Set(\n    user?.levelUser?.toLowerCase() === 'field force' ? [] : ['CAPA', 'SMARTPHONES', 'BANDEOS', 'PERFILES', 'EVENTUALES']\n  ));")

# 2. agrupar items para Field Force
s = s.replace(
'''              if (user?.levelUser?.toLowerCase() === 'field force') {
                items = items.map(m => m.view === 'receiveBundles' ? { ...m, section: undefined } : m);
                const rbIdx = items.findIndex(m => m.view === 'receiveBundles');
                if (rbIdx > -1) items.push(items.splice(rbIdx, 1)[0]);
              }''',
'''              if (user?.levelUser?.toLowerCase() === 'field force') {
                const ffBandeos = ['inventory', 'bundleDelivery', 'shareBundles', 'receiveBundles'];
                items = items.map(m => {
                  if (ffBandeos.includes(m.view)) return { ...m, section: 'BANDEOS' };
                  if (m.view === 'capaWeeklyUpload') return { ...m, section: 'CAPA' };
                  return m;
                });
                // juntar los 4 de bandeos en un bloque continuo, en la posicion del primero que aparezca
                const group = ffBandeos.map(v => items.find(m => m.view === v)).filter(Boolean);
                const firstIdx = items.findIndex(m => ffBandeos.includes(m.view));
                items = items.filter(m => !ffBandeos.includes(m.view));
                if (group.length) items.splice(firstIdx === -1 ? items.length : firstIdx, 0, ...group);
              }''')

open(path, 'w', encoding='utf-8').write(s)
print('ff group:', 'ffBandeos' in s)
print('default ff expandido:', "=== 'field force' ? []" in s)
