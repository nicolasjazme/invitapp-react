import { apiRequest } from './api';

export async function obtenerMisEventos(token) {
  const data = await apiRequest('/api/eventos/mis-eventos/todos', {
    method: 'GET',
    token,
  });

  // El backend responde { eventos: [...] }
  return Array.isArray(data?.eventos) ? data.eventos : [];
}