import axios from 'axios';

// VITE_API_URL permite apuntar a una API en otro dominio en producción.
// Sin la variable, se usa el mismo host en el puerto 3000 (modo desarrollo / LAN).
const API_BASE = (import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:3000`).replace(/\/+$/, '');
const API_URL = `${API_BASE}/api/v1`;

export { API_BASE };

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Enviar el JWT de la sesión en cada petición para autenticar al usuario
api.interceptors.request.use((config) => {
  try {
    const stored = JSON.parse(localStorage.getItem('user') || 'null');
    const token = stored?.token;
    if (token) config.headers['Authorization'] = `Bearer ${token}`;
  } catch { /* ignore */ }
  return config;
});

// 403 por cuenta inactiva o 401 por token expirado/inválido → cerrar sesión
// (el login y el cambio de contraseña se excluyen: sus errores los maneja la propia pantalla)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthRequest = url.includes('/login') || url.includes('/change-password');
    const msg = error.response?.data?.error || '';
    if (!isAuthRequest && ((status === 403 && msg.toLowerCase().includes('inactiva')) || status === 401)) {
      localStorage.removeItem('user');
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

export const authService = {
  login: (email, password) => api.post('/login', { email, password }),
  changePassword: (currentPassword, newPassword) => api.post('/change-password', { currentPassword, newPassword }),
  logout: () => api.post('/logout'),
};

export const userService = {
  getUsers: () => api.get('/users'),
  getUser: (id) => api.get(`/users/${id}`),
  getUserByMiId: (miId) => api.get(`/users/by-mi-id/${encodeURIComponent(miId)}`),
  createUser: (data) => api.post('/users', data),
  updateUser: (id, data) => api.patch(`/users/${id}`, data),
  deleteUser: (id) => api.delete(`/users/${id}`),
};

export const storeService = {
  getStores: () => api.get('/stores'),
  getStore: (code) => api.get(`/stores/${code}`),
  getStoresByUser: () => api.get('/stores/mine'),
  createStore: (data) => api.post('/stores', data),
  bulkCreateStores: (data) => api.post('/stores/bulk', data),
  updateStore: (code, data) => api.patch(`/stores/${code}`, data),
  deleteStore: (code) => api.delete(`/stores/${code}`),
};

export const projectService = {
  getProjects: () => api.get('/projects'),
  getProject: (id) => api.get(`/projects/${id}`),
  createProject: (data) => api.post('/projects', data),
  updateProject: (id, data) => api.patch(`/projects/${id}`, data),
  deleteProject: (id) => api.delete(`/projects/${id}`),
};

export const bundleColorService = {
  getBundleColors: () => api.get('/bundle-colors'),
  getBundleColor: (id) => api.get(`/bundle-colors/${id}`),
  createBundleColor: (data) => api.post('/bundle-colors', data),
  updateBundleColor: (id, data) => api.patch(`/bundle-colors/${id}`, data),
  deleteBundleColor: (id) => api.delete(`/bundle-colors/${id}`),
};

export const bundleModelService = {
  getBundleModels: () => api.get('/bundle-models'),
  getBundleModel: (id) => api.get(`/bundle-models/${id}`),
  createBundleModel: (data) => api.post('/bundle-models', data),
  updateBundleModel: (id, data) => api.patch(`/bundle-models/${id}`, data),
  deleteBundleModel: (id) => api.delete(`/bundle-models/${id}`),
};

export const smartphoneModelService = {
  getSmartphoneModels: () => api.get('/smartphone-models'),
  getSmartphoneModel: (id) => api.get(`/smartphone-models/${id}`),
  createSmartphoneModel: (data) => api.post('/smartphone-models', data),
  updateSmartphoneModel: (id, data) => api.patch(`/smartphone-models/${id}`, data),
  deleteSmartphoneModel: (id) => api.delete(`/smartphone-models/${id}`),
  bulkCreateSmartphoneModels: (data) => api.post('/smartphone-models/bulk', data),
};

export const distributorService = {
  getDistributors: () => api.get('/distributors'),
  getDistributor: (id) => api.get(`/distributors/${id}`),
  createDistributor: (data) => api.post('/distributors', data),
  updateDistributor: (id, data) => api.patch(`/distributors/${id}`, data),
  deleteDistributor: (id) => api.delete(`/distributors/${id}`),
};

export const smartphoneService = {
  getSmartphones: () => api.get('/smartphones'),
  getSmartphone: (id) => api.get(`/smartphones/${id}`),
  getByImei: (imei) => api.get(`/smartphones/imei/${encodeURIComponent(imei)}`),
  createSmartphone: (data) => api.post('/smartphones', data),
  bulkCreateSmartphones: (data) => api.post('/smartphones/bulk', data),
  updateSmartphone: (id, data) => api.patch(`/smartphones/${id}`, data),
  deleteSmartphone: (id) => api.delete(`/smartphones/${id}`),
};

export const bundleService = {
  getBundles: () => api.get('/bundles'),
  getBundle: (id) => api.get(`/bundles/${id}`),
  createBundle: (data) => api.post('/bundles', data),
  bulkCreateBundles: (data) => api.post('/bundles/bulk', data),
  bulkAssignBundles: (data) => api.post('/bundles/bulk-assign', data),
  updateBundle: (id, data) => api.patch(`/bundles/${id}`, data),
  assignBundle: (id, data) => api.post(`/bundles/${id}/assign`, data),
  requestTransfer: (id, data) => api.post(`/bundles/${id}/transfer-request`, data),
  getPendingTransfers: () => api.get('/bundles/transfers/pending'),
  getOutgoingTransfers: () => api.get('/bundles/transfers/outgoing'),
  getTransferHistory: () => api.get('/bundles/transfers/history'),
  getAllTransferHistory: () => api.get('/bundles/transfers/history/all'),
  cancelTransfer: (id) => api.post(`/bundles/transfers/${id}/cancel`),
  bulkTransfer: (transfers) => api.post('/bundles/bulk-transfer', { transfers }),
  approveTransfer: (id) => api.post(`/bundles/transfers/${id}/approve`),
  rejectTransfer: (id) => api.post(`/bundles/transfers/${id}/reject`),
  verifySerial: (serial) => api.get(`/bundles/verify-serial/${encodeURIComponent(serial)}`),
  deleteBundle: (id) => api.delete(`/bundles/${id}`),
};

export const reportService = {
  getInventoryStatus: () => api.get('/reports/inventory-status'),
  getEventualStatus: () => api.get('/reports/eventual-status'),
  getSummary: ({ projectId, projectStatus } = {}) => api.get('/reports/summary', {
    params: {
      ...(projectId ? { projectId } : {}),
      ...(projectStatus ? { projectStatus } : {}),
    },
  }),
};

export const saleService = {
  checkImei: (imei) => api.get(`/sales/check-imei/${encodeURIComponent(imei)}`),
  getMySales: () => api.get('/sales/mine'),
  getSales: () => api.get('/sales'),
  updateSale: (id, data) => api.put(`/sales/${id}`, data),
  deleteSale: (id) => api.delete(`/sales/${id}`),
  createSale: (data) => api.post('/sales', data),
  updateDistributors: () => api.post('/sales/update-distributors'),
  getRouteSales: () => api.get('/sales/route'),
  getTeamPendingSales: () => api.get('/sales/team-pending'),
  markUploadedXR: (data) => api.post('/sales/mark-uploaded-xr', data),
};

export const brandService = {
  getBrands: () => api.get('/brands'),
  uploadLogo: (file) => {
    const formData = new FormData();
    formData.append('logo', file);
    return api.post('/brands/upload-logo', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  createBrand: (data) => api.post('/brands', data),
  updateBrand: (id, data) => api.patch(`/brands/${id}`, data),
  deleteBrand: (id) => api.delete(`/brands/${id}`),
};

export const brandModelService = {
  getBrandModels: () => api.get('/brand-models'),
  createBrandModel: (data) => api.post('/brand-models', data),
  updateBrandModel: (id, data) => api.patch(`/brand-models/${id}`, data),
  deleteBrandModel: (id) => api.delete(`/brand-models/${id}`),
};

export const capaDatabaseService = {
  getCapaDatabase: () => api.get('/capa-database'),
  getWeeklyEntries: (capaStoresId, week) => api.get('/capa-database/weekly', { params: { capa_stores_id: capaStoresId, week } }),
  getWeeklySummary: (week) => api.get('/capa-database/weekly-summary', { params: { week } }),
  saveWeekly: (data) => api.post('/capa-database/weekly', data),
  updateCapaRecord: (id, data) => api.patch(`/capa-database/${id}`, data),
  deleteCapaRecord: (id) => api.delete(`/capa-database/${id}`),
  importRows: (rows) => api.post('/capa-database/import', { rows }),
  getCapaReport: (week) => api.get('/capa-database/report', { params: { week } }),
  getAvailableWeeks: () => api.get('/capa-database/weeks'),
};

export const capaStoreService = {
  getCapaStores: () => api.get('/capa-stores'),
  getMyCapaStores: () => api.get('/capa-stores/mine'),
  createCapaStore: (data) => api.post('/capa-stores', data),
  updateCapaStore: (id, data) => api.patch(`/capa-stores/${id}`, data),
  deleteCapaStore: (id) => api.delete(`/capa-stores/${id}`),
};

export const aiotService = {
  getAreas: () => api.get('/aiot/areas'),
  getStores: () => api.get('/aiot/stores'),
  createStore: (data) => api.post('/aiot/stores', data),
  updateStore: (id, data) => api.patch('/aiot/stores/' + id, data),
  deleteStore: (id) => api.delete('/aiot/stores/' + id),
  getMonthlyTargets: () => api.get('/aiot/monthly-targets'),
  createMonthlyTarget: (data) => api.post('/aiot/monthly-targets', data),
  updateMonthlyTarget: (id, data) => api.patch('/aiot/monthly-targets/' + id, data),
  deleteMonthlyTarget: (id) => api.delete('/aiot/monthly-targets/' + id),
  getModels: () => api.get('/aiot/models'),
  createModel: (data) => api.post('/aiot/models', data),
  updateModel: (id, data) => api.patch('/aiot/models/' + id, data),
  deleteModel: (id) => api.delete('/aiot/models/' + id),
  getSt2Database: () => api.get('/aiot/st2-database'),
    updateSt2: (id, data) => api.patch(`/aiot/st2/${id}`, data),
    deleteSt2: (id) => api.delete(`/aiot/st2/${id}`),
  getMetaReport: () => api.get('/aiot/meta-report'),
  getSt2FormData: () => api.get('/aiot/st2-form-data'),
  createSt2Record: (formData) => api.post('/aiot/st2', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

export const storesInRouteService = {
  getAll: () => api.get('/stores-in-route'),
  getMine: () => api.get('/stores-in-route/mine'),
  update: (id, data) => api.patch(`/stores-in-route/${id}`, data),
  remove: (id) => api.delete(`/stores-in-route/${id}`),
  bulkUpsert: (data) => api.post('/stores-in-route/bulk-upsert', data),
};

export const bundleDeliveredService = {
  getDeliveries: () => api.get('/bundle-delivered'),
  createDelivery: (data) => api.post('/bundle-delivered', data),
  updateDelivery: (id, data) => api.patch(`/bundle-delivered/${id}`, data),
  deleteDelivery: (id) => api.delete(`/bundle-delivered/${id}`),
  uploadPicture: (file) => {
    const fd = new FormData();
    fd.append('picture', file);
    return api.post('/bundle-delivered/upload-picture', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export default api;
