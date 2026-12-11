import { useState } from 'react';
import { apiRequest } from '../services/api';

const DEMOS_INVITACION = {
  baby: {
    badge: '¡Viene en camino!',
    titulo: 'Baby Shower de Patricio',
    fecha: 'Sábado 14 de Diciembre · 16:30 hrs',
    lugar: '📍 Salón Los Aromos, Vitacura',
    regalo1: 'Pañales RN (3 packs)',
    regalo2: 'Manta de apego',
    bgCard: 'linear-gradient(160deg, #eff6ff 0%, #e0e7ff 100%)',
    badgeBg: '#dbeafe',
    badgeColor: '#1d4ed8',
  },
  boda: {
    badge: '¡Nos casamos!',
    titulo: 'Nicole y Nicolás',
    fecha: 'Viernes 20 de Febrero · 18:00 hrs',
    lugar: '📍 Viña Santa Carolina, Santiago',
    regalo1: 'Set copas de cristal',
    regalo2: 'Cafetera espresso',
    bgCard: 'linear-gradient(160deg, #fff1f2 0%, #fce7f3 100%)',
    badgeBg: '#ffe4e6',
    badgeColor: '#be123c',
  },
  cumple: {
    badge: '¡Celebremos juntos!',
    titulo: 'Cumpleaños de Hector',
    fecha: 'Domingo 11 de Enero · 17:00 hrs',
    lugar: '📍 Terraza Parque Araucano',
    regalo1: 'Giftcard librería',
    regalo2: 'Juego de mesa',
    bgCard: 'linear-gradient(160deg, #fffbeb 0%, #fef3c7 100%)',
    badgeBg: '#fef3c7',
    badgeColor: '#b45309',
  },
};

export function LandingPage({
  correo,
  contrasena,
  onChangeCorreo,
  onChangeContrasena,
  onSubmitLogin,
  loadingLogin,
  error,
  modoAuthInicial = 'login',
  onRegistroExitoso,
}) {
  const [tabDemo, setTabDemo] = useState('baby');
  const [estadoDemo, setEstadoDemo] = useState('');
  const [modoAuth, setModoAuth] = useState(modoAuthInicial); // 'login' | 'registro'

  const [nombreReg, setNombreReg] = useState('');
  const [correoReg, setCorreoReg] = useState('');
  const [contrasenaReg, setContrasenaReg] = useState('');
  const [registrando, setRegistrando] = useState(false);
  const [errorReg, setErrorReg] = useState('');
  const [exitoReg, setExitoReg] = useState('');

  const demo = DEMOS_INVITACION[tabDemo] || DEMOS_INVITACION.baby;

  const handleCambiarTab = (tipo) => {
    setTabDemo(tipo);
    setEstadoDemo('');
  };

  const irASeccionAuth = (nuevoModo) => {
    setModoAuth(nuevoModo);
    setErrorReg('');
    setExitoReg('');
    const el = document.getElementById('acceso-anfitrion');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleRegistro = async (e) => {
    e.preventDefault();
    if (!nombreReg.trim() || !correoReg.trim() || !contrasenaReg.trim()) return;

    setRegistrando(true);
    setErrorReg('');
    setExitoReg('');

    try {
      const data = await apiRequest('/api/usuarios/registro', {
        method: 'POST',
        body: {
          nombre: nombreReg.trim(),
          correo: correoReg.trim(),
          contrasena: contrasenaReg,
          rol: 'anfitrion',
        },
      });

      if (data?.token && data?.usuario && typeof onRegistroExitoso === 'function') {
        onRegistroExitoso(data);
        return;
      }

      onChangeCorreo(correoReg.trim());
      onChangeContrasena(contrasenaReg);
      setNombreReg('');
      setCorreoReg('');
      setContrasenaReg('');
      setExitoReg('¡Cuenta creada con éxito! Ya puedes iniciar sesión.');
      setModoAuth('login');
    } catch (err) {
      setErrorReg(
        err.message ||
          'No se pudo completar el registro en este momento. Verifica la conexión o intenta iniciar sesión.'
      );
    } finally {
      setRegistrando(false);
    }
  };

  return (
    <div className="fade-up" style={{ display: 'grid', gap: '2rem' }}>
      {/* Hero + CTA Login / Inscribirse + 3 pasos */}
      <section className="card-panel">
        <span className="badge badge-neutral" style={{ marginBottom: '10px' }}>
          🎉 INVITACIONES DIGITALES E INTERACTIVAS
        </span>
        <h2 style={{ margin: '0 0 10px 0', fontSize: '1.85rem', letterSpacing: '-0.02em' }}>
          Organiza tu evento y sorprende a tus invitados con Invitapp
        </h2>
        <p className="text-muted" style={{ margin: '0 0 1.25rem 0', lineHeight: 1.6 }}>
          Crea invitaciones con enlace único, recibe confirmaciones en tiempo real y coordina listas
          de regalos sin duplicados ni complicaciones.
        </p>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => irASeccionAuth('registro')}
          >
            ✨ Inscribirme gratis
          </button>
          <button type="button" className="btn" onClick={() => irASeccionAuth('login')}>
            Ya tengo cuenta · Iniciar sesión
          </button>
        </div>

        <div className="grid-cards">
          <div className="card-subtle">
            <strong>1. Elige tu tipo de evento</strong>
            <p className="text-muted" style={{ margin: '6px 0 0 0', fontSize: '0.88rem' }}>
              Baby Shower, Matrimonio, Cumpleaños, Asado, Fiesta o Personalizado.
            </p>
          </div>
          <div className="card-subtle">
            <strong>2. Comparte tu invitación mágica</strong>
            <p className="text-muted" style={{ margin: '6px 0 0 0', fontSize: '0.88rem' }}>
              Los invitados confirman asistencia y revisan regalos o detalles sin enredos.
            </p>
          </div>
          <div className="card-subtle">
            <strong>3. Monitorea y controla acceso</strong>
            <p className="text-muted" style={{ margin: '6px 0 0 0', fontSize: '0.88rem' }}>
              Revisa confirmaciones, genera tickets QR y valida ingresos el día del evento.
            </p>
          </div>
        </div>
      </section>

      {/* Herramientas */}
      <section className="card-panel">
        <h3 style={{ margin: '0 0 14px 0', fontSize: '1.25rem' }}>¿Qué puedes gestionar dentro?</h3>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
            gap: '14px',
          }}
        >
          <div className="card-subtle">
            <span style={{ fontSize: '1.6rem' }}>💌</span>
            <h4 style={{ margin: '8px 0 4px 0' }}>Invitación Mágica</h4>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.86rem' }}>
              Fecha, lugar, confirmación RSVP y ticket QR.
            </p>
          </div>
          <div className="card-subtle">
            <span style={{ fontSize: '1.6rem' }}>🎁</span>
            <h4 style={{ margin: '8px 0 4px 0' }}>Lista de Regalos</h4>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.86rem' }}>
              Reserva de regalos sin duplicados.
            </p>
          </div>
          <div className="card-subtle">
            <span style={{ fontSize: '1.6rem' }}>📋</span>
            <h4 style={{ margin: '8px 0 4px 0' }}>Lista de Invitados</h4>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.86rem' }}>
              Estados de asistencia y control de acceso.
            </p>
          </div>
          <div className="card-subtle">
            <span style={{ fontSize: '1.6rem' }}>🪑</span>
            <h4 style={{ margin: '8px 0 4px 0' }}>Módulos y Cuotas</h4>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.86rem' }}>
              Insumos, itinerario, música, mesas y más.
            </p>
          </div>
        </div>
      </section>

      {/* Vista previa interactiva tipo celular */}
      <section className="card-panel">
        <h3 style={{ margin: '0 0 6px 0', textAlign: 'center', fontSize: '1.25rem' }}>
          👀 Vista previa para invitados
        </h3>
        <p className="text-muted" style={{ margin: '0 0 14px 0', textAlign: 'center', fontSize: '0.9rem' }}>
          Cambia de celebración para probar cómo se ve la invitación.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '18px' }}>
          <button
            type="button"
            className={`btn ${tabDemo === 'baby' ? 'btn-active' : ''}`}
            onClick={() => handleCambiarTab('baby')}
          >
            🍼 Baby Shower
          </button>
          <button
            type="button"
            className={`btn ${tabDemo === 'boda' ? 'btn-active' : ''}`}
            onClick={() => handleCambiarTab('boda')}
          >
            💍 Matrimonio
          </button>
          <button
            type="button"
            className={`btn ${tabDemo === 'cumple' ? 'btn-active' : ''}`}
            onClick={() => handleCambiarTab('cumple')}
          >
            🎂 Cumpleaños
          </button>
        </div>

        <div
          style={{
            maxWidth: '370px',
            margin: '0 auto',
            background: 'linear-gradient(145deg, #1e293b 0%, #0f172a 100%)',
            borderRadius: '32px',
            padding: '12px',
            boxShadow: '0 24px 48px -14px rgba(15, 23, 42, 0.45)',
          }}
        >
          <div
            style={{
              background: demo.bgCard,
              borderRadius: '24px',
              padding: '1.3rem',
            }}
          >
            <div style={{ textAlign: 'center', marginBottom: '12px' }}>
              <span
                style={{
                  display: 'inline-block',
                  padding: '4px 12px',
                  borderRadius: '999px',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  backgroundColor: demo.badgeBg,
                  color: demo.badgeColor,
                }}
              >
                {demo.badge}
              </span>
              <h4 style={{ margin: '8px 0 4px 0', fontSize: '1.25rem' }}>{demo.titulo}</h4>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#475569', fontWeight: 600 }}>{demo.fecha}</p>
              <p style={{ margin: '2px 0 0 0', fontSize: '0.76rem', color: '#64748b' }}>{demo.lugar}</p>
            </div>

            <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', padding: '12px', marginBottom: '10px', boxShadow: '0 6px 16px -10px rgba(15,23,42,0.12)' }}>
              <p style={{ margin: '0 0 8px 0', fontSize: '0.78rem', fontWeight: 800 }}>
                Confirma tu asistencia
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-success"
                  style={{ padding: '0.5rem 0.7rem', fontSize: '0.8rem' }}
                  onClick={() => setEstadoDemo('confirmado')}
                >
                  ✓ Asistiré
                </button>
                <button
                  type="button"
                  className="btn"
                  style={{ padding: '0.5rem 0.7rem', fontSize: '0.8rem' }}
                  onClick={() => setEstadoDemo('rechazado')}
                >
                  No podré ir
                </button>
              </div>
              {estadoDemo && (
                <p style={{ margin: '8px 0 0 0', fontSize: '0.75rem', textAlign: 'center', fontWeight: 700, color: '#0f766e' }}>
                  {estadoDemo === 'confirmado'
                    ? '✨ Asistencia marcada como Confirmada (demo)'
                    : 'Estado marcado como No asistirá (demo)'}
                </p>
              )}
            </div>

            <div style={{ backgroundColor: '#ffffff', borderRadius: '16px', padding: '12px', boxShadow: '0 6px 16px -10px rgba(15,23,42,0.12)' }}>
              <p style={{ margin: '0 0 8px 0', fontSize: '0.78rem', fontWeight: 800 }}>
                Lista de regalos (demo)
              </p>
              <div style={{ display: 'grid', gap: '6px', fontSize: '0.78rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', backgroundColor: '#f8fafc', padding: '7px 10px', borderRadius: '10px' }}>
                  <span>{demo.regalo1}</span>
                  <span className="badge badge-success">Disponible</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', backgroundColor: '#f8fafc', padding: '7px 10px', borderRadius: '10px' }}>
                  <span>{demo.regalo2}</span>
                  <span className="badge badge-warning">Reservado</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tarjeta de Acceso: Iniciar sesión o Inscribirse */}
      <section
        id="acceso-anfitrion"
        className="card-panel"
        style={{ maxWidth: '460px', width: '100%', margin: '0 auto' }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '8px',
            marginBottom: '16px',
          }}
        >
          <button
            type="button"
            className={`btn ${modoAuth === 'login' ? 'btn-active' : ''}`}
            onClick={() => setModoAuth('login')}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            className={`btn ${modoAuth === 'registro' ? 'btn-active' : ''}`}
            onClick={() => setModoAuth('registro')}
          >
            ✨ Inscribirse
          </button>
        </div>

        {modoAuth === 'login' ? (
          <>
            <h3 style={{ margin: '0 0 14px 0', textAlign: 'center', fontSize: '1.25rem' }}>
              Iniciar sesión como anfitrión
            </h3>
            {exitoReg && (
              <p className="msg-ok" style={{ textAlign: 'center', margin: '0 0 12px 0' }}>
                {exitoReg}
              </p>
            )}
            <form
              onSubmit={onSubmitLogin}
              style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
            >
              <input
                type="email"
                className="input-control"
                placeholder="Correo electrónico"
                value={correo}
                onChange={(e) => onChangeCorreo(e.target.value)}
                required
              />
              <input
                type="password"
                className="input-control"
                placeholder="Contraseña"
                value={contrasena}
                onChange={(e) => onChangeContrasena(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary" disabled={loadingLogin}>
                {loadingLogin ? 'Conectando...' : 'Iniciar sesión'}
              </button>
              {error && <p className="msg-error" style={{ margin: 0 }}>{error}</p>}
            </form>
          </>
        ) : (
          <>
            <h3 style={{ margin: '0 0 6px 0', textAlign: 'center', fontSize: '1.25rem' }}>
              Crear cuenta en Invitapp
            </h3>
            <p className="text-muted" style={{ margin: '0 0 14px 0', textAlign: 'center', fontSize: '0.84rem' }}>
              Regístrate gratis para crear y compartir tus celebraciones.
            </p>
            <form
              onSubmit={handleRegistro}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              <input
                type="text"
                className="input-control"
                placeholder="Tu nombre completo"
                value={nombreReg}
                onChange={(e) => setNombreReg(e.target.value)}
                required
              />
              <input
                type="email"
                className="input-control"
                placeholder="Tu correo electrónico"
                value={correoReg}
                onChange={(e) => setCorreoReg(e.target.value)}
                required
              />
              <input
                type="password"
                className="input-control"
                placeholder="Crea una contraseña"
                value={contrasenaReg}
                onChange={(e) => setContrasenaReg(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary" disabled={registrando}>
                {registrando ? 'Creando cuenta...' : '✨ Registrarme ahora'}
              </button>
              {errorReg && <p className="msg-error" style={{ margin: 0 }}>{errorReg}</p>}
            </form>
          </>
        )}
      </section>
    </div>
  );
}