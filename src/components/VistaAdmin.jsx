import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../services/api';
import { eliminarEvento } from '../services/eventosService';
import { DetalleEvento } from './DetalleEvento';
import { SolicitudesAdmin } from './SolicitudesAdmin';

const TIPOS_EVENTO_EMPRESA = new Set(['lanzamiento', 'capacitacion', 'corporativo']);

function normalizarListaEventos(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.eventos)) return data.eventos;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function claseEstadoEvento(estado) {
  const est = String(estado || 'activo').toLowerCase();
  if (est === 'cerrado' || est === 'bloqueado') return 'badge badge-warning';
  if (est === 'oculto') return 'badge badge-neutral';
  return 'badge badge-success';
}

function leerMapaCuentasEmpresa() {
  try {
    const raw = localStorage.getItem('invitapp_cuentas_empresa');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function obtenerInfoCuentaEvento(ev, mapaCuentas) {
  const orgCorreo = String(ev?.organizadorId?.correo || '')
    .trim()
    .toLowerCase();
  const registroLocal = orgCorreo ? mapaCuentas[orgCorreo] : null;
  const tipoEvento = String(ev?.tipo_evento || '').toLowerCase();

  const esEmpresa =
    String(ev?.tipoCuenta || '').toLowerCase() === 'empresa' ||
    String(ev?.organizadorId?.tipoCuenta || '').toLowerCase() === 'empresa' ||
    registroLocal?.tipoCuenta === 'empresa' ||
    TIPOS_EVENTO_EMPRESA.has(tipoEvento);

  const nombreEmpresa =
    ev?.nombreEmpresa ||
    ev?.organizadorId?.nombreEmpresa ||
    registroLocal?.nombreEmpresa ||
    '';

  return { esEmpresa, nombreEmpresa };
}

export function VistaAdmin({ token, usuario }) {
  const [eventos, setEventos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mensajeOk, setMensajeOk] = useState('');

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [filtroCuenta, setFiltroCuenta] = useState('todos'); // 'todos' | 'empresa' | 'persona'
  const [eventoSeleccionado, setEventoSeleccionado] = useState(null);
  const [confirmarEliminarId, setConfirmarEliminarId] = useState('');
  const [ocupadoId, setOcupadoId] = useState('');

  const mapaCuentas = useMemo(() => leerMapaCuentasEmpresa(), [eventos]);

  const cargarTodosLosEventos = async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/eventos/todos', {
        method: 'GET',
        token,
      });
      setEventos(normalizarListaEventos(data));
    } catch (err) {
      setEventos([]);
      setError(err?.message || 'No se pudieron cargar los eventos globales.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarTodosLosEventos();
  }, [token]);

  const handleCambiarEstadoEvento = async (ev, nuevoEstado) => {
    const id = ev?._id || ev?.id;
    if (!id || !token) return;

    setOcupadoId(id);
    setError('');
    setMensajeOk('');

    try {
      const res = await apiRequest(`/api/eventos/${id}`, {
        method: 'PUT',
        token,
        body: { estado: nuevoEstado },
      });
      const actualizado = res?.evento || res?.data || { ...ev, estado: nuevoEstado };
      setEventos((prev) =>
        prev.map((item) => ((item._id || item.id) === id ? { ...item, ...actualizado } : item))
      );
      if (eventoSeleccionado && (eventoSeleccionado._id || eventoSeleccionado.id) === id) {
        setEventoSeleccionado((prev) => ({ ...prev, ...actualizado }));
      }
      setMensajeOk(`Estado del evento actualizado a "${nuevoEstado}".`);
    } catch (err) {
      setError(err?.message || 'No se pudo actualizar el estado del evento.');
    } finally {
      setOcupadoId('');
    }
  };

  const handleEliminarEventoAdmin = async (eventoId) => {
    if (!eventoId || !token) return;
    setOcupadoId(eventoId);
    setError('');
    setMensajeOk('');

    try {
      await eliminarEvento(token, eventoId);
      setEventos((prev) => prev.filter((item) => (item._id || item.id) !== eventoId));
      setConfirmarEliminarId('');
      if (
        eventoSeleccionado &&
        (eventoSeleccionado._id || eventoSeleccionado.id) === eventoId
      ) {
        setEventoSeleccionado(null);
      }
      setMensajeOk('Celebración eliminada correctamente.');
    } catch (err) {
      setError(err?.message || 'No se pudo eliminar la celebración.');
    } finally {
      setOcupadoId('');
    }
  };

  const stats = useMemo(() => {
    const totalEventos = eventos.length;
    const activos = eventos.filter(
      (e) => !['cerrado', 'oculto', 'bloqueado'].includes(String(e.estado || 'activo').toLowerCase())
    ).length;
    const deEmpresa = eventos.filter(
      (e) => obtenerInfoCuentaEvento(e, mapaCuentas).esEmpresa
    ).length;
    const totalInvitados = eventos.reduce(
      (acc, e) => acc + (Array.isArray(e.invitados) ? e.invitados.length : 0),
      0
    );
    return { totalEventos, activos, deEmpresa, totalInvitados };
  }, [eventos, mapaCuentas]);

  const eventosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return eventos.filter((ev) => {
      const est = String(ev.estado || 'activo').toLowerCase();
      if (filtroEstado !== 'todos' && est !== filtroEstado) return false;

      const infoCuenta = obtenerInfoCuentaEvento(ev, mapaCuentas);
      if (filtroCuenta === 'empresa' && !infoCuenta.esEmpresa) return false;
      if (filtroCuenta === 'persona' && infoCuenta.esEmpresa) return false;

      if (!q) return true;

      const titulo = String(ev.titulo || ev.nombre || ev.tipo_evento || '').toLowerCase();
      const orgNombre = String(ev.organizadorId?.nombre || '').toLowerCase();
      const orgCorreo = String(ev.organizadorId?.correo || '').toLowerCase();
      const empresa = String(infoCuenta.nombreEmpresa || '').toLowerCase();
      const slug = String(ev.slug || '').toLowerCase();
      return (
        titulo.includes(q) ||
        orgNombre.includes(q) ||
        orgCorreo.includes(q) ||
        empresa.includes(q) ||
        slug.includes(q)
      );
    });
  }, [eventos, busqueda, filtroEstado, filtroCuenta, mapaCuentas]);

  if (eventoSeleccionado) {
    const evId = eventoSeleccionado._id || eventoSeleccionado.id;
    const estActual = String(eventoSeleccionado.estado || 'activo').toLowerCase();

    return (
      <div className="fade-up" style={{ display: 'grid', gap: '1rem', minWidth: 0 }}>
        <div className="card-panel" style={{ display: 'grid', gap: '10px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <span className="badge badge-neutral">MODO INSPECCIÓN ADMIN · CHECK-IN & MÓDULOS</span>
            <button
              type="button"
              className="btn"
              onClick={() => setEventoSeleccionado(null)}
            >
              ← Volver al panel admin
            </button>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <span className={claseEstadoEvento(estActual)}>Estado actual: {estActual}</span>
            <button
              type="button"
              className="btn btn-success"
              style={{ minHeight: '36px', fontSize: '0.82rem' }}
              disabled={ocupadoId === evId}
              onClick={() => handleCambiarEstadoEvento(eventoSeleccionado, 'activo')}
            >
              Habilitar / Activar
            </button>
            <button
              type="button"
              className="btn"
              style={{ minHeight: '36px', fontSize: '0.82rem' }}
              disabled={ocupadoId === evId}
              onClick={() => handleCambiarEstadoEvento(eventoSeleccionado, 'oculto')}
            >
              Ocultar
            </button>
            <button
              type="button"
              className="btn btn-danger"
              style={{ minHeight: '36px', fontSize: '0.82rem' }}
              disabled={ocupadoId === evId}
              onClick={() => handleCambiarEstadoEvento(eventoSeleccionado, 'cerrado')}
            >
              Bloquear / Cerrar
            </button>
          </div>
        </div>

        <DetalleEvento
          evento={eventoSeleccionado}
          token={token}
          onVolver={() => setEventoSeleccionado(null)}
        />
      </div>
    );
  }

  return (
    <div className="fade-up" style={{ display: 'grid', gap: '1.5rem', minWidth: 0 }}>
      {/* Encabezado y métricas globales */}
      <section className="card-panel" style={{ display: 'grid', gap: '1.25rem' }}>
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
            <span className="badge badge-neutral" style={{ marginBottom: '6px' }}>
              PANEL DE ADMINISTRACIÓN
            </span>
            <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 900, letterSpacing: '-0.02em' }}>
              Control global de Invitapp
            </h2>
            <p className="text-muted" style={{ margin: '4px 0 0', fontSize: '0.88rem' }}>
              Sesión activa: <strong>{usuario?.nombre || 'Administrador'}</strong>
            </p>
          </div>

          <button
            type="button"
            className="btn"
            onClick={cargarTodosLosEventos}
            disabled={loading}
          >
            {loading ? 'Actualizando...' : '↻ Actualizar datos'}
          </button>
        </div>

        <div className="grid-cards">
          <div className="card-subtle" style={{ backgroundColor: '#ffffff' }}>
            <span className="text-muted" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
              EVENTOS TOTALES
            </span>
            <strong style={{ display: 'block', fontSize: '1.6rem', fontWeight: 900, marginTop: '4px' }}>
              {stats.totalEventos}
            </strong>
          </div>

          <div className="card-subtle" style={{ backgroundColor: '#ffffff' }}>
            <span className="text-muted" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
              EVENTOS ACTIVOS
            </span>
            <strong style={{ display: 'block', fontSize: '1.6rem', fontWeight: 900, marginTop: '4px' }}>
              {stats.activos}
            </strong>
          </div>

          <div className="card-subtle" style={{ backgroundColor: '#ffffff' }}>
            <span className="text-muted" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
              EVENTOS DE EMPRESA
            </span>
            <strong style={{ display: 'block', fontSize: '1.6rem', fontWeight: 900, marginTop: '4px' }}>
              {stats.deEmpresa}
            </strong>
          </div>

          <div className="card-subtle" style={{ backgroundColor: '#ffffff' }}>
            <span className="text-muted" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
              INVITADOS ACUMULADOS
            </span>
            <strong style={{ display: 'block', fontSize: '1.6rem', fontWeight: 900, marginTop: '4px' }}>
              {stats.totalInvitados}
            </strong>
          </div>
        </div>
      </section>

      {/* Listado y control de todos los eventos */}
      <section className="card-panel" style={{ display: 'grid', gap: '1rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900 }}>
            Eventos de todos los anfitriones
          </h3>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="text"
              className="input-control"
              placeholder="Buscar por evento, empresa, anfitrión..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              style={{ minWidth: '220px' }}
            />
            {[
              { value: 'todos', label: 'Todos' },
              { value: 'empresa', label: '🏢 Empresas' },
              { value: 'persona', label: '👤 Personas' },
            ].map((item) => (
              <button
                key={item.value}
                type="button"
                className={`btn ${filtroCuenta === item.value ? 'btn-active' : ''}`}
                style={{ minHeight: '36px', fontSize: '0.8rem', borderRadius: '999px' }}
                onClick={() => setFiltroCuenta(item.value)}
              >
                {item.label}
              </button>
            ))}
            {['todos', 'activo', 'oculto', 'cerrado'].map((est) => (
              <button
                key={est}
                type="button"
                className={`btn ${filtroEstado === est ? 'btn-active' : ''}`}
                style={{ minHeight: '36px', fontSize: '0.8rem', borderRadius: '999px' }}
                onClick={() => setFiltroEstado(est)}
              >
                {est}
              </button>
            ))}
          </div>
        </div>

        {mensajeOk && (
          <p className="msg-ok" style={{ margin: 0 }}>
            {mensajeOk}
          </p>
        )}
        {error && (
          <p className="msg-error" style={{ margin: 0 }}>
            {error}
          </p>
        )}

        {loading && <p className="text-muted" style={{ margin: 0 }}>Cargando eventos...</p>}

        {!loading && eventosFiltrados.length === 0 && (
          <p className="text-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
            No hay eventos que coincidan con el filtro actual.
          </p>
        )}

        {!loading && eventosFiltrados.length > 0 && (
          <div style={{ display: 'grid', gap: '10px' }}>
            {eventosFiltrados.map((ev) => {
              const id = ev._id || ev.id;
              const est = String(ev.estado || 'activo').toLowerCase();
              const estaBloqueadoOCerrado = est === 'cerrado' || est === 'bloqueado';
              const titulo =
                ev.titulo || ev.nombre || ev.lugar || `Celebración (${ev.tipo_evento || 'evento'})`;
              const orgNombre = ev.organizadorId?.nombre || 'Anfitrión sin nombre';
              const orgCorreo = ev.organizadorId?.correo || '';
              const { esEmpresa, nombreEmpresa } = obtenerInfoCuentaEvento(ev, mapaCuentas);

              return (
                <div
                  key={id}
                  className="card-subtle"
                  style={{
                    backgroundColor: '#ffffff',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'grid', gap: '4px', minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.98rem' }}>{titulo}</strong>
                      <span className="badge badge-neutral">
                        {esEmpresa
                          ? `🏢 Empresa${nombreEmpresa ? ` · ${nombreEmpresa}` : ''}`
                          : '👤 Persona'}
                      </span>
                      <span className="badge badge-neutral">{ev.tipo_evento || 'personalizado'}</span>
                      <span className={claseEstadoEvento(est)}>{est}</span>
                    </div>
                    <p className="text-muted" style={{ margin: 0, fontSize: '0.82rem' }}>
                      Anfitrión: <strong>{orgNombre}</strong>
                      {orgCorreo ? ` (${orgCorreo})` : ''}
                      {ev.slug ? ` · Slug: ${ev.slug}` : ''}
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ minHeight: '36px', fontSize: '0.8rem' }}
                      onClick={() => setEventoSeleccionado(ev)}
                    >
                      Inspeccionar / QR
                    </button>

                    {estaBloqueadoOCerrado ? (
                      <button
                        type="button"
                        className="btn btn-success"
                        style={{ minHeight: '36px', fontSize: '0.8rem' }}
                        disabled={ocupadoId === id}
                        onClick={() => handleCambiarEstadoEvento(ev, 'activo')}
                      >
                        Desbloquear
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn"
                        style={{ minHeight: '36px', fontSize: '0.8rem' }}
                        disabled={ocupadoId === id}
                        onClick={() => handleCambiarEstadoEvento(ev, 'cerrado')}
                      >
                        Bloquear evento
                      </button>
                    )}

                    {confirmarEliminarId === id ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-danger"
                          style={{ minHeight: '36px', fontSize: '0.8rem' }}
                          disabled={ocupadoId === id}
                          onClick={() => handleEliminarEventoAdmin(id)}
                        >
                          Confirmar borrar
                        </button>
                        <button
                          type="button"
                          className="btn"
                          style={{ minHeight: '36px', fontSize: '0.8rem' }}
                          onClick={() => setConfirmarEliminarId('')}
                        >
                          Cancelar
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-danger"
                        style={{ minHeight: '36px', fontSize: '0.8rem' }}
                        disabled={ocupadoId === id}
                        onClick={() => setConfirmarEliminarId(id)}
                      >
                        Eliminar
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Bandeja de requerimientos de anfitriones */}
      <SolicitudesAdmin modo="admin" token={token} usuario={usuario} />
    </div>
  );
}