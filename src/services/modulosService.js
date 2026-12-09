import { apiRequest } from './api';

export async function obtenerItemsModulo({ eventoId, moduloEndpoint, token }) {
  const data = await apiRequest(`/api/eventos/${eventoId}/${moduloEndpoint}`, {
    method: 'GET',
    token,
  });

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.regalos)) return data.regalos;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export async function crearItemModulo({ eventoId, moduloEndpoint, token, payload }) {
  return apiRequest(`/api/eventos/${eventoId}/${moduloEndpoint}`, {
    method: 'POST',
    token,
    body: payload,
  });
}

export async function actualizarItemModulo({ eventoId, moduloEndpoint, itemId, token, payload }) {
  return apiRequest(`/api/eventos/${eventoId}/${moduloEndpoint}/${itemId}`, {
    method: 'PUT',
    token,
    body: payload,
  });
}

export async function eliminarItemModulo({ eventoId, moduloEndpoint, itemId, token }) {
  return apiRequest(`/api/eventos/${eventoId}/${moduloEndpoint}/${itemId}`, {
    method: 'DELETE',
    token,
  });
}