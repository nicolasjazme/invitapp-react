import { apiRequest } from './api';

export async function obtenerMisEventos(token) {
  const data = await apiRequest('/api/eventos/mis-eventos/todos', {
    method: 'GET',
    token,
  });

  // El backend responde { eventos: [...] }
  return Array.isArray(data?.eventos) ? data.eventos : [];
}

export async function crearEvento(token, payload) {
  return apiRequest('/api/eventos', {
    method: 'POST',
    token,
    body: payload,
  });
}

export async function eliminarEvento(token, eventoId) {
  return apiRequest(`/api/eventos/${eventoId}`, {
    method: 'DELETE',
    token,
  });
}