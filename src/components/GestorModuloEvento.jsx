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

  // Menú
  const [opcionesPlatos, setOpcionesPlatos] = useState([]);
  const [nuevoPlato, setNuevoPlato] = useState('');
  const [guardandoMenu, setGuardandoMenu] = useState(false);
  const [nombreInvitadoMenu, setNombreInvitadoMenu] = useState('');
  const [opcionElegidaMenu, setOpcionElegidaMenu] = useState('');
  const [alergiasMenu, setAlergiasMenu] = useState('');

  // Itinerario
  const [horaHito, setHoraHito] = useState('19:00');
  const [iconoHito, setIconoHito] = useState('clock');

  // Avisos
  const [prioridadAviso, setPrioridadAviso] = useState('normal');

  // Galería (recuerdos)
  const [urlImagen, setUrlImagen] = useState('');

  // Mesas
  const [limiteSillas, setLimiteSillas] = useState('8');
  const [mesaDestinoPorInvitado, setMesaDestinoPorInvitado] = useState({});

  // Música
  const [invitadoMusica, setInvitadoMusica] = useState('');
  const [artistaMusica, setArtistaMusica] = useState('');
  const [enlaceMusica, setEnlaceMusica] = useState('');

  // Insumos ("yo llevo")
  const [aporteNombrePorInsumo, setAporteNombrePorInsumo] = useState({});
  const [aporteCantPorInsumo, setAporteCantPorInsumo] = useState({});

  // Presupuesto
  const [presupuestoTotal, setPresupuestoTotal] = useState(0);
  const [nuevoTotalInput, setNuevoTotalInput] = useState('');
  const [guardandoTotal, setGuardandoTotal] = useState(false);
  const [montoGasto, setMontoGasto] = useState('');
  const [categoriaGasto, setCategoriaGasto] = useState('General');

  // La Vaca / Cuotas
  const [configVaca, setConfigVaca] = useState(null);
  const [montoTotal, setMontoTotal] = useState('');
  const [montoPersona, setMontoPersona] = useState('');
  const [titularBanco, setTitularBanco] = useState('');
  const [rutBanco, setRutBanco] = useState('');
  const [bancoNombre, setBancoNombre] = useState('');
  const [tipoCuenta, setTipoCuenta] = useState('Cuenta Vista / RUT');
  const [numeroCuenta, setNumeroCuenta] = useState('');
  const [correoBanco, setCorreoBanco] = useState('');
  const [guardandoVaca, setGuardandoVaca] = useState(false);
  const [nombreAportante, setNombreAportante] = useState('');
  const [montoAportante, setMontoAportante] = useState('');
  const [registrandoPago, setRegistrandoPago] = useState(false);

  const esCuotas = moduloClave === 'cuotas' || moduloClave === 'cuota';
  const esMenu = moduloClave === 'menu';
  const esItinerario = moduloClave === 'itinerario';
  const esAvisos = moduloClave === 'avisos';
  const esMusica = moduloClave === 'musica';
  const esGaleria = moduloClave === 'galeria';
  const esMesas = moduloClave === 'mesas';
  const esInsumos = moduloClave === 'insumos';
  const esPresupuesto = moduloClave === 'presupuesto' || moduloClave === 'presupuestos';

  const endpointBase =
    esItinerario
      ? 'itinerarios'
      : esGaleria
        ? 'recuerdos'
        : esPresupuesto
          ? 'presupuestos'
          : config?.endpoint;

  const cargarModulo = async () => {
    if (!eventoId || !moduloClave || !token || !config || !endpointBase) return;
    setLoading(true);
    setError('');
    try {
      if (esCuotas) {
        try {
          const cuotaRes = await apiRequest(`/api/eventos/${eventoId}/cuotas`, {
            method: 'GET',
            token,
          });
          const cuotaDoc = cuotaRes?.cuota || cuotaRes;
          if (cuotaDoc && typeof cuotaDoc === 'object') {
            setConfigVaca(cuotaDoc);
            setMontoTotal(cuotaDoc.monto_total ?? '');
            setMontoPersona(cuotaDoc.monto_por_persona ?? '');
            setBancoNombre(cuotaDoc.datos_bancarios?.banco || '');
            setTipoCuenta(cuotaDoc.datos_bancarios?.tipo_cuenta || 'Cuenta Vista / RUT');
            setNumeroCuenta(cuotaDoc.datos_bancarios?.numero_cuenta || '');
            setRutBanco(cuotaDoc.datos_bancarios?.rut || '');
            setCorreoBanco(cuotaDoc.datos_bancarios?.correo || '');
            setItems(Array.isArray(cuotaDoc.aportantes) ? cuotaDoc.aportantes : []);
          }
        } catch (err) {
          if (!String(err?.message || '').includes('404')) {
            setError(err.message || 'No se pudo cargar la información de cuotas.');
          }
          setConfigVaca(null);
          setItems([]);
        }
      } else if (esMenu) {
        const menuRes = await apiRequest(`/api/eventos/${eventoId}/menu`, {
          method: 'GET',
          token,
        });
        const menuDoc = menuRes?.menu || menuRes || {};
        const platos = Array.isArray(menuDoc.opciones_platos) ? menuDoc.opciones_platos : [];
        const selecciones = Array.isArray(menuDoc.selecciones) ? menuDoc.selecciones : [];
        setOpcionesPlatos(platos);
        setOpcionElegidaMenu((prev) => (platos.includes(prev) ? prev : platos[0] || ''));
        setItems(selecciones);
      } else if (esItinerario) {
        const itinRes = await apiRequest(`/api/eventos/${eventoId}/${endpointBase}`, {
          method: 'GET',
          token,
        });
        const doc = itinRes?.itinerario || itinRes || {};
        setItems(Array.isArray(doc.actividades) ? doc.actividades : []);
      } else if (esPresupuesto) {
        const ppRes = await apiRequest(`/api/eventos/${eventoId}/${endpointBase}`, {
          method: 'GET',
          token,
        });
        const doc = ppRes?.presupuesto || ppRes || {};
        const total = Number(doc.presupuesto_total) || 0;
        setPresupuestoTotal(total);
        setNuevoTotalInput(String(total));
        setItems(Array.isArray(doc.gastos) ? doc.gastos : []);
      } else {
        const lista = await obtenerItemsModulo({
          eventoId,
          moduloEndpoint: endpointBase,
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
    setInvitadoMusica('');
    setArtistaMusica('');
    setEnlaceMusica('');
    setMontoGasto('');
    cargarModulo();
  }, [eventoId, moduloClave, token]);

  if (!config || !moduloClave) return null;

  // --- CUOTAS ---
  const handleGuardarConfigVaca = async (e) => {
    e.preventDefault();
    setGuardandoVaca(true);
    setError('');
    setMensaje('');
    try {
      const payload = {
        monto_total: Number(montoTotal) || 0,
        monto_por_persona: Number(montoPersona) || 0,
        datos_bancarios: {
          banco: bancoNombre.trim(),
          tipo_cuenta: tipoCuenta,
          numero_cuenta: numeroCuenta.trim(),
          rut: rutBanco.trim(),
          ...(titularBanco.trim() ? { titular: titularBanco.trim() } : {}),
          ...(correoBanco.trim() ? { correo: correoBanco.trim() } : {}),
        },
      };
      const res = await apiRequest(`/api/eventos/${eventoId}/cuotas`, {
        method: 'POST',
        token,
        body: payload,
      });
      const cuotaGuardada = res?.cuota || res;
      setConfigVaca(cuotaGuardada);
      setItems(Array.isArray(cuotaGuardada?.aportantes) ? cuotaGuardada.aportantes : items);
      setMensaje(res?.mensaje || 'Configuración de La Vaca guardada correctamente.');
    } catch (err) {
      setError(err.message || 'No se pudo guardar la configuración de La Vaca.');
    } finally {
      setGuardandoVaca(false);
    }
  };

  const handleRegistrarPagoVaca = async (e) => {
    e.preventDefault();
    if (!nombreAportante.trim() || !montoAportante) return;
    setRegistrandoPago(true);
    setError('');
    setMensaje('');
    try {
      const res = await apiRequest(`/api/eventos/${eventoId}/cuotas/pagar`, {
        method: 'PUT',
        token,
        body: {
          nombre: nombreAportante.trim(),
          monto_pagado: Number(montoAportante) || 0,
        },
      });
      const cuotaActualizada = res?.cuota || res;
      setConfigVaca(cuotaActualizada);
      setItems(Array.isArray(cuotaActualizada?.aportantes) ? cuotaActualizada.aportantes : []);
      setNombreAportante('');
      setMontoAportante('');
      setMensaje(res?.mensaje || 'Pago registrado con éxito.');
    } catch (err) {
      setError(err.message || 'No se pudo registrar el pago.');
    } finally {
      setRegistrandoPago(false);
    }
  };

  // --- MENÚ ---
  const handleAgregarOpcionPlato = (e) => {
    e.preventDefault();
    const limpio = nuevoPlato.trim();
    if (!limpio) return;
    if (!opcionesPlatos.includes(limpio)) {
      const updated = [...opcionesPlatos, limpio];
      setOpcionesPlatos(updated);
      if (!opcionElegidaMenu) setOpcionElegidaMenu(limpio);
    }
    setNuevoPlato('');
  };

  const handleQuitarOpcionPlato = (plato) => {
    const filtrados = opcionesPlatos.filter((p) => p !== plato);
    setOpcionesPlatos(filtrados);
    if (opcionElegidaMenu === plato) {
      setOpcionElegidaMenu(filtrados[0] || '');
    }
  };

  const handleGuardarOpcionesMenu = async () => {
    setGuardandoMenu(true);
    setError('');
    setMensaje('');
    try {
      const res = await apiRequest(`/api/eventos/${eventoId}/menu/configurar`, {
        method: 'POST',
        token,
        body: { opciones_platos: opcionesPlatos },
      });
      const menuDoc = res?.menu || res;
      const platos = Array.isArray(menuDoc?.opciones_platos)
        ? menuDoc.opciones_platos
        : opcionesPlatos;
      setOpcionesPlatos(platos);
      if (platos.length > 0 && !platos.includes(opcionElegidaMenu)) {
        setOpcionElegidaMenu(platos[0]);
      }
      setMensaje(res?.mensaje || 'Opciones de menú actualizadas.');
    } catch (err) {
      setError(err.message || 'No se pudo guardar las opciones del menú.');
    } finally {
      setGuardandoMenu(false);
    }
  };

  const handleRegistrarEleccionMenu = async (e) => {
    e.preventDefault();
    if (!nombreInvitadoMenu.trim() || !opcionElegidaMenu) return;
    setGuardando(true);
    setError('');
    setMensaje('');
    try {
      const res = await apiRequest(`/api/eventos/${eventoId}/menu/eleccion`, {
        method: 'POST',
        token,
        body: {
          nombre_invitado: nombreInvitadoMenu.trim(),
          opcion_elegida: opcionElegidaMenu,
          restricciones_alergias: alergiasMenu.trim() || 'Ninguna',
        },
      });
      const menuDoc = res?.menu || res;
      if (Array.isArray(menuDoc?.selecciones)) {
        setItems(menuDoc.selecciones);
      } else {
        await cargarModulo();
      }
      setNombreInvitadoMenu('');
      setAlergiasMenu('');
      setMensaje(res?.mensaje || 'Elección de menú guardada.');
    } catch (err) {
      setError(err.message || 'No se pudo registrar la elección.');
    } finally {
      setGuardando(false);
    }
  };

  // --- PRESUPUESTO ---
  const handleActualizarTotalPresupuesto = async (e) => {
    e.preventDefault();
    setGuardandoTotal(true);
    setError('');
    setMensaje('');
    try {
      const totalNum = Number(nuevoTotalInput) || 0;
      const res = await apiRequest(`/api/eventos/${eventoId}/${endpointBase}/total`, {
        method: 'PUT',
        token,
        body: { presupuesto_total: totalNum },
      });
      const doc = res?.presupuesto || res;
      setPresupuestoTotal(Number(doc?.presupuesto_total ?? totalNum) || 0);
      if (Array.isArray(doc?.gastos)) setItems(doc.gastos);
      setMensaje(res?.mensaje || 'Presupuesto actualizado.');
    } catch (err) {
      setError(err.message || 'No se pudo actualizar el presupuesto.');
    } finally {
      setGuardandoTotal(false);
    }
  };

  const handleAgregarGasto = async (e) => {
    e.preventDefault();
    if (!nombre.trim() || !montoGasto) return;
    setGuardando(true);
    setError('');
    setMensaje('');
    try {
      const res = await apiRequest(`/api/eventos/${eventoId}/${endpointBase}/gasto`, {
        method: 'POST',
        token,
        body: {
          descripcion: nombre.trim(),
          monto: Number(montoGasto) || 0,
          categoria: categoriaGasto || 'General',
        },
      });
      const doc = res?.presupuesto || res;
      setNombre('');
      setMontoGasto('');
      if (Array.isArray(doc?.gastos)) {
        setItems(doc.gastos);
      } else {
        await cargarModulo();
      }
      setMensaje(res?.mensaje || 'Gasto registrado.');
    } catch (err) {
      setError(err.message || 'No se pudo registrar el gasto.');
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminarGasto = async (gastoId) => {
    if (!gastoId) return;
    setOcupadoId(gastoId);
    setError('');
    setMensaje('');
    try {
      const res = await apiRequest(`/api/eventos/${eventoId}/${endpointBase}/gasto/${gastoId}`, {
        method: 'DELETE',
        token,
      });
      const doc = res?.presupuesto || res;
      if (Array.isArray(doc?.gastos)) {
        setItems(doc.gastos);
      } else {
        setItems((prev) => prev.filter((g) => (g._id || g.id) !== gastoId));
      }
      setMensaje(res?.mensaje || 'Gasto eliminado.');
    } catch (err) {
      setError(err.message || 'No se pudo eliminar el gasto.');
    } finally {
      setOcupadoId('');
    }
  };

  // --- MÚSICA ---
  const handleSugerirCancion = async (e) => {
    e.preventDefault();
    if (!nombre.trim()) return;
    setGuardando(true);
    setError('');
    setMensaje('');
    try {
      const res = await apiRequest(`/api/eventos/${eventoId}/musica/sugerir`, {
        method: 'POST',
        token,
        body: {
          invitado_nombre: invitadoMusica.trim() || 'Anfitrión',
          titulo: nombre.trim(),
          artista: artistaMusica.trim(),
          enlace: enlaceMusica.trim(),
        },
      });
      setNombre('');
      setInvitadoMusica('');
      setArtistaMusica('');
      setEnlaceMusica('');
      setMensaje(res?.mensaje || 'Canción sugerida con éxito.');
      await cargarModulo();
    } catch (err) {
      setError(err.message || 'No se pudo sugerir la canción.');
    } finally {
      setGuardando(false);
    }
  };

  const handleCambiarEstadoCancion = async (cancionId, estadoDestino) => {
    setOcupadoId(cancionId);
    setError('');
    setMensaje('');
    try {
      await apiRequest(`/api/eventos/${eventoId}/musica/${cancionId}/estado`, {
        method: 'PUT',
        token,
        body: { estado: estadoDestino },
      });
      setMensaje(`Canción marcada como ${estadoDestino}.`);
      await cargarModulo();
    } catch (err) {
      setError(err.message || 'No se pudo actualizar la canción.');
    } finally {
      setOcupadoId('');
    }
  };

  // --- MESAS ---
  const handleUbicarEnMesa = async (invitadoId) => {
    const mesaId = mesaDestinoPorInvitado[invitadoId];
    if (!mesaId) return;
    setOcupadoId(invitadoId);
    setError('');
    setMensaje('');
    try {
      await apiRequest(`/api/eventos/${eventoId}/mesas/${mesaId}/asignar`, {
        method: 'PUT',
        token,
        body: { invitadoId },
      });
      setMensaje('Invitado asignado a la mesa.');
      await cargarModulo();
    } catch (err) {
      setError(err.message || 'No se pudo asignar el invitado a la mesa.');
    } finally {
      setOcupadoId('');
    }
  };

  // --- GALERÍA LIKE ---
  const handleDarLike = async (recuerdoId) => {
    if (!recuerdoId) return;
    setOcupadoId(recuerdoId);
    setError('');
    setMensaje('');
    try {
      const res = await apiRequest(`/api/eventos/${eventoId}/recuerdos/${recuerdoId}/like`, {
        method: 'PUT',
        token,
      });
      setItems((prev) =>
        prev.map((f) =>
          (f._id || f.id) === recuerdoId
            ? { ...f, likes: res?.likes ?? (Number(f.likes) || 0) + 1 }
            : f
        )
      );
      setMensaje('Like registrado.');
    } catch (err) {
      setError(err.message || 'No se pudo dar like.');
    } finally {
      setOcupadoId('');
    }
  };

  // --- INSUMOS YO LLEVO ---
  const handleOfrecerseLlevar = async (insumoId) => {
    const respNombre = (aporteNombrePorInsumo[insumoId] || '').trim();
    const respCant = (aporteCantPorInsumo[insumoId] || '').trim();
    if (!respNombre || !respCant) return;

    setOcupadoId(insumoId);
    setError('');
    setMensaje('');
    try {
      await apiRequest(`/api/eventos/${eventoId}/insumos/${insumoId}/yo-llevo`, {
        method: 'PUT',
        token,
        body: {
          nombre_invitado: respNombre,
          cantidad_aportada: respCant,
          completado: true,
        },
      });
      setAporteNombrePorInsumo((prev) => ({ ...prev, [insumoId]: '' }));
      setAporteCantPorInsumo((prev) => ({ ...prev, [insumoId]: '' }));
      setMensaje('Aporte registrado.');
      await cargarModulo();
    } catch (err) {
      setError(err.message || 'No se pudo registrar tu aporte.');
    } finally {
      setOcupadoId('');
    }
  };

  // --- CREAR / ESTADO / ELIMINAR GENÉRICO ---
  const handleCrear = async (e) => {
    e.preventDefault();
    if (!nombre.trim() && !esGaleria) return;
    if (esGaleria && !urlImagen.trim()) return;

    const cantNum = Number(cantidad) || 1;
    let payload = {
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
    };

    if (esItinerario) {
      payload = {
        hora: horaHito,
        titulo: nombre.trim(),
        descripcion: descripcion.trim(),
        icono: iconoHito,
      };
    } else if (esAvisos) {
      payload = {
        titulo: nombre.trim(),
        mensaje: descripcion.trim() || nombre.trim(),
        importancia: prioridadAviso,
      };
    } else if (esGaleria) {
      payload = {
        nombre_invitado: nombre.trim() || 'Anfitrión',
        url_imagen: urlImagen.trim(),
        mensaje: descripcion.trim(),
      };
    } else if (esMesas) {
      payload = {
        nombre: nombre.trim(),
        capacidad: Number(limiteSillas) || 8,
      };
    } else if (esInsumos) {
      payload = {
        nombre: nombre.trim(),
        cantidad_requerida: descripcion.trim() || String(cantNum),
      };
    } else {
      payload = {
        nombre: nombre.trim(),
        cantidad_solicitada: cantNum,
        cantidad_disponible: cantNum,
        descripcion: descripcion.trim(),
      };
    }

    setGuardando(true);
    setError('');
    setMensaje('');
    try {
      await crearItemModulo({
        eventoId,
        moduloEndpoint: endpointBase,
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
        moduloEndpoint: endpointBase,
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
        moduloEndpoint: endpointBase,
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

  const totalGastado = items.reduce((acc, g) => acc + (Number(g.monto) || 0), 0);
  const saldoRestante = presupuestoTotal - totalGastado;

  return (
    <div className="fade-up" style={{ display: 'grid', gap: '1rem' }}>
      <div>
        <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>
          {config.emoji} {config.titulo}
        </h3>
        <p className="text-muted" style={{ margin: '2px 0 0', fontSize: '0.82rem' }}>
          {items.length} {items.length === 1 ? 'registro' : 'registros'} en este módulo
          {invitadosConfirmados.length > 0
            ? ` · ${invitadosConfirmados.length} invitados confirmados`
            : ''}
        </p>
      </div>

      {/* 1. LA VACA / CUOTAS */}
      {esCuotas && (
        <>
          <div className="grid-cards">
            <div className="card-subtle" style={{ backgroundColor: '#ffffff' }}>
              <span className="text-muted" style={{ fontSize: '0.76rem', fontWeight: 800 }}>
                CUOTA POR PERSONA
              </span>
              <div style={{ fontSize: '1.35rem', fontWeight: 900, marginTop: '4px' }}>
                {formatoDinero(configVaca?.monto_por_persona)}
              </div>
            </div>
            <div className="card-subtle" style={{ backgroundColor: '#ffffff' }}>
              <span className="text-muted" style={{ fontSize: '0.76rem', fontWeight: 800 }}>
                TOTAL RECAUDADO
              </span>
              <div
                style={{
                  fontSize: '1.35rem',
                  fontWeight: 900,
                  marginTop: '4px',
                  color: 'var(--success-text)',
                }}
              >
                {formatoDinero(
                  items.reduce((acc, p) => acc + (Number(p.monto_pagado) || 0), 0)
                )}
              </div>
            </div>
          </div>

          <form
            onSubmit={handleGuardarConfigVaca}
            className="card-subtle"
            style={{ display: 'grid', gap: '10px' }}
          >
            <strong style={{ fontSize: '0.94rem' }}>🏦 Configurar datos bancarios de La Vaca</strong>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '8px',
              }}
            >
              <input
                type="number"
                className="input-control"
                placeholder="Monto total objetivo ($)"
                value={montoTotal}
                onChange={(e) => setMontoTotal(e.target.value)}
                required
              />
              <input
                type="number"
                className="input-control"
                placeholder="Cuota por persona ($)"
                value={montoPersona}
                onChange={(e) => setMontoPersona(e.target.value)}
                required
              />
              <input
                type="text"
                className="input-control"
                placeholder="RUT"
                value={rutBanco}
                onChange={(e) => setRutBanco(e.target.value)}
                required
              />
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '8px',
              }}
            >
              <input
                type="text"
                className="input-control"
                placeholder="Banco (ej. Banco Estado)"
                value={bancoNombre}
                onChange={(e) => setBancoNombre(e.target.value)}
                required
              />
              <select
                className="input-control"
                value={tipoCuenta}
                onChange={(e) => setTipoCuenta(e.target.value)}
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
              />
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                gap: '8px',
              }}
            >
              <input
                type="text"
                className="input-control"
                placeholder="Titular (opcional)"
                value={titularBanco}
                onChange={(e) => setTitularBanco(e.target.value)}
              />
              <input
                type="email"
                className="input-control"
                placeholder="Correo comprobante (opcional)"
                value={correoBanco}
                onChange={(e) => setCorreoBanco(e.target.value)}
              />
            </div>

            <div>
              <button type="submit" className="btn btn-primary" disabled={guardandoVaca}>
                {guardandoVaca ? 'Guardando...' : 'Guardar datos bancarios'}
              </button>
            </div>
          </form>

          {configVaca && (
            <form
              onSubmit={handleRegistrarPagoVaca}
              className="card-subtle"
              style={{ display: 'grid', gap: '10px', backgroundColor: '#ffffff' }}
            >
              <strong style={{ fontSize: '0.94rem' }}>💸 Registrar aporte de invitado</strong>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: '8px',
                }}
              >
                <input
                  type="text"
                  className="input-control"
                  placeholder="Nombre del aportante"
                  value={nombreAportante}
                  onChange={(e) => setNombreAportante(e.target.value)}
                  required
                />
                <input
                  type="number"
                  className="input-control"
                  placeholder="Monto pagado ($)"
                  value={montoAportante}
                  onChange={(e) => setMontoAportante(e.target.value)}
                  required
                />
              </div>
              <div>
                <button type="submit" className="btn btn-success" disabled={registrandoPago}>
                  {registrandoPago ? 'Registrando...' : 'Registrar pago'}
                </button>
              </div>
            </form>
          )}
        </>
      )}

      {/* 2. MENÚ */}
      {esMenu && (
        <>
          <div className="card-subtle" style={{ display: 'grid', gap: '10px' }}>
            <strong style={{ fontSize: '0.94rem' }}>🍽️ Opciones de platos disponibles</strong>
            <form
              onSubmit={handleAgregarOpcionPlato}
              style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
            >
              <input
                type="text"
                className="input-control"
                placeholder="Ej. Pavo relleno, Opción vegetariana, Menú infantil"
                value={nuevoPlato}
                onChange={(e) => setNuevoPlato(e.target.value)}
                style={{ flex: '1 1 200px' }}
              />
              <button type="submit" className="btn">
                + Añadir opción
              </button>
            </form>

            {opcionesPlatos.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {opcionesPlatos.map((plato) => (
                  <span
                    key={plato}
                    className="badge badge-neutral"
                    style={{ padding: '0.35rem 0.7rem', fontSize: '0.8rem', gap: '6px' }}
                  >
                    <span>{plato}</span>
                    <button
                      type="button"
                      onClick={() => handleQuitarOpcionPlato(plato)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        cursor: 'pointer',
                        fontWeight: 900,
                        color: 'inherit',
                        padding: 0,
                      }}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div>
              <button
                type="button"
                className="btn btn-primary"
                disabled={guardandoMenu}
                onClick={handleGuardarOpcionesMenu}
              >
                {guardandoMenu ? 'Guardando menú...' : 'Guardar opciones de menú'}
              </button>
            </div>
          </div>

          {opcionesPlatos.length > 0 && (
            <form
              onSubmit={handleRegistrarEleccionMenu}
              className="card-subtle"
              style={{ display: 'grid', gap: '10px', backgroundColor: '#ffffff' }}
            >
              <strong style={{ fontSize: '0.94rem' }}>✍️ Registrar elección de invitado</strong>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: '8px',
                }}
              >
                <input
                  type="text"
                  className="input-control"
                  placeholder="Nombre del invitado"
                  value={nombreInvitadoMenu}
                  onChange={(e) => setNombreInvitadoMenu(e.target.value)}
                  required
                />
                <select
                  className="input-control"
                  value={opcionElegidaMenu}
                  onChange={(e) => setOpcionElegidaMenu(e.target.value)}
                  required
                >
                  {opcionesPlatos.map((plato) => (
                    <option key={plato} value={plato}>
                      {plato}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  className="input-control"
                  placeholder="Alergias o restricciones (opcional)"
                  value={alergiasMenu}
                  onChange={(e) => setAlergiasMenu(e.target.value)}
                />
              </div>
              <div>
                <button type="submit" className="btn btn-primary" disabled={guardando}>
                  {guardando ? 'Guardando...' : 'Guardar elección'}
                </button>
              </div>
            </form>
          )}
        </>
      )}

      {/* 3. PRESUPUESTO */}
      {esPresupuesto && (
        <>
          <div className="grid-cards">
            <div className="card-subtle" style={{ backgroundColor: '#ffffff' }}>
              <span className="text-muted" style={{ fontSize: '0.76rem', fontWeight: 800 }}>
                PRESUPUESTO TOTAL
              </span>
              <div style={{ fontSize: '1.3rem', fontWeight: 900, marginTop: '4px' }}>
                {formatoDinero(presupuestoTotal)}
              </div>
            </div>
            <div className="card-subtle" style={{ backgroundColor: '#ffffff' }}>
              <span className="text-muted" style={{ fontSize: '0.76rem', fontWeight: 800 }}>
                GASTADO / DISPONIBLE
              </span>
              <div
                style={{
                  fontSize: '1.15rem',
                  fontWeight: 900,
                  marginTop: '4px',
                  color: saldoRestante < 0 ? 'var(--danger-text)' : 'var(--success-text)',
                }}
              >
                {formatoDinero(totalGastado)} · Restan {formatoDinero(saldoRestante)}
              </div>
            </div>
          </div>

          <form
            onSubmit={handleActualizarTotalPresupuesto}
            className="card-subtle"
            style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}
          >
            <input
              type="number"
              className="input-control"
              placeholder="Presupuesto total ($)"
              value={nuevoTotalInput}
              onChange={(e) => setNuevoTotalInput(e.target.value)}
              style={{ flex: '1 1 180px' }}
              required
            />
            <button type="submit" className="btn btn-primary" disabled={guardandoTotal}>
              {guardandoTotal ? 'Actualizando...' : 'Actualizar presupuesto'}
            </button>
          </form>

          <form
            onSubmit={handleAgregarGasto}
            className="card-subtle"
            style={{ display: 'grid', gap: '10px', backgroundColor: '#ffffff' }}
          >
            <strong style={{ fontSize: '0.94rem' }}>➕ Registrar gasto</strong>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '8px',
              }}
            >
              <input
                type="text"
                className="input-control"
                placeholder="Descripción (ej. Salón, Banquetería)"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                required
              />
              <input
                type="number"
                className="input-control"
                placeholder="Monto ($)"
                value={montoGasto}
                onChange={(e) => setMontoGasto(e.target.value)}
                required
              />
              <input
                type="text"
                className="input-control"
                placeholder="Categoría (ej. Comida, Local, Música)"
                value={categoriaGasto}
                onChange={(e) => setCategoriaGasto(e.target.value)}
              />
            </div>
            <div>
              <button type="submit" className="btn btn-primary" disabled={guardando}>
                {guardando ? 'Guardando...' : 'Agregar gasto'}
              </button>
            </div>
          </form>
        </>
      )}

      {/* 4. MÚSICA */}
      {esMusica && (
        <form
          onSubmit={handleSugerirCancion}
          className="card-subtle"
          style={{ display: 'grid', gap: '10px' }}
        >
          <strong style={{ fontSize: '0.94rem' }}>🎵 Sugerir canción para la playlist</strong>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '8px',
            }}
          >
            <input
              type="text"
              className="input-control"
              placeholder="Título de la canción"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
            <input
              type="text"
              className="input-control"
              placeholder="Artista (opcional)"
              value={artistaMusica}
              onChange={(e) => setArtistaMusica(e.target.value)}
            />
            <input
              type="text"
              className="input-control"
              placeholder="Quién sugiere (opcional)"
              value={invitadoMusica}
              onChange={(e) => setInvitadoMusica(e.target.value)}
            />
          </div>
          <input
            type="url"
            className="input-control"
            placeholder="Enlace a YouTube o Spotify (opcional)"
            value={enlaceMusica}
            onChange={(e) => setEnlaceMusica(e.target.value)}
          />
          <div>
            <button type="submit" className="btn btn-primary" disabled={guardando}>
              {guardando ? 'Agregando...' : 'Sugerir canción'}
            </button>
          </div>
        </form>
      )}

      {/* 5. FORMULARIO PARA ITINERARIO, AVISOS, GALERÍA, MESAS, INSUMOS Y REGALOS */}
      {!esCuotas && !esMenu && !esPresupuesto && !esMusica && (
        <form
          onSubmit={handleCrear}
          className="card-subtle"
          style={{ display: 'grid', gap: '10px' }}
        >
          <strong style={{ fontSize: '0.94rem' }}>
            {config.emoji}{' '}
            {esMesas
              ? 'Crear nueva mesa'
              : esGaleria
                ? 'Subir recuerdo a la galería'
                : `Agregar a ${config.titulo}`}
          </strong>

          {esGaleria ? (
            <>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                  gap: '8px',
                }}
              >
                <input
                  type="text"
                  className="input-control"
                  placeholder="Tu nombre"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  required
                />
                <input
                  type="url"
                  className="input-control"
                  placeholder="URL de la imagen (https://...)"
                  value={urlImagen}
                  onChange={(e) => setUrlImagen(e.target.value)}
                  required
                />
              </div>
              <input
                type="text"
                className="input-control"
                placeholder="Mensaje o comentario (opcional)"
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
              />
            </>
          ) : (
            <>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                  gap: '8px',
                }}
              >
                <input
                  type="text"
                  className="input-control"
                  placeholder={
                    esItinerario
                      ? 'Actividad (ej. Recepción, Brindis, Pastel)'
                      : esAvisos
                        ? 'Título del aviso'
                        : esMesas
                          ? 'Nombre de la mesa (ej. Mesa Principal)'
                          : esInsumos
                            ? 'Artículo (ej. Carbón, Hielo, Bebidas)'
                            : 'Nombre del elemento'
                  }
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  required
                />

                {esItinerario && (
                  <>
                    <input
                      type="time"
                      className="input-control"
                      value={horaHito}
                      onChange={(e) => setHoraHito(e.target.value)}
                      required
                    />
                    <input
                      type="text"
                      className="input-control"
                      placeholder="Ícono (ej. clock, cake, music)"
                      value={iconoHito}
                      onChange={(e) => setIconoHito(e.target.value)}
                    />
                  </>
                )}

                {esAvisos && (
                  <select
                    className="input-control"
                    value={prioridadAviso}
                    onChange={(e) => setPrioridadAviso(e.target.value)}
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
                    placeholder="Capacidad"
                    value={limiteSillas}
                    onChange={(e) => setLimiteSillas(e.target.value)}
                  />
                )}

                {!esItinerario && !esAvisos && !esMesas && (
                  <input
                    type={esInsumos ? 'text' : 'number'}
                    className="input-control"
                    min={esInsumos ? undefined : '1'}
                    placeholder={esInsumos ? 'Cantidad requerida (ej. 3 bolsas)' : 'Cant.'}
                    value={cantidad}
                    onChange={(e) => setCantidad(e.target.value)}
                  />
                )}
              </div>

              {!esMesas && (
                <input
                  type="text"
                  className="input-control"
                  placeholder={
                    esAvisos
                      ? 'Mensaje del aviso'
                      : esInsumos
                        ? 'Cantidad requerida (ej. 3 bolsas)'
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

      {mensaje && (
        <p className="msg-ok" style={{ margin: 0 }}>
          {mensaje}
        </p>
      )}
      {error && (
        <p className="msg-error" style={{ margin: 0 }}>
          {error}
        </p>
      )}
      {loading && <p className="text-muted">Cargando {config.titulo}...</p>}

      {/* 6. LISTADOS POR MÓDULO */}
      {!loading && items.length === 0 && !esMesas && (
        <p className="text-muted">No hay registros en {config.titulo} todavía.</p>
      )}

      {/* MESAS */}
      {!loading && esMesas && (
        <div className="grid-cards">
          <div style={{ display: 'grid', gap: '10px' }}>
            {items.length === 0 ? (
              <p className="text-muted">No has creado mesas todavía.</p>
            ) : (
              items.map((mesa) => {
                const mesaId = mesa._id || mesa.id;
                const asignados = mesa.invitados_asignados || [];
                const cap = mesa.capacidad || 8;
                return (
                  <div key={mesaId} className="card-subtle" style={{ backgroundColor: '#ffffff' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <strong>🪑 {mesa.nombre}</strong>
                      <span className="badge badge-neutral">
                        {asignados.length}/{cap} sillas
                      </span>
                    </div>
                    <div style={{ display: 'grid', gap: '6px', marginTop: '10px' }}>
                      {asignados.length === 0 ? (
                        <span className="text-muted" style={{ fontSize: '0.82rem' }}>
                          Mesa vacía
                        </span>
                      ) : (
                        asignados.map((inv, i) => (
                          <div
                            key={inv?._id || inv?.id || i}
                            style={{
                              backgroundColor: '#f8fafc',
                              padding: '7px 10px',
                              borderRadius: '10px',
                              border: '1px solid var(--border-soft)',
                              fontSize: '0.84rem',
                            }}
                          >
                            👤 {typeof inv === 'string' ? inv : inv?.nombre || 'Invitado'}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="card-subtle" style={{ backgroundColor: '#ffffff' }}>
            <strong style={{ display: 'block', marginBottom: '8px' }}>
              👥 Ubicar invitados confirmados
            </strong>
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
                        backgroundColor: '#f8fafc',
                        padding: '9px 10px',
                        borderRadius: '12px',
                        border: '1px solid var(--border-soft)',
                        display: 'grid',
                        gap: '8px',
                      }}
                    >
                      <strong style={{ fontSize: '0.86rem' }}>👤 {inv.nombre || inv.correo}</strong>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <select
                          className="input-control"
                          value={mesaDestinoPorInvitado[invId] || ''}
                          onChange={(e) =>
                            setMesaDestinoPorInvitado((prev) => ({
                              ...prev,
                              [invId]: e.target.value,
                            }))
                          }
                          style={{ flex: '1 1 150px', fontSize: '0.84rem' }}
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
                          style={{ fontSize: '0.82rem' }}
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

      {/* GALERÍA / RECUERDOS */}
      {!loading && esGaleria && items.length > 0 && (
        <div className="grid-cards">
          {items.map((foto, idx) => {
            const id = foto._id || foto.id || idx;
            const src = foto.url_imagen || foto.url || '';
            return (
              <article
                key={id}
                className="card-subtle"
                style={{ display: 'grid', gap: '8px', backgroundColor: '#ffffff' }}
              >
                {src && (
                  <img
                    src={src}
                    alt={foto.mensaje || 'Recuerdo'}
                    style={{
                      width: '100%',
                      height: '155px',
                      objectFit: 'cover',
                      borderRadius: '12px',
                    }}
                  />
                )}
                <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>
                  {foto.mensaje || 'Recuerdo del evento'}
                </div>
                <span className="text-muted" style={{ fontSize: '0.78rem' }}>
                  Por {foto.nombre_invitado || 'Invitado'}
                </span>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <button
                    type="button"
                    className="btn"
                    style={{ minHeight: '36px', padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                    disabled={ocupadoId === id}
                    onClick={() => handleDarLike(id)}
                  >
                    ❤️ {foto.likes || 0}
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    style={{ minHeight: '36px', padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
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

      {/* DEMÁS MÓDULOS */}
      {!loading && !esMesas && !esGaleria && items.length > 0 && (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '8px' }}>
          {items.map((item, idx) => {
            const id = item._id || item.id || idx;
            const ocupado = ocupadoId === id;
            const estadoActual = item.estado_pago || item.estado || 'pendiente';

            return (
              <li
                key={id}
                className="card-subtle"
                style={{
                  display: 'grid',
                  gap: '8px',
                  backgroundColor: '#ffffff',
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
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        flexWrap: 'wrap',
                      }}
                    >
                      {esItinerario && item.hora && (
                        <span className="badge badge-neutral">🕒 {String(item.hora).slice(0, 5)}</span>
                      )}
                      {esAvisos && (
                        <span
                          className={
                            item.importancia === 'urgente'
                              ? 'badge badge-danger'
                              : 'badge badge-neutral'
                          }
                        >
                          {item.importancia === 'urgente' ? '🚨 Urgente' : '📌 Normal'}
                        </span>
                      )}
                      <strong style={{ fontSize: '0.94rem' }}>
                        {esMenu
                          ? `${item.nombre_invitado || 'Invitado'} → ${item.opcion_elegida || ''}`
                          : esCuotas
                            ? item.nombre || `Aportante #${idx + 1}`
                            : esPresupuesto
                              ? item.descripcion || `Gasto #${idx + 1}`
                              : item.titulo || item.nombre || `Registro #${idx + 1}`}
                      </strong>
                      {esPresupuesto && item.categoria && (
                        <span className="badge badge-neutral">{item.categoria}</span>
                      )}
                      {esPresupuesto && item.monto !== undefined && (
                        <span className="badge badge-neutral">{formatoDinero(item.monto)}</span>
                      )}
                      {esCuotas && item.monto_pagado !== undefined && (
                        <span className="badge badge-neutral">{formatoDinero(item.monto_pagado)}</span>
                      )}
                      {esInsumos && item.cantidad_requerida && (
                        <span className="badge badge-neutral">Meta: {item.cantidad_requerida}</span>
                      )}
                      {esMusica && item.artista && (
                        <span className="text-muted" style={{ fontSize: '0.82rem' }}>
                          · {item.artista}
                        </span>
                      )}
                      {(esCuotas || esMusica || esInsumos) && (
                        <span
                          className={
                            estadoActual === 'pagado' ||
                            estadoActual === 'aprobada' ||
                            estadoActual === 'completado'
                              ? 'badge badge-success'
                              : 'badge badge-warning'
                          }
                        >
                          {estadoActual}
                        </span>
                      )}
                    </div>

                    {esMenu && item.restricciones_alergias && (
                      <p className="text-muted" style={{ margin: '5px 0 0 0', fontSize: '0.84rem' }}>
                        Restricciones/alergias: {item.restricciones_alergias}
                      </p>
                    )}

                    {!esPresupuesto && (item.descripcion || item.mensaje) && (
                      <p className="text-muted" style={{ margin: '5px 0 0 0', fontSize: '0.84rem' }}>
                        {item.descripcion || item.mensaje}
                      </p>
                    )}

                    {esInsumos && Array.isArray(item.responsables) && item.responsables.length > 0 && (
                      <p className="text-muted" style={{ margin: '5px 0 0 0', fontSize: '0.8rem' }}>
                        Llevan:{' '}
                        {item.responsables
                          .map((r) => `${r.nombre_invitado} (${r.cantidad_aportada})`)
                          .join(', ')}
                      </p>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {esMusica && estadoActual !== 'aprobada' && (
                      <button
                        type="button"
                        className="btn btn-success"
                        style={{ fontSize: '0.8rem' }}
                        disabled={ocupado}
                        onClick={() => handleCambiarEstadoCancion(id, 'aprobada')}
                      >
                        Aprobar canción
                      </button>
                    )}
                    {esPresupuesto && (
                      <button
                        type="button"
                        className="btn btn-danger"
                        style={{ fontSize: '0.8rem' }}
                        disabled={ocupado}
                        onClick={() => handleEliminarGasto(id)}
                      >
                        Eliminar gasto
                      </button>
                    )}
                    {!esCuotas && !esMenu && !esAvisos && !esItinerario && !esMusica && !esPresupuesto && !esInsumos && (
                      <button
                        type="button"
                        className="btn"
                        style={{ fontSize: '0.8rem' }}
                        disabled={ocupado}
                        onClick={() => handleCicloEstado(item)}
                      >
                        Cambiar estado
                      </button>
                    )}
                    {!esCuotas && !esMenu && !esPresupuesto && (
                      <button
                        type="button"
                        className="btn btn-danger"
                        style={{ fontSize: '0.8rem' }}
                        disabled={ocupado}
                        onClick={() => handleEliminar(id)}
                      >
                        Eliminar
                      </button>
                    )}
                  </div>
                </div>

                {esInsumos && (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      className="input-control"
                      placeholder="Tu nombre"
                      value={aporteNombrePorInsumo[id] || ''}
                      onChange={(e) =>
                        setAporteNombrePorInsumo((prev) => ({ ...prev, [id]: e.target.value }))
                      }
                      style={{ flex: '1 1 140px', minHeight: '38px', fontSize: '0.82rem' }}
                    />
                    <input
                      type="text"
                      className="input-control"
                      placeholder="Ej. Yo llevo 1 pack"
                      value={aporteCantPorInsumo[id] || ''}
                      onChange={(e) =>
                        setAporteCantPorInsumo((prev) => ({ ...prev, [id]: e.target.value }))
                      }
                      style={{ flex: '1 1 150px', minHeight: '38px', fontSize: '0.82rem' }}
                    />
                    <button
                      type="button"
                      className="btn btn-success"
                      style={{ minHeight: '38px', fontSize: '0.8rem' }}
                      disabled={ocupado}
                      onClick={() => handleOfrecerseLlevar(id)}
                    >
                      Yo lo llevo
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}