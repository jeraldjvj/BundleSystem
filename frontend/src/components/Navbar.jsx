import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { capaStoreService, capaDatabaseService, saleService, storesInRouteService } from '../services/api';
import { userService, authService, API_BASE } from '../services/api';

function Navbar({ currentView, onViewChange, canAccessManagement, canAccessBundles, canAccessDelivery, canAccessShare = false, canAccessReceive = true, canAccessSales = false, canAccessReports = true, stores = [], selectedStore = null, onSelectStore }) {
  const [isOpen, setIsOpen] = useState(false);
  const [storeOpen, setStoreOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('darkMode') === '1');
  const [pwdOpen, setPwdOpen] = useState(false);
  const [pwdForm, setPwdForm] = useState({ current: '', next: '', confirm: '' });
  const [pwdShow, setPwdShow] = useState({ current: false, next: false, confirm: false });
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');
  const [pwdBusy, setPwdBusy] = useState(false);

  const openPwd = () => {
    setPwdForm({ current: '', next: '', confirm: '' });
    setPwdError('');
    setPwdSuccess('');
    setPwdShow({ current: false, next: false, confirm: false });
    setPwdOpen(true);
  };

  const submitPwd = async (e) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');
    if (!pwdForm.current || !pwdForm.next) return setPwdError('Completa todos los campos');
    if (pwdForm.next.length < 6) return setPwdError('La nueva contraseña debe tener al menos 6 caracteres');
    if (pwdForm.next !== pwdForm.confirm) return setPwdError('La confirmación no coincide con la nueva contraseña');
    setPwdBusy(true);
    try {
      await authService.changePassword(pwdForm.current, pwdForm.next);
      setPwdSuccess('Contraseña actualizada correctamente');
      setPwdForm({ current: '', next: '', confirm: '' });
      setTimeout(() => setPwdOpen(false), 1500);
    } catch (err) {
      setPwdError(err.response?.data?.error || 'No se pudo cambiar la contraseña');
    } finally {
      setPwdBusy(false);
    }
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark-mode', darkMode);
    localStorage.setItem('darkMode', darkMode ? '1' : '0');
  }, [darkMode]);
  const { user, logout } = useAuth();

  useEffect(() => {
    if (!profileModalOpen || !user?.userId) return;
    userService.getUser(user.userId)
      .then(res => setProfileData(res.data))
      .catch(() => setProfileData(null));
  }, [profileModalOpen, user]);

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  const toggleProfile = () => {
    setProfileOpen(!profileOpen);
    setStoreOpen(false);
  };

  const handleViewChange = (view) => {
    onViewChange(view);
    setIsOpen(false);
  };

  const getInitials = (firstName, lastName) => {
    const first = firstName?.charAt(0) || '';
    const last = lastName?.charAt(0) || '';
    return (first + last).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U';
  };

  // Progreso CAPA: si todas las tiendas asignadas ya tienen registros
  // en la semana actual de llenado, el boton vuelve a su color normal
  const [capaCompleted, setCapaCompleted] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState(() => new Set(
    user?.levelUser?.toLowerCase() === 'field force' ? [] : ['CAPA', 'SMARTPHONES', 'BANDEOS', 'PERFILES', 'EVENTUALES', 'AIOT']
  ));
  const toggleSection = (sec) => {
    setCollapsedSections(prev => {
      const next = new Set(prev);
      if (next.has(sec)) next.delete(sec); else next.add(sec);
      return next;
    });
  };
  const [hasCapaStores, setHasCapaStores] = useState(false);
  const [pendingRouteSales, setPendingRouteSales] = useState(0);
  const [hasRouteStores, setHasRouteStores] = useState(false);
  useEffect(() => {
    const level = user?.levelUser?.toLowerCase();
    if (level !== 'field force' && level !== 'city manager') return;
    saleService.getRouteSales()
      .then(res => setPendingRouteSales(res.data.length))
      .catch(() => {});
    if (level === 'city manager') {
      storesInRouteService.getMine()
        .then(res => setHasRouteStores(res.data.length > 0))
        .catch(() => {});
    }
  }, [currentView]);
  useEffect(() => {
    const now = new Date();
    const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
    const d = new Date(Date.UTC(target.getFullYear(), target.getMonth(), target.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const week = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    Promise.all([
      capaStoreService.getMyCapaStores(),
      capaDatabaseService.getWeeklySummary(week),
    ]).then(([storesRes, summaryRes]) => {
      const stores = storesRes.data;
      const saved = new Set(summaryRes.data.map(Number));
      setHasCapaStores(stores.length > 0);
      setCapaCompleted(stores.length > 0 && stores.every(st => saved.has(Number(st.capaStoresId))));
    }).catch(() => {});
  }, []);

  const iconProps = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };

  const menuItems = [
    { view: 'reports', label: 'Reporte de Bandeos', section: 'Reportes', show: canAccessReports, icon: <svg {...iconProps}><path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6"/><rect x="12" y="8" width="3" height="10"/><rect x="17" y="5" width="3" height="13"/></svg> },
    { view: 'inventoryStatus', label: 'Estatus de Inventario de Bandeos', section: 'Reportes', show: canAccessBundles, icon: <svg {...iconProps}><path d="M3 3v18h18"/><path d="M7 15l4-4 4 3 5-6"/></svg> },
    { view: 'capaReport', label: 'Reporte de CAPA', section: 'Reportes', show: ['Office Manager', 'City Manager', 'Inspector'].includes(user?.levelUser), icon: <svg {...iconProps}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="15" y1="11" x2="9" y2="19"/><circle cx="10.3" cy="12.3" r="1.4"/><circle cx="13.7" cy="17.7" r="1.4"/></svg> },
    { view: 'eventualStatus', label: 'Estatus de Eventuales', section: 'EVENTUALES', show: canAccessBundles, icon: <svg {...iconProps}><path d="M3 3v18h18"/><path d="M7 15l4-4 4 3 5-6"/></svg> },
    { view: 'saleDetail', label: 'Detalle de Ventas', section: 'EVENTUALES', show: user?.levelUser === 'Office Manager', icon: <svg {...iconProps}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/></svg> },
    { view: 'users', label: 'Usuarios', section: 'PERFILES', show: canAccessManagement, icon: <svg {...iconProps}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> },
    { view: 'stores', label: 'Tiendas', section: 'PERFILES', show: canAccessManagement, icon: <svg {...iconProps}><path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9"/><path d="M9 21v-7h6v7"/></svg> },
    { view: 'storesInRoute', label: 'Tiendas en Ruta', section: 'PERFILES', show: user?.levelUser === 'Office Manager', icon: <svg {...iconProps}><path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9"/><circle cx="12" cy="14" r="3"/><path d="M12 11v-2"/></svg> },
    { view: 'projects', label: 'Proyectos', section: 'BANDEOS', show: canAccessManagement, icon: <svg {...iconProps}><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg> },
    { view: 'bundleModels', label: 'Modelos de Bandeo', section: 'BANDEOS', show: canAccessManagement, icon: <svg {...iconProps}><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg> },
    { view: 'bundles', label: 'Bandeos', section: 'BANDEOS', show: canAccessBundles, icon: <svg {...iconProps}><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg> },
    { view: 'deliveryDetail', label: 'Detalle de Entrega', section: 'BANDEOS', show: canAccessBundles, icon: <svg {...iconProps}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> },
    { view: 'receiveBundles', label: 'Recibir Bandeos', section: 'BANDEOS', show: canAccessReceive, icon: <svg {...iconProps}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> },
    { view: 'inventory', label: 'Inventario', show: canAccessDelivery, icon: <svg {...iconProps}><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3.3 7l8.7 5 8.7-5"/><path d="M12 22V12"/><path d="M7.5 4.7l9 5.2"/></svg> },
    { view: 'smartphoneModels', label: 'Modelos de Smartphone', section: 'SMARTPHONES', show: canAccessManagement, icon: <svg {...iconProps}><rect x="6" y="2" width="12" height="20" rx="2"/><line x1="10" y1="18" x2="14" y2="18"/><line x1="9" y1="6" x2="15" y2="6"/></svg> },
    { view: 'smartphones', label: 'Smartphones', section: 'SMARTPHONES', show: canAccessManagement, icon: <svg {...iconProps}><rect x="7" y="2" width="10" height="20" rx="2"/><line x1="10" y1="18" x2="14" y2="18"/></svg> },
    { view: 'distributors', label: 'Distribuidores', section: 'SMARTPHONES', show: canAccessManagement, icon: <svg {...iconProps}><rect x="1" y="7" width="14" height="10"/><path d="M15 10h4l4 4v3h-8z"/><circle cx="6" cy="19" r="2"/><circle cx="19" cy="19" r="2"/></svg> },
    { view: 'bundleDelivery', label: 'Entrega de Bandeos', show: canAccessDelivery, icon: <svg {...iconProps}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><polyline points="9 15 11 17 15 13"/></svg> },
    { view: 'shareBundles', label: 'Compartir Bandeos', section: 'BANDEOS', show: canAccessShare, icon: <svg {...iconProps}><polyline points="15 14 20 9 15 4"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg> },

    { view: 'brands', label: 'Marcas', section: 'CAPA', show: ['Office Manager', 'Inspector'].includes(user?.levelUser), icon: <svg {...iconProps}><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/></svg> },
    { view: 'brandModels', label: 'Modelos por Marca', section: 'CAPA', show: ['Office Manager', 'Inspector'].includes(user?.levelUser), icon: <svg {...iconProps}><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 2l2 4-2 4-2-4z" transform="translate(0,4) scale(0.6)"/></svg> },
    { view: 'capaStores', label: 'Tiendas de CAPA', section: 'CAPA', show: ['Office Manager', 'Inspector'].includes(user?.levelUser), icon: <svg {...iconProps}><path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9"/><path d="M9 21v-7h6v7"/><circle cx="12" cy="13" r="2"/></svg> },
    { view: 'capaDetail', label: 'Detalle de CAPA', section: 'CAPA', show: ['Office Manager', 'Inspector'].includes(user?.levelUser), icon: <svg {...iconProps}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg> },
    { view: 'salesUpload', label: 'Subir Ventas', show: canAccessSales, icon: <svg {...iconProps}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg> },
    { view: 'salesRecords', label: 'Registros de Ventas', show: canAccessSales, icon: <svg {...iconProps}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg> },
    { view: 'capaWeeklyUpload', label: 'Subir CAPA Semanal', show: hasCapaStores, highlight: !capaCompleted, icon: <svg {...iconProps}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg> },
    { view: 'aiotMetaReport', label: 'Reporte Meta AIOT', section: 'AIOT', show: user?.levelUser === 'Office Manager' || user?.levelUser === 'City Manager' || (user?.departmentArea || '').toLowerCase() === 'cross - aiot', icon: <svg {...iconProps}><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg> },
    { view: 'aiotMonthlyTargets', label: 'Metas Mensuales', section: 'AIOT', show: user?.levelUser === 'Office Manager', icon: <svg {...iconProps}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg> },
    { view: 'aiotModels', label: 'Modelos AIOT', section: 'AIOT', show: user?.levelUser === 'Office Manager', icon: <svg {...iconProps}><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg> },
    { view: 'aiotStores', label: 'Tiendas AIOT', section: 'AIOT', show: user?.levelUser === 'Office Manager', icon: <svg {...iconProps}><path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9"/><path d="M9 21v-7h6v7"/><circle cx="12" cy="13" r="2"/></svg> },
    { view: 'st2Upload', label: 'Subir ST2 TV', section: 'AIOT', show: (user?.departmentArea || '').toLowerCase() === 'cross - aiot', icon: <svg {...iconProps}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg> },
    { view: 'aiotSt2Database', label: 'Base de Datos ST2', section: 'AIOT', show: user?.levelUser === 'Office Manager', icon: <svg {...iconProps}><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg> },
    { view: 'salesSupervision', label: 'Supervisar Carga de Ventas', section: 'VENTAS', show: user?.levelUser === 'City Manager' || user?.roleTitle?.toLowerCase() === 'trainer', icon: <svg {...iconProps}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg> },
    { view: 'salesCollector', label: 'Colector de Ventas', section: 'VENTAS', show: user?.levelUser?.toLowerCase() === 'field force' || (user?.levelUser === 'City Manager' && hasRouteStores), highlight: pendingRouteSales > 0, icon: <svg {...iconProps}><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg> }
  ];

  return (
    <>
      {/* En celular el botón de tienda se hace más compacto */}
      <style>{`
        @media (max-width: 640px) {
          .store-switcher-btn {
            height: 38px !important;
            padding: 0.25rem 0.55rem !important;
            gap: 0.3rem !important;
            max-width: 34vw !important;
          }
          .store-switcher-btn svg {
            width: 13px !important;
            height: 13px !important;
          }
          .store-switcher-label {
            font-size: 0.7rem !important;
          }
        }
      `}</style>
      {/* Hamburger button */}
      <button
        id="hamburger-btn"
        onClick={toggleMenu}
        style={{
          position: 'fixed',
          top: '1rem',
          left: '1rem',
          zIndex: 1001,
          backgroundColor: isOpen ? 'transparent' : '#2d3f6e',
          color: 'white',
          border: 'none',
          padding: '0.75rem',
          borderRadius: '4px',
          cursor: 'pointer',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          boxShadow: isOpen ? 'none' : '0 2px 8px rgba(0,0,0,0.2)',
          transition: 'background-color 0.3s, box-shadow 0.3s'
        }}
      >
        <span style={{
          width: '24px',
          height: '3px',
          backgroundColor: 'white',
          borderRadius: '2px',
          transition: 'all 0.3s ease',
          transform: isOpen ? 'translateY(7px) rotate(45deg)' : 'none'
        }}></span>
        <span style={{
          width: '24px',
          height: '3px',
          backgroundColor: 'white',
          borderRadius: '2px',
          transition: 'all 0.3s ease',
          opacity: isOpen ? 0 : 1
        }}></span>
        <span style={{
          width: '24px',
          height: '3px',
          backgroundColor: 'white',
          borderRadius: '2px',
          transition: 'all 0.3s ease',
          transform: isOpen ? 'translateY(-7px) rotate(-45deg)' : 'none'
        }}></span>
      </button>

      {/* Profile button */}
      <div style={{ position: 'fixed', top: '1rem', right: '1rem', zIndex: 1001, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        {/* Tienda actual (nivel Eventual) */}
        {onSelectStore && (
          <div style={{ position: 'relative' }}>
            <button
              className="store-switcher-btn"
              onClick={() => { setStoreOpen(!storeOpen); setProfileOpen(false); }}
              title="Cambiar de tienda"
              style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                backgroundColor: 'white', color: '#1a2340', border: 'none', borderRadius: '50px',
                padding: '0.5rem 0.9rem', height: '56px', cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(0,0,0,0.2)', maxWidth: 'min(220px, 38vw)'
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5470c6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9"/><path d="M9 21v-7h6v7"/>
              </svg>
              <span className="store-switcher-label" style={{ fontSize: '0.875rem', fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {selectedStore ? selectedStore.storeName : 'Sin tienda'}
              </span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </button>
            {storeOpen && (
              <div style={{
                position: 'absolute', top: '100%', left: 0, marginTop: '0.5rem',
                backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                minWidth: '220px', maxWidth: 'calc(100vw - 2rem)', maxHeight: '300px', overflowY: 'auto', zIndex: 1002
              }}>
                {stores.length === 0 && (
                  <div style={{ padding: '0.9rem 1rem', color: '#888', fontSize: '0.875rem' }}>No tienes tiendas asignadas</div>
                )}
                {stores.map(s => {
                  const active = selectedStore && String(selectedStore.storeCode) === String(s.storeCode);
                  return (
                    <button
                      key={s.storeCode}
                      onClick={() => { onSelectStore(s); setStoreOpen(false); }}
                      style={{
                        width: '100%', padding: '0.7rem 1rem', border: 'none', borderBottom: '1px solid #f0f0f0',
                        backgroundColor: active ? '#e3ecfd' : 'transparent', color: '#1a2340',
                        cursor: 'pointer', textAlign: 'left', fontSize: '0.875rem', fontWeight: active ? 'bold' : 'normal'
                      }}
                    >
                      {s.storeName}
                      <div style={{ fontSize: '0.75rem', color: '#888', fontWeight: 'normal' }}>{s.storeCode} · {s.city}</div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
        <button
          id="profile-btn"
          onClick={toggleProfile}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            backgroundColor: 'white',
            border: 'none',
            borderRadius: '50px',
            padding: '0.5rem 1rem',
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
            transition: 'box-shadow 0.2s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)'}
          onMouseLeave={(e) => e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.2)'}
        >
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            backgroundColor: '#007bff',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1rem',
            fontWeight: 'bold'
          }}>
            {user?.profilePicture && !avatarError ? (
              <img
                src={user.profilePicture.startsWith('http') ? user.profilePicture : `${API_BASE}/uploads/${user.profilePicture}`}
                alt="Avatar"
                onError={() => setAvatarError(true)}
                style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
              />
            ) : (
              getInitials(user?.firstName, user?.lastName)
            )}
          </div>
          <div style={{ textAlign: 'left' }}>
            <div style={{ 
              fontSize: '0.875rem', 
              fontWeight: 'bold', 
              color: '#333',
              lineHeight: '1.2'
            }}>
              {user?.firstName || user?.email?.split('@')[0]}
            </div>
            <div style={{ 
              fontSize: '0.75rem', 
              color: '#666',
              lineHeight: '1.2'
            }}>
              {user?.levelUser || 'User'}
            </div>
          </div>
        </button>

        {/* Profile dropdown */}
        {profileOpen && (
          <div style={{
            position: 'absolute',
            top: '100%',
            right: 0,
            marginTop: '0.5rem',
            backgroundColor: 'white',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            minWidth: '200px',
            overflow: 'hidden',
            zIndex: 1002
          }}>
            {/* Switch modo oscuro */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                backgroundColor: 'transparent',
                color: '#1a2340',
                border: 'none',
                borderBottom: '1px solid #eee',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: '0.875rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem'
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {darkMode ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                  </svg>
                )}
                Modo Oscuro
              </span>
              <span style={{
                width: '36px', height: '20px', borderRadius: '10px',
                backgroundColor: darkMode ? '#5470c6' : '#ccc',
                position: 'relative', transition: 'background-color 0.2s', flexShrink: 0
              }}>
                <span style={{
                  position: 'absolute', top: '2px', left: darkMode ? '18px' : '2px',
                  width: '16px', height: '16px', borderRadius: '50%',
                  backgroundColor: 'white', transition: 'left 0.2s',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.3)'
                }} />
              </span>
            </button>
            <button
              onClick={() => { setProfileModalOpen(true); setProfileOpen(false); }}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                backgroundColor: 'transparent',
                color: '#1a2340',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: '0.875rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'background-color 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8f9fa'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
              Perfil
            </button>
            <button
              onClick={logout}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                backgroundColor: 'transparent',
                color: '#dc3545',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: '0.875rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'background-color 0.2s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8f9fa'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
              Cerrar Sesión
            </button>
          </div>
        )}
      </div>

      {/* Profile modal */}
      {profileModalOpen && (
        <div
          onClick={() => setProfileModalOpen(false)}
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 2000,
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'white', borderRadius: '16px',
              maxWidth: '400px', width: '100%', overflow: 'hidden',
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
            }}
          >
            <div style={{ background: 'linear-gradient(135deg, #1a2340, #2d3f6e)', padding: '1.75rem 2rem', color: 'white', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{
                width: '64px', height: '64px', borderRadius: '50%', flexShrink: 0, overflow: 'hidden',
                backgroundColor: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                {user?.profilePicture && !avatarError ? (
                  <img
                    src={user.profilePicture.startsWith('http') ? user.profilePicture : `${API_BASE}/uploads/${user.profilePicture}`}
                    alt="Avatar"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <span style={{
                    width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: 'linear-gradient(135deg, #5470c6, #73c0de)', color: 'white',
                    fontSize: '1.5rem', fontWeight: 'bold'
                  }}>
                    {getInitials(user?.firstName, user?.lastName)}
                  </span>
                )}
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem' }}>
                  {`${user?.firstName || ''} ${user?.lastName || ''}`.trim() || user?.email}
                </h3>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', opacity: 0.8 }}>{user?.levelUser || 'Usuario'}</p>
              </div>
            </div>

            <div style={{ padding: '1.5rem 2rem' }}>
              {!profileData && <p style={{ color: '#888', fontSize: '0.9rem', textAlign: 'center', margin: '0.5rem 0 1rem' }}>Cargando perfil…</p>}
              {[
                ['Nombre', `${(profileData?.firstName ?? user?.firstName) || ''} ${(profileData?.lastName ?? user?.lastName) || ''}`.trim()],
                ['MI ID', profileData?.miId ?? user?.miId],
                ['Email', profileData?.email ?? user?.email],
                ['Contraseña', (
                  <button
                    type="button"
                    onClick={openPwd}
                    style={{
                      background: 'none', border: 'none', padding: 0, cursor: 'pointer',
                      color: '#5470c6', fontWeight: 700, fontSize: '0.9rem', textDecoration: 'underline'
                    }}
                  >
                    Cambiar
                  </button>
                )],
                ['Nivel', profileData?.levelUser ?? user?.levelUser],
                ['Cargo', profileData?.roleTitle],
                ['Fecha de Nacimiento', (() => {
                  if (!profileData?.dateOfBirth) return null;
                  const dateStr = profileData.dateOfBirth.split('T')[0];
                  const date = new Date(dateStr + 'T00:00:00');
                  return isNaN(date.getTime()) ? '-' : date.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
                })()],
                ['Ciudad', profileData?.city],
                ['Jefe a Cargo', profileData?.headInCharge],
                ['Estado', profileData?.status ?? user?.status],
                ['Miembro desde', profileData?.createTime ? new Date(profileData.createTime).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }) : null],
              ].filter(([, v]) => v).map(([label, value]) => (
                <div key={label} style={{
                  display: 'flex', justifyContent: 'space-between', gap: '1rem',
                  padding: '0.6rem 0', borderBottom: '1px solid #f0f0f0', fontSize: '0.9rem'
                }}>
                  <span style={{ color: '#888' }}>{label}</span>
                  <strong style={{ color: '#1a2340', textAlign: 'right' }}>{value}</strong>
                </div>
              ))}
              <button
                onClick={() => setProfileModalOpen(false)}
                style={{
                  width: '100%', marginTop: '1.25rem', padding: '0.7rem',
                  backgroundColor: 'white', color: '#555', border: '1px solid #ddd',
                  borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.9rem'
                }}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal cambiar contraseña */}
      {pwdOpen && (
        <div
          onClick={() => !pwdBusy && setPwdOpen(false)}
          style={{
            position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 2100,
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem'
          }}
        >
          <form
            onSubmit={submitPwd}
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'white', borderRadius: '16px', padding: '1.5rem 1.75rem',
              maxWidth: '400px', width: '100%', boxSizing: 'border-box',
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, color: '#1a2340', fontSize: '1.1rem' }}>Cambiar Contraseña</h3>
              <button type="button" onClick={() => setPwdOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#666' }}>✕</button>
            </div>

            {[
              ['current', 'Contraseña actual', 'current-password'],
              ['next', 'Nueva contraseña', 'new-password'],
              ['confirm', 'Confirmar nueva contraseña', 'new-password'],
            ].map(([key, label, auto]) => (
              <div key={key} style={{ marginBottom: '0.9rem' }}>
                <label style={{ display: 'block', marginBottom: '0.35rem', fontWeight: 600, color: '#444', fontSize: '0.85rem' }}>{label}</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={pwdShow[key] ? 'text' : 'password'}
                    autoComplete={auto}
                    value={pwdForm[key]}
                    onChange={(e) => setPwdForm(prev => ({ ...prev, [key]: e.target.value }))}
                    style={{
                      width: '100%', padding: '0.65rem 2.6rem 0.65rem 0.85rem', border: '1px solid #e0e0e0', borderRadius: '10px',
                      fontSize: '0.95rem', backgroundColor: '#f8f9fa', color: '#333', colorScheme: 'light',
                      outline: 'none', boxSizing: 'border-box'
                    }}
                    required
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    title={pwdShow[key] ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    onClick={() => setPwdShow(prev => ({ ...prev, [key]: !prev[key] }))}
                    style={{
                      position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)',
                      background: 'none', border: 'none', padding: '4px', cursor: 'pointer',
                      color: '#888', display: 'flex', alignItems: 'center'
                    }}
                  >
                    {pwdShow[key] ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/>
                        <line x1="1" y1="1" x2="23" y2="23"/>
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                        <circle cx="12" cy="12" r="3"/>
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            ))}

            <div style={{ marginBottom: '0.4rem' }} />

            {pwdError && (
              <div style={{ padding: '0.6rem 0.9rem', borderRadius: '8px', backgroundColor: '#f8d7da', color: '#721c24', fontSize: '0.85rem', marginBottom: '0.9rem' }}>{pwdError}</div>
            )}
            {pwdSuccess && (
              <div style={{ padding: '0.6rem 0.9rem', borderRadius: '8px', backgroundColor: '#d4edda', color: '#155724', fontSize: '0.85rem', marginBottom: '0.9rem' }}>{pwdSuccess}</div>
            )}

            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <button
                type="button"
                onClick={() => setPwdOpen(false)}
                disabled={pwdBusy}
                style={{ flex: 1, padding: '0.7rem', backgroundColor: 'white', color: '#555', border: '1px solid #ddd', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.9rem' }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={pwdBusy}
                style={{
                  flex: 1, padding: '0.7rem', background: 'linear-gradient(135deg, #5470c6, #2d3f6e)', color: 'white',
                  border: 'none', borderRadius: '10px', cursor: pwdBusy ? 'wait' : 'pointer', fontWeight: 'bold', fontSize: '0.9rem',
                  opacity: pwdBusy ? 0.7 : 1
                }}
              >
                {pwdBusy ? 'Guardando…' : 'Cambiar'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Sidebar */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: isOpen ? '0' : '-280px',
          width: '280px',
          height: '100vh',
          background: 'linear-gradient(180deg, #1a2340 0%, #2d3f6e 100%)',
          transition: 'left 0.3s ease-in-out',
          zIndex: 1000,
          boxShadow: isOpen ? '4px 0 20px rgba(0,0,0,0.35)' : 'none',
          paddingTop: '4rem',
          display: 'flex',
          flexDirection: 'column',
          boxSizing: 'border-box'
        }}
      >
        <div className="navbar-scroll" style={{ flex: 1, overflowY: 'auto', minHeight: 0, paddingBottom: '1rem' }}>
          <style>{`
            .navbar-scroll { scrollbar-width: thin; scrollbar-color: rgba(255,255,255,0.18) transparent; }
            .navbar-scroll::-webkit-scrollbar { width: 6px; }
            .navbar-scroll::-webkit-scrollbar-track { background: transparent; }
            .navbar-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.18); border-radius: 999px; }
            .navbar-scroll::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.35); }
          `}</style>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.75rem', padding: '0 1.5rem' }}>
            <div style={{
              width: '40px', height: '40px', borderRadius: '12px', flexShrink: 0,
              background: 'linear-gradient(135deg, #5470c6, #73c0de)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(84,112,198,0.5)'
            }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="7" width="18" height="13" rx="2"/>
                <path d="M8 7V5a4 4 0 0 1 8 0v2"/>
              </svg>
            </div>
            <h2 style={{ color: 'white', margin: 0, fontSize: '1.35rem', fontWeight: 'bold', letterSpacing: '0.5px' }}>
              BundleSystem
            </h2>
          </div>

          <nav style={{ padding: '0 1rem' }}>
            {(() => {
              let lastSection = null;
              let items = menuItems.filter(m => m.show);
              const isFF = user?.levelUser?.toLowerCase() === 'field force';
              const isCM = user?.levelUser === 'City Manager';
              // Field Force: items agrupados en secciones fijas BANDEOS y CAPA
              if (isFF) {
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
              }
              return items.map(item => {
              const active = currentView === item.view;
              const highlight = item.highlight && !active;
              const showHeader = item.section && item.section !== lastSection;
              lastSection = item.section || null;
              const collapsible = !isFF && !isCM && ['CAPA', 'SMARTPHONES', 'BANDEOS', 'PERFILES', 'EVENTUALES', 'AIOT'].includes(item.section);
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
                <div style={{
                  display: 'grid',
                  gridTemplateRows: collapsed ? '0fr' : '1fr',
                  transition: 'grid-template-rows 0.3s ease'
                }}>
                <div style={{ overflow: 'hidden', minHeight: 0 }}>
                <button
                  onClick={() => handleViewChange(item.view)}
                  style={{
                    width: '100%',
                    padding: '0.85rem 1rem',
                    backgroundColor: active ? 'rgba(84,112,198,0.35)' : highlight ? 'rgba(255,255,255,0.16)' : 'transparent',
                    color: active ? 'white' : 'rgba(255,255,255,0.75)',
                    border: 'none',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontSize: '0.95rem',
                    fontWeight: active ? 'bold' : 'normal',
                    marginBottom: '0.35rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.85rem',
                    transition: 'background-color 0.2s, color 0.2s',
                    borderLeft: active ? '3px solid #73c0de' : '3px solid transparent'
                  }}
                  onMouseEnter={(e) => { if (!active) e.currentTarget.style.backgroundColor = highlight ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.08)'; }}
                  onMouseLeave={(e) => { if (!active) e.currentTarget.style.backgroundColor = highlight ? 'rgba(255,255,255,0.16)' : 'transparent'; }}
                >
                  <span style={{ display: 'flex', color: active ? '#73c0de' : 'rgba(255,255,255,0.55)' }}>{item.icon}</span>
                  {item.label}
                  {item.highlight && item.view === 'salesCollector' && (
                    <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: '22px', height: '22px', padding: '0 6px', borderRadius: '999px', backgroundColor: '#e8a020', color: 'white', fontSize: '0.72rem', fontWeight: 700 }} title="Ventas pendientes por subir">
                      {pendingRouteSales}
                    </span>
                  )}
                  {item.highlight && item.view !== 'salesCollector' && (
                    <span style={{ marginLeft: 'auto', display: 'flex', color: active ? '#73c0de' : 'rgba(255,255,255,0.6)' }} title="Disponible por tiempo limitado">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    </span>
                  )}
                </button>
                </div>
                </div>
                </div>
              );
              });
            })()}
          </nav>
        </div>
      </div>


      {/* Overlay when menu is open */}
      {isOpen && (
        <div
          onClick={toggleMenu}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            zIndex: 999
          }}
        ></div>
      )}
    </>
  );
}

export default Navbar;
