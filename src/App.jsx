import { useEffect, useState } from 'react';
import { CrearEvento } from './components/CrearEvento';
import { DetalleEvento } from './components/DetalleEvento';
import { LandingPage } from './components/LandingPage';
import { apiRequest } from './services/api';
import { eliminarEvento, obtenerMisEventos } from './services/eventosService';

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

  return (
    <div style={{ maxWidth: '820px', margin: '2.5rem auto', padding: '0 1rem', fontFamily: 'sans-serif' }}>
      <h1>Invita App - React</h1>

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
      ) : (
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem',
            }}
          >
            <p style={{ margin: 0 }}>
              <strong>Conectado como:</strong> {usuario.nombre || usuario.correo}
            </p>
            <button onClick={handleLogout}>Cerrar sesión</button>
          </div>

          {eventoSeleccionado ? (
            <DetalleEvento
              evento={eventoSeleccionado}
              token={token}
              onVolver={() => setEventoSeleccionadoId('')}
            />
          ) : (
            <div>
              <h2>Mis celebraciones</h2>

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

              {mensajeEvento && <p style={{ color: '#15803d' }}>{mensajeEvento}</p>}
              {loadingEventos && <p>Cargando tus eventos...</p>}
              {error && <p style={{ color: 'crimson' }}>{error}</p>}

              {!loadingEventos && !error && eventos.length === 0 && (
                <p>Aún no tienes celebraciones creadas en este usuario.</p>
              )}

              <div style={{ display: 'grid', gap: '12px' }}>
                {eventos.map((ev) => {
                  const id = ev._id || ev.id;
                  const pidiendoConfirmacion = confirmarEliminarId === id;
                  const ocupado = eliminandoId === id;

                  return (
                    <div
                      key={id}
                      style={{
                        padding: '1rem',
                        borderRadius: '10px',
                        border: '1px solid #d1d5db',
                      }}
                    >
                      <h3 style={{ margin: '0 0 6px 0' }}>{obtenerTituloEvento(ev)}</h3>
                      <p style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#4b5563' }}>
                        Tipo: <strong>{ev.tipo_evento || 'personalizado'}</strong> · Slug:{' '}
                        <code>{ev.slug || '-'}</code>
                      </p>

                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                        <button onClick={() => setEventoSeleccionadoId(id)}>
                          Administrar evento
                        </button>

                        {!pidiendoConfirmacion ? (
                          <button
                            type="button"
                            disabled={ocupado}
                            onClick={() => setConfirmarEliminarId(id)}
                            style={{ color: 'crimson' }}
                          >
                            Eliminar
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={ocupado}
                              onClick={() => handleEliminarEvento(id)}
                              style={{ color: 'crimson', fontWeight: 'bold' }}
                            >
                              {ocupado ? 'Eliminando...' : 'Confirmar eliminar'}
                            </button>
                            <button
                              type="button"
                              disabled={ocupado}
                              onClick={() => setConfirmarEliminarId('')}
                            >
                              Cancelar
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default App;