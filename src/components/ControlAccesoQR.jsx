import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../services/api';

export function ControlAccesoQr({ eventoId, invitadosConfirmados = [] }) {
  const [codigoManual, setCodigoManual] = useState('');
  const [verificando, setVerificando] = useState(false);
  const [contadorIngresos, setContadorIngresos] = useState(0);
  const [ingresosLog, setIngresosLog] = useState([]);
  const [alertaCheckin, setAlertaCheckin] = useState(null);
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
        nombre: body?.nombre || body?.invitado?.nombre || 'Invitado',
        correo: body?.correo || body?.invitado?.correo || '',
        hora: new Date().toLocaleTimeString(),
      };
      setIngresosLog((prev) => [nuevoIngreso, ...prev]);
      setAlertaCheckin({
        tipo: 'ok',
        texto: `¡Adelante! Ingreso registrado para ${nuevoIngreso.nombre}.`,
      });
    } catch (err) {
      const mensajeServidor = err?.data?.mensaje || err?.message;
      if (err?.status === 409) {
        const horaOrig = err?.data?.horaOriginal
          ? new Date(err.data.horaOriginal).toLocaleTimeString()
          : 'anteriormente';
        setAlertaCheckin({
          tipo: 'error',
          texto: mensajeServidor || `¡Acceso denegado! Este ticket ya fue utilizado a las ${horaOrig}.`,
        });
      } else {
        setAlertaCheckin({
          tipo: 'warn',
          texto: mensajeServidor || 'Código inválido o problema al verificar el ticket.',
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
          'No se pudo iniciar la cámara. Puedes usar el selector de invitados confirmados o pegar el código.'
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
        paddingTop: '1.35rem',
        borderTop: '1px solid var(--border-soft)',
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
        <span className="badge badge-neutral">Ingresados: {contadorIngresos}</span>
      </div>

      <div className="grid-cards">
        <div className="card-subtle" style={{ display: 'grid', gap: '10px' }}>
          <strong>Escáner y validación de ticket</strong>

          <div
            id={contenedorId}
            style={{
              minHeight: '140px',
              borderRadius: '12px',
              backgroundColor: '#f8fafc',
              border: '1px dashed var(--border-strong)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '8px',
            }}
          >
            {!camaraActiva && (
              <span className="text-muted" style={{ fontSize: '0.82rem' }}>
                Cámara detenida
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {!camaraActiva ? (
              <button type="button" className="btn btn-primary" onClick={iniciarCamara}>
                ▶ Iniciar cámara
              </button>
            ) : (
              <button type="button" className="btn btn-danger" onClick={detenerCamara}>
                ■ Detener cámara
              </button>
            )}
          </div>

          {errorCamara && (
            <p className="msg-warn" style={{ margin: 0 }}>
              {errorCamara}
            </p>
          )}

          {invitadosConfirmados.length > 0 && (
            <div>
              <label
                className="text-muted"
                style={{
                  display: 'block',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  marginBottom: '4px',
                }}
              >
                Cargar pase de invitado confirmado:
              </label>
              <select
                className="input-control"
                defaultValue=""
                onChange={(e) => {
                  const inv = invitadosConfirmados.find(
                    (x) => String(x._id || x.id) === e.target.value
                  );
                  if (inv) {
                    setCodigoManual(
                      `${String(inv.correo || '').trim().toLowerCase()}|${eventoId}`
                    );
                  }
                }}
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
              className="input-control"
              placeholder="Ej. correo@invitado.com|ID_EVENTO"
              value={codigoManual}
              onChange={(e) => setCodigoManual(e.target.value)}
            />
            <button type="submit" className="btn btn-success" disabled={verificando}>
              {verificando ? 'Verificando...' : 'Validar ticket'}
            </button>
          </form>

          {alertaCheckin && (
            <p
              className={
                alertaCheckin.tipo === 'ok'
                  ? 'msg-ok'
                  : alertaCheckin.tipo === 'error'
                    ? 'msg-error'
                    : 'msg-warn'
              }
              style={{ margin: 0 }}
            >
              {alertaCheckin.texto}
            </p>
          )}
        </div>

        <div className="card-subtle">
          <strong>Últimos ingresos</strong>
          {ingresosLog.length === 0 ? (
            <p className="text-muted" style={{ fontSize: '0.86rem', marginTop: '10px' }}>
              Aún no se han registrado ingresos.
            </p>
          ) : (
            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: '10px 0 0 0',
                display: 'grid',
                gap: '8px',
              }}
            >
              {ingresosLog.map((reg) => (
                <li
                  key={reg.id}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '10px',
                    backgroundColor: '#ffffff',
                    border: '1px solid var(--border-soft)',
                    fontSize: '0.86rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <div>
                    <strong>✅ {reg.nombre}</strong>
                    {reg.correo && <span className="text-muted"> ({reg.correo})</span>}
                  </div>
                  <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                    {reg.hora}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}