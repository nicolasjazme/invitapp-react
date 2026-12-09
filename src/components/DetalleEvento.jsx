import { useEffect, useState } from 'react';
import {
  actualizarItemModulo,
  crearItemModulo,
  eliminarItemModulo,
  obtenerItemsModulo,
} from '../services/modulosService';
import { CATALOGO_MODULOS, obtenerModulosActivos } from '../utils/modulosEvento';

function obtenerSiguienteEstado(estadoActual) {
  const normalizado = String(estadoActual || 'pendiente').toLowerCase();
  if (normalizado === 'disponible') return 'reservado';
  if (normalizado === 'reservado') return 'disponible';
  if (normalizado === 'completado') return 'pendiente';
  return 'completado';
}

export function DetalleEvento({ evento, token, onVolver }) {
  const eventoId = evento?._id || evento?.id;
  const modulos = obtenerModulosActivos(evento).filter((m) => CATALOGO_MODULOS[m]);

  const [moduloActivo, setModuloActivo] = useState(modulos[0] || '');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Estado del formulario para crear un nuevo ítem (POST)
  const [nombre, setNombre] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [descripcion, setDescripcion] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [accionId, setAccionId] = useState('');
  const [mensajeExito, setMensajeExito] = useState('');
  const [errorForm, setErrorForm] = useState('');

  const cargarModuloActual = async (signalActivo = { current: true }) => {
    if (!eventoId || !moduloActivo || !token) return;
    const config = CATALOGO_MODULOS[moduloActivo];

    setLoading(true);
    setError('');
    try {
      const lista = await obtenerItemsModulo({
        eventoId,
        moduloEndpoint: config.endpoint,
        token,
      });
      if (signalActivo.current) setItems(lista);
    } catch (err) {
      if (signalActivo.current) {
        setItems([]);
        setError(err.message || `No se pudo cargar ${config.titulo}`);
      }
    } finally {
      if (signalActivo.current) setLoading(false);
    }
  };

  useEffect(() => {
    setModuloActivo(modulos[0] || '');
    setItems([]);
    setError('');
    setMensajeExito('');
    setErrorForm('');
  }, [eventoId]);

  useEffect(() => {
    const signalActivo = { current: true };
    setItems([]);
    setError('');
    setMensajeExito('');
    setErrorForm('');
    cargarModuloActual(signalActivo);

    return () => {
      signalActivo.current = false;
    };
  }, [eventoId, moduloActivo, token]);

  const handleCrearItem = async (e) => {
    e.preventDefault();
    if (!nombre.trim() || !moduloActivo) return;

    const config = CATALOGO_MODULOS[moduloActivo];
    const cantidadNum = Number(cantidad) || 1;

    const payload = {
      nombre: nombre.trim(),
      nombre_articulo: nombre.trim(),
      cantidad_requerida: cantidadNum,
      cantidad: cantidadNum,
      descripcion: descripcion.trim(),
    };

    setGuardando(true);
    setErrorForm('');
    setMensajeExito('');

    try {
      await crearItemModulo({
        eventoId,
        moduloEndpoint: config.endpoint,
        token,
        payload,
      });

      setNombre('');
      setCantidad('1');
      setDescripcion('');
      setMensajeExito('Elemento agregado correctamente.');
      await cargarModuloActual({ current: true });
    } catch (err) {
      setErrorForm(err.message || 'No se pudo guardar el elemento.');
    } finally {
      setGuardando(false);
    }
  };

  const handleCambiarEstado = async (item) => {
    const itemId = item?._id || item?.id;
    if (!itemId || !moduloActivo) return;

    const config = CATALOGO_MODULOS[moduloActivo];
    const nuevoEstado = obtenerSiguienteEstado(item.estado);

    setAccionId(itemId);
    setErrorForm('');
    setMensajeExito('');

    try {
      const respuesta = await actualizarItemModulo({
        eventoId,
        moduloEndpoint: config.endpoint,
        itemId,
        token,
        payload: { estado: nuevoEstado },
      });

      const actualizado =
        respuesta?.item ||
        respuesta?.insumo ||
        respuesta?.regalo ||
        respuesta?.data || { ...item, estado: nuevoEstado };

      setItems((prev) =>
        prev.map((actual) => ((actual._id || actual.id) === itemId ? actualizado : actual))
      );
      setMensajeExito(`Estado actualizado a "${actualizado.estado || nuevoEstado}".`);
    } catch (err) {
      setErrorForm(err.message || 'No se pudo actualizar el estado del elemento.');
    } finally {
      setAccionId('');
    }
  };

  const handleEliminarItem = async (item) => {
    const itemId = item?._id || item?.id;
    if (!itemId || !moduloActivo) return;

    const config = CATALOGO_MODULOS[moduloActivo];

    setAccionId(itemId);
    setErrorForm('');
    setMensajeExito('');

    try {
      await eliminarItemModulo({
        eventoId,
        moduloEndpoint: config.endpoint,
        itemId,
        token,
      });

      setItems((prev) => prev.filter((actual) => (actual._id || actual.id) !== itemId));
      setMensajeExito('Elemento eliminado correctamente.');
    } catch (err) {
      setErrorForm(err.message || 'No se pudo eliminar el elemento.');
    } finally {
      setAccionId('');
    }
  };

  if (!evento) return null;

  const configActual = CATALOGO_MODULOS[moduloActivo];

  return (
    <div style={{ marginTop: '1.5rem', padding: '1.25rem', border: '1px solid #cbd5e1', borderRadius: '12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <div>
          <h2 style={{ margin: 0 }}>
            {evento.titulo || evento.mensajeBienvenida || evento.lugar || 'Celebración'}
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#475569' }}>
            Tipo: <strong>{evento.tipo_evento || 'personalizado'}</strong> · Slug: <code>{evento.slug || '-'}</code>
          </p>
        </div>
        <button onClick={onVolver}>← Volver a mis eventos</button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '1rem' }}>
        {modulos.map((clave) => {
          const info = CATALOGO_MODULOS[clave];
          const seleccionado = moduloActivo === clave;
          return (
            <button
              key={clave}
              onClick={() => setModuloActivo(clave)}
              style={{
                fontWeight: seleccionado ? 'bold' : 'normal',
                outline: seleccionado ? '2px solid #4f46e5' : 'none',
              }}
            >
              {info.emoji} {info.titulo}
            </button>
          );
        })}
      </div>

      {configActual && (
        <form
          onSubmit={handleCrearItem}
          style={{
            marginTop: '1.25rem',
            padding: '1rem',
            backgroundColor: '#f8fafc',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
            display: 'grid',
            gap: '10px',
          }}
        >
          <strong>Agregar a {configActual.titulo}</strong>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <input
              type="text"
              placeholder="Nombre (ej. Carbón, Mamadera...)"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
              style={{ flex: '2 1 200px', padding: '8px' }}
            />
            <input
              type="number"
              min="1"
              placeholder="Cant."
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              style={{ width: '90px', padding: '8px' }}
            />
          </div>

          <input
            type="text"
            placeholder="Descripción o detalle (opcional)"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            style={{ padding: '8px' }}
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <button type="submit" disabled={guardando}>
              {guardando ? 'Guardando...' : 'Guardar elemento'}
            </button>
            {mensajeExito && <span style={{ color: '#15803d', fontSize: '14px' }}>{mensajeExito}</span>}
            {errorForm && <span style={{ color: 'crimson', fontSize: '14px' }}>{errorForm}</span>}
          </div>
        </form>
      )}

      <div style={{ marginTop: '1.25rem' }}>
        {!moduloActivo && <p>Este evento aún no tiene módulos configurados.</p>}
        {loading && <p>Cargando elementos del módulo...</p>}
        {error && <p style={{ color: 'crimson' }}>{error}</p>}

        {!loading && !error && moduloActivo && items.length === 0 && (
          <p style={{ color: '#64748b' }}>No hay registros en este módulo todavía.</p>
        )}

        {!loading && !error && items.length > 0 && (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '8px' }}>
            {items.map((item, idx) => {
              const itemId = item._id || item.id || idx;
              const ocupado = accionId === itemId;
              const estadoActual = item.estado || 'pendiente';
              const siguienteEstado = obtenerSiguienteEstado(estadoActual);

              return (
                <li
                  key={itemId}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '10px 12px',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <strong>{item.nombre || item.nombre_articulo || item.titulo || `Ítem #${idx + 1}`}</strong>
                    {item.cantidad_requerida ? ` (Cant: ${item.cantidad_requerida})` : ''}
                    {' — '}
                    <span>Estado: <strong>{estadoActual}</strong></span>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => handleCambiarEstado(item)}
                    >
                      {ocupado ? 'Procesando...' : `Marcar ${siguienteEstado}`}
                    </button>
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => handleEliminarItem(item)}
                      style={{ color: 'crimson' }}
                    >
                      Eliminar
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}