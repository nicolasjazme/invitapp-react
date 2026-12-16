import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { obtenerModulosActivos } from '../utils/modulosEvento';
import { TransicionTematica } from './TransicionTematica';

const EMOJIS_TIPO = {
  baby_shower: '🍼',
  babyshower: '🍼',
  matrimonio: '💍',
  cumpleanos: '🎂',
  asado: '🥩',
  fiesta: '🎉',
  personalizado: '✨',
  lanzamiento: '🚀',
  capacitacion: '🎯',
  corporativo: '🏢',
};

function badgeEstadoRegalo(estado) {
  return String(estado || 'disponible').toLowerCase() === 'reservado'
    ? 'badge badge-warning'
    : 'badge badge-success';
}

export function InvitacionMagica({
  evento,
  invitadoSeleccionado,
  token,
  onCerrar,
  esVistaPublicaInvitado = false,
}) {
  const [eventoPublico, setEventoPublico] = useState(evento);
  const [mostrarTransicion, setMostrarTransicion] = useState(false);

  const [nombreRsvp, setNombreRsvp] = useState(invitadoSeleccionado?.nombre || '');
  const [correoRsvp, setCorreoRsvp] = useState(invitadoSeleccionado?.correo || '');
  const [valorQr, setValorQr] = useState('');
  const [estadoRsvpMsg, setEstadoRsvpMsg] = useState('');
  const [errorRsvp, setErrorRsvp] = useState('');
  const [enviandoRsvp, setEnviandoRsvp] = useState(false);
  const [linkCopiado, setLinkCopiado] = useState(false);

  const [regalos, setRegalos] = useState([]);
  const [loadingRegalos, setLoadingRegalos] = useState(false);
  const [regaloReservaId, setRegaloReservaId] = useState('');
  const [guestNameReserva, setGuestNameReserva] = useState('');
  const [guestEmailReserva, setGuestEmailReserva] = useState('');
  const [reservando, setReservando] = useState(false);
  const [msgRegalo, setMsgRegalo] = useState('');
  const [errorRegalo, setErrorRegalo] = useState('');

  const ev = eventoPublico || evento;
  const eventoId = ev?._id || ev?.id || evento?.eventoId || '';
  const slug = ev?.slug || evento?.slug || '';
  const modulos = obtenerModulosActivos(ev);
  const mostrarRegalos = modulos.includes('regalos') && Boolean(eventoId);

  const urlInvitacion =
    typeof window !== 'undefined'
      ? slug
        ? `${window.location.origin}${window.location.pathname}?invitacion=${encodeURIComponent(slug)}`
        : eventoId
          ? `${window.location.origin}${window.location.pathname}?invitacion=${encodeURIComponent(eventoId)}`
          : window.location.href
      : '';

  useEffect(() => {
    setEventoPublico(evento);
    setNombreRsvp(invitadoSeleccionado?.nombre || '');
    setCorreoRsvp(invitadoSeleccionado?.correo || '');
    setValorQr('');
    setEstadoRsvpMsg('');
    setErrorRsvp('');
    setLinkCopiado(false);

    setMostrarTransicion(true);
    const timer = setTimeout(() => setMostrarTransicion(false), 850);

    if (!slug) {
      return () => clearTimeout(timer);
    }

    let activo = true;
    async function cargarPublico() {
      try {
        const data = await apiRequest(`/api/eventos/publico/${encodeURIComponent(slug)}`, {
          method: 'GET',
        });
        const detalle = data?.evento || data?.data || data;
        if (activo && detalle && typeof detalle === 'object') {
          setEventoPublico((prev) => ({ ...prev, ...detalle }));
        }
      } catch {
        // Mantiene los datos del evento ya cargados
      }
    }
    cargarPublico();

    return () => {
      activo = false;
      clearTimeout(timer);
    };
  }, [evento, invitadoSeleccionado, slug]);

  const cargarRegalos = async () => {
    if (!mostrarRegalos) return;
    setLoadingRegalos(true);
    try {
      const data = await apiRequest(`/api/eventos/${eventoId}/regalos`, {
        method: 'GET',
        ...(token ? { token } : {}),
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

  const titulo =
    ev.titulo ||
    ev.nombre ||
    ev.mensajeBienvenida ||
    ev.lugar ||
    `Celebración (${ev.tipo_evento || 'personalizado'})`;
  const emoji = ev.configVisual?.iconoEmoji || EMOJIS_TIPO[ev.tipo_evento] || '🎉';

  const handleCopiarLink = async () => {
    if (!urlInvitacion) return;
    try {
      await navigator.clipboard.writeText(urlInvitacion);
      setLinkCopiado(true);
      setTimeout(() => setLinkCopiado(false), 2000);
    } catch {
      setLinkCopiado(false);
    }
  };

  const handleConfirmarRsvp = async (estadoConfirmacion) => {
    if (!nombreRsvp.trim() || !correoRsvp.trim()) {
      setErrorRsvp('Completa tu nombre y correo para confirmar.');
      return;
    }

    const correoLimpio = correoRsvp.trim().toLowerCase();
    setEnviandoRsvp(true);
    setErrorRsvp('');
    setEstadoRsvpMsg('');

    try {
      if (eventoId) {
        await apiRequest(`/api/eventos/publico/${eventoId}/registro`, {
          method: 'POST',
          body: {
            nombre: nombreRsvp.trim(),
            correo: correoLimpio,
            estadoConfirmacion,
          },
        });
      }

      if (estadoConfirmacion === 'confirmado') {
        const paseQr = eventoId ? `${correoLimpio}|${eventoId}` : correoLimpio;
        setValorQr(paseQr);
        setEstadoRsvpMsg('¡Asistencia confirmada! Guarda o muestra este código QR en el ingreso.');
      } else {
        setValorQr('');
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
    setErrorRegalo('');

    try {
      await apiRequest(`/api/eventos/${eventoId}/regalos/${regaloReservaId}/reservar`, {
        method: 'PUT',
        ...(token ? { token } : {}),
        body: {
          guest_name: guestNameReserva.trim(),
          guest_email: guestEmailReserva.trim().toLowerCase(),
        },
      });
      setRegaloReservaId('');
      setGuestNameReserva('');
      setGuestEmailReserva('');
      setMsgRegalo('¡Regalo reservado correctamente!');
      await cargarRegalos();
    } catch (err) {
      setErrorRegalo(err.message || 'No se pudo reservar el regalo.');
    } finally {
      setReservando(false);
    }
  };

  return (
    <>
      {mostrarTransicion && (
        <TransicionTematica
          modo="evento"
          tipoEvento={ev.tipo_evento || 'personalizado'}
          texto={titulo}
        />
      )}

      <div
        className="card-panel fade-up"
        style={{
          marginTop: esVistaPublicaInvitado ? 0 : '1.5rem',
          borderColor: '#818cf8',
          background: 'linear-gradient(180deg, #fffbeb 0%, #ffffff 42%)',
          display: 'grid',
          gap: '1.25rem',
        }}
      >
        {!esVistaPublicaInvitado && (
          <>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <span className="badge badge-neutral">✨ INVITACIÓN MÁGICA {emoji}</span>
              {onCerrar && (
                <button type="button" className="btn" onClick={onCerrar}>
                  Cerrar invitación
                </button>
              )}
            </div>

            <div
              className="card-subtle"
              style={{
                backgroundColor: '#ffffff',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#4338ca' }}>
                🔗 Enlace para enviar a tus invitados:
              </span>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  className="input-control"
                  readOnly
                  value={urlInvitacion}
                  onFocus={(e) => e.target.select()}
                  style={{ flex: '1 1 220px', fontSize: '0.84rem', backgroundColor: '#f8fafc' }}
                />
                <button type="button" className="btn btn-primary" onClick={handleCopiarLink}>
                  {linkCopiado ? '✅ ¡Enlace copiado!' : '📋 Copiar link'}
                </button>
              </div>
            </div>
          </>
        )}

        <div style={{ textAlign: 'center' }}>
          <span className="badge badge-neutral" style={{ marginBottom: '8px' }}>
            ¡ESTÁS INVITADO!
          </span>
          <div>
            <span style={{ fontSize: '2.7rem' }}>{emoji}</span>
          </div>
          <h2 style={{ margin: '6px 0' }}>{titulo}</h2>
          <p className="text-muted" style={{ margin: '0 0 8px 0', fontSize: '0.92rem' }}>
            {ev.mensajeBienvenida || 'Nos encantaría contar con tu presencia en este día tan especial.'}
          </p>
          <p style={{ margin: 0, fontSize: '0.86rem', fontWeight: 600 }}>
            {ev.fecha ? `📅 ${String(ev.fecha).slice(0, 10)}` : ''}
            {ev.hora ? ` · 🕒 ${ev.hora}` : ''}
            {ev.lugar ? ` · 📍 ${ev.lugar}` : ''}
            {ev.direccion ? ` (${ev.direccion})` : ''}
          </p>
        </div>

        <div className="card-subtle" style={{ backgroundColor: '#ffffff' }}>
          {valorQr ? (
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  display: 'inline-block',
                  padding: '12px',
                  border: '1px solid var(--border-soft)',
                  borderRadius: '14px',
                }}
              >
                <QRCodeSVG value={valorQr} size={156} />
              </div>
              <h3 className="msg-ok" style={{ margin: '10px 0 4px 0', fontSize: '1.05rem' }}>
                ¡Asistencia Confirmada! ✅
              </h3>
              <p className="text-muted" style={{ margin: 0, fontSize: '0.86rem' }}>
                Muestra este código QR en la entrada · <strong>{nombreRsvp}</strong> ({correoRsvp}).
              </p>
              {estadoRsvpMsg && (
                <p className="msg-ok" style={{ margin: '6px 0 0 0', fontSize: '0.82rem' }}>
                  {estadoRsvpMsg}
                </p>
              )}
              <button
                type="button"
                className="btn"
                style={{ marginTop: '12px' }}
                onClick={() => setValorQr('')}
              >
                Volver al formulario RSVP
              </button>
            </div>
          ) : (
            <div>
              <h3 style={{ margin: '0 0 10px 0', fontSize: '1rem' }}>Confirma tu asistencia</h3>
              <div style={{ display: 'grid', gap: '10px' }}>
                <input
                  type="text"
                  className="input-control"
                  placeholder="Tu nombre y apellido"
                  value={nombreRsvp}
                  onChange={(e) => setNombreRsvp(e.target.value)}
                />
                <input
                  type="email"
                  className="input-control"
                  placeholder="Tu correo electrónico"
                  value={correoRsvp}
                  onChange={(e) => setCorreoRsvp(e.target.value)}
                />
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '10px',
                    marginTop: '4px',
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-success"
                    disabled={enviandoRsvp}
                    onClick={() => handleConfirmarRsvp('confirmado')}
                  >
                    {enviandoRsvp ? 'Enviando...' : 'Sí, voy ✅'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={enviandoRsvp}
                    onClick={() => handleConfirmarRsvp('rechazado')}
                  >
                    No podré ❌
                  </button>
                </div>
              </div>
              {estadoRsvpMsg && (
                <p className="msg-ok" style={{ margin: '8px 0 0 0' }}>
                  {estadoRsvpMsg}
                </p>
              )}
              {errorRsvp && (
                <p className="msg-error" style={{ margin: '8px 0 0 0' }}>
                  {errorRsvp}
                </p>
              )}
            </div>
          )}
        </div>

        {mostrarRegalos && (
          <div className="card-subtle" style={{ backgroundColor: '#ffffff' }}>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '1rem' }}>🎁 Lista de Deseos</h3>
            {msgRegalo && (
              <p className="msg-ok" style={{ margin: '0 0 8px 0' }}>
                {msgRegalo}
              </p>
            )}
            {errorRegalo && (
              <p className="msg-error" style={{ margin: '0 0 8px 0' }}>
                {errorRegalo}
              </p>
            )}
            {loadingRegalos && (
              <p className="text-muted" style={{ fontSize: '0.86rem' }}>
                Cargando regalos...
              </p>
            )}

            {!loadingRegalos && regalos.length === 0 && (
              <p className="text-muted" style={{ fontSize: '0.86rem' }}>
                Aún no hay regalos cargados en este evento.
              </p>
            )}

            {!loadingRegalos && regalos.length > 0 && (
              <div style={{ display: 'grid', gap: '8px' }}>
                {regalos.map((reg) => {
                  const rId = reg._id || reg.id;
                  const reservado = String(reg.estado || '').toLowerCase() === 'reservado';
                  return (
                    <div
                      key={rId}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-soft)',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <strong>{reg.nombre}</strong>
                        {reg.descripcion ? ` — ${reg.descripcion}` : ''}
                        {' · '}
                        <span className={badgeEstadoRegalo(reg.estado)}>
                          {reg.estado || 'disponible'}
                        </span>
                      </div>
                      {!reservado && (
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem' }}
                          onClick={() => {
                            setRegaloReservaId(rId);
                            setGuestNameReserva(nombreRsvp);
                            setGuestEmailReserva(correoRsvp);
                            setErrorRegalo('');
                            setMsgRegalo('');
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
              <form
                onSubmit={handleReservarRegalo}
                style={{ marginTop: '12px', display: 'grid', gap: '8px' }}
              >
                <strong>Confirmar reserva de regalo</strong>
                <input
                  type="text"
                  className="input-control"
                  placeholder="Tu nombre"
                  value={guestNameReserva}
                  onChange={(e) => setGuestNameReserva(e.target.value)}
                  required
                />
                <input
                  type="email"
                  className="input-control"
                  placeholder="Tu correo"
                  value={guestEmailReserva}
                  onChange={(e) => setGuestEmailReserva(e.target.value)}
                  required
                />
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="submit" className="btn btn-primary" disabled={reservando}>
                    {reservando ? 'Reservando...' : '¡Yo lo regalo!'}
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setRegaloReservaId('');
                      setErrorRegalo('');
                    }}
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </>
  );
}