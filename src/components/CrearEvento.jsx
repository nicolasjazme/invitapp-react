import { useEffect, useState } from 'react';
import { crearEvento } from '../services/eventosService';
import { CATALOGO_MODULOS, obtenerModulosActivos } from '../utils/modulosEvento';
import { TransicionTematica } from './TransicionTematica';

const TIPOS_EVENTO = [
  {
    value: 'lanzamiento',
    label: 'Lanzamiento',
    emoji: '🚀',
    categoria: 'empresa',
    placeholderTitulo: 'Ej. Lanzamiento nueva línea 2026',
    bgSuave: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
    bordeTema: '#7dd3fc',
  },
  {
    value: 'capacitacion',
    label: 'Capacitación',
    emoji: '🎯',
    categoria: 'empresa',
    placeholderTitulo: 'Ej. Taller de operaciones y liderazgo',
    bgSuave: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
    bordeTema: '#86efac',
  },
  {
    value: 'corporativo',
    label: 'Corporativo',
    emoji: '🏢',
    categoria: 'empresa',
    placeholderTitulo: 'Ej. Encuentro anual de clientes y equipo',
    bgSuave: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
    bordeTema: '#cbd5e1',
  },
  {
    value: 'asado',
    label: 'Asado',
    emoji: '🥩',
    categoria: 'persona',
    placeholderTitulo: 'Ej. Asado con amigos del fin de semana',
    bgSuave: 'linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)',
    bordeTema: '#fdba74',
  },
  {
    value: 'cumpleanos',
    label: 'Cumpleaños',
    emoji: '🎂',
    categoria: 'persona',
    placeholderTitulo: 'Ej. Cumpleaños de Héctor',
    bgSuave: 'linear-gradient(135deg, #fefce8 0%, #fef08a 100%)',
    bordeTema: '#fde047',
  },
  {
    value: 'matrimonio',
    label: 'Matrimonio',
    emoji: '💍',
    categoria: 'persona',
    placeholderTitulo: 'Ej. Matrimonio de Nicole y Nicolás',
    bgSuave: 'linear-gradient(135deg, #fdf2f8 0%, #fce7f3 100%)',
    bordeTema: '#f9a8d4',
  },
  {
    value: 'babyshower',
    label: 'Baby Shower',
    emoji: '🍼',
    categoria: 'persona',
    placeholderTitulo: 'Ej. Baby Shower de Patricio',
    bgSuave: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
    bordeTema: '#93c5fd',
  },
  {
    value: 'fiesta',
    label: 'Fiesta',
    emoji: '🎉',
    categoria: 'persona',
    placeholderTitulo: 'Ej. Noche de celebración',
    bgSuave: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)',
    bordeTema: '#c4b5fd',
  },
  {
    value: 'personalizado',
    label: 'Personalizado',
    emoji: '✨',
    categoria: 'ambos',
    placeholderTitulo: 'Ej. Encuentro especial',
    bgSuave: 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 100%)',
    bordeTema: '#c7d2fe',
  },
];

const MODULOS_NO_PERMITIDOS_EN_ENUM = new Set([
  'asistencia',
  'incidencias',
  'checkin',
  'check_in',
]);

function obtenerSugeridosPorTipo(tipo) {
  if (tipo === 'lanzamiento') {
    return ['itinerario', 'avisos', 'galeria'].filter(
      (m) => CATALOGO_MODULOS[m] && !MODULOS_NO_PERMITIDOS_EN_ENUM.has(m)
    );
  }
  if (tipo === 'capacitacion') {
    return ['itinerario', 'avisos'].filter(
      (m) => CATALOGO_MODULOS[m] && !MODULOS_NO_PERMITIDOS_EN_ENUM.has(m)
    );
  }
  if (tipo === 'corporativo') {
    return ['itinerario', 'menu', 'mesas', 'avisos'].filter(
      (m) => CATALOGO_MODULOS[m] && !MODULOS_NO_PERMITIDOS_EN_ENUM.has(m)
    );
  }

  return obtenerModulosActivos({ tipo_evento: tipo }).filter(
    (m) => CATALOGO_MODULOS[m] && !MODULOS_NO_PERMITIDOS_EN_ENUM.has(m)
  );
}

export function CrearEvento({
  token,
  onEventoCreado,
  tipoCuenta = 'persona',
  nombreEmpresa = '',
}) {
  const esCuentaEmpresa = String(tipoCuenta || '').toLowerCase() === 'empresa';
  const tipoInicial = esCuentaEmpresa ? 'lanzamiento' : 'asado';

  const [tipoEvento, setTipoEvento] = useState(tipoInicial);
  const [modalTematicaAbierto, setModalTematicaAbierto] = useState(false);
  const [animacionTemaActiva, setAnimacionTemaActiva] = useState(false);

  const [titulo, setTitulo] = useState('');
  const [direccion, setDireccion] = useState('');
  const [lugar, setLugar] = useState('');
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('18:00');
  const [modulosSeleccionados, setModulosSeleccionados] = useState(() =>
    obtenerSugeridosPorTipo(tipoInicial)
  );
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  const tiposOrdenados = esCuentaEmpresa
    ? [
        ...TIPOS_EVENTO.filter((t) => t.categoria === 'empresa'),
        ...TIPOS_EVENTO.filter((t) => t.categoria !== 'empresa'),
      ]
    : [
        ...TIPOS_EVENTO.filter((t) => t.categoria === 'persona'),
        ...TIPOS_EVENTO.filter((t) => t.categoria !== 'persona'),
      ];

  const temaActual =
    TIPOS_EVENTO.find((t) => t.value === tipoEvento) || tiposOrdenados[0];

  const todasLasClaves = Object.keys(CATALOGO_MODULOS).filter(
    (m) => !MODULOS_NO_PERMITIDOS_EN_ENUM.has(m)
  );

  useEffect(() => {
    const siguienteTipo = esCuentaEmpresa ? 'lanzamiento' : 'asado';
    setTipoEvento(siguienteTipo);
    setModulosSeleccionados(obtenerSugeridosPorTipo(siguienteTipo));
  }, [esCuentaEmpresa]);

  useEffect(() => {
    if (!modalTematicaAbierto) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setModalTematicaAbierto(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalTematicaAbierto]);

  const seleccionarTematica = (nuevoTipo) => {
    setTipoEvento(nuevoTipo);
    setModulosSeleccionados(obtenerSugeridosPorTipo(nuevoTipo));
    setModalTematicaAbierto(false);
    setAnimacionTemaActiva(true);
    setTimeout(() => {
      setAnimacionTemaActiva(false);
    }, 850);
  };

  const toggleModulo = (clave) => {
    setModulosSeleccionados((prev) =>
      prev.includes(clave) ? prev.filter((item) => item !== clave) : [...prev, clave]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!titulo.trim() || !direccion.trim() || !hora.trim()) return;

    const modulosLimpios = modulosSeleccionados.filter(
      (m) => !MODULOS_NO_PERMITIDOS_EN_ENUM.has(m)
    );

    const payload = {
      tipo_evento: tipoEvento,
      tipoCuenta: esCuentaEmpresa ? 'empresa' : 'persona',
      ...(esCuentaEmpresa && nombreEmpresa ? { nombreEmpresa } : {}),
      titulo: titulo.trim(),
      nombre: titulo.trim(),
      mensajeBienvenida: titulo.trim(),
      direccion: direccion.trim(),
      ...(lugar.trim() ? { lugar: lugar.trim() } : { lugar: direccion.trim() }),
      ...(fecha ? { fecha } : {}),
      hora: hora.trim(),
      modulos_activos: modulosLimpios,
    };

    setGuardando(true);
    setError('');
    setExito('');

    try {
      const respuesta = await crearEvento(token, payload);
      const eventoNuevo = respuesta?.evento || respuesta?.data || respuesta;

      setTitulo('');
      setDireccion('');
      setLugar('');
      setFecha('');
      setHora('18:00');
      setModulosSeleccionados(obtenerSugeridosPorTipo(tipoEvento));
      setExito(
        esCuentaEmpresa
          ? '¡Evento empresarial creado correctamente!'
          : '¡Celebración creada correctamente!'
      );

      if (typeof onEventoCreado === 'function') {
        onEventoCreado(eventoNuevo);
      }
    } catch (err) {
      setError(
        err.message ||
          (esCuentaEmpresa
            ? 'No se pudo crear el evento empresarial.'
            : 'No se pudo crear la celebración.')
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <>
      {animacionTemaActiva && (
        <TransicionTematica
          modo="evento"
          tipoEvento={tipoEvento}
          texto={`Temática ${temaActual.label} activada`}
        />
      )}

      <form
        onSubmit={handleSubmit}
        className="card-subtle fade-up"
        style={{
          display: 'grid',
          gap: '14px',
          background: temaActual.bgSuave,
          borderColor: temaActual.bordeTema,
        }}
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
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900 }}>
              {esCuentaEmpresa ? '🏢 Nuevo evento empresarial' : '✨ Nueva celebración'}
            </h3>
            <p className="text-muted" style={{ margin: '3px 0 0', fontSize: '0.83rem' }}>
              {esCuentaEmpresa
                ? `Configura tu actividad${nombreEmpresa ? ` para ${nombreEmpresa}` : ''} y activa los módulos requeridos.`
                : 'Elige tu temática y completa los datos clave con un dedo.'}
            </p>
          </div>
          <span className="badge badge-neutral">
            {modulosSeleccionados.length} módulos activos
          </span>
        </div>

        {/* Selector de temática que abre la ventana flotante */}
        <div
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.94)',
            border: '1px solid var(--border-soft)',
            borderRadius: '16px',
            padding: '12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '1.65rem' }}>{temaActual.emoji}</span>
            <div>
              <span
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  color: 'var(--text-muted)',
                  display: 'block',
                }}
              >
                {esCuentaEmpresa ? 'TIPO DE EVENTO' : 'TEMÁTICA ELEGIDA'}
              </span>
              <strong style={{ fontSize: '0.98rem' }}>{temaActual.label}</strong>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setModalTematicaAbierto(true)}
          >
            {esCuentaEmpresa ? 'Cambiar tipo' : 'Cambiar temática'}
          </button>
        </div>

        {/* Campos amigables con etiqueta superior */}
        <div style={{ display: 'grid', gap: '4px' }}>
          <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>
            {esCuentaEmpresa ? 'Nombre del evento o actividad' : 'Título de la celebración'}
          </label>
          <input
            type="text"
            className="input-control"
            placeholder={temaActual.placeholderTitulo}
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            required
          />
        </div>

        <div className="grid-cards" style={{ gap: '10px' }}>
          <div style={{ display: 'grid', gap: '4px' }}>
            <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>
              Dirección
            </label>
            <input
              type="text"
              className="input-control"
              placeholder="Ej. Av. Siempre Viva 123"
              value={direccion}
              onChange={(e) => setDireccion(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'grid', gap: '4px' }}>
            <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>
              {esCuentaEmpresa ? 'Sede, sala o recinto (opcional)' : 'Lugar o salón (opcional)'}
            </label>
            <input
              type="text"
              className="input-control"
              placeholder={
                esCuentaEmpresa
                  ? 'Ej. Auditorio central, hotel o sala'
                  : 'Ej. Quincho, parcela o salón'
              }
              value={lugar}
              onChange={(e) => setLugar(e.target.value)}
            />
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
            gap: '10px',
          }}
        >
          <div style={{ display: 'grid', gap: '4px' }}>
            <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>
              Fecha
            </label>
            <input
              type="date"
              className="input-control"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gap: '4px' }}>
            <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>
              Hora
            </label>
            <input
              type="time"
              className="input-control"
              value={hora}
              onChange={(e) => setHora(e.target.value)}
              required
            />
          </div>
        </div>

        {/* Módulos del evento */}
        <div
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            border: '1px solid var(--border-soft)',
            borderRadius: '16px',
            padding: '12px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
              flexWrap: 'wrap',
              marginBottom: '10px',
            }}
          >
            <span style={{ fontSize: '0.84rem', fontWeight: 800 }}>
              Módulos incluidos (Check-in QR siempre disponible):
            </span>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                className="btn"
                style={{ minHeight: '34px', padding: '0.25rem 0.65rem', fontSize: '0.76rem' }}
                onClick={() => setModulosSeleccionados(todasLasClaves)}
              >
                Todos
              </button>
              <button
                type="button"
                className="btn"
                style={{ minHeight: '34px', padding: '0.25rem 0.65rem', fontSize: '0.76rem' }}
                onClick={() => setModulosSeleccionados([])}
              >
                Ninguno
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {todasLasClaves.map((clave) => {
              const info = CATALOGO_MODULOS[clave];
              const activa = modulosSeleccionados.includes(clave);
              return (
                <button
                  key={clave}
                  type="button"
                  className={`btn ${activa ? 'btn-active' : ''}`}
                  style={{ minHeight: '38px', padding: '0.4rem 0.78rem', fontSize: '0.82rem' }}
                  onClick={() => toggleModulo(clave)}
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

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <button type="submit" className="btn btn-primary" disabled={guardando}>
            {guardando
              ? 'Creando...'
              : esCuentaEmpresa
                ? 'Crear evento empresarial'
                : 'Crear celebración'}
          </button>
          {exito && <span className="msg-ok">{exito}</span>}
          {error && <span className="msg-error">{error}</span>}
        </div>
      </form>

      {/* Ventana flotante compacta */}
      {modalTematicaAbierto && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setModalTematicaAbierto(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 70,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0.85rem',
          }}
        >
          <div
            className="card-panel fade-up"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '480px',
              width: '100%',
              padding: '1.15rem',
              borderRadius: '22px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '0.85rem',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 900 }}>
                  {esCuentaEmpresa ? '¿Qué tipo de evento organizarás?' : '¿Qué vas a celebrar hoy?'}
                </h3>
                <p className="text-muted" style={{ margin: '2px 0 0', fontSize: '0.76rem' }}>
                  Toca una opción para activar su configuración.
                </p>
              </div>
              <button
                type="button"
                className="btn"
                aria-label="Cerrar selector de temática"
                style={{ minHeight: '32px', padding: '0.2rem 0.6rem', fontSize: '0.82rem' }}
                onClick={() => setModalTematicaAbierto(false)}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: '8px',
              }}
            >
              {tiposOrdenados.map((tema) => {
                const seleccionada = tema.value === tipoEvento;
                return (
                  <button
                    key={tema.value}
                    type="button"
                    onClick={() => seleccionarTematica(tema.value)}
                    style={{
                      textAlign: 'center',
                      background: tema.bgSuave,
                      border: seleccionada
                        ? '2px solid var(--accent)'
                        : `1px solid ${tema.bordeTema}`,
                      borderRadius: '14px',
                      padding: '0.7rem 0.45rem',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '5px',
                      minHeight: '86px',
                      color: 'var(--text-main)',
                      transition: 'transform 0.16s ease, box-shadow 0.16s ease',
                    }}
                  >
                    <span style={{ fontSize: '1.5rem', lineHeight: 1 }}>{tema.emoji}</span>
                    <strong style={{ fontSize: '0.8rem', fontWeight: 800, lineHeight: 1.2 }}>
                      {tema.label}
                    </strong>
                    {seleccionada && (
                      <span
                        style={{
                          fontSize: '0.65rem',
                          fontWeight: 800,
                          padding: '1px 6px',
                          borderRadius: '999px',
                          backgroundColor: '#ffffff',
                          color: 'var(--accent-hover)',
                        }}
                      >
                        Activa
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}