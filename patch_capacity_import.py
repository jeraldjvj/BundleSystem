import io

def patch(path, pairs):
    s = io.open(path, encoding='utf-8').read()
    for old, new in pairs:
        assert old in s, f'NOT FOUND in {path}: {old[:80]!r}'
        s = s.replace(old, new, 1)
    io.open(path, 'w', encoding='utf-8', newline='\n').write(s)
    print('ok', path)

# 1. StoreList: boton + prop
patch('frontend/src/components/StoreList.jsx', [
    ("function StoreList({ onEdit, onCreate, onImport, onBatchImport, onAssign, readOnly = false }) {",
     "function StoreList({ onEdit, onCreate, onImport, onBatchImport, onCapacityImport, onAssign, readOnly = false }) {"),
    ("""          {!readOnly && (<button onClick={onImport} style={{ ...headerBtn, backgroundColor: '#eef2fb', color: '#2d3f6e', border: '1px solid #c7d3f0' }}>""",
     """          {!readOnly && (<button onClick={onCapacityImport} style={{ ...headerBtn, backgroundColor: '#fdf3e0', color: '#8a6116', border: '1px solid #f0d9a8' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
            Actualizar Capacidad/Categoría
          </button>)}
          {!readOnly && (<button onClick={onImport} style={{ ...headerBtn, backgroundColor: '#eef2fb', color: '#2d3f6e', border: '1px solid #c7d3f0' }}>"""),
])

# 2. App.jsx: import, estado, handlers y render
patch('frontend/src/App.jsx', [
    ("import StoreBatchAssignImport from './components/StoreBatchAssignImport';",
     "import StoreBatchAssignImport from './components/StoreBatchAssignImport';\nimport StoreCapacityImport from './components/StoreCapacityImport';"),
    ("  const [showStoreImport, setShowStoreImport] = useState(false);",
     "  const [showStoreImport, setShowStoreImport] = useState(false);\n  const [showStoreCapacityImport, setShowStoreCapacityImport] = useState(false);"),
    ("""  const handleBatchImportStore = () => {
    setShowStoreBatchImport(true);
  };""",
     """  const handleBatchImportStore = () => {
    setShowStoreBatchImport(true);
  };

  const handleCapacityImportStore = () => {
    setShowStoreCapacityImport(true);
  };

  const handleStoreCapacityImportComplete = () => {
    setShowStoreCapacityImport(false);
  };

  const handleStoreCapacityImportCancel = () => {
    setShowStoreCapacityImport(false);
  };"""),
    ("""            {showStoreImport ? (
              <StoreImport 
                onImportComplete={handleImportComplete}
                onCancel={handleImportCancel}
              />
            ) : showStoreBatchImport ? (""",
     """            {showStoreImport ? (
              <StoreImport 
                onImportComplete={handleImportComplete}
                onCancel={handleImportCancel}
              />
            ) : showStoreCapacityImport ? (
              <StoreCapacityImport
                onImportComplete={handleStoreCapacityImportComplete}
                onCancel={handleStoreCapacityImportCancel}
              />
            ) : showStoreBatchImport ? ("""),
    ("""              <StoreList 
                onEdit={handleEditStore} 
                onCreate={handleCreateStore}
                onImport={handleImportStore}
                onBatchImport={handleBatchImportStore}
                onAssign={handleAssignStore}
              />""",
     """              <StoreList 
                onEdit={handleEditStore} 
                onCreate={handleCreateStore}
                onImport={handleImportStore}
                onBatchImport={handleBatchImportStore}
                onCapacityImport={handleCapacityImportStore}
                onAssign={handleAssignStore}
              />"""),
])

print('ALL PATCHES OK')
