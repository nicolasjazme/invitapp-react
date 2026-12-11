import { useEffect, useState } from 'react';
import { crearEvento } from '../services/eventosService';
import { CATALOGO_MODULOS, obtenerModulosActivos } from '../utils/modulosEvento';

const TIPOS_EVENTO = [
  { value: 'asado', label: '🥩 Asado' },
  { value: 'cumpleanos', label: '🎂 Cumpleaños' },
  { value: 'matrimonio', label: '💍 Matrimonio' },
  { value: 'babyshower', label: '🍼 Baby Shower' },
  { value: 'fiesta', label: '🎉 Fiesta' },
  { value: 'personalizado', label: '✨ Personalizado' },
];

const MODULOS_NO_PERMITIDOS_EN_ENUM = new Set(['asistencia', 'incidencias', 'checkin', 'check_in']);

function obtenerSugeridosPorTipo(tipo) {
  return obtenerModulosActivos({ tipo_evento: tipo }).filter(
    (m) => CATALOGO_MODULOS[m] && !MODULOS_NO_PERMITIDOS_EN_ENUM.has(m)
  );
}

export function CrearEvento({ token, onEventoCreado }) {
  const [tipoEvento, setTipoEvento] = useState('asado');
  const [titulo, setTitulo] = useState('');
  const [direccion, setDireccion] = useState('');
  const [lugar, setLugar] = useState('');
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('18:00');
  const [modulosSeleccionados, setModulosSeleccionados] = useState(() =>
    obtenerSugeridosPorTipo('asado')
  );
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  const todasLasClaves = Object.keys(CATALOGO_MODULOS).filter(
    (m) => !MODULOS_NO_PERMITIDOS_EN_ENUM.has(m)
  );

  useEffect(() => {
    setModulosSeleccionados(obtenerSugeridosPorTipo(tipoEvento));
  }, [tipoEvento]);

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
      setExito('¡Celebración creada correctamente!');

      if (typeof onEventoCreado === 'function') {
        onEventoCreado(eventoNuevo);
      }
    } catch (err) {
      setError(err.message || 'No se pudo crear la celebración.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="card-subtle fade-up"
      style={{
        marginBottom: '1.5rem',
        display: 'grid',
        gap: '14px',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: '1.12rem' }}>✨ Nueva celebración</h3>
          <p className="text-muted" style={{ margin: '2px 0 0 0', fontSize: '0.82rem' }}>
            Elige los datos principales y qué módulos quieres activar (el Check-in QR siempre viene incluido).
          </p>
        </div>
        <span className="badge badge-neutral">{modulosSeleccionados.length} módulos elegidos</span>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
        <select
          className="input-control"
          value={tipoEvento}
          onChange={(e) => setTipoEvento(e.target.value)}
          style={{ flex: '1 1 170px' }}
        >
          {TIPOS_EVENTO.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>

        <input
          type="text"
          className="input-control"
          placeholder="Nombre o título (ej. Asado con amigos)"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          required
          style={{ flex: '2 1 220px' }}
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
        <input
          type="text"
          className="input-control"
          placeholder="Dirección (ej. Av. Siempre Viva 123)"
          value={direccion}
          onChange={(e) => setDireccion(e.target.value)}
          required
          style={{ flex: '2 1 220px' }}
        />
        <input
          type="text"
          className="input-control"
          placeholder="Lugar o salón (opcional)"
          value={lugar}
          onChange={(e) => setLugar(e.target.value)}
          style={{ flex: '1 1 160px' }}
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
        <input
          type="date"
          className="input-control"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          style={{ flex: '1 1 150px' }}
        />
        <input
          type="time"
          className="input-control"
          value={hora}
          onChange={(e) => setHora(e.target.value)}
          required
          style={{ flex: '1 1 130px' }}
        />
      </div>

      <div
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid var(--border-soft)',
          borderRadius: '14px',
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
            marginBottom: '8px',
          }}
        >
          <span style={{ fontSize: '0.84rem', fontWeight: 800 }}>
            🎛️ Elige los módulos de tu celebración:
          </span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className="btn"
              style={{ padding: '0.32rem 0.65rem', fontSize: '0.76rem' }}
              onClick={() => setModulosSeleccionados(todasLasClaves)}
            >
              Todos
            </button>
            <button
              type="button"
              className="btn"
              style={{ padding: '0.32rem 0.65rem', fontSize: '0.76rem' }}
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
                style={{ padding: '0.45rem 0.8rem', fontSize: '0.82rem' }}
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
          {guardando ? 'Creando...' : 'Crear celebración'}
        </button>
        {exito && <span className="msg-ok">{exito}</span>}
        {error && <span className="msg-error">{error}</span>}
      </div>
    </form>
  );
}