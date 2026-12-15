import { useState } from 'react';
import * as XLSX from 'xlsx-js-style';
import JSZip from 'jszip';
import { capaDatabaseService, capaStoreService, brandService, brandModelService } from '../services/api';

function CapaImport({ onImportComplete, onCancel }) {
  const [file, setFile] = useState(null);
  const [previewData, setPreviewData] = useState([]);
  const [rowErrors, setRowErrors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [finished, setFinished] = useState(false);

  const normalizeHeader = (h) => String(h || '').trim().toLowerCase();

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
        const wb = XLSX.read(data, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
        if (!aoa.length) {
          setError('El archivo está vacío');
          return;
        }
        const headers = aoa[0].map(normalizeHeader);
        const col = (...names) => names.map(n => headers.indexOf(n)).find(i => i >= 0);
        const cStore = col('store code', 'store_code', 'codigo de tienda');
        const cBrand = col('marca', 'brand');
        const cModel = col('modelo', 'model');
        const cQty = col('cantidad de ventas', 'cantidad', 'qty');
        const cWeek = col('semana', 'week');
        const cYear = col('año', 'ano', 'year');
        if ([cStore, cBrand, cModel, cQty, cWeek, cYear].some(c => c === undefined || c < 0)) {
          setError('El archivo no tiene las columnas requeridas. Se necesitan: Store Code, Marca, Modelo, Cantidad de Ventas, Semana, Año');
          setPreviewData([]);
          return;
        }
        const rows = [];
        const errs = [];
        aoa.slice(1).forEach((r, idx) => {
          if (r.every(c => String(c).trim() === '')) return;
          const rowNum = idx + 2;
          const weekM = String(r[cWeek]).match(/(\d{1,2})/);
          const row = {
            store_code: String(r[cStore]).trim(),
            brand_name: String(r[cBrand]).trim(),
            model_name: String(r[cModel]).trim(),
            qty_sales: parseInt(r[cQty], 10),
            week: weekM ? parseInt(weekM[1], 10) : NaN,
            year: parseInt(r[cYear], 10),
          };
          const problems = [];
          if (!row.store_code) problems.push('sin store code');
          if (!row.model_name) problems.push('sin modelo');
          if (!Number.isInteger(row.qty_sales) || row.qty_sales < 0) problems.push('cantidad inválida');
          if (!Number.isInteger(row.week) || row.week < 1 || row.week > 53) problems.push('semana inválida');
          if (!Number.isInteger(row.year) || row.year < 2000 || row.year > 2100) problems.push('año inválido');
          if (problems.length) errs.push({ row: rowNum, reason: problems.join(', ') });
          else rows.push(row);
        });
        setRowErrors(errs);
        setPreviewData(rows);
        if (!rows.length) setError('No se encontraron filas válidas para importar');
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
      const res = await capaDatabaseService.importRows(previewData);
      const { inserted, updated, errors: serverErrors } = res.data;
      let message = `Importación completada: ${inserted} registros nuevos, ${updated} actualizados`;
      if (serverErrors.length > 0) {
        message += `\n\n${serverErrors.length} filas no se importaron:\n` +
          serverErrors.slice(0, 15).map(e => `Fila ${e.row}: ${e.reason}`).join('\n') +
          (serverErrors.length > 15 ? `\n...y ${serverErrors.length - 15} más` : '');
      }
      setSuccess(message);
      setFinished(true);
    } catch (err) {
      setError('Error al importar: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = async () => {
    try {
      const [storesRes, brandsRes, modelsRes] = await Promise.all([
        capaStoreService.getCapaStores(),
        brandService.getBrands(),
        brandModelService.getBrandModels(),
      ]);
      const storeCodes = [...new Set(storesRes.data.map(cs => cs.storeCode).filter(Boolean))].sort();
      const brandNames = brandsRes.data.map(b => b.brandName).filter(Boolean);
      // modelos agrupados por marca (nombre normalizado para rangos: sin espacios)
      const normBrand = (n) => String(n).trim().replace(/[^A-Za-z0-9]/g, '_');
      const modelsByBrand = new Map();
      modelsRes.data.forEach((m) => {
        if (!m.brandName || !m.brandModelName) return;
        const key = normBrand(m.brandName).toLowerCase();
        if (!modelsByBrand.has(key)) modelsByBrand.set(key, []);
        modelsByBrand.get(key).push(m.brandModelName);
      });

      const ws = XLSX.utils.aoa_to_sheet([
        ['Store Code', 'Marca', 'Modelo', 'Cantidad de Ventas', 'Semana', 'Año'],
        [storeCodes[0] || 'BO0000000', brandNames[0] || 'Xiaomi', 'REDMI A7 Pro', 5, 49, 2025],
      ]);
      ws['!cols'] = [{ wch: 16 }, { wch: 14 }, { wch: 26 }, { wch: 18 }, { wch: 10 }, { wch: 10 }];
      const headerStyle = {
        fill: { fgColor: { rgb: '2D3F6E' } },
        font: { color: { rgb: 'FFFFFF' }, bold: true, sz: 12 },
        alignment: { horizontal: 'center', vertical: 'center' }
      };
      ['A1', 'B1', 'C1', 'D1', 'E1', 'F1'].forEach(c => { ws[c].s = headerStyle; });
      ws['!rows'] = [{ hpt: 24 }];

      // Hoja oculta: col A = store codes, col B = marcas, y una columna de modelos por cada marca
      const brandEntries = brandNames
        .map(bn => ({ name: bn, norm: normBrand(bn), models: modelsByBrand.get(normBrand(bn).toLowerCase()) || [] }))
        .filter(e => e.models.length > 0);
      const headers = ['Store Codes', 'Marcas', ...brandEntries.map(e => `Modelos ${e.name}`)];
      const colCounts = [storeCodes.length, brandNames.length, ...brandEntries.map(e => e.models.length)];
      const maxLen = Math.max(...colCounts, 1);
      const listsData = [headers];
      for (let i = 0; i < maxLen; i++) {
        listsData.push([
          storeCodes[i] || '',
          brandNames[i] || '',
          ...brandEntries.map(e => e.models[i] || ''),
        ]);
      }
      const listsWs = XLSX.utils.aoa_to_sheet(listsData);

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'CAPA');
      XLSX.utils.book_append_sheet(wb, listsWs, 'Listas');

      const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const zip = await JSZip.loadAsync(wbout);

      // Validaciones: store code y marca con lista fija; modelo depende de la marca via INDIRECT
      let sheetXml = await zip.file('xl/worksheets/sheet1.xml').async('string');
      const validations = [];
      if (storeCodes.length > 0) {
        validations.push(
          `<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="A2:A2000"><formula1>Listas!$A$2:$A$${storeCodes.length + 1}</formula1></dataValidation>`
        );
      }
      if (brandNames.length > 0) {
        validations.push(
          `<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="B2:B2000"><formula1>Listas!$B$2:$B$${brandNames.length + 1}</formula1></dataValidation>`
        );
      }
      if (brandEntries.length > 0) {
        validations.push(
          `<dataValidation type="list" allowBlank="1" showErrorMessage="0" sqref="C2:C2000"><formula1>INDIRECT(&quot;Modelos_&quot;&amp;SUBSTITUTE(B2,&quot; &quot;,&quot;_&quot;))</formula1></dataValidation>`
        );
      }
      if (validations.length > 0) {
        const dvXml = `<dataValidations count="${validations.length}">${validations.join('')}</dataValidations>`;
        sheetXml = sheetXml.includes('<ignoredErrors>')
          ? sheetXml.replace('<ignoredErrors>', `${dvXml}<ignoredErrors>`)
          : sheetXml.replace('</worksheet>', `${dvXml}</worksheet>`);
        zip.file('xl/worksheets/sheet1.xml', sheetXml);
      }

      // workbook.xml: ocultar hoja de listas y definir rangos nombrados "Modelos_<Marca>" por marca
      let workbookXml = await zip.file('xl/workbook.xml').async('string');
      workbookXml = workbookXml.replace('<sheet name="Listas"', '<sheet name="Listas" state="hidden"');
      const colLetter = (idx) => {
        let letters = '';
        let n = idx + 1;
        while (n > 0) {
          const rem = (n - 1) % 26;
          letters = String.fromCharCode(65 + rem) + letters;
          n = Math.floor((n - 1) / 26);
        }
        return letters;
      };
      const definedNames = brandEntries.map((e, i) => {
        const col = colLetter(2 + i); // columnas C en adelante
        const safeName = `Modelos_${e.norm}`;
        return `<definedName name="${safeName}">Listas!$${col}$2:$${col}$${e.models.length + 1}</definedName>`;
      });
      if (definedNames.length > 0) {
        const dnXml = `<definedNames>${definedNames.join('')}</definedNames>`;
        workbookXml = workbookXml.includes('</sheets>')
          ? workbookXml.replace('</sheets>', `</sheets>${dnXml}`)
          : workbookXml.replace('</workbook>', `${dnXml}</workbook>`);
      }
      zip.file('xl/workbook.xml', workbookXml);

      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'plantilla_capa.xlsx';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError('Error al generar la plantilla: ' + err.message);
    }
  };

  return (
    <div style={{ maxWidth: '720px', margin: '2rem auto', backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 8px 30px rgba(0,0,0,0.08)', overflow: 'hidden', width: '100%', boxSizing: 'border-box' }}>
      <div style={{ background: 'linear-gradient(135deg, #1a2340, #2d3f6e)', padding: '1.5rem 2rem', color: 'white' }}>
        <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Importar CAPA desde Excel</h2>
        <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', opacity: 0.75 }}>
          Los registros que ya existan (misma tienda, semana, año y modelo) se actualizarán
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

        {!finished && (
          <>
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
                Columnas: <strong>Store Code</strong>, <strong>Marca</strong>, <strong>Modelo</strong>, <strong>Cantidad de Ventas</strong>, <strong>Semana</strong>, <strong>Año</strong>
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

            {rowErrors.length > 0 && (
              <div style={{ padding: '0.75rem 1rem', marginBottom: '1.25rem', backgroundColor: '#fdf3e7', border: '1px solid #f0d9b5', borderRadius: '10px', fontSize: '0.82rem', color: '#8a5a1e', maxHeight: '140px', overflowY: 'auto' }}>
                <strong>{rowErrors.length} filas omitidas</strong> por datos incompletos:
                <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.2rem' }}>
                  {rowErrors.slice(0, 15).map(e => (
                    <li key={e.row}>Fila {e.row}: {e.reason}</li>
                  ))}
                  {rowErrors.length > 15 && <li>...y {rowErrors.length - 15} más</li>}
                </ul>
              </div>
            )}

            {previewData.length > 0 && (
              <div style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ marginBottom: '0.75rem', color: '#1a2340', fontSize: '0.95rem' }}>Vista Previa ({previewData.length} registros)</h3>
                <div style={{ maxHeight: '280px', overflowY: 'auto', border: '1px solid #e5e5e5', borderRadius: '10px' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                    <thead style={{ position: 'sticky', top: 0 }}>
                      <tr style={{ backgroundColor: '#f8f9fa' }}>
                        <th style={{ padding: '0.6rem 0.75rem', textAlign: 'left', borderBottom: '2px solid #e5e5e5', color: '#495057' }}>Store Code</th>
                        <th style={{ padding: '0.6rem 0.75rem', textAlign: 'left', borderBottom: '2px solid #e5e5e5', color: '#495057' }}>Marca</th>
                        <th style={{ padding: '0.6rem 0.75rem', textAlign: 'left', borderBottom: '2px solid #e5e5e5', color: '#495057' }}>Modelo</th>
                        <th style={{ padding: '0.6rem 0.75rem', textAlign: 'center', borderBottom: '2px solid #e5e5e5', color: '#495057' }}>Cant.</th>
                        <th style={{ padding: '0.6rem 0.75rem', textAlign: 'center', borderBottom: '2px solid #e5e5e5', color: '#495057' }}>Semana</th>
                        <th style={{ padding: '0.6rem 0.75rem', textAlign: 'center', borderBottom: '2px solid #e5e5e5', color: '#495057' }}>Año</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.slice(0, 200).map((row, index) => (
                        <tr key={index} style={{ borderBottom: '1px solid #eee' }}>
                          <td style={{ padding: '0.6rem 0.75rem', color: '#333' }}>{row.store_code}</td>
                          <td style={{ padding: '0.6rem 0.75rem', color: '#333' }}>{row.brand_name}</td>
                          <td style={{ padding: '0.6rem 0.75rem', color: '#333' }}>{row.model_name}</td>
                          <td style={{ padding: '0.6rem 0.75rem', color: '#333', textAlign: 'center' }}>{row.qty_sales}</td>
                          <td style={{ padding: '0.6rem 0.75rem', color: '#333', textAlign: 'center' }}>{row.week}</td>
                          <td style={{ padding: '0.6rem 0.75rem', color: '#333', textAlign: 'center' }}>{row.year}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {previewData.length > 200 && (
                    <p style={{ padding: '0.5rem 0.75rem', margin: 0, fontSize: '0.78rem', color: '#888' }}>
                      Mostrando 200 de {previewData.length} registros
                    </p>
                  )}
                </div>
              </div>
            )}
          </>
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
                {loading ? 'Importando...' : 'Importar Registros'}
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

export default CapaImport;
