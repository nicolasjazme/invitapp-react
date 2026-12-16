import { QRCodeSVG } from 'qrcode.react';
import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import {
  actualizarInvitadoEvento,
  crearInvitadoEvento,
  eliminarInvitadoEvento,
  obtenerInvitadosEvento,
} from '../services/invitadosService';
import { CATALOGO_MODULOS, obtenerModulosActivos } from '../utils/modulosEvento';
import { GestorModuloEvento } from './GestorModuloEvento';
import { InvitacionMagica } from './InvitacionMagica';

const MODULOS_NO_PERMITIDOS_EN_ENUM = new Set([
  'asistencia',
  'incidencias',
  'checkin',
  'check_in',
]);

function siguienteEstadoInvitado(estadoActual) {
  const normalizado = String(estadoActual || 'pendiente').toLowerCase();
  if (normalizado === 'pendiente') return 'confirmado';
  if (normalizado === 'confirmado') return 'rechazado';
  return 'pendiente';
}

function claseBadgeEstado(estado) {
  const e = String(estado || 'pendiente').toLowerCase();
  if (e === 'confirmado' || e === 'disponible' || e === 'completado') return 'badge badge-success';
  if (e === 'rechazado') return 'badge badge-danger';
  if (e === 'reservado') return 'badge badge-warning';
  return 'badge badge-neutral';
}

export function DetalleEvento({ evento, token, onVolver }) {
  const eventoId = evento?._id || evento?.id;
  const todasLasClaves = Object.keys(CATALOGO_MODULOS).filter(
    (m) => !MODULOS_NO_PERMITIDOS_EN_ENUM.has(m)
  );

  const [modulosEvento, setModulosEvento] = useState(() =>
    obtenerModulosActivos(evento).filter((m) => CATALOGO_MODULOS[m])
  );
  const [pestanaActiva, setPestanaActiva] = useState('modulos');
  const [moduloActivo, setModuloActivo] = useState(
    () => obtenerModulosActivos(evento).filter((m) => CATALOGO_MODULOS[m])[0] || ''
  );
  const [guardandoModulos, setGuardandoModulos] = useState(false);
  const [msgModulos, setMsgModulos] = useState('');

  const [listaCerrada, setListaCerrada] = useState(Boolean(evento?.listaCerrada));
  const [guardandoLista, setGuardandoLista] = useState(false);

  const [invitados, setInvitados] = useState([]);
  const [loadingInvitados, setLoadingInvitados] = useState(false);
  const [errorInvitados, setErrorInvitados] = useState('');
  const [mensajeInvitado, setMensajeInvitado] = useState('');
  const [nombreInvitado, setNombreInvitado] = useState('');
  const [correoInvitado, setCorreoInvitado] = useState('');
  const [guardandoInvitado, setGuardandoInvitado] = useState(false);
  const [accionInvitadoId, setAccionInvitadoId] = useState('');
  const [qrAbiertoId, setQrAbiertoId] = useState('');

  const [mostrarInvitacion, setMostrarInvitacion] = useState(false);
  const [invitadoInvitacion, setInvitadoInvitacion] = useState(null);

  const cargarInvitados = useCallback(
    async (signalActivo = { current: true }) => {
      if (!eventoId || !token) return;
      setLoadingInvitados(true);
      setErrorInvitados('');
      try {
        const lista = await obtenerInvitadosEvento(eventoId, token);
        if (signalActivo.current) setInvitados(lista);
      } catch (err) {
        if (signalActivo.current) {
          setInvitados([]);
          setErrorInvitados(err.message || 'No se pudieron cargar los invitados.');
        }
      } finally {
        if (signalActivo.current) setLoadingInvitados(false);
      }
    },
    [eventoId, token]
  );

  useEffect(() => {
    const iniciales = obtenerModulosActivos(evento).filter((m) => CATALOGO_MODULOS[m]);
    setModulosEvento(iniciales);
    setModuloActivo(iniciales[0] || '');
    setPestanaActiva('modulos');
    setListaCerrada(Boolean(evento?.listaCerrada));
    setMsgModulos('');
    setMensajeInvitado('');
    setErrorInvitados('');
    setQrAbiertoId('');
    setMostrarInvitacion(false);
    setInvitadoInvitacion(null);

    const signalInvitados = { current: true };
    cargarInvitados(signalInvitados);

    return () => {
      signalInvitados.current = false;
    };
  }, [evento, eventoId, evento?.listaCerrada, cargarInvitados]);

  if (!evento) return null;

  const handleToggleListaCerrada = async () => {
    if (!eventoId || !token || guardandoLista) return;

    const siguienteValor = !listaCerrada;
    setGuardandoLista(true);
    setErrorInvitados('');
    setMensajeInvitado('');

    try {
      await apiRequest(`/api/eventos/${eventoId}`, {
        method: 'PUT',
        token,
        body: { listaCerrada: siguienteValor },
      });
      setListaCerrada(siguienteValor);
      setMensajeInvitado(
        siguienteValor
          ? 'Lista cerrada activada: solo invitados cargados podrán confirmar desde el enlace.'
          : 'Lista abierta activada: cualquier persona con el enlace podrá confirmar.'
      );
    } catch (err) {
      setErrorInvitados(err?.message || 'No se pudo actualizar el modo de la lista.');
    } finally {
      setGuardandoLista(false);
    }
  };

  const handleToggleModuloEvento = async (clave) => {
    if (!eventoId || !token) return;
    const filtrados = modulosEvento.filter((m) => !MODULOS_NO_PERMITIDOS_EN_ENUM.has(m));
    const yaEstabaActivo = filtrados.includes(clave);
    const nuevos = yaEstabaActivo
      ? filtrados.filter((m) => m !== clave)
      : [...filtrados, clave];

    setModulosEvento(nuevos);

    if (!yaEstabaActivo) {
      setModuloActivo(clave);
    } else if (moduloActivo === clave) {
      setModuloActivo(nuevos[0] || '');
    }

    setGuardandoModulos(true);
    setMsgModulos('');
    try {
      await apiRequest(`/api/eventos/${eventoId}`, {
        method: 'PUT',
        token,
        body: { modulos_activos: nuevos },
      });
      setMsgModulos(
        yaEstabaActivo ? 'Módulo desactivado.' : 'Módulo activado y listo para usar.'
      );
    } catch {
      setMsgModulos('Activado en esta sesión.');
    } finally {
      setGuardandoModulos(false);
    }
  };

  const handleCrearInvitado = async (e) => {
    e.preventDefault();
    if (!nombreInvitado.trim() || !correoInvitado.trim() || !eventoId) return;

    setGuardandoInvitado(true);
    setErrorInvitados('');
    setMensajeInvitado('');

    try {
      const creado = await crearInvitadoEvento(eventoId, token, {
        nombre: nombreInvitado.trim(),
        correo: correoInvitado.trim(),
      });

      setNombreInvitado('');
      setCorreoInvitado('');
      setMensajeInvitado('Invitado agregado correctamente.');

      if (creado && (creado._id || creado.id)) {
        setInvitados((prev) => [...prev, creado]);
      } else {
        await cargarInvitados({ current: true });
      }
    } catch (err) {
      setErrorInvitados(err.message || 'No se pudo agregar el invitado.');
    } finally {
      setGuardandoInvitado(false);
    }
  };

  const handleCambiarEstadoInvitado = async (invitado) => {
    const invitadoId = invitado?._id || invitado?.id;
    if (!invitadoId || !eventoId) return;

    const estadoActual = invitado.estadoAsistencia || invitado.estado || 'pendiente';
    const nuevoEstado = siguienteEstadoInvitado(estadoActual);

    setAccionInvitadoId(invitadoId);
    setErrorInvitados('');
    setMensajeInvitado('');

    try {
      const respuesta = await actualizarInvitadoEvento(eventoId, invitadoId, token, {
        nombre: invitado.nombre,
        correo: invitado.correo,
        estadoAsistencia: nuevoEstado,
      });

      const actualizado =
        respuesta?.actualizado ||
        respuesta?.invitado || { ...invitado, estadoAsistencia: nuevoEstado };

      setInvitados((prev) =>
        prev.map((actual) => ((actual._id || actual.id) === invitadoId ? actualizado : actual))
      );

      const estadoFinal = String(actualizado.estadoAsistencia || nuevoEstado).toLowerCase();
      if (estadoFinal === 'confirmado') {
        setQrAbiertoId(invitadoId);
      }

      setMensajeInvitado(
        `Estado actualizado a "${actualizado.estadoAsistencia || nuevoEstado}".`
      );
    } catch (err) {
      setErrorInvitados(err.message || 'No se pudo actualizar el estado del invitado.');
    } finally {
      setAccionInvitadoId('');
    }
  };

  const handleEliminarInvitado = async (invitado) => {
    const invitadoId = invitado?._id || invitado?.id;
    if (!invitadoId || !eventoId) return;

    setAccionInvitadoId(invitadoId);
    setErrorInvitados('');
    setMensajeInvitado('');

    try {
      await eliminarInvitadoEvento(eventoId, invitadoId, token);
      setInvitados((prev) => prev.filter((actual) => (actual._id || actual.id) !== invitadoId));
      if (qrAbiertoId === invitadoId) setQrAbiertoId('');
      setMensajeInvitado('Invitado eliminado correctamente.');
    } catch (err) {
      setErrorInvitados(err.message || 'No se pudo eliminar el invitado.');
    } finally {
      setAccionInvitadoId('');
    }
  };

  const modulosVisibles = modulosEvento.filter((m) => CATALOGO_MODULOS[m]);
  const invitadosConfirmados = invitados.filter(
    (inv) => String(inv.estadoAsistencia || inv.estado || '').toLowerCase() === 'confirmado'
  );
  const eventoSincronizado = {
    ...evento,
    listaCerrada,
    invitados,
  };

  return (
    <div className="card-panel fade-up">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontWeight: 900, letterSpacing: '-0.02em' }}>
            {evento.titulo || evento.mensajeBienvenida || evento.lugar || 'Celebración'}
          </h2>
          <p className="text-muted" style={{ margin: '6px 0 0', fontSize: '0.86rem' }}>
            <span className="badge badge-neutral">{evento.tipo_evento || 'personalizado'}</span>
            {evento.lugar || evento.direccion ? ` · 📍 ${evento.lugar || evento.direccion}` : ''}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn ${mostrarInvitacion ? 'btn-active' : 'btn-primary'}`}
            onClick={() => {
              setInvitadoInvitacion(null);
              setMostrarInvitacion((prev) => !prev);
            }}
          >
            {mostrarInvitacion ? 'Ocultar invitación mágica' : '✨ Ver invitación mágica'}
          </button>
          <button type="button" className="btn" onClick={onVolver}>
            ← Volver
          </button>
        </div>
      </div>

      {mostrarInvitacion && (
        <div style={{ marginTop: '1rem' }}>
          <InvitacionMagica
            evento={eventoSincronizado}
            invitadoSeleccionado={invitadoInvitacion}
            token={token}
            onCerrar={() => {
              setMostrarInvitacion(false);
              setInvitadoInvitacion(null);
            }}
          />
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          marginTop: '1.25rem',
          paddingBottom: '12px',
          borderBottom: '1px solid var(--border-soft)',
        }}
      >
        <button
          type="button"
          className={`btn ${pestanaActiva === 'modulos' ? 'btn-active' : ''}`}
          onClick={() => setPestanaActiva('modulos')}
        >
          📦 Módulos ({modulosVisibles.length})
        </button>
        <button
          type="button"
          className={`btn ${pestanaActiva === 'invitados' ? 'btn-active' : ''}`}
          onClick={() => setPestanaActiva('invitados')}
        >
          👥 Invitados ({invitados.length})
        </button>
        <button
          type="button"
          className={`btn ${pestanaActiva === 'checkin' ? 'btn-active' : ''}`}
          onClick={() => setPestanaActiva('checkin')}
        >
          🎟️ Check-in QR
        </button>
      </div>

      {pestanaActiva === 'modulos' && (
        <div style={{ marginTop: '1.15rem', display: 'grid', gap: '1.15rem' }}>
          <div className="card-subtle">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
                marginBottom: '8px',
              }}
            >
              <strong style={{ fontSize: '0.9rem' }}>🎛️ Módulos de esta celebración</strong>
              <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                {guardandoModulos
                  ? 'Guardando...'
                  : msgModulos || 'Toca un módulo para activarlo y abrirlo'}
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {todasLasClaves.map((clave) => {
                const info = CATALOGO_MODULOS[clave];
                const activa = modulosVisibles.includes(clave);
                return (
                  <button
                    key={clave}
                    type="button"
                    className={`btn ${activa ? 'btn-active' : ''}`}
                    style={{ minHeight: '38px', padding: '0.4rem 0.78rem', fontSize: '0.82rem' }}
                    onClick={() => handleToggleModuloEvento(clave)}
                  >
                    <span>{activa ? '✓' : '+'}</span>
                    <span>
                      {info.emoji} {info.titulo}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {modulosVisibles.length > 0 ? (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {modulosVisibles.map((clave) => {
                  const info = CATALOGO_MODULOS[clave];
                  const seleccionado = moduloActivo === clave;
                  return (
                    <button
                      key={clave}
                      type="button"
                      className={`btn ${seleccionado ? 'btn-primary' : ''}`}
                      onClick={() => setModuloActivo(clave)}
                    >
                      {info.emoji} {info.titulo}
                    </button>
                  );
                })}
              </div>

              {moduloActivo && (
                <GestorModuloEvento
                  eventoId={eventoId}
                  moduloClave={moduloActivo}
                  token={token}
                  invitadosConfirmados={invitadosConfirmados}
                />
              )}
            </>
          ) : (
            <p className="text-muted">Toca un módulo arriba para activarlo y empezar a crear.</p>
          )}
        </div>
      )}

      {pestanaActiva === 'invitados' && (
        <div style={{ marginTop: '1.15rem' }}>
          <div
            className="card-subtle"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
              marginBottom: '12px',
              backgroundColor: '#ffffff',
            }}
          >
            <div>
              <strong style={{ fontSize: '0.92rem', display: 'block' }}>
                Control de acceso por enlace público
              </strong>
              <span className="text-muted" style={{ fontSize: '0.8rem' }}>
                {listaCerrada
                  ? 'Solo correos previamente cargados en la lista pueden confirmar.'
                  : 'Cualquier persona con el enlace puede confirmar su asistencia.'}
              </span>
            </div>

            <button
              type="button"
              className={`btn ${listaCerrada ? 'btn-primary' : ''}`}
              disabled={guardandoLista}
              onClick={handleToggleListaCerrada}
            >
              {guardandoLista
                ? 'Guardando...'
                : listaCerrada
                  ? '🔒 Lista cerrada (solo invitados cargados)'
                  : '🔓 Lista abierta (cualquiera con el link)'}
            </button>
          </div>

          <form
            onSubmit={handleCrearInvitado}
            className="card-subtle"
            style={{ display: 'grid', gap: '10px', marginBottom: '1rem' }}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '8px',
              }}
            >
              <input
                type="text"
                className="input-control"
                placeholder="Nombre del invitado"
                value={nombreInvitado}
                onChange={(e) => setNombreInvitado(e.target.value)}
                required
              />
              <input
                type="email"
                className="input-control"
                placeholder="Correo del invitado"
                value={correoInvitado}
                onChange={(e) => setCorreoInvitado(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary" disabled={guardandoInvitado}>
                {guardandoInvitado ? 'Agregando...' : 'Agregar invitado'}
              </button>
              {mensajeInvitado && <span className="msg-ok">{mensajeInvitado}</span>}
              {errorInvitados && <span className="msg-error">{errorInvitados}</span>}
            </div>
          </form>

          {loadingInvitados && <p className="text-muted">Cargando invitados...</p>}

          {!loadingInvitados && invitados.length === 0 && (
            <p className="text-muted">Aún no hay invitados registrados.</p>
          )}

          {!loadingInvitados && invitados.length > 0 && (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '8px' }}>
              {invitados.map((inv, idx) => {
                const invitadoId = inv._id || inv.id || idx;
                const ocupado = accionInvitadoId === invitadoId;
                const estadoActual = inv.estadoAsistencia || inv.estado || 'pendiente';
                const esConfirmado = String(estadoActual).toLowerCase() === 'confirmado';
                const proxEstado = siguienteEstadoInvitado(estadoActual);
                const mostrarQr = qrAbiertoId === invitadoId;

                const valorQr = `${String(inv.correo || '').trim().toLowerCase()}|${eventoId}`;

                return (
                  <li
                    key={invitadoId}
                    className="card-subtle"
                    style={{ padding: '12px 14px', backgroundColor: '#ffffff' }}
                  >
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
                        <strong>{inv.nombre || inv.correo || `Invitado #${idx + 1}`}</strong>
                        {inv.correo && (
                          <span className="text-muted" style={{ fontSize: '0.88rem' }}>
                            {' '}
                            · {inv.correo}
                          </span>
                        )}
                        {' · '}
                        <span className={claseBadgeEstado(estadoActual)}>{estadoActual}</span>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn"
                          disabled={ocupado}
                          onClick={() => handleCambiarEstadoInvitado(inv)}
                        >
                          {ocupado ? 'Procesando...' : `Marcar ${proxEstado}`}
                        </button>

                        {esConfirmado && (
                          <button
                            type="button"
                            className={`btn ${mostrarQr ? 'btn-active' : ''}`}
                            onClick={() => setQrAbiertoId(mostrarQr ? '' : invitadoId)}
                          >
                            {mostrarQr ? 'Ocultar QR' : 'Ver QR acceso'}
                          </button>
                        )}

                        <button
                          type="button"
                          className="btn"
                          onClick={() => {
                            setInvitadoInvitacion(inv);
                            setMostrarInvitacion(true);
                          }}
                        >
                          Invitación mágica
                        </button>

                        <button
                          type="button"
                          className="btn btn-danger"
                          disabled={ocupado}
                          onClick={() => handleEliminarInvitado(inv)}
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>

                    {mostrarQr && (
                      <div
                        style={{
                          marginTop: '12px',
                          paddingTop: '12px',
                          borderTop: '1px dashed var(--border-strong)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '14px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div
                          style={{
                            backgroundColor: '#ffffff',
                            padding: '8px',
                            borderRadius: '10px',
                            border: '1px solid var(--border-soft)',
                          }}
                        >
                          <QRCodeSVG value={valorQr} size={104} />
                        </div>
                        <div style={{ fontSize: '0.86rem' }}>
                          <p style={{ margin: '0 0 4px 0' }}>
                            <strong>Acceso confirmado para {inv.nombre}</strong>
                          </p>
                          <p className="text-muted" style={{ margin: 0 }}>
                            Código de pase generado para ingresar al evento.
                          </p>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {pestanaActiva === 'checkin' && (
        <div style={{ marginTop: '1.15rem' }}>
          <ControlAccesoQR eventoId={eventoId} invitadosConfirmados={invitadosConfirmados} />
        </div>
      )}
    </div>
  );
}