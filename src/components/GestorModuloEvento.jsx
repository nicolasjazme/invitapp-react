import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import {
    actualizarItemModulo,
    crearItemModulo,
    eliminarItemModulo,
    obtenerItemsModulo,
} from '../services/modulosService';
import { CATALOGO_MODULOS } from '../utils/modulosEvento';

const formatoDinero = (monto) =>
  new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  }).format(Number(monto) || 0);

function obtenerSiguienteEstado(estadoActual) {
  const normalizado = String(estadoActual || 'pendiente').toLowerCase();
  if (normalizado === 'disponible') return 'reservado';
  if (normalizado === 'reservado') return 'disponible';
  if (normalizado === 'completado') return 'pendiente';
  return 'completado';
}

export function GestorModuloEvento({ eventoId, moduloClave, token, invitadosConfirmados = [] }) {
  const config = CATALOGO_MODULOS[moduloClave];

  // Estado general de ítems
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [ocupadoId, setOcupadoId] = useState('');
  const [guardando, setGuardando] = useState(false);

  // Campos comunes / genéricos
  const [nombre, setNombre] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [descripcion, setDescripcion] = useState('');

  // Campos específicos Menú
  const [categoriaMenu, setCategoriaMenu] = useState('Tradicional');

  // Campos específicos Itinerario
  const [horaHito, setHoraHito] = useState('19:00');

  // Campos específicos Avisos
  const [prioridadAviso, setPrioridadAviso] = useState('normal');

  // Campos específicos Galería
  const [urlImagen, setUrlImagen] = useState('');

  // Campos específicos Mesas
  const [limiteSillas, setLimiteSillas] = useState('8');
  const [mesaDestinoPorInvitado, setMesaDestinoPorInvitado] = useState({});

  // Campos específicos La Vaca / Cuotas
  const [configVaca, setConfigVaca] = useState(null);
  const [montoPersona, setMontoPersona] = useState('');
  const [titularBanco, setTitularBanco] = useState('');
  const [rutBanco, setRutBanco] = useState('');
  const [bancoNombre, setBancoNombre] = useState('');
  const [tipoCuenta, setTipoCuenta] = useState('Cuenta Vista / RUT');
  const [numeroCuenta, setNumeroCuenta] = useState('');
  const [guardandoVaca, setGuardandoVaca] = useState(false);

  const esCuotas = moduloClave === 'cuotas' || moduloClave === 'cuota';
  const esMenu = moduloClave === 'menu';
  const esItinerario = moduloClave === 'itinerario';
  const esAvisos = moduloClave === 'avisos';
  const esMusica = moduloClave === 'musica';
  const esGaleria = moduloClave === 'galeria';
  const esMesas = moduloClave === 'mesas';
  const esInsumos = moduloClave === 'insumos';

  const cargarModulo = async () => {
    if (!eventoId || !moduloClave || !token || !config) return;
    setLoading(true);
    setError('');
    try {
      if (esCuotas) {
        const [cfgRes, pagosRes] = await Promise.allSettled([
          apiRequest(`/api/eventos/${eventoId}/cuotas/config`, { method: 'GET', token }),
          apiRequest(`/api/eventos/${eventoId}/cuotas`, { method: 'GET', token }),
        ]);

        if (cfgRes.status === 'fulfilled' && cfgRes.value) {
          const cfg = cfgRes.value?.config || cfgRes.value;
          setConfigVaca(cfg);
          setMontoPersona(cfg?.monto_persona ?? '');
          setTitularBanco(cfg?.titular || '');
          setRutBanco(cfg?.rut || '');
          setBancoNombre(cfg?.banco || '');
          setTipoCuenta(cfg?.tipo_cuenta || 'Cuenta Vista / RUT');
          setNumeroCuenta(cfg?.numero_cuenta || '');
        }

        if (pagosRes.status === 'fulfilled') {
          const pagosData = pagosRes.value;
          const listaPagos = Array.isArray(pagosData)
            ? pagosData
            : pagosData?.cuotas || pagosData?.pagos || [];
          setItems(listaPagos);
        } else {
          setItems([]);
        }
      } else {
        const lista = await obtenerItemsModulo({
          eventoId,
          moduloEndpoint: config.endpoint,
          token,
        });
        setItems(Array.isArray(lista) ? lista : []);
      }
    } catch (err) {
      setItems([]);
      setError(err.message || `No se pudo cargar ${config.titulo}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setItems([]);
    setError('');
    setMensaje('');
    setNombre('');
    setCantidad('1');
    setDescripcion('');
    setUrlImagen('');
    setLimiteSillas('8');
    cargarModulo();
  }, [eventoId, moduloClave, token]);

  if (!config || !moduloClave) return null;

  const handleGuardarConfigVaca = async (e) => {
    e.preventDefault();
    setGuardandoVaca(true);
    setError('');
    setMensaje('');
    try {
      const payload = {
        monto_persona: Number(montoPersona) || 0,
        titular: titularBanco.trim(),
        rut: rutBanco.trim(),
        banco: bancoNombre.trim(),
        tipo_cuenta: tipoCuenta,
        numero_cuenta: numeroCuenta.trim(),
      };
      await apiRequest(`/api/eventos/${eventoId}/cuotas/config`, {
        method: 'POST',
        token,
        body: payload,
      });
      setConfigVaca(payload);
      setMensaje('Datos de La Vaca guardados correctamente.');
    } catch (err) {
      setError(err.message || 'No se pudo guardar la configuración de La Vaca.');
    } finally {
      setGuardandoVaca(false);
    }
  };

  const handleAprobarPago = async (pagoId) => {
    setOcupadoId(pagoId);
    setError('');
    setMensaje('');
    try {
      await apiRequest(`/api/eventos/${eventoId}/cuotas/${pagoId}/aprobar`, {
        method: 'PUT',
        token,
      });
      setMensaje('Aporte aprobado.');
      await cargarModulo();
    } catch (err) {
      setError(err.message || 'No se pudo aprobar el pago.');
    } finally {
      setOcupadoId('');
    }
  };

  const handleAprobarCancion = async (cancionId) => {
    setOcupadoId(cancionId);
    setError('');
    setMensaje('');
    try {
      await apiRequest(`/api/eventos/${eventoId}/musica/${cancionId}/aprobar`, {
        method: 'PUT',
        token,
      });
      setMensaje('Canción añadida al setlist.');
      await cargarModulo();
    } catch (err) {
      setError(err.message || 'No se pudo aprobar la canción.');
    } finally {
      setOcupadoId('');
    }
  };

  const handleUbicarEnMesa = async (invitadoId) => {
    const mesaId = mesaDestinoPorInvitado[invitadoId];
    if (!mesaId) return;
    setOcupadoId(invitadoId);
    setError('');
    setMensaje('');
    try {
      await apiRequest(`/api/eventos/${eventoId}/mesas/asignar`, {
        method: 'PUT',
        token,
        body: { mesa_id: mesaId, invitado_id: invitadoId },
      });
      setMensaje('Invitado ubicado en la mesa.');
      await cargarModulo();
    } catch (err) {
      setError(err.message || 'No se pudo asignar el invitado a la mesa.');
    } finally {
      setOcupadoId('');
    }
  };

  const handleRemoverDeMesa = async (mesaId, invitadoId) => {
    setOcupadoId(`${mesaId}-${invitadoId}`);
    setError('');
    setMensaje('');
    try {
      await apiRequest(`/api/eventos/${eventoId}/mesas/remover`, {
        method: 'PUT',
        token,
        body: { mesa_id: mesaId, invitado_id: invitadoId },
      });
      setMensaje('Invitado removido de la mesa.');
      await cargarModulo();
    } catch (err) {
      setError(err.message || 'No se pudo remover de la mesa.');
    } finally {
      setOcupadoId('');
    }
  };

  const handleCrear = async (e) => {
    e.preventDefault();
    if (!nombre.trim() && !esGaleria) return;
    if (esGaleria && !urlImagen.trim()) return;

    const cantNum = Number(cantidad) || 1;
    let payload = {
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
    };

    if (esMenu) {
      payload = {
        titulo: nombre.trim(),
        nombre: nombre.trim(),
        categoria: categoriaMenu,
        descripcion: descripcion.trim(),
      };
    } else if (esItinerario) {
      payload = {
        titulo: nombre.trim(),
        nombre: nombre.trim(),
        hora: horaHito,
        descripcion: descripcion.trim(),
      };
    } else if (esAvisos) {
      payload = {
        titulo: nombre.trim(),
        prioridad: prioridadAviso,
        contenido: descripcion.trim(),
        descripcion: descripcion.trim(),
      };
    } else if (esGaleria) {
      payload = {
        url_imagen: urlImagen.trim(),
        url: urlImagen.trim(),
        pie_foto: descripcion.trim() || nombre.trim(),
      };
    } else if (esMesas) {
      payload = {
        nombre: nombre.trim(),
        limite_sillas: Number(limiteSillas) || 8,
      };
    } else if (esInsumos) {
      payload = {
        nombre: nombre.trim(),
        articulo: nombre.trim(),
        cantidad: descripcion.trim() || String(cantNum),
        cantidad_requerida: cantNum,
      };
    } else {
      payload = {
        nombre: nombre.trim(),
        cantidad_requerida: cantNum,
        cantidad: cantNum,
        descripcion: descripcion.trim(),
      };
    }

    setGuardando(true);
    setError('');
    setMensaje('');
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
      setUrlImagen('');
      setLimiteSillas('8');
      setMensaje('Guardado correctamente.');
      await cargarModulo();
    } catch (err) {
      setError(err.message || 'No se pudo guardar el registro.');
    } finally {
      setGuardando(false);
    }
  };

  const handleCicloEstado = async (item) => {
    const id = item?._id || item?.id;
    if (!id) return;
    const siguiente = obtenerSiguienteEstado(item.estado);
    setOcupadoId(id);
    setError('');
    setMensaje('');
    try {
      await actualizarItemModulo({
        eventoId,
        moduloEndpoint: config.endpoint,
        itemId: id,
        token,
        payload: { estado: siguiente },
      });
      setMensaje(`Estado actualizado a "${siguiente}".`);
      await cargarModulo();
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el estado.');
    } finally {
      setOcupadoId('');
    }
  };

  const handleEliminar = async (id) => {
    if (!id) return;
    setOcupadoId(id);
    setError('');
    setMensaje('');
    try {
      await eliminarItemModulo({
        eventoId,
        moduloEndpoint: config.endpoint,
        itemId: id,
        token,
      });
      setItems((prev) => prev.filter((x) => (x._id || x.id) !== id));
      setMensaje('Eliminado correctamente.');
    } catch (err) {
      setError(err.message || 'No se pudo eliminar.');
    } finally {
      setOcupadoId('');
    }
  };

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      {/* 1. LA VACA / CUOTAS */}
      {esCuotas && (
        <>
          <div className="grid-cards">
            <div className="card-subtle">
              <span className="text-muted" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                CUOTA POR PERSONA
              </span>
              <div style={{ fontSize: '1.35rem', fontWeight: 900, marginTop: '4px' }}>
                {formatoDinero(configVaca?.monto_persona)}
              </div>
            </div>
            <div className="card-subtle">
              <span className="text-muted" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                TOTAL RECAUDADO
              </span>
              <div style={{ fontSize: '1.35rem', fontWeight: 900, marginTop: '4px', color: '#15803d' }}>
                {formatoDinero(
                  items
                    .filter((p) => p.estado === 'aprobado')
                    .reduce((acc, p) => acc + (Number(p.monto) || 0), 0)
                )}
              </div>
            </div>
          </div>

          <form onSubmit={handleGuardarConfigVaca} className="card-subtle" style={{ display: 'grid', gap: '10px' }}>
            <strong>🏦 Configurar datos bancarios de La Vaca</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <input
                type="number"
                className="input-control"
                placeholder="Cuota por persona ($)"
                value={montoPersona}
                onChange={(e) => setMontoPersona(e.target.value)}
                required
                style={{ flex: '1 1 150px' }}
              />
              <input
                type="text"
                className="input-control"
                placeholder="Titular de la cuenta"
                value={titularBanco}
                onChange={(e) => setTitularBanco(e.target.value)}
                required
                style={{ flex: '2 1 200px' }}
              />
              <input
                type="text"
                className="input-control"
                placeholder="RUT"
                value={rutBanco}
                onChange={(e) => setRutBanco(e.target.value)}
                required
                style={{ flex: '1 1 140px' }}
              />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <input
                type="text"
                className="input-control"
                placeholder="Banco (ej. Banco Estado, Santander)"
                value={bancoNombre}
                onChange={(e) => setBancoNombre(e.target.value)}
                required
                style={{ flex: '1 1 160px' }}
              />
              <select
                className="input-control"
                value={tipoCuenta}
                onChange={(e) => setTipoCuenta(e.target.value)}
                style={{ flex: '1 1 160px' }}
              >
                <option value="Cuenta Vista / RUT">Cuenta Vista / RUT</option>
                <option value="Cuenta Corriente">Cuenta Corriente</option>
                <option value="Cuenta de Ahorro">Cuenta de Ahorro</option>
              </select>
              <input
                type="text"
                className="input-control"
                placeholder="Número de cuenta"
                value={numeroCuenta}
                onChange={(e) => setNumeroCuenta(e.target.value)}
                required
                style={{ flex: '1 1 150px' }}
              />
            </div>
            <div>
              <button type="submit" className="btn btn-primary" disabled={guardandoVaca}>
                {guardandoVaca ? 'Guardando...' : 'Guardar datos bancarios'}
              </button>
            </div>
          </form>
        </>
      )}

      {/* 2. FORMULARIO ESPECÍFICO POR MÓDULO (excepto cuotas y música) */}
      {!esCuotas && !esMusica && (
        <form onSubmit={handleCrear} className="card-subtle" style={{ display: 'grid', gap: '10px' }}>
          <strong>
            {config.emoji} {esMesas ? 'Crear nueva mesa' : esGaleria ? 'Agregar foto al muro' : `Agregar a ${config.titulo}`}
          </strong>

          {esGaleria ? (
            <>
              <input
                type="url"
                className="input-control"
                placeholder="URL de la imagen (https://...)"
                value={urlImagen}
                onChange={(e) => setUrlImagen(e.target.value)}
                required
              />
              <input
                type="text"
                className="input-control"
                placeholder="Pie de foto o comentario (opcional)"
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
              />
            </>
          ) : (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <input
                  type="text"
                  className="input-control"
                  placeholder={
                    esMenu
                      ? 'Nombre del platillo (ej. Lomo liso, Risotto)'
                      : esItinerario
                        ? 'Actividad (ej. Recepción, Brindis, Pastel)'
                        : esAvisos
                          ? 'Título del anuncio'
                          : esMesas
                            ? 'Nombre de la mesa (ej. Mesa Principal)'
                            : esInsumos
                              ? 'Artículo (ej. Carbón, Hielo, Bebidas)'
                              : 'Nombre del elemento'
                  }
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  required
                  style={{ flex: '2 1 200px' }}
                />

                {esMenu && (
                  <select
                    className="input-control"
                    value={categoriaMenu}
                    onChange={(e) => setCategoriaMenu(e.target.value)}
                    style={{ flex: '1 1 160px' }}
                  >
                    <option value="Tradicional">Tradicional</option>
                    <option value="Vegano/Vegetariano">Vegano / Vegetariano</option>
                    <option value="Infantil">Menú Infantil</option>
                    <option value="Celíaco/Especial">Sin Gluten / Celíaco</option>
                  </select>
                )}

                {esItinerario && (
                  <input
                    type="time"
                    className="input-control"
                    value={horaHito}
                    onChange={(e) => setHoraHito(e.target.value)}
                    required
                    style={{ width: '130px' }}
                  />
                )}

                {esAvisos && (
                  <select
                    className="input-control"
                    value={prioridadAviso}
                    onChange={(e) => setPrioridadAviso(e.target.value)}
                    style={{ flex: '1 1 150px' }}
                  >
                    <option value="normal">📌 Normal</option>
                    <option value="urgente">🚨 Urgente</option>
                  </select>
                )}

                {esMesas && (
                  <input
                    type="number"
                    className="input-control"
                    min="1"
                    max="30"
                    placeholder="Sillas"
                    value={limiteSillas}
                    onChange={(e) => setLimiteSillas(e.target.value)}
                    style={{ width: '110px' }}
                  />
                )}

                {!esMenu && !esItinerario && !esAvisos && !esMesas && (
                  <input
                    type={esInsumos ? 'text' : 'number'}
                    className="input-control"
                    min={esInsumos ? undefined : '1'}
                    placeholder={esInsumos ? 'Cantidad (ej. 2 bolsas)' : 'Cant.'}
                    value={cantidad}
                    onChange={(e) => setCantidad(e.target.value)}
                    style={{ width: esInsumos ? '160px' : '100px' }}
                  />
                )}
              </div>

              {!esMesas && (
                <input
                  type="text"
                  className="input-control"
                  placeholder={
                    esAvisos
                      ? 'Mensaje o detalle del anuncio'
                      : esMenu
                        ? 'Ingredientes o acompañamiento'
                        : 'Descripción o detalle (opcional)'
                  }
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                />
              )}
            </>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <button type="submit" className="btn btn-primary" disabled={guardando}>
              {guardando ? 'Guardando...' : esMesas ? 'Crear mesa' : 'Guardar elemento'}
            </button>
          </div>
        </form>
      )}

      {mensaje && <p className="msg-ok" style={{ margin: 0 }}>{mensaje}</p>}
      {error && <p className="msg-error" style={{ margin: 0 }}>{error}</p>}
      {loading && <p className="text-muted">Cargando {config.titulo}...</p>}

      {/* 3. LISTADO / VISTA ESPECÍFICA DE CADA MÓDULO */}
      {!loading && items.length === 0 && !esMesas && (
        <p className="text-muted">No hay registros en {config.titulo} todavía.</p>
      )}

      {/* VISTA MESAS */}
      {!loading && esMesas && (
        <div className="grid-cards">
          <div style={{ display: 'grid', gap: '10px' }}>
            {items.length === 0 ? (
              <p className="text-muted">No has creado mesas todavía.</p>
            ) : (
              items.map((mesa) => {
                const mesaId = mesa._id || mesa.id;
                const asignados = mesa.invitados || [];
                const cap = mesa.limite_sillas || 8;
                return (
                  <div key={mesaId} className="card-subtle">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <strong>🪑 {mesa.nombre}</strong>
                      <span className="badge badge-neutral">
                        {asignados.length}/{cap} sillas
                      </span>
                    </div>
                    <div style={{ display: 'grid', gap: '6px', marginTop: '10px' }}>
                      {asignados.length === 0 ? (
                        <span className="text-muted" style={{ fontSize: '0.82rem' }}>Mesa vacía</span>
                      ) : (
                        asignados.map((inv) => {
                          const invId = inv._id || inv.id;
                          return (
                            <div
                              key={invId}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                backgroundColor: '#ffffff',
                                padding: '6px 10px',
                                borderRadius: '8px',
                                border: '1px solid var(--border-soft)',
                                fontSize: '0.84rem',
                              }}
                            >
                              <span>👤 {inv.nombre}</span>
                              <button
                                type="button"
                                className="btn btn-danger"
                                style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}
                                disabled={ocupadoId === `${mesaId}-${invId}`}
                                onClick={() => handleRemoverDeMesa(mesaId, invId)}
                              >
                                Quitar
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                    <div style={{ marginTop: '10px', textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn btn-danger"
                        style={{ padding: '0.35rem 0.7rem', fontSize: '0.78rem' }}
                        disabled={ocupadoId === mesaId}
                        onClick={() => handleEliminar(mesaId)}
                      >
                        Desarmar mesa
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="card-subtle">
            <strong style={{ display: 'block', marginBottom: '8px' }}>👥 Ubicar invitados confirmados</strong>
            {invitadosConfirmados.length === 0 ? (
              <p className="text-muted" style={{ fontSize: '0.84rem' }}>
                No hay invitados confirmados para ubicar.
              </p>
            ) : (
              <div style={{ display: 'grid', gap: '8px' }}>
                {invitadosConfirmados.map((inv, idx) => {
                  const invId = inv._id || inv.id || idx;
                  return (
                    <div
                      key={invId}
                      style={{
                        backgroundColor: '#ffffff',
                        padding: '8px 10px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-soft)',
                        display: 'grid',
                        gap: '6px',
                      }}
                    >
                      <strong style={{ fontSize: '0.86rem' }}>👤 {inv.nombre || inv.correo}</strong>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <select
                          className="input-control"
                          value={mesaDestinoPorInvitado[invId] || ''}
                          onChange={(e) =>
                            setMesaDestinoPorInvitado((prev) => ({ ...prev, [invId]: e.target.value }))
                          }
                          style={{ padding: '0.4rem 0.6rem', fontSize: '0.82rem' }}
                        >
                          <option value="">Elegir mesa...</option>
                          {items.map((m) => {
                            const mId = m._id || m.id;
                            return (
                              <option key={mId} value={mId}>
                                {m.nombre}
                              </option>
                            );
                          })}
                        </select>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                          disabled={!mesaDestinoPorInvitado[invId] || ocupadoId === invId}
                          onClick={() => handleUbicarEnMesa(invId)}
                        >
                          Ubicar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* VISTA GALERÍA */}
      {!loading && esGaleria && items.length > 0 && (
        <div className="grid-cards">
          {items.map((foto, idx) => {
            const id = foto._id || foto.id || idx;
            const src = foto.url_imagen || foto.url || '';
            return (
              <article key={id} className="card-subtle" style={{ display: 'grid', gap: '8px' }}>
                {src && (
                  <img
                    src={src}
                    alt={foto.pie_foto || 'Recuerdo'}
                    style={{
                      width: '100%',
                      height: '150px',
                      objectFit: 'cover',
                      borderRadius: '10px',
                    }}
                  />
                )}
                <div style={{ fontSize: '0.86rem', fontWeight: 700 }}>
                  {foto.pie_foto || 'Recuerdo del evento'}
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn btn-danger"
                    style={{ padding: '0.35rem 0.7rem', fontSize: '0.78rem' }}
                    disabled={ocupadoId === id}
                    onClick={() => handleEliminar(id)}
                  >
                    Eliminar
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* DEMÁS MÓDULOS (Cuotas, Menú, Itinerario, Avisos, Música, Regalos, Insumos) */}
      {!loading && !esMesas && !esGaleria && items.length > 0 && (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '8px' }}>
          {items.map((item, idx) => {
            const id = item._id || item.id || idx;
            const ocupado = ocupadoId === id;
            const estadoActual = item.estado || 'pendiente';

            return (
              <li
                key={id}
                className="card-subtle"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  {esItinerario && item.hora && (
                    <span className="badge badge-neutral" style={{ marginRight: '8px' }}>
                      🕒 {String(item.hora).slice(0, 5)}
                    </span>
                  )}
                  {esAvisos && (
                    <span
                      className={
                        item.prioridad === 'urgente' ? 'badge badge-danger' : 'badge badge-neutral'
                      }
                      style={{ marginRight: '8px' }}
                    >
                      {item.prioridad === 'urgente' ? '🚨 Urgente' : '📌 Normal'}
                    </span>
                  )}
                  <strong>
                    {item.titulo ||
                      item.titulo_cancion ||
                      item.nombre_invitado ||
                      item.nombre ||
                      item.nombre_articulo ||
                      item.articulo ||
                      `Registro #${idx + 1}`}
                  </strong>
                  {esMenu && item.categoria ? ` · ${item.categoria}` : ''}
                  {esCuotas && item.monto ? ` · ${formatoDinero(item.monto)}` : ''}
                  {!esCuotas && !esMenu && item.cantidad ? ` (Cant: ${item.cantidad})` : ''}
                  {!esCuotas && !esMenu && !item.cantidad && item.cantidad_requerida
                    ? ` (Cant: ${item.cantidad_requerida})`
                    : ''}
                  {(item.descripcion || item.contenido) && (
                    <p className="text-muted" style={{ margin: '4px 0 0 0', fontSize: '0.84rem' }}>
                      {item.descripcion || item.contenido}
                    </p>
                  )}
                  {' '}
                  <span
                    className={
                      estadoActual === 'aprobado' || estadoActual === 'confirmado'
                        ? 'badge badge-success'
                        : 'badge badge-warning'
                    }
                  >
                    {estadoActual}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {esCuotas && estadoActual !== 'aprobado' && (
                    <button
                      type="button"
                      className="btn btn-success"
                      style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                      disabled={ocupado}
                      onClick={() => handleAprobarPago(id)}
                    >
                      Aprobar pago
                    </button>
                  )}
                  {esMusica && estadoActual !== 'aprobado' && (
                    <button
                      type="button"
                      className="btn btn-success"
                      style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                      disabled={ocupado}
                      onClick={() => handleAprobarCancion(id)}
                    >
                      Aprobar canción
                    </button>
                  )}
                  {!esCuotas && !esMusica && !esAvisos && !esItinerario && (
                    <button
                      type="button"
                      className="btn"
                      style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                      disabled={ocupado}
                      onClick={() => handleCicloEstado(item)}
                    >
                      Cambiar estado
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-danger"
                    style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                    disabled={ocupado}
                    onClick={() => handleEliminar(id)}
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
  );
}