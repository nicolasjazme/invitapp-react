import { apiRequest } from './api';

export async function obtenerInvitadosEvento(eventoId, token) {
  const query = eventoId ? `?eventoId=${encodeURIComponent(eventoId)}` : '';
  const data = await apiRequest(`/api/eventos/mio/invitados${query}`, {
    method: 'GET',
    token,
  });

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.invitados)) return data.invitados;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export async function crearInvitadoEvento(eventoId, token, payload) {
  return apiRequest('/api/eventos/mio/invitados', {
    method: 'POST',
    token,
    body: {
      ...payload,
      ...(eventoId ? { eventoId } : {}),
    },
  });
}

export async function actualizarInvitadoEvento(eventoId, invitadoId, token, payload) {
  return apiRequest(`/api/eventos/mio/invitados/${invitadoId}`, {
    method: 'PUT',
    token,
    body: {
      ...payload,
      ...(eventoId ? { eventoId } : {}),
    },
  });
}

export async function eliminarInvitadoEvento(eventoId, invitadoId, token) {
  const query = eventoId ? `?eventoId=${encodeURIComponent(eventoId)}` : '';
  return apiRequest(`/api/eventos/mio/invitados/${invitadoId}${query}`, {
    method: 'DELETE',
    token,
  });
}