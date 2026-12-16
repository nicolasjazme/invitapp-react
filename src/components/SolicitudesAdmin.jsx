import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../services/api';

const STORAGE_KEY = 'invitapp_requerimientos_admin_v1';

const MOTIVOS = [
  { value: 'desbloqueo', label: 'Solicitud de desbloqueo o revisión' },
  { value: 'qr_correo', label: 'Incidencia con código QR o correos' },
  { value: 'transferencia', label: 'Transferencia o ajuste sensible del evento' },
  { value: 'otro', label: 'Otro requerimiento de plataforma' },
];

const ESTADOS = ['pendiente', 'en_revision', 'resuelto', 'rechazado'];

function etiquetaMotivo(valor) {
  return MOTIVOS.find((m) => m.value === valor)?.label || 'Requerimiento';
}

function claseEstado(estado) {
  switch (estado) {
    case 'resuelto':
      return 'badge badge-success';
    case 'en_revision':
      return 'badge badge-neutral';
    case 'rechazado':
      return 'badge badge-warning';
    default:
      return 'badge badge-warning';
  }
}

function leerLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function guardarLocal(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignorar error de almacenamiento
  }
}

export function SolicitudesAdmin({
  modo = 'anfitrion', // 'anfitrion' | 'admin'
  token,
  usuario,
  eventoId = '',
  tituloEvento = '',
}) {
  const [items, setItems] = useState(() => leerLocal());
  const [motivo, setMotivo] = useState('desbloqueo');
  const [detalle, setDetalle] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [mensajeOk, setMensajeOk] = useState('');
  const [mensajeError, setMensajeError] = useState('');

  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [respuestasDraft, setRespuestasDraft] = useState({});

  useEffect(() => {
    guardarLocal(items);
  }, [items]);

  const cargarDesdeBackend = async () => {
    if (!token) return;
    try {
      const ruta = modo === 'admin' ? '/api/requerimientos' : '/api/requerimientos/mios';
      const data = await apiRequest(ruta, { method: 'GET', token });
      const lista = Array.isArray(data) ? data : data?.requerimientos || data?.data;
      if (Array.isArray(lista) && lista.length > 0) {
        setItems(lista);
      }
    } catch {
      // Si el endpoint aún no está creado en Node, mantiene los registros locales
    }
  };

  useEffect(() => {
    cargarDesdeBackend();
  }, [modo, token]);

  const handleCrearRequerimiento = async (e) => {
    e.preventDefault();
    if (!detalle.trim()) return;

    setEnviando(true);
    setMensajeOk('');
    setMensajeError('');

    const nuevo = {
      id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      motivo,
      detalle: detalle.trim(),
      estado: 'pendiente',
      respuestaAdmin: '',
      anfitrionNombre: usuario?.nombre || 'Anfitrión',
      anfitrionCorreo: usuario?.correo || '',
      eventoId: eventoId || '',
      tituloEvento: tituloEvento || '',
      creadoEn: new Date().toISOString(),
    };

    try {
      try {
        const creada = await apiRequest('/api/requerimientos', {
          method: 'POST',
          ...(token ? { token } : {}),
          body: nuevo,
        });
        const registroFinal = creada?.requerimiento || creada?.data || creada || nuevo;
        setItems((prev) => [registroFinal, ...prev]);
      } catch {
        setItems((prev) => [nuevo, ...prev]);
      }

      setDetalle('');
      setMensajeOk('Requerimiento enviado al administrador.');
    } catch (err) {
      setMensajeError(err?.message || 'No se pudo enviar el requerimiento.');
    } finally {
      setEnviando(false);
    }
  };

  const handleActualizarGestion = async (id, nuevoEstado) => {
    const nota =
      respuestasDraft[id] !== undefined
        ? respuestasDraft[id]
        : items.find((x) => (x._id || x.id) === id)?.respuestaAdmin || '';

    setMensajeOk('');
    setMensajeError('');

    setItems((prev) =>
      prev.map((item) =>
        (item._id || item.id) === id
          ? {
              ...item,
              estado: nuevoEstado || item.estado,
              respuestaAdmin: nota,
              actualizadoEn: new Date().toISOString(),
            }
          : item
      )
    );

    try {
      await apiRequest(`/api/requerimientos/${id}`, {
        method: 'PUT',
        ...(token ? { token } : {}),
        body: { estado: nuevoEstado, respuestaAdmin: nota },
      });
      setMensajeOk('Estado y respuesta actualizados.');
    } catch {
      setMensajeOk('Cambios guardados en la bandeja.');
    }
  };

  const visibles = useMemo(() => {
    const base =
      modo === 'anfitrion' && usuario?.correo
        ? items.filter(
            (item) =>
              !item.anfitrionCorreo ||
              String(item.anfitrionCorreo).toLowerCase() ===
                String(usuario.correo).toLowerCase()
          )
        : items;

    if (modo === 'admin' && filtroEstado !== 'todos') {
      return base.filter((item) => (item.estado || 'pendiente') === filtroEstado);
    }
    return base;
  }, [items, modo, usuario, filtroEstado]);

  return (
    <div className="card-panel fade-up" style={{ display: 'grid', gap: '1.15rem', minWidth: 0 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <span className="badge badge-neutral" style={{ marginBottom: '6px' }}>
            {modo === 'admin' ? 'BANDEJA ADMINISTRATIVA' : 'SOPORTE Y SOLICITUDES'}
          </span>
          <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900 }}>
            {modo === 'admin'
              ? '📩 Requerimientos de Anfitriones'
              : '📨 Enviar requerimiento al Administrador'}
          </h3>
        </div>
        <span className="badge badge-neutral">Total: {visibles.length}</span>
      </div>

      {modo === 'anfitrion' && (
        <form
          onSubmit={handleCrearRequerimiento}
          className="card-subtle"
          style={{ display: 'grid', gap: '10px', backgroundColor: '#ffffff' }}
        >
          <p className="text-muted" style={{ margin: 0, fontSize: '0.84rem' }}>
            Usa este espacio solo para casos que no dependan directamente de tu gestión diaria del
            evento (desbloqueos, incidencias de envío/QR o ajustes especiales).
          </p>

          <select
            className="input-control"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          >
            {MOTIVOS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>

          <textarea
            className="input-control"
            rows={3}
            placeholder="Describe qué necesitas revisar o resolver..."
            value={detalle}
            onChange={(e) => setDetalle(e.target.value)}
            required
          />

          <button type="submit" className="btn btn-primary" disabled={enviando}>
            {enviando ? 'Enviando...' : 'Enviar al administrador'}
          </button>
        </form>
      )}

      {modo === 'admin' && (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {['todos', ...ESTADOS].map((est) => (
            <button
              key={est}
              type="button"
              className={`btn ${filtroEstado === est ? 'btn-active' : ''}`}
              style={{ minHeight: '36px', fontSize: '0.8rem', borderRadius: '999px' }}
              onClick={() => setFiltroEstado(est)}
            >
              {est === 'todos' ? 'Todos' : est.replace('_', ' ')}
            </button>
          ))}
        </div>
      )}

      {mensajeOk && (
        <p className="msg-ok" style={{ margin: 0 }}>
          {mensajeOk}
        </p>
      )}
      {mensajeError && (
        <p className="msg-error" style={{ margin: 0 }}>
          {mensajeError}
        </p>
      )}

      {visibles.length === 0 ? (
        <p className="text-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
          {modo === 'admin'
            ? 'No hay requerimientos en este estado.'
            : 'Aún no has enviado requerimientos al administrador.'}
        </p>
      ) : (
        <div style={{ display: 'grid', gap: '10px' }}>
          {visibles.map((reqItem) => {
            const id = reqItem._id || reqItem.id;
            const estadoActual = reqItem.estado || 'pendiente';
            const notaActual =
              respuestasDraft[id] !== undefined
                ? respuestasDraft[id]
                : reqItem.respuestaAdmin || '';

            return (
              <div
                key={id}
                className="card-subtle"
                style={{
                  backgroundColor: '#ffffff',
                  display: 'grid',
                  gap: '8px',
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  <strong style={{ fontSize: '0.94rem' }}>{etiquetaMotivo(reqItem.motivo)}</strong>
                  <span className={claseEstado(estadoActual)}>{estadoActual.replace('_', ' ')}</span>
                </div>

                <p style={{ margin: 0, fontSize: '0.88rem', color: '#1e293b' }}>{reqItem.detalle}</p>

                <p className="text-muted" style={{ margin: 0, fontSize: '0.78rem' }}>
                  Anfitrión: <strong>{reqItem.anfitrionNombre || 'Anfitrión'}</strong>
                  {reqItem.anfitrionCorreo ? ` (${reqItem.anfitrionCorreo})` : ''}
                  {reqItem.tituloEvento ? ` · Evento: ${reqItem.tituloEvento}` : ''}
                </p>

                {modo === 'admin' ? (
                  <div style={{ display: 'grid', gap: '8px', marginTop: '4px' }}>
                    <input
                      type="text"
                      className="input-control"
                      placeholder="Nota o resolución del administrador..."
                      value={notaActual}
                      onChange={(e) =>
                        setRespuestasDraft((prev) => ({ ...prev, [id]: e.target.value }))
                      }
                    />
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn"
                        style={{ minHeight: '36px', fontSize: '0.8rem' }}
                        onClick={() => handleActualizarGestion(id, 'en_revision')}
                      >
                        En revisión
                      </button>
                      <button
                        type="button"
                        className="btn btn-success"
                        style={{ minHeight: '36px', fontSize: '0.8rem' }}
                        onClick={() => handleActualizarGestion(id, 'resuelto')}
                      >
                        Marcar resuelto
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        style={{ minHeight: '36px', fontSize: '0.8rem' }}
                        onClick={() => handleActualizarGestion(id, 'rechazado')}
                      >
                        Rechazar
                      </button>
                    </div>
                  </div>
                ) : (
                  reqItem.respuestaAdmin && (
                    <div
                      style={{
                        padding: '8px 12px',
                        borderRadius: '10px',
                        backgroundColor: '#f8fafc',
                        border: '1px solid var(--border-soft)',
                        fontSize: '0.84rem',
                      }}
                    >
                      <strong>Respuesta del admin:</strong> {reqItem.respuestaAdmin}
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}