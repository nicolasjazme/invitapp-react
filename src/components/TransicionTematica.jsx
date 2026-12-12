const TEMAS_TRANSICION = {
  asado: {
    iconos: ['🔥', '🥩', '🍻'],
    tituloDefault: 'Preparando la parrilla...',
    subtitulo: 'Ajustando cuotas, insumos y detalles del asado',
    fondo: 'linear-gradient(160deg, #fff7ed 0%, #ffffff 50%, #eef2ff 100%)',
  },
  babyshower: {
    iconos: ['🍼', '👶', '🧸'],
    tituloDefault: 'Preparando la dulce espera...',
    subtitulo: 'Cargando lista de deseos y detalles del baby shower',
    fondo: 'linear-gradient(160deg, #eff6ff 0%, #ffffff 50%, #f5f3ff 100%)',
  },
  baby_shower: {
    iconos: ['🍼', '👶', '🧸'],
    tituloDefault: 'Preparando la dulce espera...',
    subtitulo: 'Cargando lista de deseos y detalles del baby shower',
    fondo: 'linear-gradient(160deg, #eff6ff 0%, #ffffff 50%, #f5f3ff 100%)',
  },
  matrimonio: {
    iconos: ['💍', '🥂', '✨'],
    tituloDefault: 'Preparando el gran día...',
    subtitulo: 'Cargando invitación, mesas y confirmaciones',
    fondo: 'linear-gradient(160deg, #fdf2f8 0%, #ffffff 50%, #eef2ff 100%)',
  },
  cumpleanos: {
    iconos: ['🎂', '🎉', '🎈'],
    tituloDefault: 'Preparando la celebración...',
    subtitulo: 'Cargando detalles y sorpresas del cumpleaños',
    fondo: 'linear-gradient(160deg, #fefce8 0%, #ffffff 50%, #eef2ff 100%)',
  },
  fiesta: {
    iconos: ['🪩', '🎶', '✨'],
    tituloDefault: 'Encendiendo la fiesta...',
    subtitulo: 'Cargando programación y módulos del evento',
    fondo: 'linear-gradient(160deg, #f5f3ff 0%, #ffffff 50%, #eff6ff 100%)',
  },
  personalizado: {
    iconos: ['✉️', '🎁', '✨'],
    tituloDefault: 'Preparando tu espacio...',
    subtitulo: 'Organizando todo para tu celebración',
    fondo: 'linear-gradient(160deg, #eef2ff 0%, #ffffff 50%, #f8fafc 100%)',
  },
};

export function TransicionTematica({
  modo = 'sesion',
  tipoEvento = 'personalizado',
  texto,
}) {
  const normalizado = String(tipoEvento || 'personalizado').toLowerCase();
  const base = TEMAS_TRANSICION[normalizado] || TEMAS_TRANSICION.personalizado;

  const iconos = modo === 'sesion' ? ['✉️', '✨', '🎁'] : base.iconos;

  const titulo =
    texto ||
    (modo === 'sesion'
      ? 'Abriendo tu espacio en Invitapp...'
      : base.tituloDefault);

  const subtitulo =
    modo === 'sesion'
      ? 'Preparando tus celebraciones y módulos'
      : base.subtitulo;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fade-up"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        background: base.fondo,
        backdropFilter: 'blur(10px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1.25rem',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '18px',
          maxWidth: '420px',
          width: '100%',
        }}
      >
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '18px',
            padding: '1.5rem 2rem',
            borderRadius: '999px',
            background: 'rgba(255, 255, 255, 0.85)',
            border: '1px solid #e2e8f0',
            boxShadow: '0 20px 45px -16px rgba(79, 70, 229, 0.22)',
          }}
        >
          <span
            style={{
              fontSize: '2.5rem',
              lineHeight: 1,
              animation: 'iconoCentroPulso 1.4s ease-in-out infinite',
              animationDelay: '0s',
            }}
          >
            {iconos[0]}
          </span>
          <span
            style={{
              fontSize: '3.2rem',
              lineHeight: 1,
              animation: 'iconoCentroPulso 1.4s ease-in-out infinite',
              animationDelay: '0.25s',
            }}
          >
            {iconos[1]}
          </span>
          <span
            style={{
              fontSize: '2.5rem',
              lineHeight: 1,
              animation: 'iconoCentroPulso 1.4s ease-in-out infinite',
              animationDelay: '0.5s',
            }}
          >
            {iconos[2]}
          </span>
        </div>

        <div>
          <h3
            style={{
              margin: 0,
              fontSize: '1.35rem',
              fontWeight: 900,
              letterSpacing: '-0.02em',
              color: '#0f172a',
            }}
          >
            {titulo}
          </h3>
          <p
            className="text-muted"
            style={{
              margin: '6px 0 0',
              fontSize: '0.92rem',
              lineHeight: 1.5,
            }}
          >
            {subtitulo}
          </p>
        </div>

        <div
          style={{
            width: '210px',
            height: '6px',
            borderRadius: '999px',
            backgroundColor: '#e2e8f0',
            overflow: 'hidden',
            marginTop: '4px',
          }}
        >
          <div
            style={{
              width: '55%',
              height: '100%',
              borderRadius: '999px',
              background: 'linear-gradient(90deg, #4f46e5, #7c3aed)',
              animation: 'barraCargaCompleta 1.2s ease-in-out infinite alternate',
            }}
          />
        </div>
      </div>

      <style>{`
        @keyframes iconoCentroPulso {
          0%, 100% {
            transform: translateY(0px) scale(1);
          }
          50% {
            transform: translateY(-8px) scale(1.1);
          }
        }
        @keyframes barraCargaCompleta {
          0% {
            transform: translateX(-25%);
            width: 45%;
          }
          100% {
            transform: translateX(95%);
            width: 65%;
          }
        }
      `}</style>
    </div>
  );
}