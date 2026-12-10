import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../services/api';

export function ControlAccesoQr({ eventoId, invitadosConfirmados = [] }) {
  const [codigoManual, setCodigoManual] = useState('');
  const [verificando, setVerificando] = useState(false);
  const [contadorIngresos, setContadorIngresos] = useState(0);
  const [ingresosLog, setIngresosLog] = useState([]);
  const [alertaCheckin, setAlertaCheckin] = useState(null); // { tipo: 'ok' | 'error' | 'warn', texto: '' }
  const [camaraActiva, setCamaraActiva] = useState(false);
  const [errorCamara, setErrorCamara] = useState('');

  const scannerRef = useRef(null);
  const contenedorId = `qr-reader-${eventoId || 'evento'}`;

  const verificarTicket = async (codigoQr) => {
    const limpio = String(codigoQr || '').trim();
    if (!limpio || !eventoId) return;

    setVerificando(true);
    setAlertaCheckin(null);

    try {
      const body = await apiRequest(`/api/eventos/publico/${eventoId}/checkin`, {
        method: 'POST',
        body: { qr_data: limpio },
      });

      setContadorIngresos((prev) => prev + 1);
      const nuevoIngreso = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        nombre: body?.nombre || 'Invitado',
        correo: body?.correo || '',
        hora: new Date().toLocaleTimeString(),
      };
      setIngresosLog((prev) => [nuevoIngreso, ...prev]);
      setAlertaCheckin({
        tipo: 'ok',
        texto: `¡Adelante! Ingreso registrado para ${nuevoIngreso.nombre}.`,
      });
    } catch (err) {
      if (err?.status === 409) {
        const horaOrig = err?.data?.horaOriginal
          ? new Date(err.data.horaOriginal).toLocaleTimeString()
          : 'anteriormente';
        setAlertaCheckin({
          tipo: 'error',
          texto: `¡Acceso denegado! Este ticket ya fue utilizado a las ${horaOrig}.`,
        });
      } else {
        setAlertaCheckin({
          tipo: 'warn',
          texto: err?.message || 'Código inválido o problema al verificar el ticket.',
        });
      }
    } finally {
      setVerificando(false);
    }
  };

  const iniciarCamara = async () => {
    setErrorCamara('');
    try {
      const mod = await import('html5-qrcode');
      const Html5Qrcode = mod.Html5Qrcode;
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode(contenedorId);
      }
      await scannerRef.current.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          verificarTicket(decodedText);
        },
        () => {}
      );
      setCamaraActiva(true);
    } catch (err) {
      setErrorCamara(
        err?.message ||
          'No se pudo iniciar la cámara. Puedes usar la prueba manual con el JSON del QR.'
      );
      setCamaraActiva(false);
    }
  };

  const detenerCamara = async () => {
    if (scannerRef.current && camaraActiva) {
      try {
        await scannerRef.current.stop();
      } catch {
        // Ignorar si ya estaba detenido
      }
    }
    setCamaraActiva(false);
  };

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  if (!eventoId) return null;

  return (
    <div
      style={{
        marginTop: '1.75rem',
        paddingTop: '1.25rem',
        borderTop: '1px solid #cbd5e1',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          flexWrap: 'wrap',
          marginBottom: '12px',
        }}
      >
        <h3 style={{ margin: 0 }}>🎟️ Control de Acceso (Check-in)</h3>
        <span
          style={{
            padding: '6px 12px',
            borderRadius: '999px',
            backgroundColor: '#ecfeff',
            border: '1px solid #a5f3fc',
            fontWeight: 'bold',
            fontSize: '13px',
          }}
        >
          Ingresados: {contadorIngresos}
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '14px',
        }}
      >
        {/* Columna 1: Cámara + validación manual */}
        <div
          style={{
            padding: '1rem',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            backgroundColor: '#f8fafc',
            display: 'grid',
            gap: '10px',
          }}
        >
          <strong>Escáner y validación de ticket</strong>

          <div
            id={contenedorId}
            style={{
              minHeight: '140px',
              borderRadius: '10px',
              backgroundColor: '#fff',
              border: '1px dashed #cbd5e1',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '8px',
            }}
          >
            {!camaraActiva && (
              <span style={{ fontSize: '12px', color: '#64748b' }}>
                Cámara detenida
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {!camaraActiva ? (
              <button type="button" onClick={iniciarCamara}>
                ▶ Iniciar cámara
              </button>
            ) : (
              <button type="button" onClick={detenerCamara}>
                ■ Detener cámara
              </button>
            )}
          </div>

          {errorCamara && (
            <p style={{ margin: 0, fontSize: '12px', color: '#b45309' }}>{errorCamara}</p>
          )}

          {invitadosConfirmados.length > 0 && (
            <div>
              <label style={{ display: 'block', fontSize: '12px', marginBottom: '4px' }}>
                Cargar pase de invitado confirmado:
              </label>
              <select
                defaultValue=""
                onChange={(e) => {
                  const inv = invitadosConfirmados.find(
                    (x) => String(x._id || x.id) === e.target.value
                  );
                  if (inv) {
                    setCodigoManual(
                      JSON.stringify({
                        eventoId,
                        invitadoId: inv._id || inv.id || null,
                        tokenAcceso: inv.tokenAcceso || null,
                        correo: inv.correo || '',
                      })
                    );
                  }
                }}
                style={{ width: '100%', padding: '6px' }}
              >
                <option value="">-- Seleccionar invitado confirmado --</option>
                {invitadosConfirmados.map((inv, i) => {
                  const id = inv._id || inv.id || i;
                  return (
                    <option key={id} value={id}>
                      {inv.nombre || inv.correo}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              verificarTicket(codigoManual);
            }}
            style={{ display: 'grid', gap: '8px' }}
          >
            <input
              type="text"
              placeholder="Pegar o escribir qr_data para validar"
              value={codigoManual}
              onChange={(e) => setCodigoManual(e.target.value)}
              style={{ padding: '8px' }}
            />
            <button type="submit" disabled={verificando}>
              {verificando ? 'Verificando...' : 'Validar ticket'}
            </button>
          </form>

          {alertaCheckin && (
            <p
              style={{
                margin: 0,
                fontSize: '13px',
                fontWeight: 'bold',
                color:
                  alertaCheckin.tipo === 'ok'
                    ? '#15803d'
                    : alertaCheckin.tipo === 'error'
                      ? 'crimson'
                      : '#b45309',
              }}
            >
              {alertaCheckin.texto}
            </p>
          )}
        </div>

        {/* Columna 2: Log de últimos ingresos */}
        <div
          style={{
            padding: '1rem',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            backgroundColor: '#f8fafc',
          }}
        >
          <strong>Últimos ingresos</strong>
          {ingresosLog.length === 0 ? (
            <p style={{ fontSize: '13px', color: '#64748b', marginTop: '10px' }}>
              Aún no se han registrado ingresos.
            </p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: '10px 0 0 0', display: 'grid', gap: '8px' }}>
              {ingresosLog.map((reg) => (
                <li
                  key={reg.id}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '8px',
                    backgroundColor: '#fff',
                    border: '1px solid #e2e8f0',
                    fontSize: '13px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <div>
                    <strong>✅ {reg.nombre}</strong>
                    {reg.correo && <span style={{ color: '#64748b' }}> ({reg.correo})</span>}
                  </div>
                  <span style={{ color: '#64748b', fontSize: '12px' }}>{reg.hora}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}