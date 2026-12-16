import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';

const DEMOS_INVITACION = {
  baby: {
    badge: 'Baby Shower',
    titulo: 'Baby Shower de Patricio',
    fecha: 'Sábado 25 de Diciembre · 24:00 hrs',
    lugar: 'Pesebre de la familia',
    regalo1: 'Pañales RN (3 packs)',
    regalo2: 'Manta de apego',
    bgCard: 'linear-gradient(180deg, #f8fafc 0%, #eff6ff 100%)',
    badgeBg: '#dbeafe',
    badgeColor: '#1d4ed8',
    ambienteIzq: 'radial-gradient(circle at 30% 35%, #bfdbfe 0%, #dbeafe 45%, #f8fafc 100%)',
    ambienteDer: 'radial-gradient(circle at 70% 65%, #c7d2fe 0%, #e0e7ff 45%, #f8fafc 100%)',
    motivos: ['🍼', '👶', '🧸', '☁️'],
  },
  boda: {
    badge: 'Matrimonio',
    titulo: 'Nicole y Nicolás',
    fecha: 'Viernes 02 de Mayo · 14:09 hrs',
    lugar: 'San Remo, Italia',
    regalo1: 'Set copas de cristal',
    regalo2: 'Cafetera espresso',
    bgCard: 'linear-gradient(180deg, #fffafb 0%, #fdf2f8 100%)',
    badgeBg: '#fce7f3',
    badgeColor: '#be185d',
    ambienteIzq: 'radial-gradient(circle at 30% 35%, #fbcfe8 0%, #fce7f3 45%, #f8fafc 100%)',
    ambienteDer: 'radial-gradient(circle at 70% 65%, #e9d5ff 0%, #f3e8ff 45%, #f8fafc 100%)',
    motivos: ['💍', '🥂', '💐', '✨'],
  },
  cumple: {
    badge: 'Cumpleaños',
    titulo: 'Cumpleaños de Hector',
    fecha: 'Domingo 29 de Febrero · 17:00 hrs',
    lugar: 'Cancha Estadio David Arellano',
    regalo1: 'Una Copa Chile',
    regalo2: 'Juego de mesa',
    bgCard: 'linear-gradient(180deg, #fffdf7 0%, #fef9c3 100%)',
    badgeBg: '#fef08a',
    badgeColor: '#a16207',
    ambienteIzq: 'radial-gradient(circle at 30% 35%, #fde047 0%, #fef9c3 45%, #f8fafc 100%)',
    ambienteDer: 'radial-gradient(circle at 70% 65%, #fed7aa 0%, #ffedd5 45%, #f8fafc 100%)',
    motivos: ['🎂', '🎉', '🎈', '🥳'],
  },
};

const HERRAMIENTAS = [
  {
    icono: '💌',
    bgIcono: '#ffe4e6',
    titulo: 'Invitación Mágica',
    desc: 'Acceso directo para invitados con información del lugar, fecha y confirmación inmediata.',
  },
  {
    icono: '🎁',
    bgIcono: '#fef3c7',
    titulo: 'Lista de Regalos',
    desc: 'Control de stock automático para que nadie repita regalo y opción de factor sorpresa.',
  },
  {
    icono: '📋',
    bgIcono: '#e0e7ff',
    titulo: 'Lista de Invitados',
    desc: 'Seguimiento en vivo de confirmados, pendientes y control de acceso el día del evento.',
  },
  {
    icono: '🪑',
    bgIcono: '#ffedd5',
    titulo: 'Mesas y Cuotas',
    desc: 'Asigna ubicaciones por mesa o coordina aportes compartidos de forma transparente.',
  },
];

function guardarTipoCuentaLocal(correo, tipoCuenta, nombreEmpresa) {
  if (!correo) return;
  try {
    const raw = localStorage.getItem('invitapp_cuentas_empresa');
    const mapa = raw ? JSON.parse(raw) : {};
    mapa[correo.trim().toLowerCase()] = {
      tipoCuenta: tipoCuenta === 'empresa' ? 'empresa' : 'persona',
      nombreEmpresa: tipoCuenta === 'empresa' ? String(nombreEmpresa || '').trim() : '',
    };
    localStorage.setItem('invitapp_cuentas_empresa', JSON.stringify(mapa));
  } catch {
    // Ignorar error de almacenamiento
  }
}

export function LandingPage({
  correo,
  contrasena,
  onChangeCorreo,
  onChangeContrasena,
  onSubmitLogin,
  loadingLogin,
  error,
  modalAbierto = false,
  modoAuth = 'login',
  onAbrirModalAuth,
  onCerrarModalAuth,
  onCambiarModoAuth,
  onRegistroExitoso,
}) {
  const [tabDemo, setTabDemo] = useState('baby');
  const [estadoDemo, setEstadoDemo] = useState('');

  const [nombreReg, setNombreReg] = useState('');
  const [correoReg, setCorreoReg] = useState('');
  const [contrasenaReg, setContrasenaReg] = useState('');
  const [tipoCuentaReg, setTipoCuentaReg] = useState('persona');
  const [nombreEmpresaReg, setNombreEmpresaReg] = useState('');
  const [registrando, setRegistrando] = useState(false);
  const [errorReg, setErrorReg] = useState('');
  const [exitoReg, setExitoReg] = useState('');

  const demo = DEMOS_INVITACION[tabDemo] || DEMOS_INVITACION.baby;

  useEffect(() => {
    if (!modalAbierto) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && typeof onCerrarModalAuth === 'function') {
        onCerrarModalAuth();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalAbierto, onCerrarModalAuth]);

  const irASeccion = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const abrirAuth = (nuevoModo) => {
    setErrorReg('');
    if (typeof onAbrirModalAuth === 'function') {
      onAbrirModalAuth(nuevoModo);
    }
  };

  const handleRegistro = async (e) => {
    e.preventDefault();
    if (!nombreReg.trim() || !correoReg.trim() || !contrasenaReg.trim()) return;
    if (tipoCuentaReg === 'empresa' && !nombreEmpresaReg.trim()) {
      setErrorReg('Ingresa el nombre de la empresa.');
      return;
    }

    setRegistrando(true);
    setErrorReg('');
    setExitoReg('');

    const correoLimpio = correoReg.trim().toLowerCase();
    const esEmpresa = tipoCuentaReg === 'empresa';
    const empresaLimpia = esEmpresa ? nombreEmpresaReg.trim() : '';

    try {
      const data = await apiRequest('/api/usuarios/registro', {
        method: 'POST',
        body: {
          nombre: nombreReg.trim(),
          correo: correoLimpio,
          contrasena: contrasenaReg,
          rol: 'anfitrion',
          tipoCuenta: esEmpresa ? 'empresa' : 'persona',
          ...(empresaLimpia ? { nombreEmpresa: empresaLimpia } : {}),
        },
      });

      guardarTipoCuentaLocal(correoLimpio, tipoCuentaReg, empresaLimpia);

      const usuarioEnriquecido = data?.usuario
        ? {
            ...data.usuario,
            tipoCuenta: data.usuario.tipoCuenta || (esEmpresa ? 'empresa' : 'persona'),
            nombreEmpresa: data.usuario.nombreEmpresa || empresaLimpia,
          }
        : null;

      if (data?.token && usuarioEnriquecido && typeof onRegistroExitoso === 'function') {
        onRegistroExitoso({ ...data, usuario: usuarioEnriquecido });
        return;
      }

      onChangeCorreo(correoLimpio);
      onChangeContrasena(contrasenaReg);
      setNombreReg('');
      setCorreoReg('');
      setContrasenaReg('');
      setTipoCuentaReg('persona');
      setNombreEmpresaReg('');
      setExitoReg('Cuenta creada con éxito. Ahora puedes iniciar sesión.');
      if (typeof onCambiarModoAuth === 'function') {
        onCambiarModoAuth('login');
      }
    } catch (err) {
      setErrorReg(
        err.message ||
          'No se pudo completar el registro en este momento. Intenta iniciar sesión o revisa la conexión.'
      );
    } finally {
      setRegistrando(false);
    }
  };

  return (
    <div className="fade-up" style={{ display: 'grid', gap: '2rem', minWidth: 0 }}>
      {/* Hero principal */}
      <section
        id="como-funciona"
        className="card-panel"
        style={{
          textAlign: 'center',
          padding: '2.5rem 1.35rem',
          background: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
          minWidth: 0,
        }}
      >
        <span className="badge badge-neutral" style={{ marginBottom: '1rem' }}>
          INVITACIONES DIGITALES E INTERACTIVAS
        </span>

        <h2
          style={{
            margin: '0 auto 1rem',
            maxWidth: '720px',
            fontSize: 'clamp(1.9rem, 5vw, 3.1rem)',
            fontWeight: 900,
            lineHeight: 1.08,
            letterSpacing: '-0.035em',
            color: '#0f172a',
          }}
        >
          Organiza tu evento y sorprende a tus invitados con{' '}
          <span style={{ color: '#4f46e5' }}>Invitapp</span>
        </h2>

        <p
          className="text-muted"
          style={{
            margin: '0 auto 1.75rem',
            maxWidth: '580px',
            fontSize: '0.98rem',
            lineHeight: 1.6,
          }}
        >
          Crea invitaciones con enlace único, recibe confirmaciones en tiempo real y coordina
          listas de regalos sin duplicados ni complicaciones.
        </p>

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '2rem',
          }}
        >
          <button
            type="button"
            className="btn btn-primary"
            style={{ padding: '0.82rem 1.55rem', fontSize: '0.94rem', borderRadius: '999px' }}
            onClick={() => abrirAuth('registro')}
          >
            ✨ Crear Nuevo Evento
          </button>
          <button
            type="button"
            className="btn"
            style={{ padding: '0.82rem 1.45rem', fontSize: '0.94rem', borderRadius: '999px' }}
            onClick={() => irASeccion('vista-previa')}
          >
            Ver cómo funciona
          </button>
        </div>

        <div className="grid-cards" style={{ textAlign: 'left' }}>
          <div className="card-subtle" style={{ minWidth: 0 }}>
            <span className="badge badge-neutral" style={{ marginBottom: '8px' }}>01</span>
            <strong style={{ display: 'block', fontSize: '0.98rem' }}>Elige tu celebración</strong>
            <p className="text-muted" style={{ margin: '6px 0 0', fontSize: '0.86rem', lineHeight: 1.5 }}>
              Asado, Cumpleaños, Matrimonio, Baby Shower, Fiesta o Personalizado.
            </p>
          </div>
          <div className="card-subtle" style={{ minWidth: 0 }}>
            <span className="badge badge-neutral" style={{ marginBottom: '8px' }}>02</span>
            <strong style={{ display: 'block', fontSize: '0.98rem' }}>Comparte el enlace</strong>
            <p className="text-muted" style={{ margin: '6px 0 0', fontSize: '0.86rem', lineHeight: 1.5 }}>
              Tus invitados abren su invitación y confirman asistencia en segundos.
            </p>
          </div>
          <div className="card-subtle" style={{ minWidth: 0 }}>
            <span className="badge badge-neutral" style={{ marginBottom: '8px' }}>03</span>
            <strong style={{ display: 'block', fontSize: '0.98rem' }}>Gestiona y valida QR</strong>
            <p className="text-muted" style={{ margin: '6px 0 0', fontSize: '0.86rem', lineHeight: 1.5 }}>
              Administra módulos, invitados y el ingreso en puerta con código QR.
            </p>
          </div>
        </div>
      </section>

      {/* ¿Qué puedes gestionar dentro? */}
      <section id="herramientas" className="card-panel" style={{ minWidth: 0 }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <span
            style={{
              fontSize: '0.78rem',
              fontWeight: 700,
              color: '#4f46e5',
              display: 'block',
              marginBottom: '4px',
            }}
          >
            Herramientas integradas
          </span>
          <h3 style={{ margin: '0 0 6px 0', fontSize: '1.45rem', fontWeight: 900, letterSpacing: '-0.02em' }}>
            ¿Qué puedes gestionar dentro?
          </h3>
          <p className="text-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
            Herramientas diseñadas para evitar planillas eternas y mensajes repetidos.
          </p>
        </div>

        <div className="grid-cards">
          {HERRAMIENTAS.map((item) => (
            <div
              key={item.titulo}
              className="card-subtle"
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '14px',
                backgroundColor: '#ffffff',
                minWidth: 0,
              }}
            >
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  backgroundColor: item.bgIcono,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.25rem',
                  flexShrink: 0,
                }}
              >
                {item.icono}
              </div>
              <div style={{ minWidth: 0 }}>
                <strong style={{ display: 'block', fontSize: '0.98rem', fontWeight: 800 }}>
                  {item.titulo}
                </strong>
                <p className="text-muted" style={{ margin: '5px 0 0', fontSize: '0.84rem', lineHeight: 1.5 }}>
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Vista previa con cuadros ambientales a un lado y teléfono al otro */}
      <section id="vista-previa" className="card-panel" style={{ minWidth: 0 }}>
        <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
          <h3 style={{ margin: '0 0 6px 0', fontSize: '1.4rem', fontWeight: 900, letterSpacing: '-0.02em' }}>
            Explora cómo se presenta una invitación en pantalla móvil
          </h3>
          <p className="text-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
            Cambia de celebración para ver su ambiente y tarjeta en el teléfono.
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '8px',
            flexWrap: 'wrap',
            marginBottom: '1.5rem',
          }}
        >
          <button
            type="button"
            className={`btn ${tabDemo === 'baby' ? 'btn-active' : ''}`}
            style={{ borderRadius: '999px' }}
            onClick={() => {
              setTabDemo('baby');
              setEstadoDemo('');
            }}
          >
            🍼 Baby Shower
          </button>
          <button
            type="button"
            className={`btn ${tabDemo === 'boda' ? 'btn-active' : ''}`}
            style={{ borderRadius: '999px' }}
            onClick={() => {
              setTabDemo('boda');
              setEstadoDemo('');
            }}
          >
            💍 Matrimonio
          </button>
          <button
            type="button"
            className={`btn ${tabDemo === 'cumple' ? 'btn-active' : ''}`}
            style={{ borderRadius: '999px' }}
            onClick={() => {
              setTabDemo('cumple');
              setEstadoDemo('');
            }}
          >
            🎂 Cumpleaños
          </button>
        </div>

        {/* Dos columnas: cuadros ambientales a la izquierda y vista previa móvil a la derecha */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))',
            alignItems: 'center',
            gap: '20px',
            padding: '1.25rem',
            borderRadius: '24px',
            background: '#f8fafc',
            border: '1px solid var(--border-soft)',
            minWidth: 0,
          }}
        >
          {/* Cuadros ambientales agrupados a un lado */}
          <div style={{ display: 'grid', gap: '14px', minWidth: 0 }}>
            <div
              style={{
                minHeight: '148px',
                borderRadius: '20px',
                background: demo.ambienteIzq,
                transition: 'background 0.35s ease',
                padding: '1.15rem 1.25rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                minWidth: 0,
              }}
            >
              <div style={{ display: 'flex', gap: '10px', fontSize: '1.5rem' }}>
                <span className="float-slow">{demo.motivos[0]}</span>
                <span className="float-slow" style={{ animationDelay: '0.3s' }}>
                  {demo.motivos[1]}
                </span>
              </div>
              <div>
                <span className="badge badge-neutral">Ambiente {demo.badge}</span>
                <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: '#334155', fontWeight: 600 }}>
                  Estilo visual adaptado a la celebración.
                </p>
              </div>
            </div>

            <div
              style={{
                minHeight: '148px',
                borderRadius: '20px',
                background: demo.ambienteDer,
                transition: 'background 0.35s ease',
                padding: '1.15rem 1.25rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                minWidth: 0,
              }}
            >
              <div style={{ display: 'flex', gap: '10px', fontSize: '1.5rem' }}>
                <span className="float-slow" style={{ animationDelay: '0.2s' }}>
                  {demo.motivos[2]}
                </span>
                <span className="float-slow" style={{ animationDelay: '0.5s' }}>
                  {demo.motivos[3]}
                </span>
              </div>
              <div>
                <strong style={{ fontSize: '0.9rem', display: 'block' }}>RSVP + Regalos</strong>
                <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#334155', fontWeight: 600 }}>
                  Todo listo para compartir con un enlace.
                </p>
              </div>
            </div>
          </div>

          {/* Marco del teléfono al otro lado */}
          <div
            key={tabDemo}
            className="fade-up"
            style={{
              maxWidth: '340px',
              width: '100%',
              margin: '0 auto',
              background: '#0f172a',
              borderRadius: '30px',
              padding: '10px',
              boxShadow: '0 22px 44px -16px rgba(15, 23, 42, 0.38)',
              overflow: 'hidden',
              minWidth: 0,
            }}
          >
            <div
              style={{
                background: demo.bgCard,
                borderRadius: '22px',
                padding: '1rem',
                overflow: 'hidden',
                minWidth: 0,
              }}
            >
              <div style={{ textAlign: 'center', marginBottom: '12px' }}>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '3px 10px',
                    borderRadius: '999px',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    backgroundColor: demo.badgeBg,
                    color: demo.badgeColor,
                  }}
                >
                  {demo.badge}
                </span>
                <h4 style={{ margin: '8px 0 4px', fontSize: '1.12rem', fontWeight: 800 }}>
                  {demo.titulo}
                </h4>
                <p style={{ margin: 0, fontSize: '0.76rem', color: '#475569', fontWeight: 600 }}>
                  {demo.fecha}
                </p>
                <p style={{ margin: '2px 0 0', fontSize: '0.74rem', color: '#64748b' }}>
                  {demo.lugar}
                </p>
              </div>

              <div
                style={{
                  background: '#ffffff',
                  borderRadius: '14px',
                  padding: '10px',
                  marginBottom: '10px',
                  border: '1px solid #e2e8f0',
                  minWidth: 0,
                }}
              >
                <p style={{ margin: '0 0 8px', fontSize: '0.78rem', fontWeight: 800 }}>
                  Confirmar asistencia
                </p>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(105px, 1fr))',
                    gap: '8px',
                    minWidth: 0,
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-success"
                    style={{
                      minHeight: '36px',
                      fontSize: '0.76rem',
                      padding: '0.4rem 0.65rem',
                      whiteSpace: 'normal',
                      lineHeight: 1.2,
                      minWidth: 0,
                    }}
                    onClick={() => setEstadoDemo('confirmado')}
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    className="btn"
                    style={{
                      minHeight: '36px',
                      fontSize: '0.76rem',
                      padding: '0.4rem 0.65rem',
                      whiteSpace: 'normal',
                      lineHeight: 1.2,
                      minWidth: 0,
                    }}
                    onClick={() => setEstadoDemo('rechazado')}
                  >
                    No asistiré
                  </button>
                </div>
                {estadoDemo && (
                  <p
                    style={{
                      margin: '8px 0 0',
                      fontSize: '0.74rem',
                      textAlign: 'center',
                      fontWeight: 700,
                      color: '#047857',
                    }}
                  >
                    {estadoDemo === 'confirmado'
                      ? 'Asistencia confirmada (vista previa)'
                      : 'Respuesta registrada (vista previa)'}
                  </p>
                )}
              </div>

              <div
                style={{
                  background: '#ffffff',
                  borderRadius: '14px',
                  padding: '10px',
                  border: '1px solid #e2e8f0',
                  minWidth: 0,
                }}
              >
                <p style={{ margin: '0 0 8px', fontSize: '0.78rem', fontWeight: 800 }}>
                  Lista de regalos
                </p>
                <div style={{ display: 'grid', gap: '6px', fontSize: '0.76rem' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '6px',
                      background: '#f8fafc',
                      padding: '6px 10px',
                      borderRadius: '10px',
                      minWidth: 0,
                    }}
                  >
                    <span style={{ minWidth: 0 }}>{demo.regalo1}</span>
                    <span className="badge badge-success">Disponible</span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '6px',
                      background: '#f8fafc',
                      padding: '6px 10px',
                      borderRadius: '10px',
                      minWidth: 0,
                    }}
                  >
                    <span style={{ minWidth: 0 }}>{demo.regalo2}</span>
                    <span className="badge badge-warning">Reservado</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Banner final de cierre */}
      <section
        className="fade-up"
        style={{
          background: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 55%, #7c3aed 100%)',
          color: '#ffffff',
          borderRadius: '28px',
          padding: '2.5rem 1.35rem',
          textAlign: 'center',
          boxShadow: '0 22px 45px -16px rgba(79, 70, 229, 0.45)',
        }}
      >
        <h3
          style={{
            margin: '0 auto 0.65rem',
            maxWidth: '640px',
            fontSize: 'clamp(1.5rem, 4vw, 2.2rem)',
            fontWeight: 900,
            letterSpacing: '-0.03em',
            lineHeight: 1.15,
          }}
        >
          ¿Listo para armar tu próxima celebración?
        </h3>
        <p
          style={{
            margin: '0 auto 1.5rem',
            maxWidth: '520px',
            fontSize: '0.95rem',
            color: 'rgba(255, 255, 255, 0.9)',
            lineHeight: 1.55,
          }}
        >
          Elige la temática y comienza a configurar tu evento en menos de un minuto.
        </p>
        <button
          type="button"
          className="btn"
          style={{
            backgroundColor: '#ffffff',
            color: '#3730a3',
            borderColor: '#ffffff',
            borderRadius: '999px',
            padding: '0.82rem 1.7rem',
            fontSize: '0.92rem',
            fontWeight: 800,
            boxShadow: '0 10px 24px -8px rgba(15, 23, 42, 0.28)',
          }}
          onClick={() => abrirAuth('registro')}
        >
          ✨ Elegir temática y comenzar
        </button>
      </section>

      {/* Ventana flotante (Modal) para Iniciar Sesión o Crear Cuenta */}
      {modalAbierto && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={onCerrarModalAuth}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div
            className="card-panel fade-up"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '440px',
              width: '100%',
              position: 'relative',
              padding: '1.5rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '1rem',
              }}
            >
              <span className="badge badge-neutral">Invitapp · Acceso</span>
              <button
                type="button"
                className="btn"
                aria-label="Cerrar ventana"
                style={{ minHeight: '34px', padding: '0.25rem 0.65rem' }}
                onClick={onCerrarModalAuth}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '8px',
                marginBottom: '1.2rem',
              }}
            >
              <button
                type="button"
                className={`btn ${modoAuth === 'login' ? 'btn-active' : ''}`}
                onClick={() => onCambiarModoAuth && onCambiarModoAuth('login')}
              >
                Iniciar Sesión
              </button>
              <button
                type="button"
                className={`btn ${modoAuth === 'registro' ? 'btn-active' : ''}`}
                onClick={() => onCambiarModoAuth && onCambiarModoAuth('registro')}
              >
                Empezar gratis
              </button>
            </div>

            {modoAuth === 'login' ? (
              <>
                <h3
                  style={{
                    margin: '0 0 12px',
                    textAlign: 'center',
                    fontSize: '1.2rem',
                    fontWeight: 800,
                  }}
                >
                  Iniciar sesión
                </h3>
                {exitoReg && (
                  <p className="msg-ok" style={{ textAlign: 'center', margin: '0 0 12px' }}>
                    {exitoReg}
                  </p>
                )}
                <form onSubmit={onSubmitLogin} style={{ display: 'grid', gap: '12px' }}>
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
                    {loadingLogin ? 'Ingresando...' : 'Iniciar Sesión'}
                  </button>
                  {error && (
                    <p className="msg-error" style={{ margin: 0 }}>
                      {error}
                    </p>
                  )}
                </form>
              </>
            ) : (
              <>
                <h3
                  style={{
                    margin: '0 0 6px',
                    textAlign: 'center',
                    fontSize: '1.2rem',
                    fontWeight: 800,
                  }}
                >
                  Crear cuenta
                </h3>
                <p
                  className="text-muted"
                  style={{ margin: '0 0 14px', textAlign: 'center', fontSize: '0.84rem' }}
                >
                  Regístrate para comenzar a crear tus eventos o celebraciones.
                </p>
                <form onSubmit={handleRegistro} style={{ display: 'grid', gap: '12px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <button
                      type="button"
                      className={`btn ${tipoCuentaReg === 'persona' ? 'btn-active' : ''}`}
                      onClick={() => {
                        setTipoCuentaReg('persona');
                        setErrorReg('');
                      }}
                    >
                      👤 Persona
                    </button>
                    <button
                      type="button"
                      className={`btn ${tipoCuentaReg === 'empresa' ? 'btn-active' : ''}`}
                      onClick={() => {
                        setTipoCuentaReg('empresa');
                        setErrorReg('');
                      }}
                    >
                      🏢 Empresa
                    </button>
                  </div>

                  {tipoCuentaReg === 'empresa' && (
                    <input
                      type="text"
                      className="input-control"
                      placeholder="Nombre de la empresa"
                      value={nombreEmpresaReg}
                      onChange={(e) => setNombreEmpresaReg(e.target.value)}
                      required
                    />
                  )}

                  <input
                    type="text"
                    className="input-control"
                    placeholder="Nombre completo"
                    value={nombreReg}
                    onChange={(e) => setNombreReg(e.target.value)}
                    required
                  />
                  <input
                    type="email"
                    className="input-control"
                    placeholder="Correo electrónico"
                    value={correoReg}
                    onChange={(e) => setCorreoReg(e.target.value)}
                    required
                  />
                  <input
                    type="password"
                    className="input-control"
                    placeholder="Contraseña"
                    value={contrasenaReg}
                    onChange={(e) => setContrasenaReg(e.target.value)}
                    required
                  />
                  <button type="submit" className="btn btn-primary" disabled={registrando}>
                    {registrando ? 'Creando cuenta...' : 'Empezar gratis'}
                  </button>
                  {errorReg && (
                    <p className="msg-error" style={{ margin: 0 }}>
                      {errorReg}
                    </p>
                  )}
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}