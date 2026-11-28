import { useState, useEffect } from 'react';

// Botón de flash para los escáneres de código de barras.
// Solo se muestra si el dispositivo soporta control de torch (la mayoría de
// Android; iOS/Safari no lo expone al navegador). Recibe el video track de la
// cámara activa; al cambiar de track (abrir/cerrar escáner) se resetea.
export default function TorchButton({ track }) {
  const [torchOn, setTorchOn] = useState(false);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    setTorchOn(false);
    if (!track) {
      setSupported(false);
      return;
    }
    try {
      const caps = track.getCapabilities?.();
      setSupported(Boolean(caps && caps.torch));
    } catch {
      setSupported(false);
    }
  }, [track]);

  if (!supported) return null;

  const toggle = async () => {
    try {
      await track.applyConstraints({ advanced: [{ torch: !torchOn }] });
      setTorchOn(!torchOn);
    } catch {
      // El dispositivo no soporta control de flash
    }
  };

  return (
    <button
      type="button"
      title={torchOn ? 'Apagar flash' : 'Encender flash'}
      onClick={toggle}
      style={{
        position: 'absolute',
        top: '10px',
        right: '10px',
        zIndex: 10,
        background: torchOn ? 'rgba(255,105,0,0.9)' : 'rgba(0,0,0,0.5)',
        border: torchOn ? '2px solid #fff' : '2px solid rgba(255,255,255,0.6)',
        borderRadius: '8px',
        cursor: 'pointer',
        padding: '6px',
        display: 'flex',
        alignItems: 'center',
        color: '#fff',
      }}
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill={torchOn ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 6c0 2-2 2-2 4v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V10c0-2-2-2-2-4V2h12z" />
        <line x1="6" y1="6" x2="18" y2="6" />
        <line x1="12" y1="12" x2="12" y2="12" />
      </svg>
    </button>
  );
}
