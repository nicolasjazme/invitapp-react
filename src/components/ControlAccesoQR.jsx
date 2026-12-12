import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../services/api';

export function ControlAccesoQr({ eventoId, invitadosConfirmados = [] }) {
  const [codigoManual, setCodigoManual] = useState('');
  const [verificando, setVerificando] = useState(false);
  const [contadorIngresos, setContadorIngresos] = useState(0);
  const [ingresosLog, setIngresosLog] = useState([]);
  const [alertaCheckin, setAlertaCheckin] = useState(null);
  const [estadoCamara, setEstadoCamara] = useState('inactiva'); // 'inactiva' | 'iniciando' | 'activa'
  const [errorCamara, setErrorCamara] = useState('');

  const hostRef = useRef(null);
  const scannerRef = useRef(null);
  const canceladoRef = useRef(false);
  const ultimoCodigoRef = useRef('');

  const verificarTicket = async (codigoQr) => {
    const limpio = String(codigoQr || '').trim();
    if (!limpio || !eventoId || verificando) return;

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
        hora: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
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
          ? new Date(err.data.horaOriginal).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })
          : 'anteriormente';
        setAlertaCheckin({
          tipo: 'error',
          texto:
            mensajeServidor ||
            `¡Acceso denegado! Este ticket ya fue utilizado a las ${horaOrig}.`,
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

  const detenerTracksVideo = () => {
    if (!hostRef.current) return;
    const videos = hostRef.current.querySelectorAll('video');
    videos.forEach((video) => {
      const stream = video.srcObject;
      if (stream && typeof stream.getTracks === 'function') {
        stream.getTracks().forEach((track) => {
          try {
            track.stop();
          } catch {
            // Ignorar error al detener track
          }
        });
      }
      video.srcObject = null;
    });
  };

  const limpiarHostCamara = () => {
    detenerTracksVideo();
    if (hostRef.current) {
      hostRef.current.innerHTML = '';
    }
  };

  const detenerCamara = async () => {
    canceladoRef.current = true;
    const instancia = scannerRef.current;
    scannerRef.current = null;
    setEstadoCamara('inactiva');

    try {
      if (instancia && instancia.isScanning) {
        await instancia.stop();
      }
    } catch {
      // Ignorar si ya estaba detenido o interrumpido
    } finally {
      limpiarHostCamara();
    }
  };

  const iniciarCamara = async () => {
    if (!hostRef.current || estadoCamara === 'iniciando') return;
    canceladoRef.current = false;
    setErrorCamara('');
    setEstadoCamara('iniciando');
    ultimoCodigoRef.current = '';

    try {
      limpiarHostCamara();
      const targetId = `qr-target-${eventoId || 'evento'}-${Date.now()}`;
      const targetEl = document.createElement('div');
      targetEl.id = targetId;
      targetEl.style.width = '100%';
      hostRef.current.appendChild(targetEl);

      const mod = await import('html5-qrcode');
      const { Html5Qrcode } = mod;
      const scanner = new Html5Qrcode(targetId, { verbose: false });
      scannerRef.current = scanner;

      const configEscaneo = { fps: 10, qrbox: { width: 220, height: 220 } };
      const alEscanear = (decodedText) => {
        if (!decodedText || decodedText === ultimoCodigoRef.current) return;
        ultimoCodigoRef.current = decodedText;
        verificarTicket(decodedText);
      };

      try {
        await scanner.start({ facingMode: 'environment' }, configEscaneo, alEscanear, () => {});
      } catch {
        if (canceladoRef.current) return;
        const camaras = await Html5Qrcode.getCameras();
        if (!Array.isArray(camaras) || camaras.length === 0) {
          throw new Error('No se detectó ninguna cámara disponible en este dispositivo.');
        }
        if (canceladoRef.current) return;
        await scanner.start(camaras[0].id, configEscaneo, alEscanear, () => {});
      }

      if (canceladoRef.current) {
        await detenerCamara();
        return;
      }

      setEstadoCamara('activa');
    } catch (err) {
      scannerRef.current = null;
      limpiarHostCamara();
      setEstadoCamara('inactiva');
      if (!canceladoRef.current && err?.name !== 'AbortError') {
        setErrorCamara(
          err?.message ||
            'No se pudo iniciar la cámara. Puedes seleccionar un invitado confirmado o pegar el código.'
        );
      }
    }
  };

  useEffect(() => {
    return () => {
      canceladoRef.current = true;
      const instancia = scannerRef.current;
      scannerRef.current = null;
      detenerTracksVideo();
      if (instancia && instancia.isScanning) {
        instancia.stop().catch(() => {});
      }
    };
  }, []);

  if (!eventoId) return null;

  const camaraEnCurso = estadoCamara === 'activa' || estadoCamara === 'iniciando';

  return (
    <div
      className="fade-up"
      style={{
        marginTop: '1.25rem',
        paddingTop: '1.15rem',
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
        <h3 style={{ margin: 0, fontWeight: 900 }}>🎟️ Control de Acceso (Check-in)</h3>
        <span className="badge badge-neutral">Ingresados: {contadorIngresos}</span>
      </div>

      <div className="grid-cards">
        <div className="card-subtle" style={{ display: 'grid', gap: '10px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <strong style={{ fontSize: '0.94rem' }}>Escáner y validación de ticket</strong>
            <span className="text-muted" style={{ fontSize: '0.78rem' }}>
              {estadoCamara === 'activa'
                ? 'Cámara activa'
                : estadoCamara === 'iniciando'
                  ? 'Iniciando cámara...'
                  : 'Cámara detenida'}
            </span>
          </div>

          <div
            style={{
              minHeight: '170px',
              borderRadius: '14px',
              backgroundColor: '#ffffff',
              border: '1px dashed var(--border-strong)',
              overflow: 'hidden',
              padding: '6px',
            }}
          >
            <div ref={hostRef} style={{ width: '100%' }} />
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {!camaraEnCurso ? (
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
            <div style={{ display: 'grid', gap: '4px' }}>
              <label
                className="text-muted"
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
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

        <div className="card-subtle" style={{ backgroundColor: '#ffffff' }}>
          <strong style={{ fontSize: '0.94rem' }}>Últimos ingresos</strong>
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
                    padding: '9px 12px',
                    borderRadius: '12px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid var(--border-soft)',
                    fontSize: '0.86rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <div>
                    <strong>✅ {reg.nombre}</strong>
                    {reg.correo && <span className="text-muted"> ({reg.correo})</span>}
                  </div>
                  <span className="badge badge-success">{reg.hora}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}