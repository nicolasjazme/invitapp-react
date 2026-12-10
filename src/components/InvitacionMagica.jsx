import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { obtenerModulosActivos } from '../utils/modulosEvento';

const EMOJIS_TIPO = {
  baby_shower: '🍼',
  babyshower: '🍼',
  matrimonio: '💍',
  cumpleanos: '🎂',
  asado: '🥩',
  fiesta: '🎉',
};

export function InvitacionMagica({ evento, invitadoSeleccionado, token, onCerrar }) {
  const [eventoPublico, setEventoPublico] = useState(evento);
  const [nombreRsvp, setNombreRsvp] = useState(invitadoSeleccionado?.nombre || '');
  const [correoRsvp, setCorreoRsvp] = useState(invitadoSeleccionado?.correo || '');
  const [ticketQr, setTicketQr] = useState(null);
  const [estadoRsvpMsg, setEstadoRsvpMsg] = useState('');
  const [errorRsvp, setErrorRsvp] = useState('');
  const [enviandoRsvp, setEnviandoRsvp] = useState(false);

  // Lista de regalos si el evento tiene 'regalos'
  const [regalos, setRegalos] = useState([]);
  const [loadingRegalos, setLoadingRegalos] = useState(false);
  const [regaloReservaId, setRegaloReservaId] = useState('');
  const [guestNameReserva, setGuestNameReserva] = useState('');
  const [guestEmailReserva, setGuestEmailReserva] = useState('');
  const [reservando, setReservando] = useState(false);
  const [msgRegalo, setMsgRegalo] = useState('');

  const eventoId = evento?._id || evento?.id || '';
  const slug = evento?.slug || '';
  const modulos = obtenerModulosActivos(evento);
  const mostrarRegalos = modulos.includes('regalos') && Boolean(eventoId);

  useEffect(() => {
    setEventoPublico(evento);
    setNombreRsvp(invitadoSeleccionado?.nombre || '');
    setCorreoRsvp(invitadoSeleccionado?.correo || '');
    setTicketQr(null);
    setEstadoRsvpMsg('');
    setErrorRsvp('');

    if (!slug) return;
    let activo = true;
    async function cargarPublico() {
      try {
        const data = await apiRequest(`/api/eventos/publico/${slug}`, { method: 'GET' });
        const detalle = data?.evento || data?.data || data;
        if (activo && detalle && typeof detalle === 'object') {
          setEventoPublico((prev) => ({ ...prev, ...detalle }));
        }
      } catch {
        // Respaldo con datos del evento ya cargado
      }
    }
    cargarPublico();
    return () => {
      activo = false;
    };
  }, [evento, invitadoSeleccionado, slug]);

  const cargarRegalos = async () => {
    if (!mostrarRegalos) return;
    setLoadingRegalos(true);
    try {
      const data = await apiRequest(`/api/eventos/${eventoId}/regalos`, {
        method: 'GET',
        token,
      });
      const lista = Array.isArray(data) ? data : data?.regalos || [];
      setRegalos(lista);
    } catch {
      setRegalos([]);
    } finally {
      setLoadingRegalos(false);
    }
  };

  useEffect(() => {
    if (mostrarRegalos) {
      cargarRegalos();
    } else {
      setRegalos([]);
    }
  }, [eventoId, mostrarRegalos]);

  if (!evento) return null;

  const ev = eventoPublico || evento;
  const titulo =
    ev.titulo ||
    ev.nombre ||
    ev.mensajeBienvenida ||
    ev.lugar ||
    `Celebración (${ev.tipo_evento || 'personalizado'})`;
  const emoji =
    ev.configVisual?.iconoEmoji || EMOJIS_TIPO[ev.tipo_evento] || '🎉';

  const handleConfirmarRsvp = async (estadoConfirmacion) => {
    if (!nombreRsvp.trim() || !correoRsvp.trim()) {
      setErrorRsvp('Completa tu nombre y correo para confirmar.');
      return;
    }

    setEnviandoRsvp(true);
    setErrorRsvp('');
    setEstadoRsvpMsg('');

    try {
      // Si el backend tiene ruta pública de asistencia, la intentamos; si no, generamos el pase local de vista previa
      let datosTicket = {
        eventoId,
        slug,
        nombre: nombreRsvp.trim(),
        correo: correoRsvp.trim().toLowerCase(),
        estado: estadoConfirmacion,
      };

      try {
        const resp = await apiRequest(`/api/eventos/publico/${eventoId}/asistencia`, {
          method: 'POST',
          body: {
            evento_id: eventoId,
            slug,
            nombre: nombreRsvp.trim(),
            correo: correoRsvp.trim().toLowerCase(),
            estadoConfirmacion,
          },
        });
        if (resp?.invitado || resp?.ticket) {
          datosTicket = { ...datosTicket, ...(resp.invitado || {}), ...(resp.ticket || {}) };
        }
      } catch {
        // Si la ruta pública específica no está activa en este momento, mantenemos el pase generado con los datos del invitado
      }

      if (estadoConfirmacion === 'confirmado') {
        setTicketQr(JSON.stringify(datosTicket));
      } else {
        setTicketQr(null);
        setEstadoRsvpMsg('Respuesta registrada: No podré asistir.');
      }
    } catch (err) {
      setErrorRsvp(err.message || 'No se pudo procesar la confirmación.');
    } finally {
      setEnviandoRsvp(false);
    }
  };

  const handleReservarRegalo = async (e) => {
    e.preventDefault();
    if (!regaloReservaId || !guestNameReserva.trim() || !guestEmailReserva.trim()) return;

    setReservando(true);
    setMsgRegalo('');

    try {
      await apiRequest(`/api/eventos/${eventoId}/regalos/${regaloReservaId}/reservar`, {
        method: 'PUT',
        token,
        body: {
          guest_name: guestNameReserva.trim(),
          guest_email: guestEmailReserva.trim(),
        },
      });
      setRegaloReservaId('');
      setGuestNameReserva('');
      setGuestEmailReserva('');
      setMsgRegalo('¡Regalo reservado correctamente!');
      await cargarRegalos();
    } catch (err) {
      setMsgRegalo(err.message || 'No se pudo reservar el regalo.');
    } finally {
      setReservando(false);
    }
  };

  return (
    <div
      style={{
        marginTop: '1.5rem',
        padding: '1.5rem',
        borderRadius: '16px',
        border: '2px solid #4f46e5',
        backgroundColor: '#fefce8',
        display: 'grid',
        gap: '1.25rem',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#4f46e5' }}>
          ✨ INVITACIÓN MÁGICA {emoji}
        </span>
        <button type="button" onClick={onCerrar}>
          Cerrar invitación
        </button>
      </div>

      <div style={{ textAlign: 'center' }}>
        <span style={{ fontSize: '40px' }}>{emoji}</span>
        <h2 style={{ margin: '6px 0' }}>{titulo}</h2>
        <p style={{ margin: '0 0 8px 0', color: '#475569', fontSize: '14px' }}>
          {ev.mensajeBienvenida || 'Nos encantaría contar con tu presencia en este día tan especial.'}
        </p>
        <p style={{ margin: 0, fontSize: '13px', color: '#334155' }}>
          {ev.fecha ? `📅 ${String(ev.fecha).slice(0, 10)}` : ''}
          {ev.hora ? ` · 🕒 ${ev.hora}` : ''}
          {ev.lugar ? ` · 📍 ${ev.lugar}` : ''}
          {ev.direccion ? ` (${ev.direccion})` : ''}
        </p>
      </div>

      {/* RSVP o Ticket QR */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '14px',
          padding: '1.15rem',
          border: '1px solid #e2e8f0',
        }}
      >
        {ticketQr ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ display: 'inline-block', padding: '10px', border: '1px solid #e2e8f0', borderRadius: '12px' }}>
              <QRCodeSVG value={ticketQr} size={156} />
            </div>
            <h3 style={{ margin: '10px 0 4px 0', color: '#15803d' }}>¡Asistencia Confirmada! ✅</h3>
            <p style={{ margin: 0, fontSize: '13px', color: '#475569' }}>
              Ticket QR generado para <strong>{nombreRsvp}</strong> ({correoRsvp}).
            </p>
            <button
              type="button"
              onClick={() => setTicketQr(null)}
              style={{ marginTop: '10px' }}
            >
              Volver al formulario RSVP
            </button>
          </div>
        ) : (
          <div>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '15px' }}>Confirma tu asistencia</h3>
            <div style={{ display: 'grid', gap: '8px' }}>
              <input
                type="text"
                placeholder="Tu nombre y apellido"
                value={nombreRsvp}
                onChange={(e) => setNombreRsvp(e.target.value)}
                style={{ padding: '8px' }}
              />
              <input
                type="email"
                placeholder="Tu correo electrónico"
                value={correoRsvp}
                onChange={(e) => setCorreoRsvp(e.target.value)}
                style={{ padding: '8px' }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '4px' }}>
                <button
                  type="button"
                  disabled={enviandoRsvp}
                  onClick={() => handleConfirmarRsvp('confirmado')}
                >
                  {enviandoRsvp ? 'Enviando...' : 'Sí, voy ✅'}
                </button>
                <button
                  type="button"
                  disabled={enviandoRsvp}
                  onClick={() => handleConfirmarRsvp('rechazado')}
                >
                  No podré ❌
                </button>
              </div>
            </div>
            {estadoRsvpMsg && (
              <p style={{ margin: '8px 0 0 0', fontSize: '13px', color: '#334155' }}>{estadoRsvpMsg}</p>
            )}
            {errorRsvp && (
              <p style={{ margin: '8px 0 0 0', fontSize: '13px', color: 'crimson' }}>{errorRsvp}</p>
            )}
          </div>
        )}
      </div>

      {/* Lista de regalos si el evento tiene módulo regalos */}
      {mostrarRegalos && (
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '14px',
            padding: '1.15rem',
            border: '1px solid #e2e8f0',
          }}
        >
          <h3 style={{ margin: '0 0 8px 0', fontSize: '15px' }}>🎁 Lista de Deseos</h3>
          {msgRegalo && <p style={{ margin: '0 0 8px 0', fontSize: '13px', color: '#0f766e' }}>{msgRegalo}</p>}
          {loadingRegalos && <p style={{ fontSize: '13px' }}>Cargando regalos...</p>}

          {!loadingRegalos && regalos.length === 0 && (
            <p style={{ fontSize: '13px', color: '#64748b' }}>Aún no hay regalos cargados en este evento.</p>
          )}

          {!loadingRegalos && regalos.length > 0 && (
            <div style={{ display: 'grid', gap: '8px' }}>
              {regalos.map((reg) => {
                const rId = reg._id || reg.id;
                const reservado = reg.estado === 'reservado';
                return (
                  <div
                    key={rId}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <strong>{reg.nombre}</strong>
                      {reg.descripcion ? ` — ${reg.descripcion}` : ''}
                      {' · '}
                      <span>Estado: <strong>{reg.estado || 'disponible'}</strong></span>
                    </div>
                    {!reservado && (
                      <button
                        type="button"
                        onClick={() => {
                          setRegaloReservaId(rId);
                          setGuestNameReserva(nombreRsvp);
                          setGuestEmailReserva(correoRsvp);
                        }}
                      >
                        🎁 Reservar
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {regaloReservaId && (
            <form onSubmit={handleReservarRegalo} style={{ marginTop: '12px', display: 'grid', gap: '8px' }}>
              <strong>Confirmar reserva de regalo</strong>
              <input
                type="text"
                placeholder="Tu nombre"
                value={guestNameReserva}
                onChange={(e) => setGuestNameReserva(e.target.value)}
                required
                style={{ padding: '8px' }}
              />
              <input
                type="email"
                placeholder="Tu correo"
                value={guestEmailReserva}
                onChange={(e) => setGuestEmailReserva(e.target.value)}
                required
                style={{ padding: '8px' }}
              />
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="submit" disabled={reservando}>
                  {reservando ? 'Reservando...' : '¡Yo lo regalo!'}
                </button>
                <button type="button" onClick={() => setRegaloReservaId('')}>
                  Cancelar
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}