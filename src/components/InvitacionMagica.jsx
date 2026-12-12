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
};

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

  // Lista de regalos si el evento tiene 'regalos'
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

  const urlInvitacion = slug
    ? `${window.location.origin}${window.location.pathname}?invitacion=${encodeURIComponent(slug)}`
    : window.location.href;

  useEffect(() => {
    setEventoPublico(evento);
    setNombreRsvp(invitadoSeleccionado?.nombre || '');
    setCorreoRsvp(invitadoSeleccionado?.correo || '');
    setValorQr('');
    setEstadoRsvpMsg('');
    setErrorRsvp('');
    setMsgRegalo('');
    setErrorRegalo('');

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
        // Mantiene datos ya cargados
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
    setErrorRegalo('');
    try {
      const data = await apiRequest(`/api/eventos/${eventoId}/regalos`, {
        method: 'GET',
        ...(token ? { token } : {}),
      });
      const lista = Array.isArray(data) ? data : data?.regalos || [];
      setRegalos(lista);
    } catch (err) {
      setRegalos([]);
      setErrorRegalo(err.message || 'No se pudieron cargar los regalos.');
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
          border: '2px solid var(--border-strong)',
          background: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
          display: 'grid',
          gap: '1.15rem',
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
          <span className="badge badge-neutral">✨ INVITACIÓN MÁGICA {emoji}</span>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {slug && (
              <button
                type="button"
                className="btn"
                style={{ minHeight: '38px', fontSize: '0.8rem' }}
                onClick={handleCopiarLink}
              >
                {linkCopiado ? '✓ Link copiado' : '📋 Copiar link'}
              </button>
            )}
            {!esVistaPublicaInvitado && typeof onCerrar === 'function' && (
              <button
                type="button"
                className="btn"
                style={{ minHeight: '38px', fontSize: '0.8rem' }}
                onClick={onCerrar}
              >
                Cerrar
              </button>
            )}
          </div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '2.4rem', display: 'block', lineHeight: 1.1 }}>{emoji}</span>
          <h2 style={{ margin: '8px 0 6px', fontWeight: 900, letterSpacing: '-0.02em' }}>
            {titulo}
          </h2>
          <p className="text-muted" style={{ margin: '0 0 8px', fontSize: '0.9rem' }}>
            {ev.mensajeBienvenida ||
              'Nos encantaría contar con tu presencia en este día tan especial.'}
          </p>
          <p style={{ margin: 0, fontSize: '0.84rem', fontWeight: 600, color: '#334155' }}>
            {ev.fecha ? `📅 ${String(ev.fecha).slice(0, 10)}` : ''}
            {ev.hora ? ` · 🕒 ${ev.hora}` : ''}
            {ev.lugar ? ` · 📍 ${ev.lugar}` : ''}
            {ev.direccion ? ` (${ev.direccion})` : ''}
          </p>
        </div>

        {/* Confirmación RSVP / Pase QR */}
        <div className="card-subtle" style={{ backgroundColor: '#ffffff' }}>
          {valorQr ? (
            <div
              style={{
                textAlign: 'center',
                display: 'grid',
                gap: '10px',
                justifyItems: 'center',
              }}
            >
              <div
                style={{
                  backgroundColor: '#ffffff',
                  padding: '10px',
                  borderRadius: '14px',
                  border: '1px solid var(--border-soft)',
                }}
              >
                <QRCodeSVG value={valorQr} size={154} />
              </div>
              <h3 style={{ margin: 0, color: 'var(--success-text)', fontWeight: 800 }}>
                ¡Asistencia Confirmada! ✅
              </h3>
              <p className="text-muted" style={{ margin: 0, fontSize: '0.84rem' }}>
                Pase generado para <strong>{nombreRsvp}</strong> ({correoRsvp}).
              </p>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setValorQr('');
                  setEstadoRsvpMsg('');
                }}
              >
                Actualizar respuesta
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '10px' }}>
              <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800 }}>
                Confirma tu asistencia
              </h3>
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
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: '8px',
                }}
              >
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={enviandoRsvp}
                  onClick={() => handleConfirmarRsvp('confirmado')}
                >
                  {enviandoRsvp ? 'Enviando...' : 'Sí, voy ✅'}
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={enviandoRsvp}
                  onClick={() => handleConfirmarRsvp('rechazado')}
                >
                  No podré ❌
                </button>
              </div>
              {estadoRsvpMsg && (
                <p className="msg-ok" style={{ margin: 0 }}>
                  {estadoRsvpMsg}
                </p>
              )}
              {errorRsvp && (
                <p className="msg-error" style={{ margin: 0 }}>
                  {errorRsvp}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Lista de regalos si el evento tiene módulo regalos */}
        {mostrarRegalos && (
          <div
            className="card-subtle"
            style={{ backgroundColor: '#ffffff', display: 'grid', gap: '10px' }}
          >
            <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800 }}>🎁 Lista de Deseos</h3>
            {msgRegalo && (
              <p className="msg-ok" style={{ margin: 0 }}>
                {msgRegalo}
              </p>
            )}
            {errorRegalo && (
              <p className="msg-error" style={{ margin: 0 }}>
                {errorRegalo}
              </p>
            )}
            {loadingRegalos && (
              <p className="text-muted" style={{ margin: 0 }}>
                Cargando regalos...
              </p>
            )}

            {!loadingRegalos && regalos.length === 0 && (
              <p className="text-muted" style={{ margin: 0, fontSize: '0.86rem' }}>
                Aún no hay regalos cargados en este evento.
              </p>
            )}

            {!loadingRegalos && regalos.length > 0 && (
              <div style={{ display: 'grid', gap: '8px' }}>
                {regalos.map((reg) => {
                  const rId = reg._id || reg.id;
                  const reservado = reg.estado === 'reservado';
                  return (
                    <div
                      key={rId}
                      className="card-subtle"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ fontSize: '0.88rem' }}>
                        <strong>{reg.nombre}</strong>
                        {reg.descripcion ? ` — ${reg.descripcion}` : ''}
                        {' · '}
                        <span className={reservado ? 'badge badge-warning' : 'badge badge-success'}>
                          {reg.estado || 'disponible'}
                        </span>
                      </div>
                      {!reservado && (
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ minHeight: '38px', fontSize: '0.8rem' }}
                          onClick={() => {
                            setRegaloReservaId(rId);
                            setGuestNameReserva(nombreRsvp);
                            setGuestEmailReserva(correoRsvp);
                            setMsgRegalo('');
                            setErrorRegalo('');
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
                className="card-subtle"
                style={{ display: 'grid', gap: '8px' }}
              >
                <strong style={{ fontSize: '0.88rem' }}>Confirmar reserva de regalo</strong>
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
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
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