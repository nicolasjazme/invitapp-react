import { apiRequest } from './api';

export async function obtenerInvitadosEvento(token) {
  const data = await apiRequest('/api/eventos/mio/invitados', {
    method: 'GET',
    token,
  });

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.invitados)) return data.invitados;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export async function crearInvitadoEvento(token, payload) {
  return apiRequest('/api/eventos/mio/invitados', {
    method: 'POST',
    token,
    body: payload,
  });
}

export async function actualizarInvitadoEvento(invitadoId, token, payload) {
  return apiRequest(`/api/eventos/mio/invitados/${invitadoId}`, {
    method: 'PUT',
    token,
    body: payload,
  });
}

export async function eliminarInvitadoEvento(invitadoId, token) {
  return apiRequest(`/api/eventos/mio/invitados/${invitadoId}`, {
    method: 'DELETE',
    token,
  });
}