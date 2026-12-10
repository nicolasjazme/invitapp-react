import { useEffect, useState } from 'react';
import { CrearEvento } from './components/CrearEvento';
import { DetalleEvento } from './components/DetalleEvento';
import { LandingPage } from './components/LandingPage';
import { apiRequest } from './services/api';
import { eliminarEvento, obtenerMisEventos } from './services/eventosService';
import './styles/invitapp.css';

function obtenerTituloEvento(evento) {
  return (
    evento?.titulo ||
    evento?.nombre ||
    evento?.mensajeBienvenida ||
    evento?.lugar ||
    `Celebración (${evento?.tipo_evento || 'personalizado'})`
  );
}

function App() {
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [usuario, setUsuario] = useState(() => {
    const guardado = localStorage.getItem('usuario');
    return guardado ? JSON.parse(guardado) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');

  const [eventos, setEventos] = useState([]);
  const [eventoSeleccionadoId, setEventoSeleccionadoId] = useState('');
  const [confirmarEliminarId, setConfirmarEliminarId] = useState('');
  const [eliminandoId, setEliminandoId] = useState('');
  const [loadingLogin, setLoadingLogin] = useState(false);
  const [loadingEventos, setLoadingEventos] = useState(false);
  const [error, setError] = useState('');
  const [mensajeEvento, setMensajeEvento] = useState('');

  const eventoSeleccionado =
    eventos.find((ev) => (ev._id || ev.id) === eventoSeleccionadoId) || null;

  useEffect(() => {
    if (!token) {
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
  }, [token]);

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

      setToken(data.token);
      setUsuario(data.usuario);
      localStorage.setItem('token', data.token);
      localStorage.setItem('usuario', JSON.stringify(data.usuario));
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

  const irALogin = () => {
    const el = document.getElementById('login-anfitrion');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-brand">
          <span className="sparkle-icon">✨</span>
          <h1>Invitapp</h1>
        </div>

        {!usuario ? (
          <button type="button" className="btn btn-primary" onClick={irALogin}>
            Iniciar sesión
          </button>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span className="text-muted" style={{ fontSize: '0.9rem' }}>
              Sesión: <strong style={{ color: '#0f172a' }}>{usuario.nombre || usuario.correo}</strong>
            </span>
            <button type="button" className="btn" onClick={handleLogout}>
              Cerrar sesión
            </button>
          </div>
        )}
      </header>

      {!usuario ? (
        <LandingPage
          correo={correo}
          contrasena={contrasena}
          onChangeCorreo={setCorreo}
          onChangeContrasena={setContrasena}
          onSubmitLogin={handleLogin}
          loadingLogin={loadingLogin}
          error={error}
        />
      ) : eventoSeleccionado ? (
        <DetalleEvento
          evento={eventoSeleccionado}
          token={token}
          onVolver={() => setEventoSeleccionadoId('')}
        />
      ) : (
        <section className="card-panel fade-up">
          <h2 style={{ marginTop: 0, marginBottom: '1rem' }}>Mis celebraciones</h2>

          <CrearEvento
            token={token}
            onEventoCreado={(eventoNuevo) => {
              setMensajeEvento('');
              if (eventoNuevo && (eventoNuevo._id || eventoNuevo.id)) {
                setEventos((prev) => [eventoNuevo, ...prev]);
              } else {
                obtenerMisEventos(token).then(setEventos).catch(() => {});
              }
            }}
          />

          {mensajeEvento && <p className="msg-ok">{mensajeEvento}</p>}
          {loadingEventos && <p className="text-muted">Cargando tus eventos...</p>}
          {error && <p className="msg-error">{error}</p>}

          {!loadingEventos && !error && eventos.length === 0 && (
            <p className="text-muted">Aún no tienes celebraciones creadas en este usuario.</p>
          )}

          <div className="grid-cards">
            {eventos.map((ev) => {
              const id = ev._id || ev.id;
              const pidiendoConfirmacion = confirmarEliminarId === id;
              const ocupado = eliminandoId === id;

              return (
                <article key={id} className="evento-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '8px' }}>
                    <h3 style={{ margin: '0 0 6px 0', fontSize: '1.1rem' }}>
                      {obtenerTituloEvento(ev)}
                    </h3>
                    <span className="badge badge-neutral">{ev.tipo_evento || 'personalizado'}</span>
                  </div>

                  <p className="text-muted" style={{ margin: '0 0 12px 0', fontSize: '0.84rem' }}>
                    Slug: <code>{ev.slug || '-'}</code>
                  </p>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => setEventoSeleccionadoId(id)}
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
        </section>
      )}
    </div>
  );
}

export default App;