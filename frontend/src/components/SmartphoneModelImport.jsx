import { useState } from 'react';
import * as XLSX from 'xlsx-js-style';
import { smartphoneModelService } from '../services/api';

function SmartphoneModelImport({ onImportComplete, onCancel }) {
  const [file, setFile] = useState(null);
  const [previewData, setPreviewData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [finished, setFinished] = useState(false);

  const processFile = (selectedFile) => {
    if (!selectedFile) return;
    if (!/\.(xlsx|xls)$/i.test(selectedFile.name)) {
      setError('El archivo debe ser un Excel (.xlsx o .xls)');
      return;
    }
    setFile(selectedFile);
    setError('');
    setSuccess('');

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(firstSheet);

        const transformedData = jsonData.map(row => ({
          product_id: String(row['Product ID'] || row['product_id'] || '').trim(),
          model_name: String(row['Modelo'] || row['Model'] || row['model_name'] || '').trim(),
          sku_name: String(row['SKU'] || row['sku_name'] || '').trim(),
          ram: String(row['RAM'] || row['ram'] || '').trim(),
          rom: String(row['ROM'] || row['rom'] || '').trim(),
          color_eng: String(row['Color'] || row['color_eng'] || '').trim(),
        }));

        setPreviewData(transformedData);
      } catch (err) {
        setError('Error al leer el archivo Excel: ' + err.message);
      }
    };
    reader.readAsArrayBuffer(selectedFile);
  };

  const handleFileChange = (e) => processFile(e.target.files[0]);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    processFile(e.dataTransfer.files?.[0]);
  };

  const handleImport = async () => {
    if (previewData.length === 0) {
      setError('No hay datos para importar');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const models = [];
      const errors = [];

      previewData.forEach((row, index) => {
        const fila = index + 2;
        const missing = [];
        if (!row.product_id) missing.push('Product ID');
        if (!row.model_name) missing.push('Modelo');
        if (!row.sku_name) missing.push('SKU');
        if (!row.ram) missing.push('RAM');
        if (!row.rom) missing.push('ROM');
        if (!row.color_eng) missing.push('Color');

        if (missing.length > 0) {
          errors.push(`Fila ${fila}: faltan ${missing.join(', ')}`);
          return;
        }
        if (row.model_name.length > 50) {
          errors.push(`Fila ${fila}: el Modelo excede 50 caracteres`);
          return;
        }
        if (row.sku_name.length > 200) {
          errors.push(`Fila ${fila}: el SKU excede 200 caracteres`);
          return;
        }

        models.push({
          product_id: row.product_id,
          model_name: row.model_name,
          sku_name: row.sku_name,
          ram: row.ram,
          rom: row.rom,
          color_eng: row.color_eng,
        });
      });

      if (models.length === 0) {
        setError(`No se pudo importar ningún modelo:\n${errors.join('\n')}`);
        setLoading(false);
        return;
      }

      const response = await smartphoneModelService.bulkCreateSmartphoneModels({ models });
      const { created, duplicates } = response.data;

      let message = `Se importaron ${created} modelos exitosamente!`;
      if (duplicates > 0) {
        message += ` (${duplicates} Product IDs ya existían y fueron omitidos)`;
      }
      if (errors.length > 0) {
        message += `\n\nErrores de validación:\n${errors.join('\n')}`;
      }

      setSuccess(message);
      setFinished(true);
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.response?.data?.message || err.message;
      setError('Error al importar modelos: ' + errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = () => {
    try {
      const ws = XLSX.utils.aoa_to_sheet([
        ['Product ID', 'Modelo', 'SKU', 'RAM', 'ROM', 'Color'],
        ['81119', 'REDMI Note 17 Pro Max 5G', 'REDMI Note 17 Pro Max 5G Purple 8G RAM 512G ROM', '8GB', '512GB', 'Purple'],
        ['81075', 'REDMI Note 17 Pro 5G', 'REDMI Note 17 Pro 5G Sky Blue 6G RAM 256G ROM', '6GB', '256GB', 'Sky Blue'],
      ]);
      ws['!cols'] = [{ wch: 14 }, { wch: 28 }, { wch: 55 }, { wch: 8 }, { wch: 8 }, { wch: 14 }];
      const headerStyle = {
        fill: { fgColor: { rgb: '2D3F6E' } },
        font: { color: { rgb: 'FFFFFF' }, bold: true, sz: 12 },
        alignment: { horizontal: 'center', vertical: 'center' }
      };
      ['A1', 'B1', 'C1', 'D1', 'E1', 'F1'].forEach(c => { ws[c].s = headerStyle; });
      ws['!rows'] = [{ hpt: 24 }];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Modelos');

      const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'plantilla_modelos_smartphone.xlsx';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError('Error al generar la plantilla: ' + err.message);
    }
  };

  return (
    <div style={{ maxWidth: '720px', margin: '2rem auto', backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 8px 30px rgba(0,0,0,0.08)', overflow: 'hidden', width: '100%', boxSizing: 'border-box' }}>
      <div style={{ background: 'linear-gradient(135deg, #1a2340, #2d3f6e)', padding: '1.5rem 2rem', color: 'white' }}>
        <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Importar Modelos de Smartphone desde Excel</h2>
        <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', opacity: 0.75 }}>
          Los Product IDs duplicados se omiten automáticamente
        </p>
      </div>

      <div style={{ padding: '2rem' }}>
        {success && (
          <div style={{ padding: '0.85rem 1rem', marginBottom: '1.25rem', backgroundColor: '#d4edda', color: '#155724', borderRadius: '10px', fontSize: '0.875rem', whiteSpace: 'pre-line' }}>
            {success}
          </div>
        )}

        {error && (
          <div style={{ padding: '0.85rem 1rem', marginBottom: '1.25rem', backgroundColor: '#fdecea', color: '#c0392b', borderRadius: '10px', fontSize: '0.875rem', whiteSpace: 'pre-line' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
          <button onClick={downloadTemplate} style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.55rem 1.1rem', backgroundColor: '#eef2fb', color: '#2d3f6e',
            border: '1px solid #c7d3f0', borderRadius: '10px', cursor: 'pointer',
            fontSize: '0.875rem', fontWeight: 600
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Descargar Plantilla
          </button>
          <p style={{ fontSize: '0.8rem', color: '#888', margin: 0 }}>
            Columnas: <strong>Product ID</strong>, <strong>Modelo</strong>, <strong>SKU</strong>, <strong>RAM</strong>, <strong>ROM</strong>, <strong>Color</strong>
          </p>
        </div>

        <label
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: '0.6rem', padding: '2rem', marginBottom: '1.5rem', cursor: 'pointer',
            border: `2px dashed ${dragOver ? '#5470c6' : '#c7d3f0'}`,
            borderRadius: '12px',
            backgroundColor: dragOver ? '#eef2fb' : '#f8f9fb',
            transition: 'all 0.2s', textAlign: 'center'
          }}
        >
          <input type="file" accept=".xlsx,.xls" onChange={handleFileChange} style={{ display: 'none' }} />
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#5470c6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <path d="M12 18v-6"/><polyline points="9 15 12 12 15 15"/>
          </svg>
          {file ? (
            <>
              <span style={{ fontWeight: 600, color: '#1a2340', fontSize: '0.95rem' }}>{file.name}</span>
              <span style={{ fontSize: '0.8rem', color: '#888' }}>Haz clic o arrastra otro archivo para reemplazarlo</span>
            </>
          ) : (
            <>
              <span style={{ fontWeight: 600, color: '#1a2340', fontSize: '0.95rem' }}>
                Arrastra tu archivo Excel aquí
              </span>
              <span style={{ fontSize: '0.85rem', color: '#888' }}>o haz clic para seleccionarlo (.xlsx, .xls)</span>
            </>
          )}
        </label>

        {previewData.length > 0 && (
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '0.75rem', color: '#1a2340', fontSize: '0.95rem' }}>Vista Previa ({previewData.length} modelos)</h3>
            <div style={{ maxHeight: '280px', overflowY: 'auto', border: '1px solid #e5e5e5', borderRadius: '10px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead style={{ position: 'sticky', top: 0 }}>
                  <tr style={{ backgroundColor: '#f8f9fa' }}>
                    <th style={{ padding: '0.6rem 1rem', textAlign: 'left', borderBottom: '2px solid #e5e5e5', color: '#495057' }}>Product ID</th>
                    <th style={{ padding: '0.6rem 1rem', textAlign: 'left', borderBottom: '2px solid #e5e5e5', color: '#495057' }}>Modelo</th>
                    <th style={{ padding: '0.6rem 1rem', textAlign: 'left', borderBottom: '2px solid #e5e5e5', color: '#495057' }}>RAM</th>
                    <th style={{ padding: '0.6rem 1rem', textAlign: 'left', borderBottom: '2px solid #e5e5e5', color: '#495057' }}>ROM</th>
                    <th style={{ padding: '0.6rem 1rem', textAlign: 'left', borderBottom: '2px solid #e5e5e5', color: '#495057' }}>Color</th>
                  </tr>
                </thead>
                <tbody>
                  {previewData.map((m, index) => (
                    <tr key={index} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ padding: '0.6rem 1rem', color: '#333' }}>{m.product_id}</td>
                      <td style={{ padding: '0.6rem 1rem', color: '#333' }}>{m.model_name}</td>
                      <td style={{ padding: '0.6rem 1rem', color: '#333' }}>{m.ram}</td>
                      <td style={{ padding: '0.6rem 1rem', color: '#333' }}>{m.rom}</td>
                      <td style={{ padding: '0.6rem 1rem', color: '#333' }}>{m.color_eng}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: '1rem' }}>
          {finished ? (
            <button onClick={onImportComplete} style={{
              flex: 1, padding: '0.8rem', border: 'none', borderRadius: '10px', cursor: 'pointer',
              background: 'linear-gradient(135deg, #5470c6, #2d3f6e)',
              color: 'white', fontSize: '1rem', fontWeight: 'bold',
              boxShadow: '0 4px 14px rgba(84,112,198,0.3)'
            }}>
              Volver a la lista
            </button>
          ) : (
            <>
          <button onClick={handleImport} disabled={loading || previewData.length === 0} style={{
            flex: 1, padding: '0.8rem', border: 'none', borderRadius: '10px',
            cursor: (loading || previewData.length === 0) ? 'not-allowed' : 'pointer',
            background: (loading || previewData.length === 0) ? '#adb5bd' : 'linear-gradient(135deg, #5470c6, #2d3f6e)',
            color: 'white', fontSize: '1rem', fontWeight: 'bold',
            boxShadow: previewData.length > 0 ? '0 4px 14px rgba(84,112,198,0.3)' : 'none'
          }}>
            {loading ? 'Importando...' : 'Importar Modelos'}
          </button>
          <button onClick={onCancel} style={{
            flex: 1, padding: '0.8rem', backgroundColor: 'white', color: '#555',
            border: '1px solid #ddd', borderRadius: '10px', cursor: 'pointer',
            fontSize: '1rem', fontWeight: 'bold'
          }}>
            Cancelar
          </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default SmartphoneModelImport;
