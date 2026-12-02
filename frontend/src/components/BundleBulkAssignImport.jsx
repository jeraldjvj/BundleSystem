import { useState } from 'react';
import * as XLSX from 'xlsx-js-style';
import JSZip from 'jszip';
import { bundleService, userService } from '../services/api';

function BundleBulkAssignImport({ onImportComplete, onCancel }) {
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
          serial_number: String(row['Serial Number'] || row['Número de Serie'] || row['serial_number'] || '').trim(),
          mi_id: String(row['MI ID'] || row['Mi Id'] || row['mi_id'] || '').trim(),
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
      const validRows = [];
      const validationErrors = [];

      for (const row of previewData) {
        if (!row.serial_number) {
          validationErrors.push(`Fila sin Serial Number (MI ID ${row.mi_id || 'vacío'})`);
          continue;
        }
        if (!row.mi_id) {
          validationErrors.push(`${row.serial_number}: falta el MI ID del usuario destino`);
          continue;
        }
        validRows.push({ serial_number: row.serial_number, mi_id: row.mi_id });
      }

      if (validRows.length === 0) {
        setError(`No se pudo asignar ningún bandeo:\n${validationErrors.join('\n')}`);
        setLoading(false);
        return;
      }

      const response = await bundleService.bulkAssignBundles({ assignments: validRows });
      const { assigned, errors: backendErrors = [] } = response.data;

      let message = `Se asignaron ${assigned} bandeos exitosamente!`;
      const allErrors = [...validationErrors, ...backendErrors.map(e => `${e.serial_number}: ${e.error}`)];
      if (allErrors.length > 0) {
        message += `\n\nErrores (${allErrors.length}):\n${allErrors.join('\n')}`;
      }

      setSuccess(message);
      setFinished(true);
    } catch (err) {
      setError('Error al asignar bandeos: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = async () => {
    try {
      const usersRes = await userService.getUsers();
      const activeUsers = usersRes.data
        .filter(u => String(u.status).toLowerCase() === 'active' && u.levelUser !== 'Inspector')
        .map(u => ({
          miId: u.miId,
          name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email || '',
        }));

      // Hoja principal con encabezados y filas de ejemplo
      const ws = XLSX.utils.aoa_to_sheet([
        ['Serial Number', 'MI ID'],
        ['1267000', activeUsers[0]?.miId || ''],
        ['1267001', activeUsers[0]?.miId || ''],
      ]);
      ws['!cols'] = [{ wch: 24 }, { wch: 24 }];
      const headerStyle = {
        fill: { fgColor: { rgb: '2D3F6E' } },
        font: { color: { rgb: 'FFFFFF' }, bold: true, sz: 12 },
        alignment: { horizontal: 'center', vertical: 'center' }
      };
      ['A1', 'B1'].forEach(c => { ws[c].s = headerStyle; });
      ws['!rows'] = [{ hpt: 24 }];

      // Hoja oculta con la lista de usuarios para el desplegable y referencia de nombres
      const listsData = [['MI ID', 'Usuario']];
      for (const u of activeUsers) {
        listsData.push([u.miId, u.name]);
      }
      const listsWs = XLSX.utils.aoa_to_sheet(listsData);

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Asignaciones');
      XLSX.utils.book_append_sheet(wb, listsWs, 'Listas');

      const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });

      // Inyectar validación de datos (lista desplegable de MI IDs) en la columna B
      const zip = await JSZip.loadAsync(wbout);
      let sheetXml = await zip.file('xl/worksheets/sheet1.xml').async('string');

      if (activeUsers.length > 0) {
        const dvXml = `<dataValidations count="1"><dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="B2:B10000"><formula1>Listas!$A$2:$A$${activeUsers.length + 1}</formula1></dataValidation></dataValidations>`;
        sheetXml = sheetXml.includes('<ignoredErrors>')
          ? sheetXml.replace('<ignoredErrors>', `${dvXml}<ignoredErrors>`)
          : sheetXml.replace('</worksheet>', `${dvXml}</worksheet>`);
        zip.file('xl/worksheets/sheet1.xml', sheetXml);
      }

      // Ocultar la hoja de listas
      let workbookXml = await zip.file('xl/workbook.xml').async('string');
      workbookXml = workbookXml.replace('<sheet name="Listas"', '<sheet name="Listas" state="hidden"');
      zip.file('xl/workbook.xml', workbookXml);

      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'plantilla_asignacion_masiva.xlsx';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError('Error al generar la plantilla: ' + err.message);
    }
  };

  return (
    <div style={{ maxWidth: '720px', margin: '2rem auto', backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 8px 30px rgba(0,0,0,0.08)', overflow: 'hidden', width: '100%', boxSizing: 'border-box' }}>
      <div style={{ background: 'linear-gradient(135deg, #1a2340, #2d3f6e)', padding: '1.5rem 2rem', color: 'white' }}>
        <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Asignar Bandeos Masivo desde Excel</h2>
        <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', opacity: 0.75 }}>
          Asigna bandeos disponibles a usuarios por su MI ID — solo bandeos de tu inventario o equipo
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
            Columnas: <strong>Serial Number</strong>, <strong>MI ID</strong> (con lista desplegable de usuarios)
          </p>
        </div>

        {/* Zona drag & drop */}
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
            <h3 style={{ marginBottom: '0.75rem', color: '#1a2340', fontSize: '0.95rem' }}>Vista Previa ({previewData.length} asignaciones)</h3>
            <div style={{ maxHeight: '280px', overflowY: 'auto', border: '1px solid #e5e5e5', borderRadius: '10px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead style={{ position: 'sticky', top: 0 }}>
                  <tr style={{ backgroundColor: '#f8f9fa' }}>
                    <th style={{ padding: '0.6rem 1rem', textAlign: 'left', borderBottom: '2px solid #e5e5e5', color: '#495057' }}>Serial Number</th>
                    <th style={{ padding: '0.6rem 1rem', textAlign: 'left', borderBottom: '2px solid #e5e5e5', color: '#495057' }}>MI ID destino</th>
                  </tr>
                </thead>
                <tbody>
                  {previewData.map((row, index) => (
                    <tr key={index} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ padding: '0.6rem 1rem', color: '#333' }}>{row.serial_number}</td>
                      <td style={{ padding: '0.6rem 1rem', color: '#333' }}>{row.mi_id}</td>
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
            {loading ? 'Asignando...' : 'Asignar Bandeos'}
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

export default BundleBulkAssignImport;
