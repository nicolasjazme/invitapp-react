import { useEffect, useState } from 'react';
import { CrearEvento } from './components/CrearEvento';
import { DetalleEvento } from './components/DetalleEvento';
import { InvitacionMagica } from './components/InvitacionMagica';
import { LandingPage } from './components/LandingPage';
import { SolicitudesAdmin } from './components/SolicitudesAdmin';
import { TransicionTematica } from './components/TransicionTematica';
import { VistaAdmin } from './components/VistaAdmin';
import { apiRequest } from './services/api';
import { eliminarEvento, obtenerMisEventos } from './services/eventosService';
import './styles/invitapp.css';
import { CATALOGO_MODULOS, obtenerModulosActivos } from './utils/modulosEvento';

function obtenerTituloEvento(evento) {
  return (
    evento?.titulo ||
    evento?.nombre ||
    evento?.mensajeBienvenida ||
    evento?.lugar ||
    `Celebración (${evento?.tipo_evento || 'personalizado'})`
  );
}

function esRolAdministrador(usuario) {
  const rol = String(usuario?.rol || '').toLowerCase();
  return rol === 'administrador' || rol === 'admin';
}

function enriquecerUsuarioConTipoCuenta(userObj) {
  if (!userObj || typeof userObj !== 'object') return null;

  const correoLimpio = String(userObj.correo || userObj.email || '')
    .trim()
    .toLowerCase();

  let infoLocal = null;
  if (correoLimpio) {
    try {
      const raw = localStorage.getItem('invitapp_cuentas_empresa');
      const mapa = raw ? JSON.parse(raw) : {};
      infoLocal = mapa[correoLimpio] || null;
    } catch {
      infoLocal = null;
    }
  }

  const tipoCuentaFinal =
    userObj.tipoCuenta || infoLocal?.tipoCuenta || 'persona';
  const nombreEmpresaFinal =
    userObj.nombreEmpresa || infoLocal?.nombreEmpresa || '';

  return {
    ...userObj,
    tipoCuenta: tipoCuentaFinal,
    nombreEmpresa: nombreEmpresaFinal,
  };
}

function App() {
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [usuario, setUsuario] = useState(() => {
    const guardado = localStorage.getItem('usuario');
    return guardado ? enriquecerUsuarioConTipoCuenta(JSON.parse(guardado)) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');

  const [modalAuthAbierto, setModalAuthAbierto] = useState(false);
  const [modoAuth, setModoAuth] = useState('login');
  const [transicionSesion, setTransicionSesion] = useState(false);
  const [transicionEvento, setTransicionEvento] = useState(null);

  const [eventos, setEventos] = useState([]);
  const [eventoSeleccionadoId, setEventoSeleccionadoId] = useState('');
  const [confirmarEliminarId, setConfirmarEliminarId] = useState('');
  const [eliminandoId, setEliminandoId] = useState('');
  const [loadingLogin, setLoadingLogin] = useState(false);
  const [loadingEventos, setLoadingEventos] = useState(false);
  const [error, setError] = useState('');
  const [mensajeEvento, setMensajeEvento] = useState('');

  const [eventoInvitacionPublica, setEventoInvitacionPublica] = useState(null);
  const [cargandoInvitacionPublica, setCargandoInvitacionPublica] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return Boolean(params.get('invitacion'));
  });
  const [errorInvitacionPublica, setErrorInvitacionPublica] = useState('');

  const esAdmin = esRolAdministrador(usuario);
  const esCuentaEmpresa = String(usuario?.tipoCuenta || '').toLowerCase() === 'empresa';

  const eventoSeleccionado =
    eventos.find((ev) => (ev._id || ev.id) === eventoSeleccionadoId) || null;

  const dispararTransicionSesion = () => {
    setTransicionSesion(true);
    setTimeout(() => {
      setTransicionSesion(false);
    }, 1400);
  };

  const handleSeleccionarEvento = (ev) => {
    const id = ev?._id || ev?.id;
    if (!id) return;
    setTransicionEvento({
      tipoEvento: ev?.tipo_evento || 'personalizado',
    });
    setEventoSeleccionadoId(id);
    setTimeout(() => {
      setTransicionEvento(null);
    }, 950);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramInv = params.get('invitacion');
    if (!paramInv) return;

    let activo = true;
    setCargandoInvitacionPublica(true);
    setErrorInvitacionPublica('');

    apiRequest(`/api/eventos/publico/${encodeURIComponent(paramInv)}`, { method: 'GET' })
      .then((data) => {
        const detalle = data?.evento || data?.data || data;
        if (activo && detalle && typeof detalle === 'object') {
          setEventoInvitacionPublica(detalle);
        }
      })
      .catch((err) => {
        if (activo) {
          setErrorInvitacionPublica(err.message || 'No se encontró la invitación solicitada.');
        }
      })
      .finally(() => {
        if (activo) setCargandoInvitacionPublica(false);
      });

    return () => {
      activo = false;
    };
  }, []);

  useEffect(() => {
    if (!token || esAdmin) {
      setEventos([]);
      return;
    }

    let activo = true;

    async function cargarEventos() {
      setLoadingEventos(true);
      setError('');
      try {
        const lista = await obtenerMisEventos(token);
        if (activo) {
          setEventos(lista);
        }
      } catch (err) {
        if (activo) {
          setError(err.message || 'No se pudieron cargar tus eventos');
        }
      } finally {
        if (activo) {
          setLoadingEventos(false);
        }
      }
    }

    cargarEventos();

    return () => {
      activo = false;
    };
  }, [token, esAdmin]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoadingLogin(true);
    setError('');
    setMensajeEvento('');

    try {
      const data = await apiRequest('/api/usuarios/login', {
        method: 'POST',
        body: { correo, contrasena },
      });

      const usuarioFinal = enriquecerUsuarioConTipoCuenta(data.usuario);

      setToken(data.token);
      setUsuario(usuarioFinal);
      setModalAuthAbierto(false);
      localStorage.setItem('token', data.token);
      localStorage.setItem('usuario', JSON.stringify(usuarioFinal));
      dispararTransicionSesion();
    } catch (err) {
      setError(err.message || 'No se pudo iniciar sesión');
    } finally {
      setLoadingLogin(false);
    }
  };

  const handleLogout = () => {
    setToken('');
    setUsuario(null);
    setEventos([]);
    setEventoSeleccionadoId('');
    setConfirmarEliminarId('');
    setMensajeEvento('');
    setTransicionSesion(false);
    setTransicionEvento(null);
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
  };

  const handleEliminarEvento = async (eventoId) => {
    if (!eventoId || !token) return;

    setEliminandoId(eventoId);
    setError('');
    setMensajeEvento('');

    try {
      await eliminarEvento(token, eventoId);
      setEventos((prev) => prev.filter((ev) => (ev._id || ev.id) !== eventoId));
      if (eventoSeleccionadoId === eventoId) {
        setEventoSeleccionadoId('');
      }
      setConfirmarEliminarId('');
      setMensajeEvento('Celebración eliminada correctamente.');
    } catch (err) {
      setError(err.message || 'No se pudo eliminar la celebración.');
    } finally {
      setEliminandoId('');
    }
  };

  const abrirModalAuth = (nuevoModo = 'login') => {
    setError('');
    setModoAuth(nuevoModo);
    setModalAuthAbierto(true);
  };

  // MODO EXCLUSIVO INVITADO (?invitacion=slug)
  if (cargandoInvitacionPublica || eventoInvitacionPublica || errorInvitacionPublica) {
    return (
      <div className="app-shell" style={{ maxWidth: '540px' }}>
        <header className="app-header" style={{ justifyContent: 'center' }}>
          <div className="app-brand">
            <span className="sparkle-icon float-slow">✨</span>
            <h1>Invitapp</h1>
          </div>
        </header>

        {cargandoInvitacionPublica && (
          <div className="card-panel" style={{ textAlign: 'center' }}>
            <p className="text-muted">Cargando tu invitación...</p>
          </div>
        )}

        {errorInvitacionPublica && (
          <div className="card-panel" style={{ textAlign: 'center' }}>
            <p className="msg-error">{errorInvitacionPublica}</p>
          </div>
        )}

        {eventoInvitacionPublica && (
          <InvitacionMagica evento={eventoInvitacionPublica} esVistaPublicaInvitado />
        )}
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header
        className="app-header"
        style={{
          position: 'sticky',
          top: '0.75rem',
          zIndex: 40,
        }}
      >
        <div className="app-brand">
          <span className="sparkle-icon float-slow">✨</span>
          <h1>Invitapp</h1>
        </div>

        {!usuario ? (
          <>
            <nav
              aria-label="Navegación principal"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1.1rem',
                flexWrap: 'wrap',
                fontSize: '0.88rem',
                fontWeight: 600,
              }}
            >
              <a
                href="#como-funciona"
                style={{ color: 'var(--text-muted)', textDecoration: 'none' }}
              >
                ¿Cómo funciona?
              </a>
              <a
                href="#herramientas"
                style={{ color: 'var(--text-muted)', textDecoration: 'none' }}
              >
                Herramientas
              </a>
              <a
                href="#vista-previa"
                style={{ color: 'var(--text-muted)', textDecoration: 'none' }}
              >
                Vista previa
              </a>
            </nav>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn"
                style={{ border: 'none', background: 'transparent' }}
                onClick={() => abrirModalAuth('login')}
              >
                Iniciar Sesión
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => abrirModalAuth('registro')}
              >
                Empezar gratis
              </button>
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {esAdmin && <span className="badge badge-neutral">Administrador</span>}
            {!esAdmin && esCuentaEmpresa && (
              <span className="badge badge-neutral">
                🏢 Empresa{usuario.nombreEmpresa ? ` · ${usuario.nombreEmpresa}` : ''}
              </span>
            )}
            <span className="text-muted" style={{ fontSize: '0.88rem' }}>
              <strong style={{ color: '#0f172a' }}>{usuario.nombre || usuario.correo}</strong>
            </span>
            <button type="button" className="btn" onClick={handleLogout}>
              Cerrar sesión
            </button>
          </div>
        )}
      </header>

      {transicionSesion && <TransicionTematica modo="sesion" />}
      {transicionEvento && (
        <TransicionTematica modo="evento" tipoEvento={transicionEvento.tipoEvento} />
      )}

      {!usuario ? (
        <LandingPage
          correo={correo}
          contrasena={contrasena}
          onChangeCorreo={setCorreo}
          onChangeContrasena={setContrasena}
          onSubmitLogin={handleLogin}
          loadingLogin={loadingLogin}
          error={error}
          modalAbierto={modalAuthAbierto}
          modoAuth={modoAuth}
          onAbrirModalAuth={abrirModalAuth}
          onCerrarModalAuth={() => setModalAuthAbierto(false)}
          onCambiarModoAuth={(nuevoModo) => {
            setError('');
            setModoAuth(nuevoModo);
          }}
          onRegistroExitoso={(data) => {
            const usuarioFinal = enriquecerUsuarioConTipoCuenta(data.usuario);
            setToken(data.token);
            setUsuario(usuarioFinal);
            setModalAuthAbierto(false);
            localStorage.setItem('token', data.token);
            localStorage.setItem('usuario', JSON.stringify(usuarioFinal));
            dispararTransicionSesion();
          }}
        />
      ) : esAdmin ? (
        <VistaAdmin token={token} usuario={usuario} />
      ) : eventoSeleccionado ? (
        <DetalleEvento
          evento={eventoSeleccionado}
          token={token}
          onVolver={() => setEventoSeleccionadoId('')}
        />
      ) : (
        <div style={{ display: 'grid', gap: '1.75rem' }}>
          <section className="card-panel fade-up" style={{ display: 'grid', gap: '1.75rem' }}>
            <div>
              <h2 style={{ marginTop: 0, marginBottom: '1rem' }}>
                {esCuentaEmpresa ? 'Mis eventos empresariales' : 'Mis celebraciones'}
              </h2>

              {mensajeEvento && <p className="msg-ok">{mensajeEvento}</p>}
              {loadingEventos && <p className="text-muted">Cargando tus eventos...</p>}
              {error && <p className="msg-error">{error}</p>}

              {!loadingEventos && !error && eventos.length === 0 && (
                <p className="text-muted">
                  {esCuentaEmpresa
                    ? 'Aún no tienes eventos empresariales creados en esta cuenta.'
                    : 'Aún no tienes celebraciones creadas en este usuario.'}
                </p>
              )}

              <div className="grid-cards">
                {eventos.map((ev) => {
                  const id = ev._id || ev.id;
                  const pidiendoConfirmacion = confirmarEliminarId === id;
                  const ocupado = eliminandoId === id;
                  const modulosCard = obtenerModulosActivos(ev).filter((m) => CATALOGO_MODULOS[m]);

                  return (
                    <article key={id} className="evento-card">
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'start',
                          gap: '8px',
                        }}
                      >
                        <h3 style={{ margin: '0 0 6px 0', fontSize: '1.12rem' }}>
                          {obtenerTituloEvento(ev)}
                        </h3>
                        <span className="badge badge-neutral">
                          {ev.tipo_evento || 'personalizado'}
                        </span>
                      </div>

                      <p className="text-muted" style={{ margin: '0 0 10px 0', fontSize: '0.84rem' }}>
                        {ev.fecha ? `📅 ${String(ev.fecha).slice(0, 10)}` : '📅 Fecha por definir'}
                        {ev.hora ? ` · 🕒 ${ev.hora}` : ''}
                        {ev.lugar || ev.direccion ? ` · 📍 ${ev.lugar || ev.direccion}` : ''}
                      </p>

                      {modulosCard.length > 0 && (
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '5px',
                            marginBottom: '12px',
                          }}
                        >
                          {modulosCard.slice(0, 4).map((m) => (
                            <span
                              key={m}
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: '999px',
                                backgroundColor: '#f1f5f9',
                                color: '#334155',
                              }}
                            >
                              {CATALOGO_MODULOS[m].emoji} {CATALOGO_MODULOS[m].titulo}
                            </span>
                          ))}
                          {modulosCard.length > 4 && (
                            <span
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: '999px',
                                backgroundColor: '#eef2ff',
                                color: '#4338ca',
                              }}
                            >
                              +{modulosCard.length - 4} más
                            </span>
                          )}
                        </div>
                      )}

                      <div
                        style={{
                          display: 'flex',
                          gap: '8px',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                        }}
                      >
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => handleSeleccionarEvento(ev)}
                        >
                          Administrar evento
                        </button>

                        {!pidiendoConfirmacion ? (
                          <button
                            type="button"
                            className="btn btn-danger"
                            disabled={ocupado}
                            onClick={() => setConfirmarEliminarId(id)}
                          >
                            Eliminar
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn btn-danger"
                              disabled={ocupado}
                              onClick={() => handleEliminarEvento(id)}
                            >
                              {ocupado ? 'Eliminando...' : 'Confirmar'}
                            </button>
                            <button
                              type="button"
                              className="btn"
                              disabled={ocupado}
                              onClick={() => setConfirmarEliminarId('')}
                            >
                              Cancelar
                            </button>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            <CrearEvento
              token={token}
              tipoCuenta={usuario?.tipoCuenta || 'persona'}
              nombreEmpresa={usuario?.nombreEmpresa || ''}
              onEventoCreado={(eventoNuevo) => {
                setMensajeEvento('');
                if (eventoNuevo && (eventoNuevo._id || eventoNuevo.id)) {
                  setEventos((prev) => [eventoNuevo, ...prev]);
                } else {
                  obtenerMisEventos(token).then(setEventos).catch(() => {});
                }
              }}
            />
          </section>

          <SolicitudesAdmin modo="anfitrion" token={token} usuario={usuario} />
        </div>
      )}
    </div>
  );
}

export default App;