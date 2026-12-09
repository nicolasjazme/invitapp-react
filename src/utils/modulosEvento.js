const PLANTILLAS_POR_TIPO = {
  babyshower: ['regalos', 'asistencia', 'juegos', 'incidencias', 'itinerario', 'menu', 'galeria'],
  matrimonio: ['regalos', 'asistencia', 'mesas', 'incidencias', 'itinerario', 'menu', 'galeria', 'musica'],
  cumpleanos: ['regalos', 'asistencia', 'incidencias', 'itinerario', 'menu', 'galeria', 'musica'],
  asado: ['cuota', 'asistencia', 'insumos', 'incidencias', 'menu', 'galeria', 'musica'],
  fiesta: ['itinerario', 'avisos', 'musica', 'checkin'],
};

export const CATALOGO_MODULOS = {
  regalos: { titulo: 'Lista de Deseos', emoji: '🎁', endpoint: 'regalos' },
  cuota: { titulo: 'La Vaca (Cuotas)', emoji: '🐮', endpoint: 'cuotas' },
  insumos: { titulo: 'Lista de Insumos', emoji: '🛒', endpoint: 'insumos' },
  musica: { titulo: 'Playlist Colaborativa', emoji: '🎵', endpoint: 'musica' },
  galeria: { titulo: 'Muro de Galería', emoji: '🖼️', endpoint: 'galeria' },
  itinerario: { titulo: 'Itinerario', emoji: '🗓️', endpoint: 'itinerarios' },
  menu: { titulo: 'Menú', emoji: '🍽️', endpoint: 'menu' },
  mesas: { titulo: 'Mesas', emoji: '🪑', endpoint: 'mesas' },
  avisos: { titulo: 'Avisos', emoji: '📢', endpoint: 'avisos' },
  checkin: { titulo: 'Check-In QR', emoji: '📲', endpoint: 'checkin' },
};

export function obtenerModulosActivos(evento) {
  if (!evento) return [];
  if (Array.isArray(evento.modulos_activos) && evento.modulos_activos.length > 0) {
    return evento.modulos_activos;
  }
  const tipo = evento.tipo_evento || 'personalizado';
  return PLANTILLAS_POR_TIPO[tipo] || [];
}