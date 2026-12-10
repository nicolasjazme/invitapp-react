import { useState } from 'react';
import { crearEvento } from '../services/eventosService';
import { CATALOGO_MODULOS, obtenerModulosActivos } from '../utils/modulosEvento';

const TIPOS_EVENTO = [
  { value: 'asado', label: 'Asado' },
  { value: 'cumpleanos', label: 'Cumpleaños' },
  { value: 'matrimonio', label: 'Matrimonio' },
  { value: 'babyshower', label: 'Baby Shower' },
  { value: 'fiesta', label: 'Fiesta' },
  { value: 'personalizado', label: 'Personalizado' },
];

const MODULOS_NO_PERMITIDOS_EN_ENUM = new Set(['asistencia', 'incidencias']);

export function CrearEvento({ token, onEventoCreado }) {
  const [tipoEvento, setTipoEvento] = useState('asado');
  const [titulo, setTitulo] = useState('');
  const [direccion, setDireccion] = useState('');
  const [lugar, setLugar] = useState('');
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('18:00');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!titulo.trim() || !direccion.trim() || !hora.trim()) return;

    const modulosFiltrados = obtenerModulosActivos({ tipo_evento: tipoEvento }).filter(
      (modulo) => !MODULOS_NO_PERMITIDOS_EN_ENUM.has(modulo)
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
      ...(modulosFiltrados.length > 0 ? { modulos_activos: modulosFiltrados } : {}),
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

  const modulosPreview = obtenerModulosActivos({ tipo_evento: tipoEvento }).filter(
    (m) => CATALOGO_MODULOS[m] && !MODULOS_NO_PERMITIDOS_EN_ENUM.has(m)
  );

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        marginBottom: '1.5rem',
        padding: '1.15rem',
        border: '1px solid #cbd5e1',
        borderRadius: '10px',
        backgroundColor: '#f8fafc',
        display: 'grid',
        gap: '10px',
      }}
    >
      <h3 style={{ margin: 0 }}>Nueva celebración</h3>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        <select
          value={tipoEvento}
          onChange={(e) => setTipoEvento(e.target.value)}
          style={{ padding: '8px', flex: '1 1 160px' }}
        >
          {TIPOS_EVENTO.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Nombre o título (ej. Cita)"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          required
          style={{ padding: '8px', flex: '2 1 220px' }}
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        <input
          type="text"
          placeholder="Dirección (ej. Av. Siempre Viva 123)"
          value={direccion}
          onChange={(e) => setDireccion(e.target.value)}
          required
          style={{ padding: '8px', flex: '2 1 220px' }}
        />
        <input
          type="text"
          placeholder="Lugar o salón (opcional)"
          value={lugar}
          onChange={(e) => setLugar(e.target.value)}
          style={{ padding: '8px', flex: '1 1 160px' }}
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        <input
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          style={{ padding: '8px', flex: '1 1 150px' }}
        />
        <input
          type="time"
          value={hora}
          onChange={(e) => setHora(e.target.value)}
          required
          style={{ padding: '8px', flex: '1 1 130px' }}
        />
      </div>

      {modulosPreview.length > 0 && (
        <small style={{ color: '#475569' }}>
          Módulos incluidos:{' '}
          {modulosPreview.map((m) => `${CATALOGO_MODULOS[m].emoji} ${CATALOGO_MODULOS[m].titulo}`).join(', ')}
        </small>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <button type="submit" disabled={guardando}>
          {guardando ? 'Creando...' : 'Crear celebración'}
        </button>
        {exito && <span style={{ color: '#15803d', fontSize: '14px' }}>{exito}</span>}
        {error && <span style={{ color: 'crimson', fontSize: '14px' }}>{error}</span>}
      </div>
    </form>
  );
}