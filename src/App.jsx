import { useEffect, useState } from 'react';
import { DetalleEvento } from './components/DetalleEvento';
import { apiRequest } from './services/api';
import { obtenerMisEventos } from './services/eventosService';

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
  const [loadingLogin, setLoadingLogin] = useState(false);
  const [loadingEventos, setLoadingEventos] = useState(false);
  const [error, setError] = useState('');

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
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
  };

  return (
    <div style={{ maxWidth: '780px', margin: '2.5rem auto', padding: '0 1rem', fontFamily: 'sans-serif' }}>
      <h1>Invita App - React</h1>

      {!usuario ? (
        <form
          onSubmit={handleLogin}
          style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '400px' }}
        >
          <input
            type="email"
            placeholder="Correo"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Contraseña"
            value={contrasena}
            onChange={(e) => setContrasena(e.target.value)}
            required
          />
          <button type="submit" disabled={loadingLogin}>
            {loadingLogin ? 'Conectando...' : 'Iniciar sesión'}
          </button>
          {error && <p style={{ color: 'crimson' }}>{error}</p>}
        </form>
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

              {loadingEventos && <p>Cargando tus eventos...</p>}
              {error && <p style={{ color: 'crimson' }}>{error}</p>}

              {!loadingEventos && !error && eventos.length === 0 && (
                <p>Aún no tienes celebraciones creadas en este usuario.</p>
              )}

              <div style={{ display: 'grid', gap: '12px' }}>
                {eventos.map((ev) => {
                  const id = ev._id || ev.id;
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
                      <button onClick={() => setEventoSeleccionadoId(id)}>
                        Administrar evento
                      </button>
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