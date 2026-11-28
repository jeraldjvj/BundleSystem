import { useState, useEffect } from 'react';
import { projectService, smartphoneModelService } from '../services/api';

function ProjectForm({ project, onSave, onCancel }) {
  const [formData, setFormData] = useState({
    project_name: '',
    start_date: '',
    status: 'active',
    limiter_per_client: 0,
  });

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [allModels, setAllModels] = useState([]);
  const [selectedModelIds, setSelectedModelIds] = useState([]);
  const [modelSearch, setModelSearch] = useState('');

  useEffect(() => {
    smartphoneModelService.getSmartphoneModels()
      .then(res => setAllModels(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (project) {
      setFormData({
        project_name: project.projectName,
        start_date: project.startDate ? project.startDate.split('T')[0] : '',
        status: project.status || 'active',
        limiter_per_client: project.limiterPerClient || 0,
      });
      // Cargar los modelos ya asignados al proyecto
      projectService.getProject(project.projectId)
        .then(res => setSelectedModelIds(res.data.deviceModelIds || []))
        .catch(() => setSelectedModelIds([]));
    }
  }, [project]);

  const toggleModel = (modelId) => {
    setSelectedModelIds(prev =>
      prev.includes(modelId) ? prev.filter(id => id !== modelId) : [...prev, modelId]
    );
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    try {
      const payload = { ...formData, device_model_ids: selectedModelIds };
      if (project) {
        await projectService.updateProject(project.projectId, payload);
        setMessage('Proyecto actualizado exitosamente!');
      } else {
        await projectService.createProject(payload);
        setMessage('Proyecto creado exitosamente!');
      }
      
      setTimeout(() => {
        onSave();
      }, 1000);
    } catch (err) {
      setError('Error al guardar proyecto: ' + (err.response?.data?.message || err.message));
      console.error('Error:', err);
    }
  };

  return (
    <div style={{ maxWidth: '600px', margin: '2rem auto', padding: '2rem', borderRadius: '16px', boxShadow: '0 8px 30px rgba(0,0,0,0.08)', width: '100%', boxSizing: 'border-box' }}>
      <h2 style={{ color: '#1a2340' }}>{project ? 'Editar Proyecto' : 'Crear Proyecto'}</h2>
      
      {message && (
        <div style={{ padding: '1rem', marginBottom: '1rem', backgroundColor: '#d4edda', color: '#155724', borderRadius: '10px' }}>
          {message}
        </div>
      )}
      
      {error && (
        <div style={{ padding: '1rem', marginBottom: '1rem', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '10px' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '1rem' }}>
          <label htmlFor="project_name" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            Nombre del Proyecto:
          </label>
          <input
            type="text"
            id="project_name"
            name="project_name"
            value={formData.project_name}
            onChange={handleChange}
            required
            maxLength={60}
            style={{ width: '100%', padding: '0.7rem 0.9rem', border: '1px solid #e0e0e0', borderRadius: '10px', fontSize: '0.95rem', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none', boxSizing: 'border-box' }}
          />
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label htmlFor="start_date" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            Fecha de Inicio:
          </label>
          <input
            type="date"
            id="start_date"
            name="start_date"
            value={formData.start_date}
            onChange={handleChange}
            required
            style={{ width: '100%', padding: '0.7rem 0.9rem', border: '1px solid #e0e0e0', borderRadius: '10px', fontSize: '0.95rem', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none', boxSizing: 'border-box' }}
          />
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <label htmlFor="limiter_per_client" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            Límite por Cliente (0 = sin límite):
          </label>
          <input
            type="number"
            id="limiter_per_client"
            name="limiter_per_client"
            value={formData.limiter_per_client}
            onChange={handleChange}
            min="0"
            style={{ width: '100%', padding: '0.7rem 0.9rem', border: '1px solid #e0e0e0', borderRadius: '10px', fontSize: '0.95rem', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none', boxSizing: 'border-box' }}
          />
          <p style={{ margin: '0.5rem 0 0', fontSize: '0.8rem', color: '#666' }}>
            Número máximo de entregas por cliente (CI) en este proyecto. 0 significa sin límite.
          </p>
        </div>

        {/* Modelos de dispositivos disponibles para el proyecto */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            Modelos Disponibles ({selectedModelIds.length} seleccionados):
          </label>
          <input
            type="text"
            placeholder="Buscar modelo..."
            value={modelSearch}
            onChange={(e) => setModelSearch(e.target.value)}
            style={{ width: '100%', padding: '0.55rem 0.9rem', marginBottom: '0.5rem', border: '1px solid #e0e0e0', borderRadius: '10px', fontSize: '0.875rem', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none', boxSizing: 'border-box' }}
          />
          <div style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid #e0e0e0', borderRadius: '10px', backgroundColor: '#f8f9fa' }}>
            {allModels
              .filter(m => {
                const q = modelSearch.toLowerCase();
                if (!q) return true;
                return (m.modelName || '').toLowerCase().includes(q)
                  || (m.skuName || '').toLowerCase().includes(q)
                  || String(m.productId || '').includes(q);
              })
              .map(m => {
                const selected = selectedModelIds.includes(m.smartphoneModelId);
                return (
                  <div
                    key={m.smartphoneModelId}
                    onClick={() => toggleModel(m.smartphoneModelId)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '0.6rem',
                      padding: '0.55rem 0.9rem', cursor: 'pointer',
                      borderBottom: '1px solid #eee',
                      backgroundColor: selected ? '#e3ecfd' : 'transparent'
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => {}}
                      onClick={(e) => e.stopPropagation()}
                      style={{ pointerEvents: 'none', accentColor: '#5470c6', width: '16px', height: '16px' }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '0.875rem', color: '#1a2340', fontWeight: 600 }}>{m.modelName}</div>
                      <div style={{ fontSize: '0.75rem', color: '#888', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {m.skuName}
                      </div>
                    </div>
                  </div>
                );
              })}
            {allModels.length === 0 && (
              <div style={{ padding: '1rem', textAlign: 'center', color: '#888', fontSize: '0.85rem' }}>
                No hay modelos registrados
              </div>
            )}
          </div>
          <p style={{ margin: '0.5rem 0 0', fontSize: '0.8rem', color: '#666' }}>
            Selecciona los modelos de smartphone que se pueden entregar en este proyecto.
          </p>
        </div>

        {project && (
        <div style={{ marginBottom: '1rem' }}>
          <label htmlFor="status" style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            Estado:
          </label>
          <select
            id="status"
            name="status"
            value={formData.status}
            onChange={handleChange}
            style={{ width: '100%', padding: '0.7rem 0.9rem', border: '1px solid #e0e0e0', borderRadius: '10px', fontSize: '0.95rem', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light', outline: 'none', boxSizing: 'border-box' }}
          >
            <option value="active">Active</option>
            <option value="completed">Completed</option>
          </select>
        </div>
        )}

        <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
          <button
            type="submit"
            style={{
              flex: 1,
              padding: '0.75rem',
              background: 'linear-gradient(135deg, #5470c6, #2d3f6e)',
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              cursor: 'pointer',
              fontSize: '1rem',
              fontWeight: 'bold'
            }}
          >
            {project ? 'Actualizar' : 'Crear'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            style={{
              flex: 1,
              padding: '0.75rem',
              backgroundColor: '#adb5bd',
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              cursor: 'pointer',
              fontSize: '1rem',
              fontWeight: 'bold'
            }}
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}

export default ProjectForm;
