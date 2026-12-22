import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { storeService } from './services/api';
import Login from './components/Login';
import ForcePasswordChange from './components/ForcePasswordChange';
import UserForm from './components/UserForm';
import UserList from './components/UserList';
import StoreList from './components/StoreList';
import StoreForm from './components/StoreForm';
import StoreImport from './components/StoreImport';
import StoresInRouteList from './components/StoresInRouteList';
import SalesCollector from './components/SalesCollector';
import SalesSupervision from './components/SalesSupervision';
import AiotStores from './components/AiotStores';
import St2Upload from './components/St2Upload';
import AiotMonthlyTargets from './components/AiotMonthlyTargets';
import AiotModels from './components/AiotModels';
import AiotSt2Database from './components/AiotSt2Database';
import AiotMetaReport from './components/AiotMetaReport';
import StoreAssignForm from './components/StoreAssignForm';
import StoreBatchAssignImport from './components/StoreBatchAssignImport';
import ProjectForm from './components/ProjectForm';
import ProjectList from './components/ProjectList';
import BundleModelForm from './components/BundleModelForm';
import BundleModelList from './components/BundleModelList';
import SmartphoneModelForm from './components/SmartphoneModelForm';
import SmartphoneModelList from './components/SmartphoneModelList';
import DistributorForm from './components/DistributorForm';
import DistributorList from './components/DistributorList';
import BrandList from './components/BrandList';
import BrandModelList from './components/BrandModelList';
import CapaStoreList from './components/CapaStoreList';
import CapaDetail from './components/CapaDetail';
import CapaWeeklyUpload from './components/CapaWeeklyUpload';
import CapaReport from './components/CapaReport';
import BundleForm from './components/BundleForm';
import BundleList from './components/BundleList';
import InventoryStatus from './components/InventoryStatus';
import EventualStatus from './components/EventualStatus';
import BundleImport from './components/BundleImport';
import BundleBulkAssignImport from './components/BundleBulkAssignImport';
import BundleAssignForm from './components/BundleAssignForm';
import SmartphoneForm from './components/SmartphoneForm';
import SmartphoneList from './components/SmartphoneList';
import SmartphoneImport from './components/SmartphoneImport';
import SmartphoneModelImport from './components/SmartphoneModelImport';
import BundleDeliveryForm from './components/BundleDeliveryForm';
import BundleShareForm from './components/BundleShareForm';
import ReceiveBundles from './components/ReceiveBundles';
import ReportsDashboard from './components/ReportsDashboard';
import DeliveryDetail from './components/DeliveryDetail';
import SalesUpload from './components/SalesUpload';
import SalesRecords from './components/SalesRecords';
import SaleDetail from './components/SaleDetail';
import Navbar from './components/Navbar';
import './App.css';

// Nivel Eventual: solo tiene acceso a "Subir Ventas" y trabaja sobre una de sus tiendas asignadas
function EventualApp({ user }) {
  const storageKey = `selectedStore_${user.userId}`;
  const [stores, setStores] = useState([]);
  const [storesLoading, setStoresLoading] = useState(true);
  const [selectedCode, setSelectedCode] = useState(() => localStorage.getItem(storageKey) || '');
  const [view, setView] = useState('salesUpload');

  useEffect(() => {
    storeService.getStoresByUser()
      .then(res => setStores(res.data))
      .catch(() => setStores([]))
      .finally(() => setStoresLoading(false));
  }, [user.userId]);

  const selectedStore = stores.find(s => String(s.storeCode) === selectedCode) || stores[0] || null;

  const handleSelectStore = (store) => {
    setSelectedCode(String(store.storeCode));
    localStorage.setItem(storageKey, String(store.storeCode));
  };

  return (
    <div style={{ margin: 0, padding: 0, width: '100%', minHeight: '100vh', overflowX: 'hidden' }}>
      <Navbar
        currentView={view}
        onViewChange={setView}
        canAccessReports={false}
        canAccessReceive={false}
        canAccessSales
        stores={stores}
        selectedStore={selectedStore}
        onSelectStore={handleSelectStore}
      />
      <main style={{ backgroundColor: '#f8f9fa', minHeight: 'calc(100vh)', margin: 0, padding: '4rem 1rem 1rem 1rem', width: '100%', boxSizing: 'border-box' }}>
        {view === 'salesUpload' ? (
          <SalesUpload selectedStore={selectedStore} storesLoading={storesLoading} />
        ) : (
          <SalesRecords />
        )}
      </main>
    </div>
  );
}

function AppContent() {
  const { user, logout } = useAuth();
  const [currentView, setCurrentView] = useState('reports');
  const [editingStore, setEditingStore] = useState(null);
  const [showStoreForm, setShowStoreForm] = useState(false);
  const [showStoreImport, setShowStoreImport] = useState(false);
  const [assigningStore, setAssigningStore] = useState(null);
  const [showStoreAssign, setShowStoreAssign] = useState(false);
  const [showStoreBatchImport, setShowStoreBatchImport] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [showUserForm, setShowUserForm] = useState(false);
  const [userListRefresh, setUserListRefresh] = useState(0);
  const [editingProject, setEditingProject] = useState(null);
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [projectListRefresh, setProjectListRefresh] = useState(0);
  const [editingBundleModel, setEditingBundleModel] = useState(null);
  const [showBundleModelForm, setShowBundleModelForm] = useState(false);
  const [bundleModelListRefresh, setBundleModelListRefresh] = useState(0);
  const [editingSmartphoneModel, setEditingSmartphoneModel] = useState(null);
  const [showSmartphoneModelForm, setShowSmartphoneModelForm] = useState(false);
  const [smartphoneModelListRefresh, setSmartphoneModelListRefresh] = useState(0);
  const [showSmartphoneModelImport, setShowSmartphoneModelImport] = useState(false);
  const [editingDistributor, setEditingDistributor] = useState(null);
  const [showDistributorForm, setShowDistributorForm] = useState(false);
  const [distributorListRefresh, setDistributorListRefresh] = useState(0);
  const [editingBundle, setEditingBundle] = useState(null);
  const [showBundleForm, setShowBundleForm] = useState(false);
  const [showBundleImport, setShowBundleImport] = useState(false);
  const [showBundleBulkAssign, setShowBundleBulkAssign] = useState(false);
  const [assigningBundle, setAssigningBundle] = useState(null);
  const [showBundleAssign, setShowBundleAssign] = useState(false);
  const [bundleListRefresh, setBundleListRefresh] = useState(0);
  const [editingSmartphone, setEditingSmartphone] = useState(null);
  const [showSmartphoneForm, setShowSmartphoneForm] = useState(false);
  const [showSmartphoneImport, setShowSmartphoneImport] = useState(false);
  const [smartphoneListRefresh, setSmartphoneListRefresh] = useState(0);
  const [deliveryFormKey, setDeliveryFormKey] = useState(0);

  const handleViewChange = (view) => {
    setCurrentView(view);
    setShowStoreForm(false);
    setShowStoreImport(false);
    setShowStoreAssign(false);
    setAssigningStore(null);
    setShowStoreBatchImport(false);
    setEditingStore(null);
    setShowUserForm(false);
    setEditingUser(null);
    setShowProjectForm(false);
    setEditingProject(null);
    setShowBundleModelForm(false);
    setEditingBundleModel(null);
    setShowSmartphoneModelForm(false);
    setEditingSmartphoneModel(null);
    setShowDistributorForm(false);
    setEditingDistributor(null);
    setShowBundleForm(false);
    setShowBundleImport(false);
    setShowBundleBulkAssign(false);
    setShowBundleAssign(false);
    setEditingBundle(null);
    setAssigningBundle(null);
    setShowSmartphoneForm(false);
    setShowSmartphoneImport(false);
    setEditingSmartphone(null);
  };

  const handleEditSmartphone = (smartphone) => {
    setEditingSmartphone(smartphone);
    setShowSmartphoneForm(true);
  };

  const handleCreateSmartphone = () => {
    setEditingSmartphone(null);
    setShowSmartphoneForm(true);
  };

  const handleSmartphoneSave = () => {
    setShowSmartphoneForm(false);
    setEditingSmartphone(null);
    setSmartphoneListRefresh(prev => prev + 1);
  };

  const handleSmartphoneCancel = () => {
    setShowSmartphoneForm(false);
    setEditingSmartphone(null);
  };

  const handleImportSmartphone = () => {
    setShowSmartphoneImport(true);
  };

  const handleSmartphoneImportComplete = () => {
    setShowSmartphoneImport(false);
    setSmartphoneListRefresh(prev => prev + 1);
  };

  const handleSmartphoneImportCancel = () => {
    setShowSmartphoneImport(false);
  };

  const handleEditBundle = (bundle) => {
    setEditingBundle(bundle);
    setShowBundleForm(true);
  };

  const handleCreateBundle = () => {
    setEditingBundle(null);
    setShowBundleForm(true);
  };

  const handleImportBundle = () => {
    setShowBundleImport(true);
  };

  const handleBulkAssignBundle = () => {
    setShowBundleBulkAssign(true);
  };

  const handleBundleSave = () => {
    setShowBundleForm(false);
    setEditingBundle(null);
    setBundleListRefresh(prev => prev + 1);
  };

  const handleBundleCancel = () => {
    setShowBundleForm(false);
    setEditingBundle(null);
  };

  const handleBundleBulkAssignComplete = () => {
    setShowBundleBulkAssign(false);
    setBundleListRefresh(prev => prev + 1);
  };
  const handleBundleBulkAssignCancel = () => {
    setShowBundleBulkAssign(false);
  };
  const handleBundleImportComplete = () => {
    setShowBundleImport(false);
    setBundleListRefresh(prev => prev + 1);
  };

  const handleBundleImportCancel = () => {
    setShowBundleImport(false);
  };

  const handleAssignBundle = (bundle) => {
    setAssigningBundle(bundle);
    setShowBundleAssign(true);
  };

  const handleBundleAssignSave = () => {
    setShowBundleAssign(false);
    setAssigningBundle(null);
    setBundleListRefresh(prev => prev + 1);
  };

  const handleBundleAssignCancel = () => {
    setShowBundleAssign(false);
    setAssigningBundle(null);
  };

  const handleEditUser = (user) => {
    setEditingUser(user);
    setShowUserForm(true);
  };

  const handleCreateUser = () => {
    setEditingUser(null);
    setShowUserForm(true);
  };

  const handleUserSave = () => {
    setShowUserForm(false);
    setEditingUser(null);
    setUserListRefresh(prev => prev + 1);
  };

  const handleUserCancel = () => {
    setShowUserForm(false);
    setEditingUser(null);
  };

  const handleEditProject = (project) => {
    setEditingProject(project);
    setShowProjectForm(true);
  };

  const handleCreateProject = () => {
    setEditingProject(null);
    setShowProjectForm(true);
  };

  const handleProjectSave = () => {
    setShowProjectForm(false);
    setEditingProject(null);
    setProjectListRefresh(prev => prev + 1);
  };

  const handleProjectCancel = () => {
    setShowProjectForm(false);
    setEditingProject(null);
  };

  const handleEditBundleModel = (bundleModel) => {
    setEditingBundleModel(bundleModel);
    setShowBundleModelForm(true);
  };

  const handleCreateBundleModel = () => {
    setEditingBundleModel(null);
    setShowBundleModelForm(true);
  };

  const handleBundleModelSave = () => {
    setShowBundleModelForm(false);
    setEditingBundleModel(null);
    setBundleModelListRefresh(prev => prev + 1);
  };

  const handleBundleModelCancel = () => {
    setShowBundleModelForm(false);
    setEditingBundleModel(null);
  };

  const handleEditSmartphoneModel = (smartphoneModel) => {
    setEditingSmartphoneModel(smartphoneModel);
    setShowSmartphoneModelForm(true);
  };

  const handleCreateSmartphoneModel = () => {
    setEditingSmartphoneModel(null);
    setShowSmartphoneModelForm(true);
  };

  const handleSmartphoneModelSave = () => {
    setShowSmartphoneModelForm(false);
    setEditingSmartphoneModel(null);
    setSmartphoneModelListRefresh(prev => prev + 1);
  };

  const handleSmartphoneModelCancel = () => {
    setShowSmartphoneModelForm(false);
    setEditingSmartphoneModel(null);
  };

  const handleSmartphoneModelImportComplete = () => {
    setShowSmartphoneModelImport(false);
    setSmartphoneModelListRefresh(prev => prev + 1);
  };

  const handleEditDistributor = (distributor) => {
    setEditingDistributor(distributor);
    setShowDistributorForm(true);
  };

  const handleCreateDistributor = () => {
    setEditingDistributor(null);
    setShowDistributorForm(true);
  };

  const handleDistributorSave = () => {
    setShowDistributorForm(false);
    setEditingDistributor(null);
    setDistributorListRefresh(prev => prev + 1);
  };

  const handleDistributorCancel = () => {
    setShowDistributorForm(false);
    setEditingDistributor(null);
  };

  const handleEditStore = (store) => {
    setEditingStore(store);
    setShowStoreForm(true);
  };

  const handleCreateStore = () => {
    setEditingStore(null);
    setShowStoreForm(true);
  };

  const handleImportStore = () => {
    setShowStoreImport(true);
  };

  const handleStoreSave = () => {
    setShowStoreForm(false);
    setEditingStore(null);
  };

  const handleStoreCancel = () => {
    setShowStoreForm(false);
    setEditingStore(null);
  };

  const handleAssignStore = (store) => {
    setAssigningStore(store);
    setShowStoreAssign(true);
  };

  const handleStoreAssignSave = () => {
    setShowStoreAssign(false);
    setAssigningStore(null);
  };

  const handleStoreAssignCancel = () => {
    setShowStoreAssign(false);
    setAssigningStore(null);
  };

  const handleBatchImportStore = () => {
    setShowStoreBatchImport(true);
  };

  const handleStoreBatchImportComplete = () => {
    setShowStoreBatchImport(false);
  };

  const handleStoreBatchImportCancel = () => {
    setShowStoreBatchImport(false);
  };

  const handleImportComplete = () => {
    setShowStoreImport(false);
  };

  const handleImportCancel = () => {
    setShowStoreImport(false);
  };

  if (!user) {
    return <Login />;
  }

  // Contraseña temporal: debe crear una nueva antes de usar el sistema
  if (user.mustChangePassword) {
    return <ForcePasswordChange />;
  }

  if (user.levelUser === 'Eventual') {
    return <EventualApp user={user} />;
  }

  const isInspector = user.levelUser === 'Inspector';
  const canAccessManagement = user.levelUser === 'Office Manager' || user.levelUser === 'admin' || isInspector;
  const canAccessBundles = canAccessManagement || user.levelUser === 'City Manager';
  const canAccessDelivery = user.levelUser?.toLowerCase() === 'field force';
  const canAccessShare = canAccessDelivery || user.levelUser === 'City Manager';

  return (
    <div style={{ margin: 0, padding: 0, width: '100%', minHeight: '100vh', overflowX: 'hidden' }}>
      <Navbar currentView={currentView} onViewChange={handleViewChange} canAccessManagement={canAccessManagement} canAccessBundles={canAccessBundles} canAccessDelivery={canAccessDelivery} canAccessShare={canAccessShare} canAccessReceive={!isInspector} />
      
      <main style={{ 
        backgroundColor: '#f8f9fa', 
        minHeight: 'calc(100vh)', 
        paddingTop: '4rem',
        margin: 0,
        padding: '4rem 1rem 1rem 1rem',
        width: '100%',
        boxSizing: 'border-box'
      }}>
        {currentView === 'users' && canAccessManagement ? (
          <>
            {showUserForm ? (
              <UserForm 
                user={editingUser} 
                onSave={handleUserSave} 
                onCancel={handleUserCancel}
              />
            ) : (
              <div style={{ width: '100%', maxWidth: '100%' }}>
                <UserList onEdit={handleEditUser} onRefresh={userListRefresh} onCreate={handleCreateUser} />
              </div>
            )}
          </>
        ) : currentView === 'users' && !canAccessManagement ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Office Manager pueden acceder.</p>
          </div>
        ) : null}
        
        {currentView === 'projects' && canAccessManagement ? (
          <>
            {showProjectForm ? (
              <ProjectForm 
                project={editingProject} 
                onSave={handleProjectSave} 
                onCancel={handleProjectCancel}
              />
            ) : (
              <div style={{ width: '100%', maxWidth: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', marginTop: '10px', padding: '0 1rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <h2 style={{ margin: 0, color: '#1a2340', fontSize: '1.4rem' }}>Gestión de Proyectos</h2>
                  <button onClick={handleCreateProject} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.15rem', background: 'linear-gradient(135deg, #5470c6, #2d3f6e)', color: 'white', border: 'none', borderRadius: '10px', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600, boxShadow: '0 4px 14px rgba(84,112,198,0.3)' }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                    Crear Proyecto
                  </button>
                </div>
                <ProjectList onEdit={handleEditProject} onRefresh={projectListRefresh} />
              </div>
            )}
          </>
        ) : currentView === 'projects' && !canAccessManagement ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Office Manager pueden acceder.</p>
          </div>
        ) : null}
        
        {currentView === 'stores' && canAccessManagement ? (
          <>
            {showStoreImport ? (
              <StoreImport 
                onImportComplete={handleImportComplete}
                onCancel={handleImportCancel}
              />
            ) : showStoreBatchImport ? (
              <StoreBatchAssignImport
                onImportComplete={handleStoreBatchImportComplete}
                onCancel={handleStoreBatchImportCancel}
              />
            ) : showStoreAssign ? (
              <StoreAssignForm
                store={assigningStore}
                onSave={handleStoreAssignSave}
                onCancel={handleStoreAssignCancel}
              />
            ) : showStoreForm ? (
              <StoreForm 
                store={editingStore} 
                onSave={handleStoreSave} 
                onCancel={handleStoreCancel}
              />
            ) : (
              <StoreList 
                onEdit={handleEditStore} 
                onCreate={handleCreateStore}
                onImport={handleImportStore}
                onBatchImport={handleBatchImportStore}
                onAssign={handleAssignStore}
              />
            )}
          </>
        ) : currentView === 'stores' && !canAccessManagement ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Office Manager pueden acceder.</p>
          </div>
        ) : null}
        
        {currentView === 'bundleModels' && canAccessManagement ? (
          <>
            {showBundleModelForm ? (
              <BundleModelForm 
                bundleModel={editingBundleModel} 
                onSave={handleBundleModelSave} 
                onCancel={handleBundleModelCancel}
              />
            ) : (
              <div style={{ width: '100%', maxWidth: '100%' }}>
                <BundleModelList onEdit={handleEditBundleModel} onRefresh={bundleModelListRefresh} onCreate={handleCreateBundleModel} />
              </div>
            )}
          </>
        ) : currentView === 'bundleModels' && !canAccessManagement ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Office Manager pueden acceder.</p>
          </div>
        ) : null}

        {currentView === 'smartphoneModels' && canAccessManagement ? (
          <>
            {showSmartphoneModelImport ? (
              <SmartphoneModelImport
                onImportComplete={handleSmartphoneModelImportComplete}
                onCancel={() => setShowSmartphoneModelImport(false)}
              />
            ) : showSmartphoneModelForm ? (
              <SmartphoneModelForm 
                smartphoneModel={editingSmartphoneModel} 
                onSave={handleSmartphoneModelSave} 
                onCancel={handleSmartphoneModelCancel}
              />
            ) : (
              <div style={{ width: '100%', maxWidth: '100%' }}>
                <SmartphoneModelList onEdit={handleEditSmartphoneModel} onRefresh={smartphoneModelListRefresh} onCreate={handleCreateSmartphoneModel} onImport={() => setShowSmartphoneModelImport(true)} />
              </div>
            )}
          </>
        ) : currentView === 'smartphoneModels' && !canAccessManagement ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Office Manager pueden acceder.</p>
          </div>
        ) : null}

        {currentView === 'bundles' && canAccessBundles ? (
          <>
            {showBundleBulkAssign ? (
              <BundleBulkAssignImport
                onImportComplete={handleBundleBulkAssignComplete}
                onCancel={handleBundleBulkAssignCancel}
              />
            ) : showBundleImport ? (
              <BundleImport
                onImportComplete={handleBundleImportComplete}
                onCancel={handleBundleImportCancel}
              />
            ) : showBundleAssign ? (
              <BundleAssignForm
                bundle={assigningBundle}
                onSave={handleBundleAssignSave}
                onCancel={handleBundleAssignCancel}
              />
            ) : showBundleForm ? (
              <BundleForm
                bundle={editingBundle}
                onSave={handleBundleSave}
                onCancel={handleBundleCancel}
              />
            ) : (
              <BundleList
                onEdit={handleEditBundle}
                onCreate={handleCreateBundle}
                onImport={handleImportBundle}
                onBulkAssign={handleBulkAssignBundle}
                onAssign={handleAssignBundle}
                onRefresh={bundleListRefresh}
              />
            )}
          </>
        ) : currentView === 'bundles' && !canAccessBundles ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Office Manager o City Manager pueden acceder.</p>
          </div>
        ) : null}

        {currentView === 'inventory' && canAccessDelivery ? (
          showBundleForm ? (
            <BundleForm
              bundle={editingBundle}
              onSave={handleBundleSave}
              onCancel={handleBundleCancel}
            />
          ) : showBundleAssign ? (
            <BundleAssignForm
              bundle={assigningBundle}
              onSave={handleBundleAssignSave}
              onCancel={handleBundleAssignCancel}
            />
          ) : (
            <BundleList
              inventory
              onEdit={handleEditBundle}
              onAssign={handleAssignBundle}
              onRefresh={bundleListRefresh}
            />
          )
        ) : currentView === 'inventory' && !canAccessDelivery ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Field Force o City Manager pueden acceder.</p>
          </div>
        ) : null}

        {currentView === 'smartphones' && canAccessManagement ? (
          <>
            {showSmartphoneImport ? (
              <SmartphoneImport
                onImportComplete={handleSmartphoneImportComplete}
                onCancel={handleSmartphoneImportCancel}
              />
            ) : showSmartphoneForm ? (
              <SmartphoneForm
                smartphone={editingSmartphone}
                onSave={handleSmartphoneSave}
                onCancel={handleSmartphoneCancel}
              />
            ) : (
              <div style={{ width: '100%', maxWidth: '100%' }}>
                <SmartphoneList onEdit={handleEditSmartphone} onRefresh={smartphoneListRefresh} onCreate={handleCreateSmartphone} onImport={handleImportSmartphone} />
              </div>
            )}
          </>
        ) : currentView === 'smartphones' && !canAccessManagement ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Office Manager pueden acceder.</p>
          </div>
        ) : null}

        {currentView === 'distributors' && canAccessManagement ? (
          <>
            {showDistributorForm ? (
              <DistributorForm 
                distributor={editingDistributor} 
                onSave={handleDistributorSave} 
                onCancel={handleDistributorCancel}
              />
            ) : (
              <div style={{ width: '100%', maxWidth: '100%' }}>
                <DistributorList onEdit={handleEditDistributor} onRefresh={distributorListRefresh} onCreate={handleCreateDistributor} />
              </div>
            )}
          </>
        ) : currentView === 'distributors' && !canAccessManagement ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Office Manager pueden acceder.</p>
          </div>
        ) : null}

        {currentView === 'brands' && ['Office Manager', 'Inspector'].includes(user.levelUser) ? (
          <div style={{ width: '100%', maxWidth: '100%' }}>
            <BrandList />
          </div>
        ) : currentView === 'brands' && !['Office Manager', 'Inspector'].includes(user.levelUser) ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Office Manager pueden acceder.</p>
          </div>
        ) : null}

        {currentView === 'brandModels' && ['Office Manager', 'Inspector'].includes(user.levelUser) ? (
          <div style={{ width: '100%', maxWidth: '100%' }}>
            <BrandModelList />
          </div>
        ) : currentView === 'brandModels' && !['Office Manager', 'Inspector'].includes(user.levelUser) ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Office Manager pueden acceder.</p>
          </div>
        ) : null}

        {currentView === 'capaReport' && ['Office Manager', 'City Manager', 'Inspector'].includes(user.levelUser) ? (
          <div style={{ width: '100%', maxWidth: '100%' }}>
            <CapaReport />
          </div>
        ) : currentView === 'capaReport' && !['Office Manager', 'City Manager', 'Inspector'].includes(user.levelUser) ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página.</p>
          </div>
        ) : null}

        {currentView === 'capaWeeklyUpload' && (
          <div style={{ width: '100%', maxWidth: '100%' }}>
            <CapaWeeklyUpload />
          </div>
        )}

        {currentView === 'capaDetail' && ['Office Manager', 'Inspector'].includes(user.levelUser) ? (
          <div style={{ width: '100%', maxWidth: '100%' }}>
            <CapaDetail />
          </div>
        ) : currentView === 'capaDetail' && !['Office Manager', 'Inspector'].includes(user.levelUser) ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Office Manager pueden acceder.</p>
          </div>
        ) : null}

        {currentView === 'capaStores' && ['Office Manager', 'Inspector'].includes(user.levelUser) ? (
          <div style={{ width: '100%', maxWidth: '100%' }}>
            <CapaStoreList />
          </div>
        ) : currentView === 'capaStores' && !['Office Manager', 'Inspector'].includes(user.levelUser) ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Office Manager pueden acceder.</p>
          </div>
        ) : null}

        {currentView === 'storesInRoute' && user.levelUser === 'Office Manager' ? (
          <div style={{ width: '100%', maxWidth: '100%' }}>
            <StoresInRouteList />
          </div>
        ) : currentView === 'storesInRoute' && user.levelUser !== 'Office Manager' ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Office Manager pueden acceder.</p>
          </div>
        ) : null}

        {currentView === 'salesCollector' && user.levelUser !== 'Inspector' ? (
          <div style={{ width: '100%', maxWidth: '100%' }}>
            <SalesCollector />
          </div>
        ) : null}

        {currentView === 'salesSupervision' && (user.levelUser === 'City Manager' || user.roleTitle?.toLowerCase() === 'trainer') ? (
          <div style={{ width: '100%', maxWidth: '100%' }}>
            <SalesSupervision />
          </div>
        ) : currentView === 'salesSupervision' ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel City Manager o cargo Trainer pueden acceder.</p>
          </div>
        ) : null}

        {currentView === 'aiotMetaReport' && (user.levelUser === 'Office Manager' || user.levelUser === 'City Manager' || (user.departmentArea || '').toLowerCase() === 'cross - aiot') ? (
          <div style={{ width: '100%', maxWidth: '100%' }}>
            <AiotMetaReport />
          </div>
        ) : currentView === 'aiotMetaReport' ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página.</p>
          </div>
        ) : null}

        {['aiotStores', 'aiotMonthlyTargets', 'aiotModels', 'aiotSt2Database'].includes(currentView) && user.levelUser === 'Office Manager' ? (
          <div style={{ width: '100%', maxWidth: '100%' }}>
            {currentView === 'aiotStores' && <AiotStores />}
            {currentView === 'aiotMonthlyTargets' && <AiotMonthlyTargets />}
            {currentView === 'aiotModels' && <AiotModels />}
            {currentView === 'aiotSt2Database' && <AiotSt2Database />}
          </div>
        ) : ['aiotStores', 'aiotMonthlyTargets', 'aiotModels', 'aiotSt2Database'].includes(currentView) ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Office Manager pueden acceder.</p>
          </div>
        ) : null}

        {currentView === 'st2Upload' && (user.departmentArea || '').toLowerCase() === 'cross - aiot' ? (
          <div style={{ width: '100%', maxWidth: '100%' }}>
            <St2Upload />
          </div>
        ) : currentView === 'st2Upload' ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios del área Cross - AIOT pueden acceder.</p>
          </div>
        ) : null}

        {currentView === 'reports' && <ReportsDashboard />}

        {currentView === 'saleDetail' && user.levelUser === 'Office Manager' ? (
          <SaleDetail />
        ) : currentView === 'saleDetail' && user.levelUser !== 'Office Manager' ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Office Manager pueden acceder.</p>
          </div>
        ) : null}

        {currentView === 'deliveryDetail' && canAccessBundles ? (
          <DeliveryDetail />
        ) : currentView === 'deliveryDetail' && !canAccessBundles ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Office Manager o City Manager pueden acceder.</p>
          </div>
        ) : null}

        {currentView === 'bundleDelivery' && canAccessDelivery ? (
          <BundleDeliveryForm
            key={deliveryFormKey}
            onSave={() => setDeliveryFormKey(prev => prev + 1)}
            onCancel={() => handleViewChange(canAccessBundles ? 'bundles' : 'bundleDelivery') || setDeliveryFormKey(prev => prev + 1)}
          />
        ) : currentView === 'bundleDelivery' && !canAccessDelivery ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Field Force o City Manager pueden acceder.</p>
          </div>
        ) : null}

        {currentView === 'eventualStatus' && canAccessBundles ? (
          <EventualStatus />
        ) : currentView === 'eventualStatus' && !canAccessBundles ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Office Manager o City Manager pueden acceder.</p>
          </div>
        ) : null}

        {currentView === 'inventoryStatus' && canAccessBundles ? (
          <InventoryStatus />
        ) : currentView === 'inventoryStatus' && !canAccessBundles ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página.</p>
          </div>
        ) : null}

        {currentView === 'receiveBundles' && !isInspector ? (
          <ReceiveBundles />
        ) : currentView === 'receiveBundles' && isInspector ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>El nivel Inspector no puede recibir bandeos.</p>
          </div>
        ) : null}

        {currentView === 'shareBundles' && canAccessShare ? (
          <BundleShareForm />
        ) : currentView === 'shareBundles' && !canAccessShare ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ color: '#333' }}>Acceso Denegado</h2>
            <p style={{ color: '#666' }}>No tienes permisos para ver esta página. Solo usuarios con nivel Field Force o City Manager pueden acceder.</p>
          </div>
        ) : null}
      </main>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
