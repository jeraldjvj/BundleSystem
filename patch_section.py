path = 'frontend/src/components/Navbar.jsx'
s = open(path, encoding='utf-8').read()

# logica de render: encabezado solo en el primero del grupo, clickeable para CAPA, ocultar items colapsados
s = s.replace(
'''            {menuItems.filter(m => m.show).map(item => {
              const active = currentView === item.view;
              const highlight = item.highlight && !active;
              return (
                <div key={item.view}>
                  {item.section && (
                    <div style={{
                      padding: '0.9rem 1rem 0.35rem', fontSize: '0.68rem', fontWeight: 700,
                      letterSpacing: '0.08em', textTransform: 'uppercase',
                      color: 'rgba(255,255,255,0.45)'
                    }}>
                      {item.section}
                    </div>
                  )}
                <button''',
'''            {(() => {
              let lastSection = null;
              return menuItems.filter(m => m.show).map(item => {
              const active = currentView === item.view;
              const highlight = item.highlight && !active;
              const showHeader = item.section && item.section !== lastSection;
              lastSection = item.section || null;
              const collapsible = item.section === 'CAPA';
              const collapsed = collapsible && collapsedSections.has(item.section);
              return (
                <div key={item.view}>
                  {showHeader && (
                    <div
                      onClick={collapsible ? () => toggleSection(item.section) : undefined}
                      style={{
                        padding: '0.9rem 1rem 0.35rem', fontSize: '0.68rem', fontWeight: 700,
                        letterSpacing: '0.08em', textTransform: 'uppercase',
                        color: 'rgba(255,255,255,0.45)',
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        cursor: collapsible ? 'pointer' : 'default', userSelect: 'none'
                      }}
                    >
                      {item.section}
                      {collapsible && (
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ transform: collapsed ? 'rotate(-90deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}>
                          <polyline points="6 9 12 15 18 9"/>
                        </svg>
                      )}
                    </div>
                  )}
                {!collapsed && (
                <button''')

# cerrar el condicional del boton
s = s.replace(
'''                </button>
                </div>
              );
            })}''',
'''                </button>
                )}
                </div>
              );
              });
            })()}''')

open(path, 'w', encoding='utf-8').write(s)
print('header logica:', 'showHeader' in s)
print('colapsado:', '!collapsed && (' in s)
print('cierre:', '})()}' in s)
