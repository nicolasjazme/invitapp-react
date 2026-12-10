import { useState } from 'react';

const DEMOS_INVITACION = {
  baby: {
    badge: '¡Viene en camino!',
    titulo: 'Baby Shower de Patricio',
    fecha: 'Sábado 25 de Diciembre · 22:00 hrs',
    lugar: '📍 Pesebre de tu iglesia, Santiago',
    regalo1: 'Pañales RN (3 packs)',
    regalo2: 'Manta de apego',
    bgCard: '#eff6ff',
    badgeBg: '#dbeafe',
    badgeColor: '#1d4ed8',
  },
  boda: {
    badge: '¡Nos casamos!',
    titulo: 'Nicole y Nicolás',
    fecha: 'Viernes 02 de Mayo · 18:00 hrs',
    lugar: '📍 San Remo, Italia',
    regalo1: 'Musica de Tiziano Ferro',
    regalo2: 'Un Completo',
    bgCard: '#fff1f2',
    badgeBg: '#ffe4e6',
    badgeColor: '#be123c',
  },
  cumple: {
    badge: '¡Celebremos juntos!',
    titulo: 'Cumpleaños de Hector',
    fecha: 'Domingo 29 de Febrero · 17:00 hrs',
    lugar: '📍 Cancha Estadio Monumental El David Arellano',
    regalo1: 'Un Mantel',
    regalo2: 'Una Copa',
    bgCard: '#fffbeb',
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
}) {
  const [tabDemo, setTabDemo] = useState('baby');
  const [estadoDemo, setEstadoDemo] = useState('');

  const demo = DEMOS_INVITACION[tabDemo] || DEMOS_INVITACION.baby;

  const handleCambiarTab = (tipo) => {
    setTabDemo(tipo);
    setEstadoDemo('');
  };

  return (
    <div style={{ display: 'grid', gap: '2rem' }}>
      {/* Hero + 3 pasos */}
      <section
        style={{
          padding: '1.75rem',
          borderRadius: '16px',
          border: '1px solid #cbd5e1',
          backgroundColor: '#f8fafc',
        }}
      >
        <span
          style={{
            display: 'inline-block',
            fontSize: '12px',
            fontWeight: 'bold',
            color: '#4f46e5',
            marginBottom: '8px',
          }}
        >
          🎉 INVITACIONES DIGITALES E INTERACTIVAS
        </span>
        <h2 style={{ margin: '0 0 10px 0', fontSize: '1.75rem' }}>
          Organiza tu evento y sorprende a tus invitados con Invitapp
        </h2>
        <p style={{ margin: '0 0 1.5rem 0', color: '#475569', lineHeight: 1.55 }}>
          Crea invitaciones con enlace único, recibe confirmaciones en tiempo real y coordina listas
          de regalos sin duplicados ni complicaciones.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: '12px',
          }}
        >
          <div style={{ padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#fff' }}>
            <strong>1. Elige tu tipo de evento</strong>
            <p style={{ margin: '6px 0 0 0', fontSize: '13px', color: '#475569' }}>
              Baby Shower, Matrimonio, Cumpleaños, Asado, Fiesta o Personalizado.
            </p>
          </div>
          <div style={{ padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#fff' }}>
            <strong>2. Comparte tu invitación mágica</strong>
            <p style={{ margin: '6px 0 0 0', fontSize: '13px', color: '#475569' }}>
              Los invitados confirman asistencia y revisan regalos o detalles sin enredos.
            </p>
          </div>
          <div style={{ padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#fff' }}>
            <strong>3. Monitorea y controla acceso</strong>
            <p style={{ margin: '6px 0 0 0', fontSize: '13px', color: '#475569' }}>
              Revisa confirmaciones, genera tickets QR y valida ingresos el día del evento.
            </p>
          </div>
        </div>
      </section>

      {/* Herramientas */}
      <section>
        <h3 style={{ margin: '0 0 12px 0' }}>¿Qué puedes gestionar dentro?</h3>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
            gap: '12px',
          }}
        >
          <div style={{ padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '24px' }}>💌</span>
            <h4 style={{ margin: '8px 0 4px 0' }}>Invitación Mágica</h4>
            <p style={{ margin: 0, fontSize: '13px', color: '#475569' }}>
              Fecha, lugar, confirmación RSVP y ticket QR.
            </p>
          </div>
          <div style={{ padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '24px' }}>🎁</span>
            <h4 style={{ margin: '8px 0 4px 0' }}>Lista de Regalos</h4>
            <p style={{ margin: 0, fontSize: '13px', color: '#475569' }}>
              Reserva de regalos sin duplicados.
            </p>
          </div>
          <div style={{ padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '24px' }}>📋</span>
            <h4 style={{ margin: '8px 0 4px 0' }}>Lista de Invitados</h4>
            <p style={{ margin: 0, fontSize: '13px', color: '#475569' }}>
              Estados de asistencia y control de acceso.
            </p>
          </div>
          <div style={{ padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
            <span style={{ fontSize: '24px' }}>🪑</span>
            <h4 style={{ margin: '8px 0 4px 0' }}>Módulos y Cuotas</h4>
            <p style={{ margin: 0, fontSize: '13px', color: '#475569' }}>
              Insumos, itinerario, música, mesas y más.
            </p>
          </div>
        </div>
      </section>

      {/* Vista previa interactiva tipo celular */}
      <section
        style={{
          padding: '1.5rem',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          backgroundColor: '#f8fafc',
        }}
      >
        <h3 style={{ margin: '0 0 6px 0', textAlign: 'center' }}>
          👀 Vista previa para invitados
        </h3>
        <p style={{ margin: '0 0 14px 0', textAlign: 'center', fontSize: '14px', color: '#475569' }}>
          Cambia de celebración para probar cómo se ve la invitación.
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <button
            type="button"
            onClick={() => handleCambiarTab('baby')}
            style={{ fontWeight: tabDemo === 'baby' ? 'bold' : 'normal' }}
          >
            🍼 Baby Shower
          </button>
          <button
            type="button"
            onClick={() => handleCambiarTab('boda')}
            style={{ fontWeight: tabDemo === 'boda' ? 'bold' : 'normal' }}
          >
            💍 Matrimonio
          </button>
          <button
            type="button"
            onClick={() => handleCambiarTab('cumple')}
            style={{ fontWeight: tabDemo === 'cumple' ? 'bold' : 'normal' }}
          >
            🎂 Cumpleaños
          </button>
        </div>

        <div
          style={{
            maxWidth: '360px',
            margin: '0 auto',
            backgroundColor: '#0f172a',
            borderRadius: '28px',
            padding: '10px',
          }}
        >
          <div
            style={{
              backgroundColor: demo.bgCard,
              borderRadius: '22px',
              padding: '1.25rem',
            }}
          >
            <div style={{ textAlign: 'center', marginBottom: '12px' }}>
              <span
                style={{
                  display: 'inline-block',
                  padding: '3px 10px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: 'bold',
                  backgroundColor: demo.badgeBg,
                  color: demo.badgeColor,
                }}
              >
                {demo.badge}
              </span>
              <h4 style={{ margin: '8px 0 4px 0', fontSize: '1.2rem' }}>{demo.titulo}</h4>
              <p style={{ margin: 0, fontSize: '12px', color: '#475569' }}>{demo.fecha}</p>
              <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>{demo.lugar}</p>
            </div>

            <div style={{ backgroundColor: '#fff', borderRadius: '14px', padding: '12px', marginBottom: '10px' }}>
              <p style={{ margin: '0 0 8px 0', fontSize: '12px', fontWeight: 'bold' }}>
                Confirma tu asistencia
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <button type="button" onClick={() => setEstadoDemo('confirmado')}>
                  ✓ Asistiré
                </button>
                <button type="button" onClick={() => setEstadoDemo('rechazado')}>
                  No podré ir
                </button>
              </div>
              {estadoDemo && (
                <p style={{ margin: '8px 0 0 0', fontSize: '11px', textAlign: 'center', color: '#0f766e' }}>
                  {estadoDemo === 'confirmado'
                    ? '✨ Asistencia marcada como Confirmada (demo)'
                    : 'Estado marcado como No asistirá (demo)'}
                </p>
              )}
            </div>

            <div style={{ backgroundColor: '#fff', borderRadius: '14px', padding: '12px' }}>
              <p style={{ margin: '0 0 8px 0', fontSize: '12px', fontWeight: 'bold' }}>
                Lista de regalos (demo)
              </p>
              <div style={{ display: 'grid', gap: '6px', fontSize: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', backgroundColor: '#f8fafc', padding: '6px 10px', borderRadius: '8px' }}>
                  <span>{demo.regalo1}</span>
                  <strong>Disponible</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', backgroundColor: '#f8fafc', padding: '6px 10px', borderRadius: '8px' }}>
                  <span>{demo.regalo2}</span>
                  <span>Reservado</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Formulario de inicio de sesión */}
      <section
        id="login-anfitrion"
        style={{
          maxWidth: '420px',
          padding: '1.25rem',
          borderRadius: '14px',
          border: '1px solid #cbd5e1',
        }}
      >
        <h3 style={{ margin: '0 0 12px 0' }}>Iniciar sesión como anfitrión</h3>
        <form
          onSubmit={onSubmitLogin}
          style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
        >
          <input
            type="email"
            placeholder="Correo"
            value={correo}
            onChange={(e) => onChangeCorreo(e.target.value)}
            required
            style={{ padding: '8px' }}
          />
          <input
            type="password"
            placeholder="Contraseña"
            value={contrasena}
            onChange={(e) => onChangeContrasena(e.target.value)}
            required
            style={{ padding: '8px' }}
          />
          <button type="submit" disabled={loadingLogin}>
            {loadingLogin ? 'Conectando...' : 'Iniciar sesión'}
          </button>
          {error && <p style={{ margin: 0, color: 'crimson' }}>{error}</p>}
        </form>
      </section>
    </div>
  );
}